import hashes from "./official-hashes.json";
import { normalize } from "./access.js";
const glossary = {
  کمربند: "belt restraint",
  مهار: "anchorage attachment",
  نقطه: "point position",
  محل: "location position",
  صندلی: "seat seating",
  پشتی: "back seat back",
  ترمز: "braking brake",
  گیربکس: "transmission gearbox",
  موتور: "engine power motor",
  گشتاور: "torque",
  قدرت: "power",
  باتری: "battery reess",
  چراغ: "lamp lighting",
  نور: "light beam luminous",
  تایر: "tyre wheel",
  سوخت: "fuel",
  شیشه: "glass glazing",
  استحکام: "strength",
  وزن: "mass weight",
  نصب: "installation",
  جانمایی: "location position",
  ابعاد: "dimension",
  آزمون: "test",
  روش: "procedure method",
  تجهیزات: "equipment apparatus",
  پذیرش: "requirements acceptance",
  تغییر: "modification extension",
  گواهینامه: "approval communication",
  مدارک: "documentation",
  تصادف: "impact collision",
  امنیت: "security",
  نرم: "software",
  ایربگ: "airbag",
  آلایندگی: "emissions",
  انرژی: "energy",
  عایق: "isolation",
  دامنه: "scope",
  هدف: "scope",
  تفاوت: "amendments",
};
export function terms(q) {
  const text = normalize(q);
  return Object.entries(glossary)
    .filter(([k]) => text.includes(k))
    .flatMap(([, v]) => v.split(" "));
}
export async function verifyCorpora(entries) {
  if (!entries?.length) return [];
  if (entries.length > 3) throw Error("تعداد منابع بیش از ظرفیت بررسی است.");
  let checked = [];
  for (const { path, text } of entries) {
    if (
      typeof text !== "string" ||
      text.length > 3500000 ||
      !Object.hasOwn(hashes, path)
    )
      throw Error("منبع بازیابی شناخته‌شده نیست.");
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
      ),
    )
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
    if (hash !== hashes[path])
      throw Error("محتوای بازیابی‌شده با نسخه منتشرشده منطبق نیست.");
    checked.push(JSON.parse(text));
  }
  return checked;
}
