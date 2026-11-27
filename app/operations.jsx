"use client";
import React, { useEffect, useState } from "react";
import {
  Upload,
  Download,
  FileText,
  Printer,
  FilePlus2,
  BookOpen,
  ChartNoAxesCombined,
  Plus,
  Check,
  X,
  Save,
  Sparkles,
  Settings,
  CarFront,
  ArrowLeft,
} from "lucide-react";
import model from "../domain/model.json";
import {
  roleNames,
  canEdit,
  canChange,
  canApprove,
  normalize,
  words,
  idLabel,
} from "../domain/access.js";
import {
  useApp,
  go,
  api,
  N,
  Button,
  Badge,
  Empty,
  Details,
  Field,
  Sel,
  Pager,
  SearchBox,
  Frame,
  RecordActions,
  List,
  Attach,
  excel,
  script,
  download,
} from "./ui";
export { Changes, ChangeDetail } from "./changes";
const filterVehicle = (db, t, id) => db[t].filter((x) => x.vehicle_id === id);
function VehicleMetrics({ v }) {
  const { db } = useApp(),
    p = filterVehicle(db, "test_plans", v.id),
    done = p.filter(
      (x) =>
        ["قبول", "مردود", "تکمیل‌شده"].includes(x.status) ||
        db.test_results.some((r) => r.plan_id === x.id),
    ).length,
    regs = filterVehicle(db, "vehicle_regulations", v.id),
    certs = filterVehicle(db, "certificates", v.id);
  return (
    <p>
      {N(regs.length)} مقرره قابل‌اعمال · {N(certs.length)} گواهینامه ·{" "}
      {p.length
        ? N(Math.round((100 * done) / p.length)) + "٪ تکمیل آزمون"
        : "بدون برنامه آزمون"}
    </p>
  );
}
export function VehicleList() {
  const { db } = useApp(),
    [q, Q] = useState(""),
    [ord, O] = useState("");
  let rows = db.vehicles.filter((v) =>
    normalize(v.name + " " + v.commercial + " " + v.category).includes(
      normalize(q),
    ),
  );
  if (ord) rows.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  return (
    <>
      <div className="panel bar">
        <SearchBox value={q} onChange={Q} hint="جست‌وجوی خودرو یا گروه" />
        <Sel
          value={ord}
          set={O}
          options={[["name", "نام خودرو"]]}
          placeholder="ترتیب ثبت"
        />
        <RecordActions t="vehicles" />
      </div>
      <div className="records">
        {rows.map((v) => (
          <button
            className="record"
            onClick={() => go("vehicles", v.id)}
            key={v.id}
          >
            <span className="tile">
              <CarFront />
            </span>
            <h3>{v.name}</h3>
            <span>
              {v.category} · {v.manufacturer}
            </span>
            <VehicleMetrics v={v} />
          </button>
        ))}
      </div>
      {!rows.length && (
        <Empty>
          هنوز خودرویی با این مشخصات ثبت نشده است. از «افزودن رکورد» برای ساخت
          پرونده استفاده کنید.
        </Empty>
      )}
    </>
  );
}
export function VehicleDetail({ id }) {
  const { db } = useApp(),
    [tab, T] = useState("مشخصات");
  const v = db.vehicles.find((x) => x.id === id);
  if (!v) return <Empty />;
  const types = filterVehicle(db, "vehicle_types", id),
    variants = db.vehicle_variants.filter((x) =>
      types.some((t) => t.id === x.type_id),
    ),
    vers = db.vehicle_versions.filter((x) =>
      variants.some((t) => t.id === x.variant_id),
    ),
    plans = filterVehicle(db, "test_plans", id);
  const tabs = [
    "مشخصات",
    "Type / Variant / Version",
    "BOM",
    "مقررات و گواهینامه‌ها",
    "آزمون‌ها و گزارش‌ها",
    "مدارک",
    "تغییرات مهندسی",
  ];
  return (
    <>
      <div className="panel">
        <h2>وضعیت همولوگیشن {v.name}</h2>
        <VehicleMetrics v={v} />
      </div>
      <div className="tabs">
        {tabs.map((x) => (
          <button
            className={tab === x ? "on" : ""}
            key={x}
            onClick={() => T(x)}
          >
            {x}
          </button>
        ))}
      </div>
      {tab === tabs[0] ? (
        <section className="panel">
          <RecordActions t="vehicles" r={v} />
          <Details t="vehicles" row={v} />
        </section>
      ) : tab === tabs[1] ? (
        <>
          <List t="vehicle_types" rows={types} initial={{ vehicle_id: id }} />
          <List
            t="vehicle_variants"
            rows={variants}
            initial={{ type_id: types[0]?.id }}
          />
          <List
            t="vehicle_versions"
            rows={vers}
            initial={{ variant_id: variants[0]?.id }}
          />
        </>
      ) : tab === tabs[2] ? (
        <List
          t="vehicle_bom"
          rows={filterVehicle(db, "vehicle_bom", id)}
          initial={{ vehicle_id: id }}
          extra={
            <Button icon={Upload} onClick={() => go("import")}>
              ورود Excel
            </Button>
          }
        />
      ) : tab === tabs[3] ? (
        <>
          <List
            t="vehicle_regulations"
            rows={filterVehicle(db, "vehicle_regulations", id)}
            initial={{ vehicle_id: id }}
          />
          <List
            t="certificates"
            rows={filterVehicle(db, "certificates", id)}
            initial={{ vehicle_id: id }}
          />
        </>
      ) : tab === tabs[4] ? (
        <>
          <List t="test_plans" rows={plans} initial={{ vehicle_id: id }} />
          <List
            t="test_results"
            rows={db.test_results.filter((x) =>
              plans.some((p) => p.id === x.plan_id),
            )}
          />
        </>
      ) : tab === tabs[5] ? (
        <List
          t="documents"
          rows={filterVehicle(db, "documents", id)}
          initial={{ vehicle_id: id }}
        />
      ) : (
        <List
          t="engineering_changes"
          rows={filterVehicle(db, "engineering_changes", id)}
        />
      )}
    </>
  );
}
export function ManageTests({ id }) {
  const { db } = useApp(),
    [st, S] = useState(""),
    [v, V] = useState(""),
    [reg, R] = useState("");
  if (id) {
    const p = db.test_plans.find((x) => x.id === id);
    if (!p) return <Empty />;
    return (
      <>
        <section className="panel">
          <div className="sectionhead">
            <h2>{p.name}</h2>
            <RecordActions t="test_plans" r={p} />
          </div>
          <Details t="test_plans" row={p} />
        </section>
        <List
          t="test_results"
          rows={db.test_results.filter((r) => r.plan_id === id)}
          initial={{ plan_id: id }}
        />
        <Attach table="test_plans" id={id} />
      </>
    );
  }
  return (
    <>
      <div className="panel bar">
        <Sel
          value={st}
          set={S}
          options={model.opts.teststatus}
          placeholder="همه وضعیت‌ها"
        />
        <Sel
          value={v}
          set={V}
          options={db.vehicles.map((x) => [x.id, x.name])}
          placeholder="همه خودروها"
        />
        <Sel
          value={reg}
          set={R}
          options={db.regulations.map((x) => [x.id, "UN R" + x.number])}
          placeholder="همه مقررات"
        />
        <Button icon={BookOpen} onClick={() => go("tests")}>
          تعاریف آزمون‌ها
        </Button>
      </div>
      <List
        t="test_plans"
        rows={db.test_plans.filter(
          (r) =>
            (!st || r.status === st) &&
            (!v || r.vehicle_id === v) &&
            (!reg || r.regulation_id === reg),
        )}
        initial={{
          vehicle_id: v,
          regulation_id: reg,
          status: st || "برنامه‌ریزی‌نشده",
        }}
        cols={[
          "number",
          "name",
          "vehicle_id",
          "regulation_id",
          "planned",
          "status",
        ]}
      />
    </>
  );
}
export function FileDetail({ id }) {
  const { db } = useApp(),
    [tab, T] = useState("documents"),
    [kind, K] = useState("");
  if (!id)
    return (
      <>
        <div className="tabs">
          {["documents", "certificates", "document_revisions"].map((k) => (
            <button
              className={tab === k ? "on" : ""}
              onClick={() => T(k)}
              key={k}
            >
              {model.tables[k].title}
            </button>
          ))}
        </div>
        {tab === "documents" && (
          <div className="panel bar">
            <Sel
              value={kind}
              set={K}
              options={model.opts.doctype}
              placeholder="همه انواع مدارک"
            />
          </div>
        )}
        <List
          t={tab}
          rows={db[tab].filter(
            (d) => tab !== "documents" || !kind || d.kind === kind,
          )}
        />
      </>
    );
  const d = db.documents.find((x) => x.id === id);
  if (!d) return <Empty />;
  return (
    <>
      <div className="panel">
        <div className="sectionhead">
          <h2>{d.name}</h2>
          <RecordActions t="documents" r={d} />
        </div>
        <Details t="documents" row={d} />
      </div>
      <Attach table="documents" id={id} />
      <List
        t="document_revisions"
        initial={{ document_id: id }}
        rows={db.document_revisions.filter((r) => r.document_id === id)}
        cols={["name", "date", "notes", "review"]}
      />
      <List
        t="certificates"
        initial={{ document_id: id, vehicle_id: d.vehicle_id }}
        rows={db.certificates.filter((r) => r.document_id === id)}
      />
    </>
  );
}
export function National() {
  const { db } = useApp(),
    [tab, T] = useState(0),
    [guide, G] = useState([]);
  useEffect(() => {
    fetch("/assets/national-guidance.json")
      .then((r) => r.json())
      .then(G)
      .catch(() => {});
  }, []);
  return (
    <>
      <p className="notice info">
        جدول تطبیق اولیه از ویرایش ۱۴۰۳ استاندارد ۶۹۲۴ استخراج شده است. نسخه
        انتشارات سازمان از یک میزبان ثالث در دسترس بود. وضعیت الزام جاری به
        بررسی کارشناس نیاز دارد.
      </p>
      <div className="tabs">
        {["استانداردهای ملی", "جدول تطبیق UNECE", "راهنمای تأیید و شاهد"].map(
          (x, i) => (
            <button
              key={x}
              className={tab === i ? "on" : ""}
              onClick={() => T(i)}
            >
              {x}
            </button>
          ),
        )}
      </div>
      {tab === 0 ? (
        <List
          t="national_standards"
          cols={["number", "name", "edition", "category", "review"]}
        />
      ) : tab === 1 ? (
        <List
          t="national_mappings"
          cols={[
            "national_id",
            "regulation_id",
            "edition",
            "condition",
            "clause",
            "review",
          ]}
        />
      ) : (
        <section className="panel">
          {guide.map((x, i) => (
            <details key={i}>
              <summary>{x.title}</summary>
              <p>{x.summary_fa}</p>
              <a target="_blank" rel="noreferrer" href={x.source_url}>
                {x.version} · {x.clause} ↗
              </a>
            </details>
          ))}
        </section>
      )}
    </>
  );
}
export function Dashboard() {
  const { db } = useApp(),
    [v, V] = useState(""),
    [cur, U] = useState("IRR"),
    [drill, D] = useState(null);
  const byV = (r) => !v || r.vehicle_id === v;
  const plans = db.test_plans.filter(byV),
    planIds = new Set(plans.map((r) => r.id)),
    results = db.test_results.filter((r) => planIds.has(r.plan_id)),
    changes = db.engineering_changes.filter(byV),
    ids = new Set(changes.map((c) => c.id)),
    ass = new Set(
      db.impact_assessments
        .filter((a) => ids.has(a.change_id))
        .map((a) => a.id),
    ),
    risk = db.impact_assessment_results.filter((r) => ass.has(r.assessment_id)),
    fin = (p) =>
      ["قبول", "مردود", "تکمیل‌شده"].includes(p.status) ||
      results.some((r) => r.plan_id === p.id);
  const group = (title, table, items) => ({ title, table, items });
  const vehicleRegs = new Set(
      db.vehicle_regulations.filter(byV).map((x) => x.regulation_id),
    ),
    regs = db.regulations.filter((x) => !v || vehicleRegs.has(x.id)),
    docs = db.documents.filter(byV),
    certs = db.certificates.filter(byV);
  const kpis = [
    group("مقررات ثبت‌شده", "regulations", regs),
    group(
      "مقررات تأیید کارشناسی",
      "regulations",
      regs.filter((r) => r.review === "approved"),
    ),
    group(
      "آزمون‌های در انتظار",
      "test_plans",
      plans.filter((p) => !fin(p)),
    ),
    group("گواهینامه‌های ثبت‌شده", "certificates", certs),
    group(
      "تغییرات در حال بررسی",
      "engineering_changes",
      changes.filter((c) => c.status === "در حال بررسی"),
    ),
    group(
      "تغییرات دارای ریسک",
      "engineering_changes",
      changes.filter((c) =>
        db.impact_assessments.some(
          (a) =>
            a.change_id === c.id &&
            risk.some(
              (r) =>
                r.assessment_id === a.id &&
                ["red", "orange"].includes(r.outcome),
            ),
        ),
      ),
    ),
    group(
      "آزمون ناشی از تغییر",
      "test_plans",
      plans.filter((p) => p.result_id),
    ),
    group("مدارک پرونده", "documents", docs),
  ];
  const chart = (title, groups) => {
    const max = Math.max(1, ...groups.map((x) => x.value ?? x.items.length));
    return (
      <section className="panel">
        <h2>{title}</h2>
        {groups.map((g) => (
          <button className="chartrow" key={g.title} onClick={() => D(g)}>
            <span>{g.title}</span>
            <span className="track">
              <i
                style={{
                  width:
                    Math.min(100, (100 * (g.value ?? g.items.length)) / max) +
                    "%",
                }}
              />
            </span>
            <b>
              {N(g.value ?? g.items.length)}
              {g.unit}
            </b>
          </button>
        ))}
        {!groups.length && <Empty>داده‌ای برای این نمودار ثبت نشده است.</Empty>}
      </section>
    );
  };
  const vs = db.vehicles.filter((x) => !v || v === x.id);
  return (
    <>
      <div className="panel bar">
        <Sel
          value={v}
          set={(x) => {
            V(x);
            D(null);
          }}
          options={db.vehicles.map((v) => [v.id, v.name])}
          placeholder="همه خودروها"
        />
        <Sel
          value={cur}
          set={(x) => {
            U(x);
            D(null);
          }}
          options={model.opts.currency}
          aria="ارز هزینه آزمون"
        />
        <Button icon={Printer} onClick={() => print()}>
          PDF
        </Button>
      </div>
      <div className="homekpis">
        {kpis.map((g) => (
          <button className="kpi" key={g.title} onClick={() => D(g)}>
            <small>{g.title}</small>
            <b>{N(g.items.length)}</b>
          </button>
        ))}
      </div>
      <div className="split" style={{ marginTop: 16 }}>
        {chart(
          "نتایج آزمون",
          ["قبول", "مردود", "مشروط"].map((s) =>
            group(
              s,
              "test_results",
              results.filter((r) => r.outcome === s),
            ),
          ),
        )}
        {chart(
          "پیشرفت آزمون به تفکیک خودرو",
          vs.map((x) => {
            const p = plans.filter((p) => p.vehicle_id === x.id);
            return {
              ...group(x.name, "test_plans", p),
              value: p.length
                ? Math.round((100 * p.filter(fin).length) / p.length)
                : 0,
              unit: "٪",
            };
          }),
        )}
        {chart(
          "هزینه آزمون‌ها · " + cur,
          vs.map((x) => {
            const p = plans.filter(
              (p) => p.vehicle_id === x.id && p.currency === cur,
            );
            return {
              ...group(x.name, "test_plans", p),
              value: p.reduce((s, p) => s + Number(p.cost || 0), 0),
            };
          }),
        )}
        {chart(
          "وضعیت اقدامات آزمون",
          model.opts.teststatus.map((s) =>
            group(
              s,
              "test_plans",
              plans.filter((p) => p.status === s),
            ),
          ),
        )}
        {chart(
          "وضعیت همولوگیشن خودرو",
          vs.map((x) => {
            const rr = db.vehicle_regulations.filter(
              (r) => r.vehicle_id === x.id,
            );
            return {
              ...group(x.name, "vehicle_regulations", rr),
              value: rr.length
                ? Math.round(
                    (100 *
                      rr.filter((r) =>
                        certs.some(
                          (c) =>
                            c.vehicle_id === x.id &&
                            db.regulation_versions.find(
                              (v) => v.id === c.version_id,
                            )?.regulation_id === r.regulation_id,
                        ),
                      ).length) /
                      rr.length,
                  )
                : 0,
              unit: "٪",
            };
          }),
        )}
        {chart(
          "وضعیت نسخه‌های مدارک",
          ["pending", "approved", "rejected"].map((s) =>
            group(
              words[s],
              "document_revisions",
              db.document_revisions.filter(
                (r) =>
                  docs.some((d) => d.id === r.document_id) && r.review === s,
              ),
            ),
          ),
        )}
        {chart(
          "وضعیت گواهینامه‌ها",
          [...new Set(certs.map((c) => c.status || "وضعیت ثبت نشده"))].map(
            (s) =>
              group(
                s,
                "certificates",
                certs.filter((c) => (c.status || "وضعیت ثبت نشده") === s),
              ),
          ),
        )}
      </div>
      {drill && (
        <Frame title={drill.title} onClose={() => D(null)}>
          <List t={drill.table} rows={drill.items} hideAdd />
        </Frame>
      )}
    </>
  );
}
export function Assistant() {
  const { db, role, refresh, notify, status } = useApp(),
    [q, Q] = useState(""),
    [mode, M] = useState("توضیح مقرره"),
    [reg, R] = useState(""),
    [first, A] = useState(""),
    [second, B] = useState(""),
    [out, O] = useState(null),
    [busy, W] = useState(false),
    [err, E] = useState("");
  const versions = db.regulation_versions
    .filter((v) => v.regulation_id === reg)
    .map((v) => [v.id, v.name]);
  async function send(e) {
    e.preventDefault();
    W(true);
    E("");
    try {
      if (
        mode === "مقایسه نسخه‌ها" &&
        (!reg || !first || !second || first === second)
      )
        throw Error("یک مقرره و دو نسخه متفاوت را انتخاب کنید.");
      const selected =
        mode === "مقایسه نسخه‌ها" ? [first, second] : first ? [first] : [];
      const inferred = normalize(q)
        .match(/(?:un\s*)?r\s*(\d+(?:-?h)?)/i)?.[1]
        ?.toUpperCase()
        .replace(/(\d)H/, "$1-H");
      const number =
        db.regulations.find((r) => r.id === reg)?.number || inferred;
      let corpora = [];
      if (number) {
        const response = await fetch("/corpus/index.json");
        if (response.ok) {
          const files = (await response.json())[number] || [];
          const editions = selected.map(
            (id) => db.regulation_versions.find((v) => v.id === id)?.name,
          );
          const hits = editions.length
            ? files.filter((f) => editions.includes(f.label))
            : files.slice(0, 2);
          corpora = await Promise.all(
            hits.slice(0, 3).map(async (f) => {
              const res = await fetch(f.path);
              if (!res.ok) throw Error("خواندن متن منبع انجام نشد.");
              return { path: f.path, text: await res.text() };
            }),
          );
        }
      }
      const a = await api({
        op: "assistant",
        q,
        mode,
        reg,
        versions: selected,
        corpora,
      });
      O(a);
      await refresh();
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  async function review(v) {
    try {
      const row = db.assistant_reviews.find((x) => x.id === out.id);
      await api({
        op: "save",
        table: "assistant_reviews",
        record: { ...row, review: v },
      });
      await refresh();
      notify("نظر کارشناس ثبت شد.");
    } catch (e) {
      E(e.message);
    }
  }
  return (
    <>
      <section className="panel">
        <h2>پرسش از شواهد همولوگیشن</h2>
        <form onSubmit={send} className="stack">
          <div className="bar">
            <Sel
              value={mode}
              set={M}
              options={[
                "توضیح مقرره",
                "استخراج بندها",
                "گزارش تحلیل تغییر",
                "آزمون‌های بالقوه",
                "مقایسه نسخه‌ها",
                "استعلام مرجع",
                "چک‌لیست آزمون و مدرک",
              ]}
              aria="نوع درخواست"
            />
            <Sel
              value={reg}
              set={(x) => {
                R(x);
                A("");
                B("");
              }}
              options={db.regulations.map((r) => [
                r.id,
                "UN R" + r.number + " · " + r.name,
              ])}
              placeholder="همه مقررات"
            />
            {reg && (
              <Sel
                value={first}
                set={A}
                options={versions}
                placeholder="انتخاب نسخه"
              />
            )}
            {mode === "مقایسه نسخه‌ها" && (
              <Sel
                value={second}
                set={B}
                options={versions}
                placeholder="نسخه دوم"
              />
            )}
          </div>
          <div className="field">
            <label htmlFor="question">پرسش یا شرح تغییر فنی</label>
            <textarea
              id="question"
              required
              maxLength={4000}
              value={q}
              onChange={(e) => Q(e.target.value)}
              placeholder="مثلاً کدام بندهای R14 به تغییر محل نقطه مهار کمربند مربوط‌اند؟"
            />
          </div>
          <button disabled={busy || status !== "live"} className="btn primary">
            <Sparkles size={17} />
            {busy ? "در حال بازیابی شواهد…" : "بازیابی و تهیه پاسخ"}
          </button>
        </form>
        {err && <div className="error">{err}</div>}
      </section>
      {out && (
        <section className="panel stack">
          <div className="between">
            <h2>پیشنهاد کارشناسی</h2>
            <Badge
              v={db.assistant_reviews.find((x) => x.id === out.id)?.review}
            />
          </div>
          <p className="badgetext">{out.method}</p>
          <div className="pre">{out.text}</div>
          {out.refs.map((r, i) => (
            <p key={i}>
              <a
                target={r.url.startsWith("#") ? "_self" : "_blank"}
                rel="noreferrer"
                href={r.url}
              >
                [{N(i + 1)}] {r.reg} · {r.version} · {r.clause} ↗
              </a>{" "}
              {r.note && <small>{r.note}</small>}
            </p>
          ))}
          <div className="actions">
            {canApprove(role) && (
              <>
                <Button icon={Check} onClick={() => review("approved")}>
                  تأیید پیشنهاد
                </Button>
                <Button icon={X} onClick={() => review("rejected")}>
                  رد پیشنهاد
                </Button>
              </>
            )}
            <Button icon={Printer} onClick={() => print()}>
              چاپ گزارش
            </Button>
          </div>
        </section>
      )}
      <List
        t="assistant_reviews"
        hideAdd
        cols={["name", "mode", "review"]}
        label="تاریخچه پاسخ‌ها"
      />
    </>
  );
}
export function ImportPanel() {
  const { role, notify, refresh } = useApp(),
    [rows, S] = useState([]),
    [file, F] = useState(""),
    [err, E] = useState(""),
    [busy, W] = useState(false);
  const columns = {
    system: "سیستم",
    subsystem: "زیرسیستم",
    assembly: "مجموعه",
    component: "قطعه",
    english: "نام انگلیسی",
    code: "شماره فنی",
    vehicle: "خودرو",
    quantity: "تعداد",
    supplier: "تأمین‌کننده",
  };
  async function read(f) {
    if (!f) return;
    E("");
    S([]);
    F(f.name);
    try {
      const x = await script("/assets/xlsx.min.js", "XLSX"),
        b = x.read(await f.arrayBuffer(), { type: "array" }),
        raw = x.utils.sheet_to_json(b.Sheets[b.SheetNames[0]], { defval: "" });
      S(
        raw.map((r) =>
          Object.fromEntries(
            Object.entries(columns).map(([k, l]) => [
              k,
              String(r[k] ?? r[l] ?? "").trim(),
            ]),
          ),
        ),
      );
      if (!raw.length) E("فایل خالی است.");
    } catch (e) {
      E("قالب فایل قابل خواندن نیست.");
    }
  }
  return (
    <section className="panel stack">
      <h2>ورود قطعات و ساختار محصول از Excel</h2>
      <p>
        برای بانک قطعات، مسیر سیستم تا قطعه را تکمیل کنید. برای BOM، نام خودروی
        ثبت‌شده، شماره فنی و تعداد را هم بنویسید. ردیف‌های فایل در یک تراکنش
        بررسی و ذخیره می‌شوند.
      </p>
      <Button
        icon={Download}
        onClick={() =>
          excel(
            [Object.fromEntries(Object.values(columns).map((k) => [k, ""]))],
            "BAMCO-BOM-template",
          ).catch((e) => E(e.message))
        }
      >
        دریافت الگوی Excel
      </Button>
      <div className="field">
        <label>انتخاب فایل</label>
        <input
          type="file"
          accept=".xlsx,.xls"
          onChange={(e) => read(e.target.files[0])}
        />
      </div>
      {rows.length > 0 && (
        <>
          <p>
            {file} · {N(rows.length)} ردیف
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {Object.values(columns).map((l) => (
                    <th key={l}>{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 8).map((r, i) => (
                  <tr key={i}>
                    {Object.keys(columns).map((k) => (
                      <td key={k}>{r[k]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            primary
            icon={Upload}
            disabled={busy || !canEdit(role, "vehicle_bom")}
            onClick={async () => {
              W(true);
              E("");
              try {
                const r = await api({ op: "import", rows });
                await refresh();
                S([]);
                notify(N(r.count) + " رکورد جدید ذخیره شد.");
              } catch (e) {
                E(e.message);
              } finally {
                W(false);
              }
            }}
          >
            ورود اطلاعات
          </Button>
        </>
      )}
      {err && <div className="error">{err}</div>}
    </section>
  );
}
export { Admin } from "./settings";
