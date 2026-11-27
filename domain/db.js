import model from "./model.json";
import seed from "./seed.json";
import { roleNames, canApprove } from "./access.js";
const { tables, opts } = model;
export const names = Object.keys(tables);
export const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status });
};
export const uid = () => crypto.randomUUID();
export const all = async (db, sql, ...args) =>
  (
    await db
      .prepare(sql)
      .bind(...args)
      .all()
  ).results;
export const one = (db, sql, ...args) =>
  db
    .prepare(sql)
    .bind(...args)
    .first();
export const insert = (db, t, r) => {
  const keys = Object.keys(r);
  return db
    .prepare(
      "INSERT INTO " +
        t +
        " (" +
        keys.join(",") +
        ") VALUES (" +
        keys.map(() => "?").join(",") +
        ")",
    )
    .bind(...keys.map((k) => r[k] ?? null));
};
export function audit(db, user, t, id, action, oldValue, newValue) {
  return insert(db, "audit_logs", {
    id: uid(),
    actor: user.name + " [" + user.id + "]",
    entity: t,
    entity_id: id,
    action,
    old_data: oldValue ? JSON.stringify(oldValue) : null,
    new_data: newValue ? JSON.stringify(newValue) : null,
    at: new Date().toISOString(),
  });
}
export async function identify(db, request) {
  const id = request.headers.get("oai-authenticated-user-id");
  if (!id) fail("برای دسترسی به اطلاعات سازمانی وارد حساب شوید.", 401);
  let user = await one(db, "SELECT * FROM users WHERE id=?", id);
  if (user) return user;
  const email = request.headers.get("oai-authenticated-user-email") || "";
  let name =
    request.headers.get("oai-authenticated-user-full-name") || email || id;
  if (
    request.headers.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf8" ||
    request.headers.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
  ) {
    try {
      name = decodeURIComponent(name);
    } catch {}
  }
  await db.batch([
    ...Object.entries(roleNames).map(([key, value]) =>
      db
        .prepare("INSERT OR IGNORE INTO roles(id,name) VALUES(?,?)")
        .bind(key, value),
    ),
    db
      .prepare(
        "INSERT OR IGNORE INTO users(id,name,email,role_id) SELECT ?,?,?,CASE WHEN EXISTS(SELECT 1 FROM users) THEN 'viewer' ELSE 'admin' END",
      )
      .bind(id, name, email),
    db
      .prepare(
        "INSERT INTO audit_logs(id,actor,action,entity,entity_id,new_data,at) SELECT ?,?,'ثبت کاربر','users',id,json_object('role_id',role_id,'name',name),? FROM users WHERE id=? AND changes()=1",
      )
      .bind(uid(), name, new Date().toISOString(), id),
  ]);
  return one(db, "SELECT * FROM users WHERE id=?", id);
}
const chunks = [];
for (const [t, rows] of Object.entries(seed)) {
  let batch = [],
    size = 0;
  const flush = () => {
    if (batch.length) {
      chunks.push({ t, rows: batch });
      batch = [];
      size = 0;
    }
  };
  for (const row of rows) {
    const n = JSON.stringify(row).length * 2;
    if (size + n > 76000) flush();
    batch.push(row);
    size += n;
  }
  flush();
}
export function bulk(db, t, rows, ignore = false) {
  const fields = ["id", ...Object.keys(tables[t].fields), "stamp"];
  return db
    .prepare(
      "INSERT " +
        (ignore ? "OR IGNORE " : "") +
        "INTO " +
        t +
        "(" +
        fields.join(",") +
        ") SELECT " +
        fields
          .map((k) =>
            k === "stamp"
              ? "coalesce(json_extract(value,'$.stamp'),1)"
              : "json_extract(value,'$." + k + "')",
          )
          .join(",") +
        " FROM json_each(?)",
    )
    .bind(JSON.stringify(rows));
}
export async function seedStep(db) {
  const release = "2026-11-27-r2";
  const done = await one(db, "SELECT id FROM seed_log WHERE id=?", release);
  if (done) return true;
  const log = await all(
    db,
    "SELECT id FROM seed_log WHERE id LIKE ?",
    release + "/%",
  );
  const set = new Set(log.map((r) => r.id));
  const next = chunks
    .map((c, i) => ({ ...c, id: release + "/" + i }))
    .filter((c) => !set.has(c.id))
    .slice(0, 16);
  if (next.length) {
    await db.batch(
      next.flatMap((c) => [
        bulk(db, c.t, c.rows, true),
        db.prepare("INSERT OR IGNORE INTO seed_log(id) VALUES(?)").bind(c.id),
      ]),
    );
    return false;
  }
  const scopeVersions = seed.regulation_applicability
    .filter((r) => r.version_id)
    .map((r) => ({ id: r.id, v: r.version_id }));
  await db.batch([
    db
      .prepare(
        "WITH linked AS (SELECT json_extract(value,'$.id') AS id,json_extract(value,'$.v') AS v FROM json_each(?)) UPDATE regulation_applicability SET version_id=(SELECT v FROM linked WHERE id=regulation_applicability.id) WHERE stamp=1 AND version_id IS NULL AND id IN (SELECT id FROM linked)",
      )
      .bind(JSON.stringify(scopeVersions)),
    db.prepare("INSERT OR IGNORE INTO seed_log(id) VALUES(?)").bind(release),
  ]);
  return true;
}
export async function state(db, role, full = false) {
  const keys = names.filter(
    (t) => role === "admin" || !["audit_logs", "users"].includes(t),
  );
  const result = await db.batch(
    keys.map((t) =>
      db.prepare(
        "SELECT * FROM " +
          t +
          (t === "audit_logs" && !full ? " ORDER BY at DESC LIMIT 150" : ""),
      ),
    ),
  );
  return Object.fromEntries(keys.map((k, i) => [k, result[i].results]));
}
export function clean(table, input, role) {
  if (!Object.hasOwn(tables, table)) fail("جدول نامعتبر است.");
  const record = {};
  for (const [k, f] of Object.entries(tables[table].fields)) {
    let v = input[k];
    if (v === null || v === undefined || v === "") {
      if (f.req) fail("تکمیل «" + f.l + "» ضروری است.");
      v = f.kind === "review" ? "pending" : null;
    } else if (f.kind === "num" || f.kind === "int") {
      v = Number(v);
      if (
        !Number.isFinite(v) ||
        v < 0 ||
        (f.kind === "int" && !Number.isInteger(v))
      )
        fail("عدد نامعتبر برای " + f.l);
    } else {
      v = String(v).trim();
      if (!v && f.req) fail("تکمیل «" + f.l + "» ضروری است.");
      if (v.length > 60000) fail("متن بیش از ظرفیت یک فیلد است.");
      if (f.kind === "url" && !/^https?:\/\//i.test(v))
        fail("نشانی منبع باید با https یا http شروع شود.");
      if (f.kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v))
        fail("تاریخ نامعتبر است.");
      if (opts[f.kind] && !opts[f.kind].includes(v))
        fail("گزینه نامعتبر برای " + f.l);
    }
    record[k] = v;
  }
  if (
    record.review === "approved" &&
    ["tests", "regulation_component_mapping", "national_mappings"].includes(
      table,
    ) &&
    !record.clause
  )
    fail("شماره بند یا پیوست برای تأیید لازم است.");
  if (record.review === "approved" && !canApprove(role))
    fail("مجوز تأیید کارشناسی لازم است.", 403);
  if (
    record.review === "approved" &&
    "source_id" in record &&
    !record.source_id
  )
    fail("برای تأیید، منبع مستند لازم است.");
  if (
    table === "regulation_component_mapping" &&
    record.level === "0" &&
    record.review !== "approved"
  )
    fail("ثبت عدم ارتباط نیازمند تأیید کارشناسی است.");
  return record;
}
export async function save(db, user, t, input) {
  const row = clean(t, input, user.role_id);
  if (
    t === "rule_tests" &&
    !(await one(
      db,
      "SELECT t.id FROM tests t JOIN impact_rules r ON r.version_id=t.version_id WHERE t.id=? AND r.id=?",
      row.test_id,
      row.rule_id,
    ))
  )
    fail("آزمون و قاعده باید از یک نسخه مقرره باشند.");
  if (t === "certificates") {
    const d = await one(
      db,
      "SELECT * FROM documents WHERE id=?",
      row.document_id,
    );
    if (!d || (d.vehicle_id && d.vehicle_id !== row.vehicle_id))
      fail("مدرک گواهینامه با خودرو مطابقت ندارد.");
  }
  if (
    t === "document_revisions" &&
    row.file_id &&
    !(await one(
      db,
      "SELECT id FROM attachments WHERE id=? AND document_id=?",
      row.file_id,
      row.document_id,
    ))
  )
    fail("پیوست باید در همین پرونده ثبت شده باشد.");
  if (
    row.version_id &&
    row.regulation_id &&
    !(await one(
      db,
      "SELECT id FROM regulation_versions WHERE id=? AND regulation_id=?",
      row.version_id,
      row.regulation_id,
    ))
  )
    fail("نسخه به مقرره انتخابی تعلق ندارد.");
  if (
    row.test_id &&
    row.regulation_id &&
    !(await one(
      db,
      "SELECT id FROM tests WHERE id=? AND regulation_id=?",
      row.test_id,
      row.regulation_id,
    ))
  )
    fail("آزمون به مقرره انتخابی تعلق ندارد.");
  if (
    t === "test_plans" &&
    row.result_id &&
    !(await one(
      db,
      "SELECT r.id FROM impact_assessment_results r JOIN impact_assessments a ON a.id=r.assessment_id JOIN engineering_changes c ON c.id=a.change_id WHERE r.id=? AND r.regulation_id=? AND c.vehicle_id=?",
      row.result_id,
      row.regulation_id,
      row.vehicle_id,
    ))
  )
    fail("خودرو یا مقرره با نتیجه تحلیل منطبق نیست.");
  if (!input.id) {
    const id = uid();
    const operations = [
      insert(db, t, { id, ...row }),
      audit(db, user, t, id, "ایجاد", null, row),
    ];
    if (t === "test_results") {
      const status = row.outcome === "مشروط" ? "در انتظار تأیید" : row.outcome;
      const latest =
        " AND (SELECT id FROM test_results WHERE plan_id=test_plans.id ORDER BY date DESC,rowid DESC LIMIT 1)=?";
      operations.push(
        db
          .prepare(
            "INSERT INTO audit_logs(id,actor,action,entity,entity_id,old_data,new_data,at) SELECT ?,?,'ثبت نتیجه آزمون','test_plans',id,json_object('status',status),json_object('status',?),? FROM test_plans WHERE id=? AND status<>?" +
              latest,
          )
          .bind(
            uid(),
            user.name + " [" + user.id + "]",
            status,
            new Date().toISOString(),
            row.plan_id,
            status,
            id,
          ),
      );
      operations.push(
        db
          .prepare(
            "UPDATE test_plans SET status=?,stamp=stamp+1 WHERE id=? AND status<>?" +
              latest,
          )
          .bind(status, row.plan_id, status, id),
      );
    }
    await db.batch(operations);
    return id;
  }
  const old = await one(db, "SELECT * FROM " + t + " WHERE id=?", input.id);
  if (!old) fail("رکورد پیدا نشد.", 404);
  if (old.review === "approved" && !canApprove(user.role_id))
    fail("ویرایش رکورد تأییدشده مجاز نیست.", 403);
  if (
    t === "document_revisions" &&
    Object.keys(row).some(
      (k) => k !== "review" && (old[k] ?? null) !== (row[k] ?? null),
    )
  )
    fail("برای تغییر محتوا نسخه جدید ثبت کنید.");
  if (
    t === "assistant_reviews" &&
    Object.keys(row).some((k) => k !== "review" && row[k] !== old[k])
  )
    fail("متن و ارجاعات پاسخ ثبت‌شده قابل بازنویسی نیست.");
  if (t === "test_results")
    fail("نتیجه ثبت‌شده حفظ می‌شود. برای گزارش جدید یک نتیجه مستقل ثبت کنید.");
  const keys = Object.keys(row);
  const update = db
    .prepare(
      "UPDATE " +
        t +
        " SET " +
        keys.map((k) => k + "=?").join(",") +
        ",stamp=stamp+1 WHERE id=? AND stamp=?",
    )
    .bind(...keys.map((k) => row[k]), input.id, input.stamp ?? -1);
  const log = db
    .prepare(
      "INSERT INTO audit_logs(id,actor,action,entity,entity_id,old_data,new_data,at) SELECT ?,?,?,?,?,?,?,? WHERE changes()=1",
    )
    .bind(
      uid(),
      user.name + " [" + user.id + "]",
      "ویرایش",
      t,
      input.id,
      JSON.stringify(old),
      JSON.stringify(row),
      new Date().toISOString(),
    );
  const result = await db.batch([update, log]);
  if (!result[0].meta.changes)
    fail("این رکورد تغییر کرده است. صفحه را به‌روز کنید.", 409);
  return input.id;
}
