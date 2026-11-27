"use client";
import { printRows } from "./report";
import React, { useEffect, useState } from "react";
import {
  ArrowUpLeft,
  Download,
  Printer,
  Network,
  Boxes,
  GitBranch,
  FileText,
  Plus,
  BookOpen,
} from "lucide-react";
import {
  go,
  useApp,
  N,
  Button,
  Empty,
  Badge,
  List,
  Table,
  Details,
  Field,
  Sel,
  Pager,
  RecordActions,
  Frame,
  SearchBox,
  excel,
} from "./ui";
import {
  idLabel,
  normalize,
  words,
  relationNames,
  canEdit,
} from "../domain/access.js";
const regTabs = [
  "معرفی و خلاصه",
  "الزامات فنی",
  "آزمون‌ها",
  "قطعات و سیستم‌ها",
  "تغییرات مهندسی",
  "مدارک موردنیاز",
  "نسخه‌ها و اصلاحیه‌ها",
  "منابع رسمی",
];
const groups = (db, r) =>
  db.regulation_categories
    .filter((x) => x.regulation_id === r.id)
    .map((x) => db.categories.find((g) => g.id === x.category_id)?.name)
    .filter(Boolean);
export function Regulations() {
  const { db, notify } = useApp();
  const [q, Q] = useState(""),
    [cat, C] = useState(""),
    [st, S] = useState(""),
    [review, R] = useState(""),
    [order, O] = useState("asc"),
    [p, P] = useState(0);
  const query = normalize(q).replace(/^(un\s*)?r\s*(?=\d)/, "");
  const parts = new Set(
    db.components
      .filter(
        (x) =>
          q &&
          normalize(x.name + " " + x.en + " " + (x.code || "")).includes(
            normalize(q),
          ),
      )
      .map((x) => x.id),
  );
  const hits = new Set(
    [
      ...db.regulation_component_mapping.filter((x) =>
        parts.has(x.component_id),
      ),
      ...db.tests.filter(
        (x) => q && normalize(x.name + " " + x.en).includes(normalize(q)),
      ),
    ].map((x) => x.regulation_id),
  );
  const explicit = normalize(q).match(/^(?:un\s*)?r\s*(\d+(?:-?h)?)$/i);
  const matches = db.regulations
    .filter(
      (r) =>
        (explicit
          ? normalize(r.number).replace("-", "") ===
            explicit[1].replace("-", "")
          : !query ||
            normalize([r.number, r.name, r.en, r.summary].join(" ")).includes(
              query,
            ) ||
            hits.has(r.id)) &&
        (!cat ||
          db.regulation_categories.some(
            (c) => c.category_id === cat && c.regulation_id === r.id,
          )) &&
        (!st || r.status === st) &&
        (!review || r.review === review),
    )
    .sort((a, b) =>
      order === "name"
        ? a.name.localeCompare(b.name, "fa")
        : String(a.number).localeCompare(String(b.number), "en", {
            numeric: true,
          }) * (order === "desc" ? -1 : 1),
    );
  const size = 18,
    page = Math.min(p, Math.max(0, Math.ceil(matches.length / size) - 1));
  return (
    <>
      <div className="panel">
        <div className="bar">
          <SearchBox
            value={q}
            onChange={(x) => {
              Q(x);
              P(0);
            }}
            hint="شماره مقرره، نام فارسی یا انگلیسی، قطعه یا آزمون"
          />
          <Sel
            value={cat}
            set={C}
            placeholder="تمام حوزه‌ها"
            options={db.categories.map((c) => [c.id, c.name])}
          />
          <Sel
            value={st}
            set={S}
            placeholder="همه وضعیت‌های کاربرد"
            options={[
              ...new Set(db.regulations.map((x) => x.status).filter(Boolean)),
            ]}
          />
          <Sel
            value={review}
            set={R}
            placeholder="بررسی کارشناسی"
            options={[
              ["approved", words.approved],
              ["pending", words.pending],
              ["rejected", words.rejected],
            ]}
          />
        </div>
        <div className="between">
          <span>{N(matches.length)} مقرره</span>
          <div className="actions">
            <Sel
              value={order}
              set={O}
              options={[
                ["asc", "شماره صعودی"],
                ["desc", "شماره نزولی"],
                ["name", "نام فارسی"],
              ]}
              aria="مرتب‌سازی"
            />
            <RecordActions t="regulations" />
            <Button
              icon={Download}
              onClick={() =>
                excel(
                  matches.map((r) => ({
                    شماره: r.number,
                    عنوان: r.name,
                    English: r.en,
                    حوزه: groups(db, r).join("، "),
                    وضعیت: r.status,
                    سری: r.series,
                  })),
                  "UNECE",
                ).catch((e) => notify(e.message))
              }
            >
              Excel
            </Button>
            <Button
              icon={Printer}
              onClick={() => {
                try {
                  printRows(
                    "بانک مقررات UNECE",
                    matches.map((r) => ({
                      شماره: "UN R" + r.number,
                      "عنوان فارسی": r.name,
                      "عنوان رسمی": r.en,
                      سری: r.series,
                      دامنه: r.scope,
                      وضعیت: r.status,
                    })),
                  );
                } catch (e) {
                  notify(e.message);
                }
              }}
            >
              PDF
            </Button>
          </div>
        </div>
      </div>
      <div className="records">
        {matches.slice(page * size, (page + 1) * size).map((r) => (
          <button
            key={r.id}
            className="record"
            onClick={() => go("regulations", r.id)}
          >
            <div className="between">
              <span className="code">UN R{r.number}</span>
              <Badge v={r.review} />
            </div>
            <h3>{r.name}</h3>
            <span className="en">{r.en}</span>
            <p>{r.summary || r.name}</p>
            <p>{groups(db, r).join(" · ")}</p>
            <div className="meta">
              <span className="pill">سری {r.series || "بررسی نشده"}</span>
              <span className="pill">
                {N(db.tests.filter((t) => t.regulation_id === r.id).length)}{" "}
                آزمون ثبت‌شده
              </span>
              <span className="pill">
                {N(
                  new Set(
                    db.regulation_component_mapping
                      .filter((t) => t.regulation_id === r.id)
                      .map((t) => t.component_id),
                  ).size,
                )}{" "}
                قطعه
              </span>
            </div>
            <small>
              {r.status} · {r.scope || "گروه خودرو در دست بررسی"}
            </small>
          </button>
        ))}
      </div>
      {!matches.length && <Empty>مقرره‌ای با این فیلترها پیدا نشد.</Empty>}
      <Pager page={page} set={P} total={matches.length} />
    </>
  );
}
function Parties({ reg }) {
  const { db } = useApp();
  const [rows, set] = useState([]),
    [q, Q] = useState(""),
    [page, P] = useState(0);
  useEffect(() => {
    let active = true;
    fetch("/markets/" + reg.number + ".json")
      .then((r) => (r.ok ? r.json() : []))
      .then((x) => {
        if (active) set(x);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [reg.number]);
  if (!rows.length) return null;
  const matches = rows.filter((x) => normalize(x.party).includes(normalize(q))),
    pg = Math.min(page, Math.max(0, Math.ceil(matches.length / 12) - 1));
  const url = db.official_sources.find((s) => s.id === reg.source_id)?.url;
  return (
    <section className="panel">
      <details>
        <summary>
          سوابق کاربرد و اعلامیه کشورهای عضو · {N(rows.length)} رکورد
        </summary>
        <p>
          تاریخ‌های این جدول از ثبت امین معاهده آمده‌اند. پذیرش گواهینامه برای
          بازار مقصد به مقررات و شرایط پرونده نیز وابسته است.
        </p>
        <SearchBox
          value={q}
          onChange={(x) => {
            Q(x);
            P(0);
          }}
          hint="نام انگلیسی کشور"
        />
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>طرف متعاهد</th>
                <th>تاریخ ثبت‌شده</th>
                <th>جزئیات ثبت</th>
              </tr>
            </thead>
            <tbody>
              {matches.slice(pg * 12, pg * 12 + 12).map((r, i) => (
                <tr key={i}>
                  <td>{r.party}</td>
                  <td>{r.date || "—"}</td>
                  <td>{r.depositary_detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={pg} set={P} total={matches.length} size={12} />
        <a href={url} target="_blank" rel="noreferrer">
          مشاهده ثبت امین معاهده ↗
        </a>
      </details>
    </section>
  );
}
function Corpus({ r, k }) {
  const { db, edit, role } = useApp();
  const [manifest, M] = useState(null),
    [file, F] = useState(""),
    [data, D] = useState(null),
    [q, Q] = useState(""),
    [p, P] = useState(0);
  useEffect(() => {
    let active = true;
    fetch("/corpus/index.json")
      .then((x) => x.json())
      .then((x) => {
        if (active) {
          const a = x[r.number] || [];
          M(a);
          F(a[0]?.path || "");
        }
      })
      .catch(() => {
        if (active) M([]);
      });
    return () => {
      active = false;
    };
  }, [r.number]);
  useEffect(() => {
    let active = true;
    D(null);
    if (file)
      fetch(file)
        .then((x) => x.json())
        .then((x) => {
          if (active) D(x);
        })
        .catch(() => {
          if (active) D({ rows: [] });
        });
    return () => {
      active = false;
    };
  }, [file]);
  if (!manifest?.length) return null;
  const rows = (data?.rows || []).filter(
    (row) =>
      (!k || k.includes(row.k)) &&
      normalize(row.c + " " + row.h + " " + row.t).includes(normalize(q)),
  );
  const ed = data?.edition,
    version = db.regulation_versions.find(
      (v) => v.regulation_id === r.id && v.name === ed?.version,
    );
  const pg = Math.min(p, Math.max(0, Math.ceil(rows.length / 10) - 1));
  return (
    <section className="panel">
      <h2>مرور متن منبع به تفکیک بند</h2>
      <div className="bar">
        <Sel
          value={file}
          set={(x) => {
            F(x);
            P(0);
          }}
          options={manifest.map((x) => [x.path, x.label])}
          aria="انتخاب متن مقرره"
        />
        <SearchBox
          value={q}
          onChange={(x) => {
            Q(x);
            P(0);
          }}
          hint="جست‌وجو در متن، شماره بند یا پیوست"
        />
      </div>
      {ed && (
        <p>
          <a target="_blank" rel="noreferrer" href={ed.source}>
            سند اصلی · {ed.version} ↗
          </a>{" "}
          <Badge v="pending" />
        </p>
      )}
      <small>{N(rows.length)} بخش بازیابی‌شده از این نسخه</small>
      {rows.slice(pg * 10, pg * 10 + 10).map((row, i) => (
        <details key={i}>
          <summary>
            <bdi>
              {row.c} · {row.h}
            </bdi>
          </summary>
          <p className="pre" dir="auto">
            {row.t}
          </p>
          {ed && (
            <a
              href={
                row.a
                  ? row.a.startsWith("http")
                    ? row.a
                    : ed.source.split("#")[0] + "#" + row.a
                  : ed.source
              }
              target="_blank"
              rel="noreferrer"
            >
              مشاهده متن مرجع ↗
            </a>
          )}{" "}
          {version && canEdit(role, "regulation_clauses") && (
            <Button
              icon={Plus}
              onClick={() =>
                edit("regulation_clauses", {
                  version_id: version.id,
                  source_id: version.source_id,
                  name: row.h || row.c,
                  body: row.t,
                  number: row.c,
                  kind: row.k,
                  review: "pending",
                })
              }
            >
              افزودن به پرونده بررسی
            </Button>
          )}
        </details>
      ))}
      <Pager page={pg} set={P} size={10} total={rows.length} />
    </section>
  );
}
export function RegDetail({ id }) {
  const { db } = useApp(),
    [tab, T] = useState(0);
  const reg = db.regulations.find((r) => r.id === id);
  if (!reg) return <Empty>در حال خواندن پرونده مقرره…</Empty>;
  const vers = db.regulation_versions.filter((v) => v.regulation_id === id),
    ids = new Set(vers.map((v) => v.id)),
    clauses = db.regulation_clauses.filter((c) => ids.has(c.version_id)),
    tests = db.tests.filter((x) => x.regulation_id === id),
    maps = db.regulation_component_mapping.filter(
      (x) => x.regulation_id === id,
    ),
    rules = db.impact_rules.filter((x) => x.regulation_id === id);
  const sources = new Set([
    reg.source_id,
    ...vers.map((v) => v.source_id),
    ...clauses.map((c) => c.source_id),
    ...rules.map((r) => r.source_id),
  ]);
  return (
    <>
      <div className="panel">
        <div className="between">
          <div>
            <bdi className="code">UN R{reg.number}</bdi>{" "}
            <Badge v={reg.review} />
          </div>
          <RecordActions t="regulations" r={reg} />
        </div>
        <p className="en" style={{ fontSize: 16, marginTop: 8 }}>
          {reg.en}
        </p>
        <p>{groups(db, reg).join(" · ")}</p>
      </div>
      <div className="tabs">
        {regTabs.map((x, i) => (
          <button
            key={x}
            className={tab === i ? "on" : ""}
            onClick={() => T(i)}
          >
            {x}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <section className="panel">
            <h2>هدف و دامنه تأیید نوع</h2>
            <Details
              t="regulations"
              row={reg}
              keys={["summary", "topic", "scope", "level", "status", "series"]}
            />
            <p className="badgetext">
              سری درج‌شده آخرین سری دارای تاریخ قطعی در سوابق استخراج‌شده است.
              دامنه کاربرد هر خودرو در نسخه و مقررات انتقالی همان پرونده بررسی
              می‌شود.
            </p>
          </section>
          <List
            t="regulation_applicability"
            rows={db.regulation_applicability.filter(
              (x) => x.regulation_id === id,
            )}
            initial={{ regulation_id: id }}
          />
          <Parties reg={reg} />
          <Corpus r={reg} k={["scope"]} />
        </>
      )}
      {tab === 1 && (
        <>
          <List
            t="regulation_clauses"
            initial={{ version_id: vers[0]?.id }}
            rows={clauses.filter(
              (c) => !["test", "impact", "document"].includes(c.kind),
            )}
            cols={["number", "name", "body", "review"]}
          />
          <Corpus r={reg} />
        </>
      )}
      {tab === 2 && (
        <>
          <List
            t="tests"
            rows={tests}
            initial={{ regulation_id: id }}
            cols={["name", "en", "clause", "level", "review"]}
          />
          {clauses.some((c) => c.kind === "verification_note") && (
            <List
              t="regulation_clauses"
              label="مسیر احراز انطباق در این نسخه"
              rows={clauses.filter((c) => c.kind === "verification_note")}
              cols={["name", "number", "body", "review"]}
            />
          )}
          <Corpus r={reg} k={["test"]} />
        </>
      )}
      {tab === 3 && (
        <List
          t="regulation_component_mapping"
          rows={maps}
          initial={{ regulation_id: id }}
          cols={["component_id", "level", "reason", "review"]}
          select={(r) => go("components", r.component_id)}
        />
      )}
      {tab === 4 && (
        <>
          <List
            t="impact_rules"
            rows={rules}
            initial={{ regulation_id: id }}
            cols={["name", "parameter", "outcome", "clause", "review"]}
          />
          <List
            t="regulation_clauses"
            rows={clauses.filter((x) => x.kind === "impact")}
            cols={["number", "name", "body"]}
          />
          <Corpus r={reg} k={["impact"]} />
        </>
      )}
      {tab === 5 && (
        <>
          <List
            t="regulation_clauses"
            rows={clauses.filter((x) => x.kind === "document")}
            cols={["number", "name", "body"]}
          />
          <List
            t="documents"
            rows={db.documents.filter((x) => x.regulation_id === id)}
            initial={{ regulation_id: id }}
          />
          <Corpus r={reg} k={["document"]} />
        </>
      )}
      {tab === 6 && (
        <List
          t="regulation_versions"
          rows={vers}
          initial={{ regulation_id: id }}
          cols={["name", "series", "date", "difference", "review"]}
        />
      )}
      {tab === 7 && (
        <List
          t="official_sources"
          rows={db.official_sources.filter((s) => sources.has(s.id))}
          cols={["name", "url", "checked"]}
        />
      )}
    </>
  );
}
function family(db, c) {
  const a = db.assemblies.find((a) => a.id === c.assembly_id),
    s = db.subsystems.find((s) => s.id === a?.subsystem_id);
  return { a, s, sys: db.systems.find((x) => x.id === s?.system_id) };
}
export function Parts() {
  const { db } = useApp(),
    [sys, S] = useState(""),
    [sub, U] = useState(""),
    [assembly, A] = useState("");
  const rows = db.components.filter((c) => {
    const f = family(db, c);
    return (
      (!sys || f.sys?.id === sys) &&
      (!sub || f.s?.id === sub) &&
      (!assembly || c.assembly_id === assembly)
    );
  });
  return (
    <>
      <div className="panel">
        <div className="bar">
          <Sel
            value={sys}
            set={(v) => {
              S(v);
              U("");
              A("");
            }}
            options={db.systems.map((s) => [s.id, s.name])}
            placeholder="همه سیستم‌ها"
          />
          <Sel
            value={sub}
            set={(v) => {
              U(v);
              A("");
            }}
            options={db.subsystems
              .filter((s) => !sys || s.system_id === sys)
              .map((s) => [s.id, s.name])}
            placeholder="همه زیرسیستم‌ها"
          />
          <Sel
            value={assembly}
            set={A}
            options={db.assemblies
              .filter((a) =>
                sub
                  ? a.subsystem_id === sub
                  : !sys ||
                    db.subsystems.some(
                      (x) => x.id === a.subsystem_id && x.system_id === sys,
                    ),
              )
              .map((s) => [s.id, s.name])}
            placeholder="همه مجموعه‌ها"
          />
          <Button icon={Download} onClick={() => go("import")}>
            ورود Excel
          </Button>
        </div>
        <div className="tabs">
          {["systems", "subsystems", "assemblies", "component_parameters"].map(
            (x, i) => (
              <button key={x} onClick={() => go(x)}>
                {["سیستم‌ها", "زیرسیستم‌ها", "مجموعه‌ها", "پارامترها"][i]}
              </button>
            ),
          )}
        </div>
      </div>
      <List
        t="components"
        rows={rows}
        cols={["name", "en", "code", "assembly_id", "sensitivity"]}
      />
    </>
  );
}
export function PartDetail({ id }) {
  const { db } = useApp(),
    c = db.components.find((x) => x.id === id);
  if (!c) return <Empty />;
  const f = family(db, c),
    m = db.regulation_component_mapping.filter((x) => x.component_id === id),
    regs = new Set(m.map((r) => r.regulation_id));
  return (
    <>
      <section className="panel">
        <div className="sectionhead">
          <h2>
            {[f.sys?.name, f.s?.name, f.a?.name, c.name]
              .filter(Boolean)
              .join(" / ")}
          </h2>
          <RecordActions t="components" r={c} />
        </div>
        <Details t="components" row={c} />
      </section>
      <List
        t="component_parameters"
        rows={db.component_parameters.filter((x) => x.component_id === id)}
        initial={{ component_id: id }}
        cols={["name", "en", "unit"]}
      />
      <List
        t="regulation_component_mapping"
        rows={m}
        initial={{ component_id: id }}
        cols={["regulation_id", "level", "reason", "review"]}
        select={(r) => go("regulations", r.regulation_id)}
      />
      <List
        t="impact_rules"
        rows={db.impact_rules.filter((x) => x.component_id === id)}
        initial={{ component_id: id }}
        cols={["name", "kind", "parameter", "outcome", "review"]}
      />
      <List
        t="tests"
        rows={db.tests.filter((x) => regs.has(x.regulation_id))}
        label="آزمون‌های مقررات مرتبط"
      />
      <List
        t="documents"
        rows={db.documents.filter((x) => x.component_id === id)}
        initial={{ component_id: id }}
      />
      <List
        t="dependencies"
        rows={db.dependencies.filter(
          (x) => x.component_id === id || x.dependent_id === id,
        )}
        initial={{ component_id: id }}
      />
    </>
  );
}
function Graph({ db, part, reg, maps }) {
  const edges = [],
    nodes = new Map();
  function node(k, col, label, t, id) {
    if (!nodes.has(k)) nodes.set(k, { k, col, label, t, id });
    return k;
  }
  const p = node("p", 0, part.name, "components", part.id);
  const sy = family(db, part).sys;
  if (sy) {
    node("s", 0, sy.name, "systems", sy.id);
    edges.push(["s", "p"]);
  }
  for (const m of maps.slice(0, 8)) {
    const r = db.regulations.find((r) => r.id === m.regulation_id);
    if (!r) continue;
    const k = node(r.id, 1, "UN R" + r.number, "regulations", r.id);
    edges.push([p, k]);
    const tests = db.tests.filter((t) => t.regulation_id === r.id);
    for (const t of tests.slice(0, 3)) {
      node(t.id, 2, t.name, "tests", t.id);
      edges.push([k, t.id]);
    }
    for (const c of db.certificates
      .filter(
        (c) =>
          db.regulation_versions.find((v) => v.id === c.version_id)
            ?.regulation_id === r.id,
      )
      .slice(0, 3)) {
      node(c.id, 3, c.name, "certificates", c.id);
      edges.push([k, c.id]);
    }
  }
  const groups = [[], [], [], []];
  for (const n of nodes.values()) groups[n.col].push(n);
  const h = Math.max(155, Math.max(...groups.map((a) => a.length)) * 57 + 32);
  groups.forEach((g, i) =>
    g.forEach((n, j) =>
      Object.assign(n, { x: 650 - i * 195, y: ((j + 1) * h) / (g.length + 1) }),
    ),
  );
  return (
    <div className="graph">
      <svg
        viewBox={"0 0 750 " + h}
        role="img"
        aria-label="شبکه سیستم، قطعه، مقرره، آزمون و گواهینامه"
      >
        {edges.map(([a, b], i) => (
          <line
            key={i}
            x1={nodes.get(a).x}
            x2={nodes.get(b).x}
            y1={nodes.get(a).y}
            y2={nodes.get(b).y}
            stroke="#97b8c9"
            strokeWidth="2"
          />
        ))}
        {[...nodes.values()].map((n) => (
          <a href={"#" + n.t + "/" + encodeURIComponent(n.id)} key={n.k}>
            <rect
              x={n.x - 76}
              y={n.y - 17}
              width="152"
              height="34"
              rx="8"
              fill={["#e6f4ef", "#e7eff8", "#fff2d8", "#f0e8f7"][n.col]}
              stroke="#cad9dd"
            />
            <text x={n.x} y={n.y + 5} textAnchor="middle">
              {n.label.length > 23 ? n.label.slice(0, 22) + "…" : n.label}
            </text>
            <title>{n.label}</title>
          </a>
        ))}
      </svg>
    </div>
  );
}
export function Matrix() {
  const { db, edit, role, notify } = useApp(),
    [sys, S] = useState(""),
    [vehicle, V] = useState(""),
    [reg, R] = useState(""),
    [level, L] = useState(""),
    [sense, H] = useState(""),
    [q, Q] = useState(""),
    [page, P] = useState(0),
    [col, K] = useState(0),
    [cell, Cell] = useState(null),
    [graph, G] = useState(false),
    [focus, F] = useState("");
  let regs = db.regulations
    .filter((r) => !reg || r.id === reg)
    .sort((a, b) => a.number.localeCompare(b.number, "en", { numeric: true }));
  const maps = db.regulation_component_mapping;
  function rowMaps(pid, rid) {
    return maps.filter(
      (m) => m.component_id === pid && (!rid || m.regulation_id === rid),
    );
  }
  let parts = db.components.filter(
    (c) =>
      (!sys || family(db, c).sys?.id === sys) &&
      (!sense || c.sensitivity === sense) &&
      (!vehicle ||
        db.vehicle_bom.some(
          (b) => b.vehicle_id === vehicle && b.component_id === c.id,
        )) &&
      normalize(c.name + " " + c.en).includes(normalize(q)) &&
      (!level ||
        (level === "unknown"
          ? regs.some(
              (r) =>
                !rowMaps(c.id, r.id).length ||
                rowMaps(c.id, r.id).some((m) => m.level === "unknown"),
            )
          : rowMaps(c.id, reg).some((m) => m.level === level))),
  );
  function exportMatrix() {
    return parts.map((c) =>
      Object.fromEntries([
        ["قطعه", c.name],
        ...regs.map((r) => [
          "UN R" + r.number,
          rowMaps(c.id, r.id)
            .map(
              (m) =>
                relationNames[m.level] + " · " + (words[m.review] || m.review),
            )
            .join(" / ") || relationNames.unknown,
        ]),
      ]),
    );
  }
  const pg = Math.min(page, Math.max(0, Math.ceil(parts.length / 12) - 1)),
    pc = Math.min(col, Math.max(0, Math.ceil(regs.length / 7) - 1)),
    part =
      parts.find((c) => c.id === focus) ||
      parts.find((c) => rowMaps(c.id, reg).length) ||
      parts[0];
  return (
    <section className="panel">
      <div className="tabs">
        <button className={!graph ? "on" : ""} onClick={() => G(false)}>
          ماتریس
        </button>
        <button className={graph ? "on" : ""} onClick={() => G(true)}>
          گراف شبکه‌ای
        </button>
        <Button
          icon={Download}
          onClick={() =>
            excel(exportMatrix(), "BAMCO-Matrix").catch((e) =>
              notify(e.message),
            )
          }
        >
          Excel
        </Button>
        <Button
          icon={Printer}
          onClick={() => {
            try {
              const data = parts
                .flatMap((c) =>
                  regs.map((r) => {
                    const m = rowMaps(c.id, r.id);
                    return {
                      قطعه: c.name,
                      مقرره: "UN R" + r.number,
                      ارتباط:
                        m.map((x) => relationNames[x.level]).join(" / ") ||
                        relationNames.unknown,
                    };
                  }),
                )
                .filter(
                  (r) =>
                    r["ارتباط"] !== relationNames.unknown ||
                    level === "unknown" ||
                    reg,
                );
              printRows("گزارش ارتباطات قطعه و مقرره", data);
            } catch (e) {
              notify(e.message);
            }
          }}
        >
          PDF
        </Button>
      </div>
      <div className="bar">
        <SearchBox value={q} onChange={Q} hint="جست‌وجوی قطعه" />
        <Sel
          value={vehicle}
          set={V}
          options={db.vehicles.map((x) => [x.id, x.name])}
          placeholder="همه خودروها"
        />
        <Sel
          value={sys}
          set={S}
          options={db.systems.map((x) => [x.id, x.name])}
          placeholder="همه سیستم‌ها"
        />
        <Sel
          value={reg}
          set={R}
          options={db.regulations.map((r) => [r.id, "UN R" + r.number])}
          placeholder="همه مقررات"
        />
        <Sel
          value={level}
          set={L}
          options={Object.entries(relationNames)}
          placeholder="هر سطح ارتباط"
        />
        <Sel
          value={sense}
          set={H}
          options={[
            ...new Set(db.components.map((x) => x.sensitivity).filter(Boolean)),
          ]}
          placeholder="هر حساسیت"
        />
      </div>
      {graph ? (
        part ? (
          <>
            <Sel
              value={part.id}
              set={F}
              options={parts.map((c) => [c.id, c.name])}
              aria="قطعه مرکزی"
            />
            <Graph db={db} part={part} maps={rowMaps(part.id, reg)} reg={reg} />
            <small>
              برای هر قطعه تا هشت مقرره و سه آزمون و گواهینامه مرتبط نمایش داده
              می‌شود.
            </small>
          </>
        ) : (
          <Empty />
        )
      ) : (
        <>
          <div className="scroll matrix">
            <table>
              <thead>
                <tr>
                  <th>قطعه / مقرره</th>
                  {regs.slice(pc * 7, pc * 7 + 7).map((r) => (
                    <th key={r.id}>
                      <bdi>R{r.number}</bdi>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parts.slice(pg * 12, pg * 12 + 12).map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    {regs.slice(pc * 7, pc * 7 + 7).map((r) => {
                      const ms = rowMaps(c.id, r.id),
                        levels = [...new Set(ms.map((m) => m.level))],
                        l = levels.length === 1 ? levels[0] : "unknown";
                      return (
                        <td key={r.id}>
                          <button
                            className={"cell l" + l}
                            aria-label={
                              c.name +
                              " · R" +
                              r.number +
                              " · " +
                              relationNames[l]
                            }
                            onClick={() => Cell({ c, r, ms })}
                          >
                            {!ms.length
                              ? "؟"
                              : levels
                                  .map((x) => (x === "unknown" ? "؟" : N(x)))
                                  .join("/")}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="split">
            <div>
              صفحه قطعات
              <Pager page={pg} set={P} total={parts.length} size={12} />
            </div>
            <div>
              صفحه مقررات
              <Pager page={pc} set={K} total={regs.length} size={7} />
            </div>
          </div>
          <p className="badgetext">
            ۰ عدم ارتباط تأییدشده · ۱ غیرمستقیم · ۲ مشروط · ۳ مستقیم · ؟
            بررسی‌نشده
          </p>
        </>
      )}
      {cell && (
        <Frame
          title={cell.c.name + " · UN R" + cell.r.number}
          onClose={() => Cell(null)}
        >
          {!cell.ms.length && <Empty>این ارتباط هنوز بررسی نشده است.</Empty>}
          {cell.ms.map((m) => (
            <div key={m.id}>
              <Details t="regulation_component_mapping" row={m} />
              {canEdit(role, "regulation_component_mapping") && (
                <Button
                  onClick={() => {
                    Cell(null);
                    edit("regulation_component_mapping", m);
                  }}
                >
                  ویرایش ارتباط
                </Button>
              )}
            </div>
          ))}
          {canEdit(role, "regulation_component_mapping") && (
            <Button
              onClick={() => {
                edit("regulation_component_mapping", {
                  component_id: cell.c.id,
                  regulation_id: cell.r.id,
                });
                Cell(null);
              }}
            >
              ثبت ارتباط برای نسخه
            </Button>
          )}
        </Frame>
      )}
    </section>
  );
}
