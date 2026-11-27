"use client";
import { printRows } from "./report";
import React, { useContext, useState, useEffect, useRef } from "react";
import {
  Search,
  Plus,
  ChevronRight,
  ChevronLeft,
  Download,
  Printer,
  X,
  Save,
  ArrowUpLeft,
  FileText,
  Filter,
} from "lucide-react";
import model from "../domain/model.json";
import {
  canEdit,
  canApprove,
  words,
  normalize,
  idLabel,
  relationNames,
} from "../domain/access.js";
export const C = React.createContext(null),
  useApp = () => useContext(C),
  F = (v) => (typeof v === "number" ? v.toLocaleString("fa-IR") : v),
  N = (x) => Number(x || 0).toLocaleString("fa-IR");
export const go = (key, id = "") => {
  location.hash = key + (id ? "/" + encodeURIComponent(id) : "");
};
export const Badge = ({ v }) => (
  <span className={"pill " + (v || "")}>{words[v] || v || "ثبت نشده"}</span>
);
export function Button({
  children,
  onClick,
  icon: Icon = Plus,
  primary = false,
  ...props
}) {
  return (
    <button
      type="button"
      className={"btn" + (primary ? " primary" : "")}
      onClick={onClick}
      {...props}
    >
      <Icon size={17} />
      {children}
    </button>
  );
}
export function Empty({ children }) {
  return <div className="empty">{children || "هنوز رکوردی ثبت نشده است."}</div>;
}
export const SearchBox = ({ value, onChange, hint = "جست‌وجو…" }) => (
  <label className="searchbox">
    <Search size={18} />
    <input
      type="search"
      aria-label={hint}
      placeholder={hint}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </label>
);
export function Sel({
  value,
  set,
  options,
  placeholder,
  required = false,
  aria,
}) {
  return (
    <select
      aria-label={aria || placeholder}
      required={required}
      value={value || ""}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">{placeholder || "انتخاب کنید"}</option>
      {options.map((x) => {
        const [k, v] = Array.isArray(x) ? x : [x, x];
        return (
          <option key={k} value={k}>
            {v}
          </option>
        );
      })}
    </select>
  );
}
export function Pager({ page, set, total, size = 18 }) {
  const max = Math.max(1, Math.ceil(total / size));
  if (max <= 1) return null;
  return (
    <div className="pagination">
      <Button
        icon={ChevronRight}
        disabled={page <= 0}
        onClick={() => set(page - 1)}
      >
        قبلی
      </Button>
      <span>
        {N(page + 1)} از {N(max)}
      </span>
      <Button
        icon={ChevronLeft}
        disabled={page >= max - 1}
        onClick={() => set(page + 1)}
      >
        بعدی
      </Button>
    </div>
  );
}
export async function api(body) {
  const r = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const x = await r.json();
  if (!r.ok) throw Error(x.error || "ارتباط برقرار نشد.");
  return x;
}
export async function script(url, name) {
  if (window[name]) return window[name];
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = url;
    s.onload = res;
    s.onerror = () => rej(Error("بارگذاری ابزار فایل انجام نشد."));
    document.head.appendChild(s);
  });
  return window[name];
}
export async function excel(rows, name) {
  const x = await script("/assets/xlsx.min.js", "XLSX"),
    wb = x.utils.book_new(),
    sh = x.utils.json_to_sheet(rows);
  sh["!cols"] = Object.keys(rows[0] || {}).map(() => ({ wch: 24 }));
  x.utils.book_append_sheet(wb, sh, "BAMCO");
  wb.Workbook = { Views: [{ RTL: true }] };
  x.writeFile(wb, name + ".xlsx");
}
export function download(data, filename) {
  const url = URL.createObjectURL(data),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Frame({ title, children, onClose }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current,
      previous = document.activeElement;
    el?.focus();
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && el) {
        const nodes = [
          ...el.querySelectorAll(
            "button:not(:disabled),input,select,textarea,a[href]",
          ),
        ];
        if (!nodes.length) return;
        if (e.shiftKey && document.activeElement === nodes[0]) {
          e.preventDefault();
          nodes.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
          e.preventDefault();
          nodes[0].focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <div className="dialogouter">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dialog"
      >
        <header className="between">
          <h2>{title}</h2>
          <button
            type="button"
            className="iconbtn"
            aria-label="بستن"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
export function Field({ t, k, form, set, options, children }) {
  const { db, role } = useApp();
  const f = model.tables[t].fields[k],
    id = "field-" + t + "-" + k;
  let choices =
    options ??
    (f.ref
      ? (db[f.ref] || []).map((r) => [r.id, idLabel(f.ref, r)])
      : model.opts[f.kind]?.map((x) => [
          x,
          f.kind === "level" ? relationNames[x] : words[x] || x,
        ]));
  if ((f.kind === "review" || f.kind === "decision") && !canApprove(role))
    choices = [["pending", words.pending]];
  const val = form[k] ?? "";
  const common = {
    id,
    value: val,
    required: !!f.req,
    onChange: (e) => set(k, e.target.value),
  };
  return (
    <div className={"field " + (f.kind === "long" ? "wide" : "")}>
      <label htmlFor={id}>
        {f.l}
        {f.req ? " *" : ""}
      </label>
      {children ||
        (choices ? (
          <select {...common}>
            <option value="">انتخاب کنید</option>
            {choices.map((x) => (
              <option value={x[0]} key={x[0]}>
                {x[1]}
              </option>
            ))}
          </select>
        ) : f.kind === "long" ? (
          <textarea {...common} />
        ) : (
          <input
            {...common}
            type={
              { date: "date", num: "number", int: "number", url: "url" }[
                f.kind
              ] || "text"
            }
            min={["int", "num"].includes(f.kind) ? 0 : undefined}
            step={f.kind === "num" ? "any" : undefined}
            dir={["date", "url"].includes(f.kind) ? "ltr" : "auto"}
          />
        ))}
    </div>
  );
}
export function Form({ t, initial = {}, done, close }) {
  const { db, refresh, notify } = useApp();
  const [v, setV] = useState({ ...initial }),
    [busy, wait] = useState(false),
    [err, error] = useState("");
  const set = (k, x) =>
    setV((p) => ({
      ...p,
      [k]: x,
      ...(k === "regulation_id" ? { version_id: "", test_id: "" } : {}),
    }));
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    error("");
    try {
      const res = await api({ op: "save", table: t, record: v });
      await refresh();
      notify("اطلاعات ذخیره شد.");
      close();
      done?.(res.id);
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Frame
      onClose={close}
      title={(v.id ? "ویرایش " : "ثبت ") + model.tables[t].title}
    >
      <form onSubmit={submit}>
        <div className="formgrid">
          {Object.entries(model.tables[t].fields).map(([k, f]) => {
            let options;
            if (t === "rule_tests" && k === "test_id" && v.rule_id) {
              const rule = db.impact_rules.find((x) => x.id === v.rule_id);
              options = db.tests
                .filter((x) => x.version_id === rule?.version_id)
                .map((x) => [x.id, x.name]);
            }
            if (f.ref === "regulation_versions" && v.regulation_id)
              options = db.regulation_versions
                .filter((r) => r.regulation_id === v.regulation_id)
                .map((r) => [r.id, r.name]);
            if (f.ref === "tests" && v.regulation_id)
              options = db.tests
                .filter((r) => r.regulation_id === v.regulation_id)
                .map((r) => [r.id, r.name]);
            if (k === "file_id")
              options = db.attachments
                .filter((a) => a.document_id === v.document_id)
                .map((r) => [r.id, r.name]);
            return (
              <Field key={k} t={t} k={k} form={v} set={set} options={options} />
            );
          })}
        </div>
        {err && (
          <div role="alert" className="error">
            {err}
          </div>
        )}
        <div className="actions">
          <button disabled={busy} className="btn primary">
            <Save size={17} />
            {busy ? "در حال ذخیره…" : "ذخیره"}
          </button>
          <Button icon={X} onClick={close}>
            انصراف
          </Button>
        </div>
      </form>
    </Frame>
  );
}
export function Details({ t, row, keys }) {
  const { db } = useApp();
  return (
    <div className="details">
      {(keys || Object.keys(model.tables[t].fields)).map((k) => {
        const f = model.tables[t].fields[k];
        if (!f) return null;
        const v = row?.[k],
          ref = f.ref && (db[f.ref] || []).find((x) => x.id === v);
        return (
          <div key={k} className="detail">
            <small>{f.l}</small>
            <div>
              {!v && v !== 0 ? (
                "ثبت نشده"
              ) : f.ref ? (
                <button className="linkbtn" onClick={() => go(f.ref, v)}>
                  {ref ? idLabel(f.ref, ref) : v}
                </button>
              ) : f.kind === "url" ? (
                <a href={v} target="_blank" rel="noreferrer">
                  مشاهده منبع ↗
                </a>
              ) : f.kind === "review" || f.kind === "risk" ? (
                <Badge v={v} />
              ) : f.kind === "level" ? (
                relationNames[v]
              ) : (
                F(words[v] || v)
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
export function RecordActions({ t, r, initial, done }) {
  const { edit, role } = useApp();
  if (
    !canEdit(role, t) ||
    (r &&
      (t === "test_results" || (r.review === "approved" && !canApprove(role))))
  )
    return null;
  return (
    <Button
      icon={r ? FileText : Plus}
      onClick={() => edit(t, r || initial || {}, done)}
    >
      {r ? "ویرایش رکورد" : "افزودن رکورد"}
    </Button>
  );
}
export function Table({ t, rows, cols, select, caption }) {
  const { db } = useApp();
  cols = cols || Object.keys(model.tables[t].fields).slice(0, 5);
  return !rows.length ? (
    <Empty>{caption}</Empty>
  ) : (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((k) => (
              <th key={k}>{model.tables[t].fields[k]?.l}</th>
            ))}
            <th>جزئیات</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {cols.map((k) => {
                const f = model.tables[t].fields[k],
                  v = r[k];
                return (
                  <td key={k}>
                    {f?.ref ? (
                      idLabel(
                        f.ref,
                        (db[f.ref] || []).find((x) => x.id === v),
                      ) || "—"
                    ) : f?.kind === "review" || f?.kind === "risk" ? (
                      <Badge v={v} />
                    ) : f?.kind === "level" ? (
                      relationNames[v]
                    ) : (
                      String(words[v] || v || "—").slice(0, 160)
                    )}
                  </td>
                );
              })}
              <td>
                <button
                  className="linkbtn"
                  onClick={() => (select ? select(r) : go(t, r.id))}
                >
                  مشاهده <ArrowUpLeft size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function List({
  t,
  rows,
  cols,
  initial = {},
  label,
  select,
  extra,
  hideAdd = false,
}) {
  const { db, notify } = useApp();
  const [q, Q] = useState(""),
    [sort, S] = useState(""),
    [p, P] = useState(0);
  rows = rows || db[t] || [];
  const matches = !q.trim()
    ? [...rows]
    : rows.filter((r) =>
        normalize(
          Object.entries(r)
            .map(([k, v]) => {
              const f = model.tables[t].fields[k];
              return f?.ref
                ? idLabel(
                    f.ref,
                    (db[f.ref] || []).find((x) => x.id === v),
                  )
                : v;
            })
            .join(" "),
        ).includes(normalize(q)),
      );
  if (sort)
    matches.sort(
      (a, b) =>
        String(idLabel(t, a)).localeCompare(idLabel(t, b), "fa", {
          numeric: true,
        }) * (sort === "asc" ? 1 : -1),
    );
  const size = 15,
    pg = Math.min(p, Math.max(0, Math.ceil(matches.length / size) - 1));
  function exportData(keys) {
    return matches.map((row) =>
      Object.fromEntries(
        keys.map((k) => {
          const f = model.tables[t].fields[k];
          return [
            f.l,
            f.ref
              ? idLabel(
                  f.ref,
                  (db[f.ref] || []).find((x) => x.id === row[k]),
                )
              : (words[row[k]] ?? row[k] ?? ""),
          ];
        }),
      ),
    );
  }
  async function exp() {
    try {
      await excel(exportData(Object.keys(model.tables[t].fields)), t);
    } catch (e) {
      notify(e.message);
    }
  }
  function pdf() {
    try {
      printRows(
        label || model.tables[t].title,
        exportData(cols || Object.keys(model.tables[t].fields).slice(0, 6)),
      );
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <section className="panel">
      <div className="sectionhead">
        <h2>
          {label || model.tables[t].title} <small>({N(matches.length)})</small>
        </h2>
        <div className="actions">
          {extra}
          {!hideAdd && <RecordActions t={t} initial={initial} />}
        </div>
      </div>
      <div className="bar">
        <SearchBox
          value={q}
          onChange={(x) => {
            Q(x);
            P(0);
          }}
        />
        <Sel
          value={sort}
          set={S}
          options={[
            ["asc", "صعودی"],
            ["desc", "نزولی"],
          ]}
          placeholder="ترتیب ثبت"
        />
        <Button icon={Download} onClick={exp}>
          Excel
        </Button>
        <Button icon={Printer} onClick={pdf}>
          PDF
        </Button>
      </div>
      <Table
        t={t}
        rows={matches.slice(pg * size, (pg + 1) * size)}
        cols={cols}
        select={select}
      />
      <Pager page={pg} set={P} size={size} total={matches.length} />
    </section>
  );
}
export function Attach({ table, id }) {
  const { db, role, notify, refresh } = useApp(),
    [busy, B] = useState(false);
  const key = {
    documents: "document_id",
    test_plans: "plan_id",
    engineering_changes: "change_id",
  }[table];
  const files = db.attachments.filter((x) => x[key] === id);
  return (
    <section className="panel">
      <h2>پیوست‌های پرونده</h2>
      {files.map((f) => (
        <p key={f.id}>
          <a href={"/api/workspace?file=" + encodeURIComponent(f.id)}>
            {f.name} ↓
          </a>
        </p>
      ))}
      {(canEdit(role, table) ||
        (table === "engineering_changes" &&
          ["admin", "product", "technical", "homologation"].includes(
            role,
          ))) && (
        <label className="field">
          پیوست جدید (تا ۳۰ مگابایت)
          <input
            type="file"
            disabled={busy}
            multiple
            onChange={async (e) => {
              const fs = [...e.target.files];
              e.target.value = "";
              B(true);
              try {
                for (const file of fs) {
                  let form = new FormData();
                  form.append("file", file);
                  let res = await fetch(
                    "/api/workspace?upload=1&table=" +
                      table +
                      "&id=" +
                      encodeURIComponent(id),
                    { method: "POST", body: form },
                  );
                  if (!res.ok) throw Error((await res.json()).error);
                }
                notify("پیوست‌ها ذخیره شدند.");
              } catch (e) {
                notify(e.message);
              } finally {
                await refresh();
                B(false);
              }
            }}
          />
        </label>
      )}
    </section>
  );
}
