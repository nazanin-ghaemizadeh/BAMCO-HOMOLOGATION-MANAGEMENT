// Run against a transient SQLite database, never a hosted engineering workspace.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import esbuild from "esbuild";
const temporary = mkdtempSync(join(tmpdir(), "homologation-verification-"));
const build = join(temporary, "service.mjs");
await esbuild.build({
  entryPoints: ["domain/service.js"],
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  outfile: build,
  logLevel: "silent",
});
const { service } = await import(pathToFileURL(build));
const con = new DatabaseSync(":memory:");
con.exec("PRAGMA foreign_keys=ON;");
for (const name of readdirSync("drizzle")
  .filter((x) => x.endsWith(".sql"))
  .sort())
  con.exec(readFileSync("drizzle/" + name, "utf8"));
class Statement {
  constructor(sql, args = []) {
    this.sql = sql;
    this.args = args;
  }
  bind(...args) {
    return new Statement(this.sql, args);
  }
  async first() {
    return con.prepare(this.sql).get(...this.args);
  }
  async all() {
    return { results: con.prepare(this.sql).all(...this.args) };
  }
  async run() {
    const r = con.prepare(this.sql).run(...this.args);
    return { results: [], meta: { changes: r.changes } };
  }
}
const db = {
  prepare: (s) => new Statement(s),
  batch: async (statements) => {
    con.exec("begin");
    try {
      const res = [];
      for (const s of statements)
        res.push(/^SELECT /i.test(s.sql) ? await s.all() : await s.run());
      con.exec("commit");
      return res;
    } catch (e) {
      con.exec("rollback");
      throw e;
    }
  },
};
const objects = new Map(),
  bucket = {
    put: async (k, v) => objects.set(k, await new Response(v).arrayBuffer()),
    get: async (k) => (objects.has(k) ? { body: objects.get(k) } : null),
    head: async (k) => (objects.has(k) ? {} : null),
    delete: async (k) => objects.delete(k),
  };
const env = { DB: db, BUCKET: bucket };
async function req(body, who = "owner", suffix = "") {
  const opt = {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      "oai-authenticated-user-id": who,
      "oai-authenticated-user-email": who + "@example.test",
    },
  };
  if (body) opt.body = JSON.stringify(body);
  const res = await service(
    new Request("https://test.invalid/api/workspace" + suffix, opt),
    env,
  );
  return { status: res.status, ...(await res.json()) };
}
let init;
do {
  init = await req();
  assert.equal(init.status, 200);
} while (!init.ready);
assert.equal(init.data.regulations.length, 188);
assert.equal(init.user.role_id, "admin");
assert.equal(init.data.vehicles.length, 0);
const put = async (t, r) => {
  let v = await req({ op: "save", table: t, record: r });
  assert.equal(v.status, 200, JSON.stringify(v));
  return v.id;
};
const vehicle = await put("vehicles", {
    name: "Temporary vehicle",
    category: "M1",
  }),
  source = await put("official_sources", {
    name: "Temporary source",
    url: "https://example.test/rule",
  });
const reg = "R14",
  version = await put("regulation_versions", {
    regulation_id: reg,
    name: "Temporary reviewed edition",
    source_id: source,
    review: "approved",
  });
