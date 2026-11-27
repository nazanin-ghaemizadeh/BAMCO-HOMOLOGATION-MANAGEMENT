"use client";
import React, { useState } from "react";
import {
  Plus,
  ArrowLeft,
  Trash2,
  FilePlus2,
  ShieldCheck,
  GitBranch,
  Printer,
  Download,
} from "lucide-react";
import {
  useApp,
  go,
  api,
  Button,
  Empty,
  N,
  Details,
  List,
  Field,
  Sel,
  Badge,
  Attach,
  RecordActions,
} from "./ui";
import { canChange, changeKinds, words, canEdit } from "../domain/access.js";
export function Changes({ create }) {
  const { db, role } = useApp();
  if (create) return <ChangeForm />;
  return (
    <>
      <div className="panel between">
        <div>
          <h2>درخواست‌های تغییر مهندسی</h2>
          <p>
            هر تحلیل، نسخه مقرره و دامنه گواهینامه زمان بررسی را نگه می‌دارد.
          </p>
        </div>
        <div className="actions">
          <Button icon={GitBranch} onClick={() => go("impact_rules")}>
            قواعد تحلیل
          </Button>
          {canChange(role) && (
            <Button primary onClick={() => go("engineering_changes", "new")}>
              ثبت درخواست
            </Button>
          )}
        </div>
      </div>
      <List
        t="engineering_changes"
        cols={["name", "vehicle_id", "market", "date", "status"]}
      />
    </>
  );
}
function ChangeForm() {
  const { db, role, refresh, notify, edit, status } = useApp();
  const [requestKey] = useState(() => crypto.randomUUID());
  const [head, H] = useState({}),
    [items, I] = useState([{ key: "first" }]),
    [certs, B] = useState([]),
    [versions, Vs] = useState([]),
    [baselineReg, Br] = useState(""),
    [files, F] = useState([]),
    [busy, W] = useState(false),
    [err, E] = useState(""),
    [newId, Done] = useState(null);
  function set(k, v) {
    H((h) => ({
      ...h,
      [k]: v,
      ...(k === "vehicle_id"
        ? {
            type_id: "",
            variant_id: "",
            vehicle_version_id: "",
            category: db.vehicles.find((x) => x.id === v)?.category || "",
          }
        : k === "type_id"
          ? { variant_id: "", vehicle_version_id: "" }
          : k === "variant_id"
            ? { vehicle_version_id: "" }
            : {}),
    }));
    if (k === "vehicle_id") {
      B([]);
      Vs([]);
      Br("");
    }
  }
  function item(key, k, v) {
    I((list) =>
      list.map((x) =>
        x.key === key
          ? {
              ...x,
              [k]: v,
              ...(k === "sys"
                ? { sub: "", component_id: "", parameter: "", kind: "" }
                : k === "sub"
                  ? { component_id: "", parameter: "", kind: "" }
                  : k === "component_id"
                    ? { parameter: "", kind: "" }
                    : {}),
            }
          : x,
      ),
    );
  }
  async function submit(e) {
    e.preventDefault();
    if (busy || newId) return;
    E("");
    W(true);
    try {
      const result = await api({
        op: "change",
        key: requestKey,
        record: head,
        items,
        certificates: certs,
        versions,
      });
      Done(result.id);
      let failed = [];
      for (const file of files) {
        try {
          const f = new FormData();
          f.append("file", file);
          const r = await fetch(
            "/api/workspace?upload=1&table=engineering_changes&id=" +
              encodeURIComponent(result.id),
            { method: "POST", body: f },
          );
          if (!r.ok) throw Error();
        } catch {
          failed.push(file.name);
        }
      }
      await refresh();
      notify(
        failed.length
          ? "درخواست ذخیره شد. بارگذاری دوباره این پیوست‌ها لازم است: " +
              failed.join("، ")
          : "درخواست و نتایج تحلیل ذخیره شدند.",
      );
      go("engineering_changes", result.id);
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  if (!canChange(role))
    return (
      <Empty>
        {status === "loading"
          ? "در حال خواندن سطح دسترسی…"
          : "برای ثبت درخواست، دسترسی کارشناس مهندسی محصول یا همولوگیشن لازم است."}
      </Empty>
    );
  if (!db.vehicles.length)
    return (
      <section className="panel">
        <h2>خودرو مبنای درخواست تغییر است</h2>
        <p>ابتدا نام، گروه و مشخصات خودرو را در بانک خودروها ثبت کنید.</p>
        <Button
          primary
          onClick={() => edit("vehicles", {}, (id) => set("vehicle_id", id))}
        >
          ثبت اولین خودرو
        </Button>
      </section>
    );
  const options = (t, fn) => db[t].filter(fn).map((x) => [x.id, x.name]);
  return (
    <form onSubmit={submit} className="stack">
      <section className="panel">
        <h2>مشخصات درخواست و دامنه تأیید</h2>
        <div className="formgrid">
          {[
            "name",
            "vehicle_id",
            "type_id",
            "variant_id",
            "vehicle_version_id",
            "market",
            "category",
            "date",
            "reason",
          ].map((k) => (
            <Field
              key={k}
              t="engineering_changes"
              k={k}
              form={head}
              set={set}
              options={
                k === "type_id"
                  ? options(
                      "vehicle_types",
                      (x) => x.vehicle_id === head.vehicle_id,
                    )
                  : k === "variant_id"
                    ? options(
                        "vehicle_variants",
                        (x) => x.type_id === head.type_id,
                      )
                    : k === "vehicle_version_id"
                      ? options(
                          "vehicle_versions",
                          (x) => x.variant_id === head.variant_id,
                        )
                      : undefined
              }
            />
          ))}
        </div>
        <h3 className="subheading">استانداردها و نسخه‌های مبنا</h3>
        <div className="bar">
          <Sel
            value={baselineReg}
            set={Br}
            options={db.regulations.map((r) => [
              r.id,
              "UN R" + r.number + " · " + r.name,
            ])}
            placeholder="انتخاب مقرره"
          />
          {baselineReg && (
            <Sel
              value=""
              set={(id) => {
                if (id && !versions.includes(id)) Vs([...versions, id]);
              }}
              options={db.regulation_versions
                .filter((x) => x.regulation_id === baselineReg)
                .map((v) => [v.id, v.name])}
              placeholder="افزودن نسخه به مبنا"
            />
          )}
        </div>
        <div className="actions">
          {versions.map((id) => (
            <button
              key={id}
              type="button"
              className="chip"
              onClick={() => Vs(versions.filter((v) => v !== id))}
            >
              {db.regulation_versions.find((v) => v.id === id)?.name} ×
            </button>
          ))}
        </div>
        <h3 className="subheading">گواهینامه‌ها و نسخه‌های مبنای تأیید فعلی</h3>
        {db.certificates
          .filter((c) => c.vehicle_id === head.vehicle_id)
          .map((c) => (
            <label key={c.id} className="chip">
              <input
                type="checkbox"
                checked={certs.includes(c.id)}
                onChange={(e) =>
                  B(
                    e.target.checked
                      ? [...certs, c.id]
                      : certs.filter((x) => x !== c.id),
                  )
                }
              />{" "}
              {c.name} ·{" "}
              {db.regulation_versions.find((v) => v.id === c.version_id)?.name}
            </label>
          ))}
        {!db.certificates.some((c) => c.vehicle_id === head.vehicle_id) && (
          <p className="badgetext">
            برای این خودرو هنوز گواهینامه‌ای ثبت نشده است. سامانه این کمبود را
            در نتیجه تحلیل نشان می‌دهد.
          </p>
        )}
      </section>
      {items.map((x, index) => {
        const comp = db.components.find((c) => c.id === x.component_id),
          params = db.component_parameters.filter(
            (p) => p.component_id === x.component_id,
          ),
          rules = db.impact_rules.filter(
            (p) => p.component_id === x.component_id,
          );
        const changeOptions = comp?.changes
          ? comp.changes.split("،").map((v) => v.trim())
          : changeKinds;
        const comps = db.components.filter((c) => {
          const a = db.assemblies.find((a) => a.id === c.assembly_id),
            s = db.subsystems.find((s) => s.id === a?.subsystem_id);
          return (
            (!x.sys || s?.system_id === x.sys) && (!x.sub || s?.id === x.sub)
          );
        });
        comps.sort(
          (a, b) =>
            Number(b.id.startsWith("aggregate/")) -
            Number(a.id.startsWith("aggregate/")),
        );
        const ik = (k, v) => item(x.key, k, v);
        return (
          <section className="panel" key={x.key}>
            <div className="sectionhead">
              <h2>قلم تغییر {N(index + 1)}</h2>
              {items.length > 1 && (
                <Button
                  icon={Trash2}
                  onClick={() => I(items.filter((i) => i.key !== x.key))}
                >
                  حذف این قلم
                </Button>
              )}
            </div>
            <div className="formgrid">
              <div className="field">
                <label>سیستم</label>
                <Sel
                  value={x.sys}
                  set={(v) => ik("sys", v)}
                  options={db.systems.map((s) => [s.id, s.name])}
                  placeholder="همه سیستم‌ها"
                />
              </div>
              <div className="field">
                <label>زیرسیستم</label>
                <Sel
                  value={x.sub}
                  set={(v) => ik("sub", v)}
                  options={db.subsystems
                    .filter((s) => !x.sys || s.system_id === x.sys)
                    .map((s) => [s.id, s.name])}
                  placeholder="همه زیرسیستم‌ها"
                />
              </div>
              {[
                "component_id",
                "kind",
                "parameter",
                "old_value",
                "new_value",
                "old_part",
                "new_part",
                "old_supplier",
                "new_supplier",
                "exception_state",
                "dependency",
                "authority",
              ].map((k) => (
                <Field
                  key={k}
                  t="engineering_change_items"
                  k={k}
                  form={x}
                  set={ik}
                  options={
                    k === "component_id"
                      ? comps.map((c) => [c.id, c.name])
                      : k === "kind"
                        ? changeOptions.map((s) => [s, s])
                        : undefined
                  }
                >
                  {k === "parameter" ? (
                    <>
                      <input
                        value={x.parameter || ""}
                        list={"params" + x.key}
                        onChange={(e) => ik("parameter", e.target.value)}
                        required
                      />
                      <datalist id={"params" + x.key}>
                        {[
                          ...new Set([
                            ...params.map((p) => p.name),
                            ...rules.map((p) => p.parameter),
                          ]),
                        ].map((s) => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    </>
                  ) : null}
                </Field>
              ))}
            </div>
          </section>
        );
      })}
      <section className="panel">
        <Button onClick={() => I([...items, { key: crypto.randomUUID() }])}>
          افزودن قلم تغییر
        </Button>
        <div className="field">
          <label>نقشه‌ها و مدارک پیوست</label>
          <input
            type="file"
            multiple
            onChange={(e) => F([...e.target.files])}
          />
        </div>
        {err && (
          <div className="error" role="alert">
            {err}
          </div>
        )}
        <div className="actions">
          <button className="btn primary" disabled={busy || !!newId}>
            <ShieldCheck size={18} />
            {busy ? "در حال ثبت و تحلیل…" : "ثبت درخواست و تحلیل اثر"}
          </button>
        </div>
      </section>
    </form>
  );
}
export function ChangeDetail({ id }) {
  const { db, role, edit, refresh, notify } = useApp(),
    ch = db.engineering_changes.find((x) => x.id === id);
  if (!ch) return <Empty />;
  const as = db.impact_assessments.filter((a) => a.change_id === id),
    results = db.impact_assessment_results.filter((r) =>
      as.some((a) => a.id === r.assessment_id),
    );
  return (
    <>
      <section className="panel">
        <div className="sectionhead">
          <h2>مشخصات درخواست {ch.name}</h2>
          <Button icon={Printer} onClick={() => print()}>
            گزارش PDF
          </Button>
        </div>
        <Details t="engineering_changes" row={ch} />
        {["admin", "homologation", "technical"].includes(role) && (
          <div className="bar">
            <label>وضعیت گردش پرونده</label>
            <Sel
              aria="وضعیت گردش پرونده"
              value={ch.status}
              options={[
                "در حال بررسی",
                "نیازمند اطلاعات تکمیلی",
                "ارجاع به مرجع صدور",
                "بررسی تکمیل‌شده",
              ]}
              set={async (status) => {
                try {
                  await api({
                    op: "change-status",
                    id,
                    stamp: ch.stamp,
                    status,
                  });
                  await refresh();
                  notify("وضعیت درخواست ثبت شد.");
                } catch (e) {
                  notify(e.message);
                }
              }}
            />
          </div>
        )}
      </section>
      <List
        t="engineering_change_items"
        rows={db.engineering_change_items.filter((i) => i.change_id === id)}
        cols={["component_id", "kind", "parameter", "old_value", "new_value"]}
      />
      <section className="panel">
        <h2>نتیجه تحلیل اثر تغییرات</h2>
        {results.map((r) => {
          const e = JSON.parse(r.evidence),
            rule = e.rule;
          return (
            <div className="panel" key={r.id}>
              <div className="between">
                <strong>
                  {r.regulation_id
                    ? "UN R" +
                      db.regulations.find((x) => x.id === r.regulation_id)
                        ?.number
                    : "مقرره شناسایی‌نشده"}
                </strong>
                <Badge v={r.outcome} />
              </div>
              <p>{r.name}</p>
              <p>
                {e.item.parameter} ·{" "}
                <bdi>
                  {e.item.old_value} ← {e.item.new_value}
                </bdi>
              </p>
              {[
                [
                  "نسخه مقرره و بند",
                  rule &&
                    [
                      e.versions?.find((v) => v.id === rule.version_id)?.name,
                      rule.clause,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                ],
                [
                  "آزمون‌های بالقوه",
                  rule
                    ? e.tests?.map((t) => t.name).join("، ")
                    : e.mappings
                        ?.map((m) => m.tests)
                        .filter(Boolean)
                        .join("، "),
                ],
                ["آزمون کامل یا تکمیلی", rule?.action],
                ["اعتبار گزارش پیشین", rule?.report],
                [
                  "مدارک بالقوه متأثر",
                  [rule?.docs, ...(e.documents || []).map((d) => d.name)]
                    .filter(Boolean)
                    .join("، "),
                ],
                ["بازنگری پرونده (Revision)", rule?.revision],
                ["گسترش تأییدیه (Extension)", rule?.extension],
                ["تأیید نوع جدید", rule?.new_approval],
                ["استعلام از مرجع", rule?.inquiry],
                [
                  "قطعات وابسته",
                  e.dependencies
                    ?.map(
                      (l) =>
                        db.components.find((c) => c.id === l.dependent_id)
                          ?.name,
                    )
                    .filter(Boolean)
                    .join("، "),
                ],
                ["بررسی Type / Variant / Version", rule?.classification],
                [
                  "تطبیق ملی در پرونده",
                  (e.national || [])
                    .map((n) => n.condition)
                    .filter(Boolean)
                    .join("، "),
                ],
              ].map(([l, v]) => (
                <div className="detail" key={l}>
                  <small>{l}</small>
                  {v || "برای این نتیجه تعیین نشده است."}
                </div>
              ))}
              {e.source && (
                <p>
                  <a href={e.source.url} target="_blank" rel="noreferrer">
                    منبع قاعده و بند {rule.clause} ↗
                  </a>
                </p>
              )}
              {r.regulation_id && canEdit(role, "test_plans") && (
                <Button
                  icon={FilePlus2}
                  onClick={() =>
                    edit("test_plans", {
                      vehicle_id: ch.vehicle_id,
                      regulation_id: r.regulation_id,
                      result_id: r.id,
                      status: "برنامه‌ریزی‌نشده",
                    })
                  }
                >
                  ساخت برنامه آزمون از این نتیجه
                </Button>
              )}
            </div>
          );
        })}
      </section>
      <Attach table="engineering_changes" id={id} />
    </>
  );
}
