import model from "./model.json";
import {
  uid,
  all,
  one,
  fail,
  state,
  save,
  insert,
  audit,
  bulk,
  clean,
  names,
  identify,
  seedStep,
} from "./db.js";
import { canApprove, canEdit, canChange, roleNames } from "./access.js";
import { assess } from "./engine.js";
import { answer } from "./assistant.js";
const response = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const ownerKeys = {
  documents: "document_id",
  test_plans: "plan_id",
  engineering_changes: "change_id",
};
async function changeTransaction(db, user, b) {
  if (b.key && !/^[a-f0-9-]{36}$/i.test(b.key))
    fail("شناسه درخواست نامعتبر است.");
  const signature = Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(
          JSON.stringify([
            b.record,
            b.items,
            b.certificates || [],
            b.versions || [],
          ]),
        ),
      ),
    ),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  if (b.key) {
    const prior = await one(
      db,
      "SELECT * FROM impact_assessments WHERE change_id=?",
      b.key,
    );
    if (prior) {
      if (
        prior.created_by === user.id &&
        JSON.parse(prior.context).signature === signature
      )
        return { id: b.key, assessment: prior.id };
      fail("این شناسه برای درخواست دیگری ثبت شده است.", 409);
    }
  }
  const change = {
    id: b.key || uid(),
    ...clean(
      "engineering_changes",
      { ...b.record, status: "در حال بررسی" },
      user.role_id,
    ),
  };
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 100)
    fail("یک تا صد قلم تغییر ثبت کنید.");
  const items = b.items.map((i) => ({
    id: uid(),
    ...clean(
      "engineering_change_items",
      { ...i, change_id: change.id },
      user.role_id,
    ),
  }));
  const snapshot = await state(db, user.role_id);
  const get = (t, id) => snapshot[t].find((x) => x.id === id);
  if (
    change.type_id &&
    get("vehicle_types", change.type_id)?.vehicle_id !== change.vehicle_id
  )
    fail("Type متعلق به این خودرو نیست.");
  if (
    change.variant_id &&
    get("vehicle_variants", change.variant_id)?.type_id !== change.type_id
  )
    fail("Variant با Type سازگار نیست.");
  if (
    change.vehicle_version_id &&
    get("vehicle_versions", change.vehicle_version_id)?.variant_id !==
      change.variant_id
  )
    fail("Version با Variant سازگار نیست.");
  const certIds = [...new Set(b.certificates || [])];
  if (
    certIds.some(
      (id) => get("certificates", id)?.vehicle_id !== change.vehicle_id,
    )
  )
    fail("گواهینامه مبنا با خودرو تطبیق ندارد.");
  const baselineVersions = [...new Set(b.versions || [])];
  if (baselineVersions.some((v) => !get("regulation_versions", v)))
    fail("نسخه مبنای نامعتبر است.");
  const declared = baselineVersions.map((version_id) => ({
    id: uid(),
    version_id,
    change_id: change.id,
  }));
  const assessment = {
    id: uid(),
    change_id: change.id,
    name: change.name,
    created_by: user.id,
    date: new Date().toISOString(),
    context: JSON.stringify({
      signature,
      change,
      items,
      vehicle: get("vehicles", change.vehicle_id),
      baselineVersions: baselineVersions.map((id) =>
        get("regulation_versions", id),
      ),
      certificates: certIds.map((id) => get("certificates", id)),
    }),
  };
  const links = certIds.map((id) => ({
    id: uid(),
    change_id: change.id,
    certificate_id: id,
  }));
  const rows = assess(snapshot, change, items, certIds, baselineVersions).map(
    (r) => ({
      ...r,
      id: uid(),
      assessment_id: assessment.id,
      evidence: JSON.stringify(r.evidence),
    }),
  );
  const operations = [
    ["engineering_changes", [change]],
    ["engineering_change_items", items],
    ["change_baselines", links],
    ["change_regulations", declared],
    ["impact_assessments", [assessment]],
    ["impact_assessment_results", rows],
  ];
  await db.batch(
    operations.flatMap(([t, rs]) =>
      rs.flatMap((r) => [
        insert(db, t, r),
        audit(db, user, t, r.id, "ثبت تحلیل", null, r),
      ]),
    ),
  );
  return { id: change.id, assessment: assessment.id };
}
async function upload(req, env, db, user, url) {
  const table = url.searchParams.get("table"),
    parent = url.searchParams.get("id");
  if (
    !ownerKeys[table] ||
    !(table === "engineering_changes"
      ? canChange(user.role_id)
      : canEdit(user.role_id, table))
  )
    fail("مجوز بارگذاری لازم است.", 403);
  if (!(await one(db, "SELECT id FROM " + table + " WHERE id=?", parent)))
    fail("پرونده یافت نشد.", 404);
  const f = await req.formData(),
    file = f.get("file");
  if (!file?.size || file.size > 30 * 1024 * 1024)
    fail("اندازه فایل باید بین یک بایت و ۳۰ مگابایت باشد.");
  const id = uid(),
    key = "attachments/" + id;
  await env.BUCKET.put(key, await file.arrayBuffer());
  const r = {
    id,
    name: String(file.name).slice(0, 240),
    mime: file.type || "application/octet-stream",
    size: file.size,
    object_key: key,
    [ownerKeys[table]]: parent,
  };
  try {
    await db.batch([
      insert(db, "attachments", r),
      audit(db, user, "attachments", id, "پیوست", null, r),
    ]);
  } catch (e) {
    await env.BUCKET.delete(key);
    throw e;
  }
  return { id };
}
export async function service(req, env) {
  try {
    const db = env.DB,
      url = new URL(req.url);
    if (
      req.method === "POST" &&
      url.searchParams.get("initialize") === "reference"
    )
      return response({ ready: await seedStep(db) });
    const user = await identify(db, req);
    if (req.method !== "GET") {
      const origin = req.headers.get("Origin");
      if (origin && new URL(origin).host !== url.host)
        fail("مبدأ درخواست معتبر نیست.", 403);
    }
    if (req.method === "GET") {
      const fileId = url.searchParams.get("file");
      if (fileId) {
        const f = await one(db, "SELECT * FROM attachments WHERE id=?", fileId);
        if (!f) fail("پیوست پیدا نشد.", 404);
        const object = await env.BUCKET.get(f.object_key);
        if (!object) fail("فایل در مخزن پیدا نشد.", 404);
        return new Response(object.body, {
          headers: {
            "Content-Disposition":
              "attachment; filename*=UTF-8''" + encodeURIComponent(f.name),
            "Content-Type": "application/octet-stream",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store",
          },
        });
      }
      const ready = await seedStep(db);
      if (!ready) return response({ ready: false });
      const backup = url.searchParams.has("backup");
      if (backup && user.role_id !== "admin") fail("مجوز مدیر لازم است.", 403);
      return response({
        ready: true,
        user,
        format: "BAMCO-HOMOLOGATION/1",
        data: await state(db, user.role_id, backup),
      });
    }
    if (url.searchParams.has("upload"))
      return response(await upload(req, env, db, user, url));
    if (url.searchParams.has("restore-file")) {
      if (user.role_id !== "admin") fail("مجوز مدیر لازم است.", 403);
      const id = url.searchParams.get("restore-file");
      if (!/^[0-9a-f-]{36}$/i.test(id)) fail("شناسه فایل نامعتبر است.");
      const bytes = await req.arrayBuffer();
      if (bytes.byteLength > 30 * 1024 * 1024) fail("فایل بزرگ است.");
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      )
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("");
      if (digest !== url.searchParams.get("sha256"))
        fail("فایل پشتیبان با اثر انگشت آن همخوانی ندارد.");
      const key = "restored/" + id + "/" + digest;
      await env.BUCKET.put(key, bytes);
      return response({ key });
    }
    if (!req.headers.get("content-type")?.includes("application/json"))
      fail("درخواست باید JSON باشد.");
    const b = await req.json();
    if (!b || typeof b !== "object") fail("داده واردشده معتبر نیست.");
    if (b.op === "save") {
      if (!canEdit(user.role_id, b.table)) fail("مجوز ویرایش ندارید.", 403);
      return response({ id: await save(db, user, b.table, b.record) });
    }
    if (b.op === "change") {
      if (!canChange(user.role_id)) fail("مجوز ثبت تغییر ندارید.", 403);
      return response(await changeTransaction(db, user, b));
    }
    if (b.op === "change-status") {
      if (
        !canApprove(user.role_id) ||
        ![
          "در حال بررسی",
          "نیازمند اطلاعات تکمیلی",
          "ارجاع به مرجع صدور",
          "بررسی تکمیل‌شده",
        ].includes(b.status)
      )
        fail("مجوز یا وضعیت نامعتبر است.", 403);
      const old = await one(
        db,
        "SELECT * FROM engineering_changes WHERE id=?",
        b.id,
      );
      if (!old) fail("درخواست یافت نشد.", 404);
      if (old.stamp !== b.stamp)
        fail("وضعیت تغییر کرده است. پرونده را بازخوانی کنید.", 409);
      const record = { ...old, status: b.status };
      const updated = await db.batch([
        db
          .prepare(
            "UPDATE engineering_changes SET status=?,stamp=stamp+1 WHERE id=? AND stamp=?",
          )
          .bind(b.status, b.id, b.stamp),
        db
          .prepare(
            "INSERT INTO audit_logs(id,actor,action,entity,entity_id,old_data,new_data,at) SELECT ?,?,?,?,?,?,?,? WHERE changes()=1",
          )
          .bind(
            uid(),
            user.name + " [" + user.id + "]",
            "تغییر وضعیت",
            "engineering_changes",
            b.id,
            JSON.stringify(old),
            JSON.stringify(record),
            new Date().toISOString(),
          ),
      ]);
      if (!updated[0].meta.changes) fail("وضعیت قبلاً تغییر کرده است.", 409);
      return response({ ok: true });
    }
    if (b.op === "role") {
      if (
        user.role_id !== "admin" ||
        !(b.role in roleNames) ||
        user.id === b.id
      )
        fail("تغییر این نقش مجاز نیست.", 403);
      const old = await one(db, "SELECT * FROM users WHERE id=?", b.id);
      if (!old) fail("کاربر یافت نشد.");
      await db.batch([
        db
          .prepare("UPDATE users SET role_id=?,stamp=stamp+1 WHERE id=?")
          .bind(b.role, b.id),
        audit(db, user, "users", b.id, "تغییر نقش", old, {
          ...old,
          role_id: b.role,
        }),
      ]);
      return response({ ok: true });
    }
    if (b.op === "assistant") {
      if (!String(b.q || "").trim() || String(b.q).length > 4000)
        fail("پرسش معتبر وارد کنید.");
      const result = await answer(
        await state(db, user.role_id),
        b.q,
        b.mode,
        b.reg,
        b.versions,
        env,
        b.corpora,
      );
      const record = {
        id: uid(),
        name: b.q,
        mode: b.mode,
        answer: JSON.stringify(result),
        review: "pending",
      };
      await db.batch([
        insert(db, "assistant_reviews", record),
        audit(
          db,
          user,
          "assistant_reviews",
          record.id,
          "تهیه پیشنهاد",
          null,
          record,
        ),
      ]);
      return response({ ...result, id: record.id });
    }
    if (b.op === "import") {
      if (!canEdit(user.role_id, "vehicle_bom"))
        fail("مجوز ورود ساختار محصول لازم است.", 403);
      if (!Array.isArray(b.rows) || !b.rows.length || b.rows.length > 1500)
        fail("هر بار ۱ تا ۱۵۰۰ ردیف وارد کنید.");
      const source = await state(db, user.role_id);
      const staged = {};
      const by = (t, obj) =>
        [...(source[t] || []), ...(staged[t] || [])].find((r) =>
          Object.keys(obj).every(
            (k) => String(r[k] || "").trim() === String(obj[k] || "").trim(),
          ),
        );
      function ref(t, filter, values = {}) {
        let r = by(t, filter);
        if (r) return r.id;
        r = { id: uid(), ...clean(t, { ...filter, ...values }, user.role_id) };
        (staged[t] ??= []).push(r);
        return r.id;
      }
      let i = 0;
      for (const x of b.rows) {
        i++;
        if (!x.system || !x.subsystem || !x.assembly || !x.component)
          fail("ردیف " + (i + 1) + " مسیر کامل قطعه ندارد.");
        const sy = ref("systems", { name: x.system }),
          ss = ref("subsystems", { system_id: sy, name: x.subsystem }),
          a = ref("assemblies", { subsystem_id: ss, name: x.assembly }),
          c = ref(
            "components",
            { assembly_id: a, name: x.component },
            { en: x.english, code: x.code },
          );
        if (x.vehicle) {
          const v = by("vehicles", { name: x.vehicle });
          if (!v || !x.code)
            fail("خودرو یا شماره فنی ردیف " + (i + 1) + " معتبر نیست.");
          const filter = {
            vehicle_id: v.id,
            component_id: c,
            code: String(x.code),
          };
          const existing = by("vehicle_bom", filter);
          if (
            existing &&
            (Number(existing.quantity || 1) !== Number(x.quantity || 1) ||
              (existing.supplier || "") !== (x.supplier || ""))
          )
            fail("اطلاعات ردیف " + (i + 1) + " با BOM ثبت‌شده تعارض دارد.");
          ref("vehicle_bom", filter, {
            quantity: x.quantity || 1,
            supplier: x.supplier,
          });
        }
      }
      const statements = [];
      let count = 0;
      for (const [t, rows] of Object.entries(staged)) {
        for (let i = 0; i < rows.length; i += 40) {
          const slice = rows.slice(i, i + 40);
          statements.push(
            bulk(db, t, slice),
            audit(db, user, t, uid(), "ورود Excel", null, slice),
          );
          count += slice.length;
        }
      }
      if (statements.length) await db.batch(statements);
      return response({ count });
    }
    if (b.op === "restore") {
      if (user.role_id !== "admin" || b.format !== "BAMCO-HOMOLOGATION/1")
        fail("نسخه پشتیبان یا دسترسی نامعتبر است.", 403);
      const d = b.data;
      if (
        !d?.users?.some((x) => x.id === user.id && x.role_id === "admin") ||
        !names.every((t) => Array.isArray(d[t]))
      )
        fail("پشتیبان کامل این فضای کاری لازم است.");
      for (const f of d.attachments) {
        if (
          !/^restored\/[0-9a-f-]+\/[a-f0-9]{64}$/i.test(f.object_key) ||
          !(await env.BUCKET.head(f.object_key))
        )
          fail("یکی از پیوست‌ها بازیابی نشده است.");
      }
      const ops = [db.prepare("PRAGMA defer_foreign_keys=ON")];
      for (const t of [...names].reverse())
        if (t !== "audit_logs") ops.push(db.prepare("DELETE FROM " + t));
      for (const t of names) {
        let pack = [],
          size = 0;
        const flush = () => {
          if (pack.length) ops.push(bulk(db, t, pack, t === "audit_logs"));
          pack = [];
          size = 0;
        };
        for (const r of d[t]) {
          if (!r?.id) fail("رکورد بدون شناسه است.");
          const n = JSON.stringify(r).length;
          if (size + n > 48000) flush();
          pack.push(r);
          size += n;
        }
        flush();
      }
      ops.push(
        audit(db, user, "workspace", "backup", "بازیابی نسخه پشتیبان", null, {
          tables: names.length,
          date: new Date().toISOString(),
        }),
      );
      await db.batch(ops);
      return response({ ok: true });
    }
    fail("عملیات ناشناخته است.", 404);
  } catch (e) {
    const known =
      e.status ||
      (/constraint|FOREIGN KEY|UNIQUE/i.test(e.message) ? 409 : 500);
    if (known === 500) console.error("workspace operation", e.message);
    return response(
      {
        error: e.status
          ? e.message
          : known === 409
            ? "اطلاعات تکراری یا ارتباط نامعتبر است."
            : "عملیات کامل نشد. دوباره تلاش کنید.",
      },
      known,
    );
  }
}