const doc = await put("documents", {
  name: "Temporary file",
  vehicle_id: vehicle,
  kind: "Type Approval Certificate",
});
const cert = await put("certificates", {
  name: "Temporary approval",
  vehicle_id: vehicle,
  document_id: doc,
  version_id: version,
  scope: "approved scope",
});
const rules = {
  name: "Temporary test constraint",
  regulation_id: reg,
  version_id: version,
  component_id: "belt-anchorage",
  parameter: "position",
  operator: "changed",
  category: "M1",
  scope: "approved scope",
  outcome: "orange",
  reason: "Temporary engineering evidence",
  clause: "1",
  source_id: source,
  checked: "2026-11-27",
  review: "approved",
  market: "example market",
};
await put("impact_rules", rules);
const draft = {
  op: "change",
  record: {
    name: "test-PCN",
    vehicle_id: vehicle,
    market: "example market",
    category: "M1",
    reason: "Temporary workflow validation",
  },
  items: [
    {
      component_id: "belt-anchorage",
      parameter: "position",
      old_value: "1",
      new_value: "2",
      kind: "تغییر محل نصب",
    },
  ],
  certificates: [cert],
};
draft.items.push({
  ...draft.items[0],
  component_id: "cylinder-block",
  parameter: "mass",
  old_value: "30",
  new_value: "29",
});
draft.key = crypto.randomUUID();
const hit = await req(draft);
const retry = await req(draft);
assert.equal(retry.id, hit.id);
assert.equal(hit.status, 200, JSON.stringify(hit));
let snap = (await req()).data;
let evaluated = snap.impact_assessment_results.filter(
  (x) => x.assessment_id === hit.assessment,
);
assert(evaluated.some((x) => x.outcome === "orange"));
assert.equal(new Set(evaluated.map((r) => r.item_id)).size, 2);
const gray = await req({
  ...draft,
  key: crypto.randomUUID(),
  record: { ...draft.record, name: "test-without-certificate" },
  certificates: [],
});
assert.equal(gray.status, 200);
snap = (await req()).data;
assert(
  snap.impact_assessment_results
    .filter((r) => r.assessment_id === gray.assessment)
    .every((r) => ["gray", "yellow"].includes(r.outcome)),
);
const plan = await put("test_plans", {
  vehicle_id: vehicle,
  regulation_id: reg,
  result_id: evaluated.find((x) => x.regulation_id === reg).id,
  number: "Plan-1",
  name: "Temporary test",
  status: "برنامه‌ریزی‌شده",
});
await put("test_results", {
  plan_id: plan,
  name: "report-1",
  date: "2026-11-27",
  outcome: "قبول",
});
let f = new FormData();
f.append("file", new Blob(["test attachment"]), "source.txt");
let file = await service(
  new Request(
    "https://test.invalid/api/workspace?upload=1&table=documents&id=" + doc,
    {
      method: "POST",
      headers: { "oai-authenticated-user-id": "owner" },
      body: f,
    },
  ),
  env,
);
assert.equal(file.status, 200);
const fid = (await file.json()).id;
for (const revision of ["1", "2"])
  await put("document_revisions", {
    document_id: doc,
    name: revision,
    file_id: fid,
    body: "Version " + revision,
  });
const attached = await service(
  new Request("https://test.invalid/api/workspace?file=" + fid, {
    headers: { "oai-authenticated-user-id": "owner" },
  }),
  env,
);
assert.equal(await attached.text(), "test attachment");
const vrow = (await req()).data.vehicles[0];
await put("vehicles", { ...vrow, manufacturer: "test" });
assert.equal(
  (
    await req({
      op: "save",
      table: "vehicles",
      record: { ...vrow, manufacturer: "stale" },
    })
  ).status,
  409,
);
assert.equal(
  (await req({ op: "save", table: "impact_rules", record: rules }, "reader"))
    .status,
  403,
);
assert.equal((await req({ op: "change", ...draft }, "reader")).status, 403);
assert.equal((await req(null, "reader", "?backup=1")).status, 403);
assert.equal(
  (
    await req({
      op: "import",
      rows: [
        {
          system: "Test system",
          subsystem: "Test sub",
          assembly: "Test assembly",
          component: "Test component",
          vehicle: "Temporary vehicle",
          code: "123",
        },
      ],
    })
  ).status,
  200,
);
assert.equal(
  (
    await req({
      op: "import",
      rows: [
        {
          system: "No partial write",
          subsystem: "Sub",
          assembly: "Assembly",
          component: "Part",
        },
        { system: "Invalid" },
      ],
    })
  ).status,
  400,
);
assert(!(await req()).data.systems.some((x) => x.name === "No partial write"));
const ai = await req({
  op: "assistant",
  q: "brake test",
  reg: "R14",
  mode: "استخراج بندها",
});
assert.equal(ai.status, 200);
assert(ai.refs.length > 0);
const backup = await req(null, "owner", "?backup=1");
for (const f of backup.data.attachments) {
  const bytes = objects.get(f.object_key);
  const hash = Buffer.from(
    await crypto.subtle.digest("SHA-256", bytes),
  ).toString("hex");
  const restored = await service(
    new Request(
      "https://test.invalid/api/workspace?restore-file=" +
        f.id +
        "&sha256=" +
        hash,
      {
        method: "POST",
        headers: { "oai-authenticated-user-id": "owner" },
        body: bytes,
      },
    ),
    env,
  );
  assert.equal(restored.status, 200);
  f.object_key = (await restored.json()).key;
}
const restored = await req({
  op: "restore",
  format: backup.format,
  data: backup.data,
});
assert.equal(restored.status, 200, JSON.stringify(restored));
assert.equal(con.prepare("PRAGMA foreign_key_check").all().length, 0);
assert(con.prepare("SELECT count(*) AS n FROM audit_logs").get().n > 12);
con.close();
rmSync(temporary, { recursive: true, force: true });
console.log(
  "Verified seed integrity, roles, immutable assessment evidence, baseline mismatch, plan and result, file storage, revisions, conflict detection, transactional import, citation retrieval, backup and restore.",
);
