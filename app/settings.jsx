"use client";
import React, { useState } from "react";
import {
  Upload,
  Download,
  Check,
  Settings,
  FileText,
  Save,
} from "lucide-react";
import {
  useApp,
  go,
  api,
  N,
  Button,
  List,
  Empty,
  Sel,
  Frame,
  script,
  download,
} from "./ui";
import { roleNames } from "../domain/access.js";
const digest = async (b) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
export function Admin() {
  const { role, user, db, refresh, notify } = useApp(),
    [busy, W] = useState(false),
    [err, E] = useState(""),
    [restore, S] = useState(null),
    [tab, T] = useState("ابزارها");
  async function backup() {
    W(true);
    E("");
    try {
      const Z = await script("/assets/jszip.min.js", "JSZip"),
        z = new Z();
      const res = await fetch("/api/workspace?backup=1");
      if (!res.ok) throw Error("پشتیبان در دسترس نیست.");
      const x = await res.json(),
        hashes = {};
      for (const f of x.data.attachments) {
        const r = await fetch(
          "/api/workspace?file=" + encodeURIComponent(f.id),
        );
        if (!r.ok) throw Error("پیوست خوانده نشد: " + f.name);
        const buf = await r.arrayBuffer();
        hashes[f.id] = await digest(buf);
        z.file("files/" + f.id, buf);
      }
      z.file(
        "workspace.json",
        JSON.stringify({
          format: x.format,
          data: x.data,
          hashes,
          created: new Date().toISOString(),
        }),
      );
      download(
        await z.generateAsync({ type: "blob", compression: "DEFLATE" }),
        "BAMCO-Homologation-" + new Date().toISOString().slice(0, 10) + ".zip",
      );
      notify("نسخه پشتیبان آماده شد.");
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  async function openRestore(f) {
    if (!f) return;
    W(true);
    E("");
    try {
      const Z = await script("/assets/jszip.min.js", "JSZip"),
        zip = await Z.loadAsync(f),
        metadata = zip.file("workspace.json");
      if (!metadata) throw Error("ساختار پشتیبان معتبر نیست.");
      const archive = JSON.parse(await metadata.async("string"));
      if (
        archive.format !== "BAMCO-HOMOLOGATION/1" ||
        !archive.data?.users?.some(
          (u) => u.id === user.id && u.role_id === "admin",
        )
      )
        throw Error("پشتیبان به این فضای کاری تعلق ندارد.");
      S({ zip, archive, file: f.name });
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  async function apply() {
    W(true);
    E("");
    try {
      const { zip, archive } = restore;
      for (const f of archive.data.attachments) {
        const data = await zip.file("files/" + f.id)?.async("arraybuffer");
        if (!data || (await digest(data)) !== archive.hashes[f.id])
          throw Error("اثر انگشت پیوست معتبر نیست: " + f.name);
        const r = await fetch(
          "/api/workspace?restore-file=" +
            encodeURIComponent(f.id) +
            "&sha256=" +
            archive.hashes[f.id],
          { method: "POST", body: data },
        );
        if (!r.ok) throw Error((await r.json()).error);
        f.object_key = (await r.json()).key;
      }
      await api({ op: "restore", format: archive.format, data: archive.data });
      await refresh();
      notify("پشتیبان با موفقیت بازیابی شد.");
      S(null);
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  return (
    <>
      <section className="panel">
        <h2>مدیریت دسترسی و داده‌ها</h2>
        <p>سطح دسترسی فعلی · {roleNames[role]}</p>
        <div className="tabs">
          {[
            "ابزارها",
            ...(role === "admin" ? ["کاربران", "سوابق عملیات"] : []),
          ].map((x) => (
            <button
              key={x}
              onClick={() => T(x)}
              className={tab === x ? "on" : ""}
            >
              {x}
            </button>
          ))}
        </div>
        {tab === "ابزارها" && (
          <>
            <div className="actions">
              <Button onClick={() => go("official_sources")} icon={FileText}>
                منابع رسمی
              </Button>
              <Button onClick={() => go("impact_rules")} icon={Settings}>
                قواعد تحلیل
              </Button>
              <Button onClick={() => go("import")} icon={Upload}>
                ورود گروهی BOM
              </Button>
              <a
                className="btn"
                href="/assets/ERD.html"
                target="_blank"
                rel="noreferrer"
              >
                مشاهده مدل داده (ERD)
              </a>
            </div>
            {role === "admin" && (
              <>
                <h3 className="subheading">پشتیبان داده‌ها و پیوست‌ها</h3>
                <Button icon={Download} onClick={backup} disabled={busy}>
                  دریافت نسخه پشتیبان ZIP
                </Button>
                <div className="field">
                  <label>انتخاب نسخه پشتیبان برای بازیابی</label>
                  <input
                    type="file"
                    accept=".zip"
                    disabled={busy}
                    onChange={(e) => {
                      openRestore(e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              </>
            )}
          </>
        )}
        {tab === "کاربران" && (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>کاربر</th>
                  <th>ایمیل</th>
                  <th>نقش سازمانی</th>
                </tr>
              </thead>
              <tbody>
                {db.users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      {u.id === user.id ? (
                        roleNames[u.role_id]
                      ) : (
                        <Sel
                          value={u.role_id}
                          set={async (v) => {
                            try {
                              await api({ op: "role", id: u.id, role: v });
                              await refresh();
                              notify("نقش کاربر به‌روز شد.");
                            } catch (e) {
                              E(e.message);
                            }
                          }}
                          options={Object.entries(roleNames)}
                          aria="نقش کاربر"
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              کاربران پس از نخستین ورود به فضای سازمانی با نقش مشاهده‌کننده ثبت
              می‌شوند.
            </p>
          </div>
        )}
      </section>
      {tab === "سوابق عملیات" && (
        <List
          t="audit_logs"
          cols={["at", "actor", "action", "entity", "entity_id"]}
          label="آخرین ۱۵۰ عملیات (پشتیبان شامل همه سوابق است)"
        />
      )}
      {busy && (
        <div role="status" className="notice info">
          در حال پردازش فایل…
        </div>
      )}
      {err && <div className="error">{err}</div>}
      {restore && (
        <Frame
          title="تأیید بازیابی پایگاه داده"
          onClose={() => {
            if (!busy) S(null);
          }}
        >
          <p>
            محتوای فعلی پرونده‌ها با نسخه {restore.file} جایگزین می‌شود. تاریخ
            نسخه {restore.archive.created} است. تاریخچه عملیات حفظ خواهد شد.
          </p>
          <div className="actions">
            <Button primary disabled={busy} icon={Check} onClick={apply}>
              بازیابی همین نسخه
            </Button>
            <Button disabled={busy} onClick={() => S(null)}>
              انصراف
            </Button>
          </div>
          {err && <p className="error">{err}</p>}
        </Frame>
      )}
    </>
  );
}
