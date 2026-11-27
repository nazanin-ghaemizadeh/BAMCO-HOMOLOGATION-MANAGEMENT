"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Boxes,
  GitBranch,
  Grid3X3,
  CarFront,
  FlaskConical,
  Files,
  Landmark,
  History,
  ChartNoAxesCombined,
  House,
  ChevronLeft,
  Search,
  Menu,
  CalendarDays,
  Network,
  ArrowLeft,
  FilePlus2,
  Database,
  ShieldCheck,
  ListChecks,
  Layers3,
  Settings,
  LibraryBig,
  Workflow,
  Plus,
  RefreshCw,
  Sparkles,
  ArrowUpLeft,
  Download,
} from "lucide-react";
import model from "../domain/model.json";
import {
  roleNames,
  canChange,
  canEdit,
  idLabel,
  normalize,
} from "../domain/access.js";
import {
  C,
  useApp,
  go,
  N,
  Frame,
  Form,
  Button,
  Empty,
  SearchBox,
  List,
  Details,
  RecordActions,
  Attach,
} from "./ui";
import { Regulations, RegDetail, Parts, PartDetail, Matrix } from "./knowledge";
import {
  Changes,
  ChangeDetail,
  VehicleList,
  VehicleDetail,
  ManageTests,
  Dashboard,
  Assistant,
  Admin,
  ImportPanel,
  National,
  FileDetail,
} from "./operations";
const mods = [
  [
    "regulations",
    "بانک جامع استانداردهای ECE",
    "UN Regulations",
    "مقررات، نسخه‌ها، بندهای فنی و دامنه کاربرد",
    "مقرره",
    BookOpen,
    "#285e91",
    "#e8f1fb",
  ],
  [
    "components",
    "بانک قطعات و سیستم‌ها",
    "Components & Systems",
    "ساختار قطعات، مجموعه‌ها و پارامترهای فنی",
    "قطعه و مشخصه",
    Boxes,
    "#087c78",
    "#e6f4f0",
  ],
  [
    "engineering_changes",
    "تحلیل اثر تغییرات قطعات",
    "Impact Assessment",
    "ثبت تغییر مهندسی و بررسی اثر آن بر تأیید نوع",
    "درخواست تغییر",
    GitBranch,
    "#9a641b",
    "#fbf1dd",
  ],
  [
    "matrix",
    "ماتریس قطعات و استانداردها",
    "Regulation Matrix",
    "سطح ارتباط، شواهد و شبکه وابستگی قطعات",
    "ارتباط",
    Grid3X3,
    "#67509b",
    "#efeaf8",
  ],
  [
    "vehicles",
    "بانک خودروها و تیپ‌ها",
    "Vehicle Registry",
    "پرونده خودرو، تیپ، ساختار محصول و تأییدیه‌ها",
    "خودرو",
    CarFront,
    "#2d698c",
    "#e8f3f9",
  ],
  [
    "test_plans",
    "مدیریت آزمون‌های همولوگیشن",
    "Test Management",
    "برنامه آزمون، نمونه، شاهد و نتیجه آزمایشگاه",
    "برنامه آزمون",
    FlaskConical,
    "#217b69",
    "#e5f5ef",
  ],
  [
    "documents",
    "مدیریت مدارک و گواهینامه‌ها",
    "Documents & Certificates",
    "پرونده‌های فنی، گواهینامه‌ها و پیشینه نسخه‌ها",
    "مدرک و گواهینامه",
    Files,
    "#906139",
    "#f8eee3",
  ],
  [
    "national_standards",
    "الزامات استاندارد ایران",
    "INSO Requirements",
    "استانداردهای ملی و جدول تطبیق با مقررات سازمان ملل",
    "استاندارد ملی",
    Landmark,
    "#397b75",
    "#e6f3f0",
  ],
  [
    "regulation_versions",
    "بانک تغییرات استانداردها",
    "Amendment History",
    "سری اصلاحات، مکمل‌ها و تاریخ‌های اجرایی",
    "نسخه و اصلاحیه",
    History,
    "#4c6b98",
    "#eaf0f8",
  ],
  [
    "dashboard",
    "داشبورد مدیریتی",
    "Management Dashboard",
    "شاخص‌های تأیید نوع، هزینه و پیشرفت آزمون‌ها",
    "پرونده خودرو",
    ChartNoAxesCombined,
    "#536699",
    "#eaeef9",
  ],
];
const empty = Object.fromEntries(Object.keys(model.tables).map((k) => [k, []]));
const extra = {
  home: "میز کار همولوگیشن",
  assistant: "دستیار همولوگیشن",
  admin: "مدیریت سامانه",
  import: "ورود گروهی قطعات و BOM",
};
const mod = (key) => mods.find((m) => m[0] === key);
function count(db, key) {
  return key === "dashboard"
    ? db.vehicles.length
    : key === "matrix"
      ? db.regulation_component_mapping.length
      : key === "documents"
        ? db.documents.length + db.certificates.length
        : db[key]?.length || 0;
}
function Home() {
  const { db, status } = useApp(),
    cards = [
      ["regulations", "مقررات ثبت‌شده", BookOpen],
      ["components", "قطعات و مشخصه‌ها", Boxes],
      ["test_plans", "برنامه‌های آزمون", FlaskConical],
      ["certificates", "گواهینامه‌ها", ShieldCheck],
    ];
  return (
    <>
      <div className="homekpis">
        {cards.map(([key, label, I], i) => (
          <button
            key={key}
            className="kpi"
            onClick={() => go(key)}
            style={{
              "--accent": ["#2463a5", "#15796d", "#8a601e", "#775995"][i],
              "--soft": ["#e8f1fb", "#e4f3ed", "#faf0d9", "#f0eaf8"][i],
            }}
          >
            <div>
              <small>{label}</small>
              <b>{status === "loading" ? "…" : N(db[key].length)}</b>
            </div>
            <span className="tile">
              <I size={23} />
            </span>
          </button>
        ))}
      </div>
      <button className="feature" onClick={() => go("engineering_changes")}>
        <div>
          <span className="en">HOMOLOGATION IMPACT ASSESSMENT</span>
          <h2>تحلیل اثر تغییرات مهندسی</h2>
          <p>
            از تغییر شماره فنی یا مشخصات قطعه تا بررسی آزمون‌ها، مدارک و
            گواهینامه‌های تحت تأثیر.
          </p>
          <span className="actionlink">
            ورود به تحلیل تغییرات <ArrowLeft size={16} />
          </span>
        </div>
        <div className="diagram" aria-hidden="true">
          <span>
            <Boxes />
          </span>
          <i />
          <span>
            <Network size={32} />
          </span>
          <i />
          <span>
            <ShieldCheck />
          </span>
        </div>
      </button>
      <div className="sectionhead">
        <h2>بخش‌های سامانه</h2>
        <small>۱۰ ماژول تخصصی</small>
      </div>
      <div className="modulegrid">
        {mods.map(([k, fa, en, desc, unit, I, color, soft]) => (
          <button
            key={k}
            className="card"
            onClick={() => go(k)}
            style={{ "--accent": color, "--soft": soft }}
          >
            <div className="top">
              <span className="tile">
                <I size={24} />
              </span>
              <div>
                <h3>{fa}</h3>
                <span className="en">{en}</span>
              </div>
            </div>
            <p>{desc}</p>
            <div className="base">
              <span>
                {status === "loading" ? "…" : N(count(db, k))} {unit}
              </span>
              <ArrowUpLeft size={16} />
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
function SearchDialog({ close }) {
  const { db } = useApp(),
    [q, Q] = useState("");
  const hits = [
    "regulations",
    "components",
    "tests",
    "documents",
    "vehicles",
    "impact_rules",
    "national_standards",
  ].flatMap((t) =>
    db[t]
      .filter(
        (r) =>
          q &&
          normalize(
            [r.name, r.en, r.number, "R" + (r.number || ""), r.code].join(" "),
          ).includes(normalize(q)),
      )
      .slice(0, 5)
      .map((r) => [t, r]),
  );
  return (
    <Frame title="جست‌وجوی سراسری" onClose={close}>
      <SearchBox
        value={q}
        onChange={Q}
        hint="شماره مقرره، قطعه، خودرو یا عنوان آزمون"
      />
      {hits.map(([t, r]) => (
        <p key={t + r.id}>
          <button
            className="linkbtn"
            onClick={() => {
              close();
              go(t, r.id);
            }}
          >
            {idLabel(t, r)} · {model.tables[t].title}
          </button>
        </p>
      ))}
      {q && !hits.length && <Empty>نتیجه‌ای یافت نشد.</Empty>}
    </Frame>
  );
}
function Generic({ t, id }) {
  const { db } = useApp();
  const r = db[t]?.find((x) => x.id === id);
  if (id && !r) return <Empty>رکورد در دسترس نیست.</Empty>;
  if (!id) return <List t={t} />;
  return (
    <>
      <section className="panel">
        <div className="sectionhead">
          <h2>{idLabel(t, r)}</h2>
          <RecordActions t={t} r={r} />
        </div>
        <Details t={t} row={r} />
        {t === "impact_rules" && (
          <List
            t="rule_tests"
            initial={{ rule_id: id }}
            rows={db.rule_tests.filter((x) => x.rule_id === id)}
          />
        )}
        {t === "official_sources" && r.pdf && (
          <details>
            <summary>مشاهده و دریافت PDF منبع</summary>
            <p>
              <a href={r.pdf} target="_blank" rel="noreferrer">
                باز کردن فایل در مرورگر و دانلود ↗
              </a>
            </p>
            <iframe
              loading="lazy"
              title="سند مرجع"
              src={r.pdf}
              referrerPolicy="no-referrer"
              sandbox="allow-same-origin"
              style={{ width: "100%", height: "65vh", border: 0 }}
            />
          </details>
        )}
      </section>
      {Object.entries(model.tables)
        .filter(
          ([k]) =>
            ![
              "audit_logs",
              ...(t === "impact_rules" ? ["rule_tests"] : []),
            ].includes(k),
        )
        .flatMap(([k, tb]) =>
          Object.entries(tb.fields)
            .filter(([, f]) => f.ref === t)
            .map(([fk]) => {
              const rows = (db[k] || []).filter((x) => x[fk] === id);
              return rows.length ? (
                <List key={k + fk} t={k} rows={rows} initial={{ [fk]: id }} />
              ) : null;
            }),
        )}
    </>
  );
}
function PageView({ route, id }) {
  switch (route) {
    case "home":
      return <Home />;
    case "regulations":
      return id ? <RegDetail id={id} /> : <Regulations />;
    case "components":
      return id ? <PartDetail id={id} /> : <Parts />;
    case "matrix":
      return <Matrix />;
    case "engineering_changes":
      return id && id !== "new" ? (
        <ChangeDetail id={id} />
      ) : (
        <Changes create={id === "new"} />
      );
    case "vehicles":
      return id ? <VehicleDetail id={id} /> : <VehicleList />;
    case "test_plans":
      return <ManageTests id={id} />;
    case "documents":
      return <FileDetail id={id} />;
    case "national_standards":
      return id ? <Generic t={route} id={id} /> : <National />;
    case "dashboard":
      return <Dashboard />;
    case "assistant":
      return <Assistant />;
    case "admin":
      return <Admin />;
    case "import":
      return <ImportPanel />;
    default:
      return model.tables[route] ? (
        <Generic t={route} id={id} />
      ) : (
        <Empty>این صفحه پیدا نشد.</Empty>
      );
  }
}
export default function App() {
  const [path, setPath] = useState(["home", ""]),
    [db, DB] = useState(empty),
    [user, U] = useState(null),
    [status, ST] = useState("loading"),
    [msg, MSG] = useState(""),
    [form, FORM] = useState(null),
    [modal, M] = useState(""),
    [date, DT] = useState("");
  const timer = useRef(null),
    fetchN = useRef(0);
  const [route, id] = path,
    role = user?.role_id || "viewer";
  function notify(s) {
    MSG(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => MSG(""), 5200);
  }
  async function refresh() {
    const req = ++fetchN.current;
    try {
      let ready;
      for (let i = 0; i < 100; i++) {
        const r = await fetch("/api/workspace", { cache: "no-store" });
        if (!r.ok) {
          const err = Error("database");
          err.status = r.status;
          throw err;
        }
        ready = await r.json();
        if (ready.ready) break;
      }
      if (!ready?.ready) throw Error();
      if (req !== fetchN.current) return;
      DB({ ...empty, ...ready.data });
      U(ready.user);
      ST("live");
    } catch (e) {
      if (req !== fetchN.current) return;
      const r = await fetch("/assets/reference.json");
      if (r.ok) DB({ ...empty, ...(await r.json()) });
      U(null);
      ST(e.status === 401 ? "signin" : "offline");
    }
  }
  useEffect(() => {
    function navigate() {
      let [r = "home", i = ""] = location.hash.slice(1).split("/");
      try {
        setPath([r || "home", decodeURIComponent(i)]);
      } catch {
        setPath(["home", ""]);
      }
      M("");
      FORM(null);
      window.scrollTo(0, 0);
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    refresh();
    DT(
      new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "long",
        timeZone: "Asia/Tehran",
      }).format(new Date()),
    );
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  function edit(t, v, done) {
    if (!canEdit(role, t)) {
      notify("برای ثبت اطلاعات، دسترسی ویرایش لازم است.");
      return;
    }
    FORM({ t, v, done });
  }
  const navs = [
    ["home", "میز کار", House],
    ["regulations", "بانک مقررات", BookOpen],
    ["engineering_changes", "تحلیل تغییرات", GitBranch],
    ["test_plans", "آزمون‌ها", FlaskConical],
    ["dashboard", "داشبورد", ChartNoAxesCombined],
  ];
  const title =
    extra[route] || mod(route)?.[1] || model.tables[route]?.title || "سامانه";
  const described =
    route === "home"
      ? "مدیریت دانش مقررات، آزمون‌ها و پرونده‌های تأیید نوع خودرو"
      : mod(route)?.[3];
  const current = id && db[route]?.find((r) => r.id === id);
  return (
    <C.Provider value={{ db, role, user, refresh, notify, edit, status }}>
      <header className="mast">
        <div className="wrap">
          <div className="brand">
            <img src="/assets/bac-logo-white.png" alt="خودروسازان بم" />
            <div className="brandtext">
              <strong>سامانه مدیریت همولوگیشن</strong>
              <span className="latin">BAMCO HOMOLOGATION MANAGEMENT</span>
            </div>
          </div>
          <div className="tools">
            <span className="datehead">
              <CalendarDays size={17} />
              {date}
            </span>
            <button
              className="tool"
              aria-label="جست‌وجوی سراسری"
              onClick={() => M("search")}
            >
              <Search size={17} />
            </button>
            <button className="tool" onClick={() => go("assistant")}>
              <Sparkles size={17} />
              <span>دستیار همولوگیشن</span>
            </button>
          </div>
        </div>
      </header>
      <nav className="nav">
        <div className="wrap">
          {navs.map(([k, l, I]) => (
            <button
              key={k}
              className={route === k ? "on" : ""}
              onClick={() => go(k)}
            >
              <I size={17} />
              {l}
            </button>
          ))}
          <button className="endnav" onClick={() => M("menu")}>
            <Menu size={18} /> همه بخش‌ها
          </button>
        </div>
      </nav>
      <main className="wrap">
        <div className="crumb">
          <House size={14} />
          <button onClick={() => go("home")}>خانه</button>
          <ChevronLeft size={13} />
          {id ? (
            <>
              <button onClick={() => go(route)}>{title}</button>
              <ChevronLeft size={13} />
              {id === "new" ? "ثبت درخواست" : "پرونده"}
            </>
          ) : route === "home" ? (
            "میز کار"
          ) : (
            title
          )}
        </div>
        <div className="head">
          <div>
            <h1>
              {current
                ? (route === "regulations"
                    ? "UN R" + current.number + " · "
                    : "") +
                  idLabel(route === "regulations" ? "" : route, current)
                : title}
            </h1>
            {described && !id && <p>{described}</p>}
          </div>
          <div className="actions">
            {route === "home" && (
              <>
                <Button icon={Search} onClick={() => M("search")}>
                  جست‌وجو در سامانه
                </Button>
                <Button
                  primary
                  icon={FilePlus2}
                  onClick={() => go("engineering_changes", "new")}
                >
                  ثبت تغییر مهندسی
                </Button>
              </>
            )}
          </div>
        </div>
        {status === "loading" && (
          <div role="status" className="notice info">
            در حال خواندن بانک همولوگیشن…
          </div>
        )}
        {status === "signin" && (
          <div className="notice">
            نمای مطالعه منابع. برای ثبت و ویرایش پرونده‌ها{" "}
            <a target="_top" href="/signin-with-chatgpt?return_to=/">
              وارد حساب خود شوید
            </a>
            .
          </div>
        )}
        {status === "offline" && (
          <div className="notice">
            اتصال به پایگاه داده برقرار نشد. مجموعه منابع منتشرشده برای مطالعه
            در دسترس است.{" "}
            <button className="linkbtn" onClick={refresh}>
              تلاش دوباره
            </button>
          </div>
        )}
        <PageView key={route + "/" + id} route={route} id={id} />
      </main>
      <footer className="foot">
        <div className="wrap">
          <span>خودروسازان بم · مهندسی محصول و همولوگیشن</span>
          <span>{user ? roleNames[role] : "بانک دانش همولوگیشن"}</span>
        </div>
      </footer>
      {form && (
        <Form
          t={form.t}
          initial={form.v}
          done={form.done}
          close={() => FORM(null)}
        />
      )}
      {modal === "search" && <SearchDialog close={() => M("")} />}
      {modal === "menu" && (
        <Frame title="دسترسی به بخش‌ها" onClose={() => M("")}>
          <div className="grid3">
            {[
              ...mods.map((m) => [m[0], m[1]]),
              ["impact_rules", "قواعد تحلیل"],
              ["assistant", "دستیار همولوگیشن"],
              ["import", "ورود گروهی Excel"],
              ["admin", "مدیریت سامانه"],
            ].map(([k, v]) => (
              <button
                className="btn"
                key={k}
                onClick={() => {
                  M("");
                  go(k);
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </Frame>
      )}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </C.Provider>
  );
}
