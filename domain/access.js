export const roleNames = {
  admin: "مدیر سامانه",
  homologation: "کارشناس همولوگیشن",
  product: "کارشناس مهندسی محصول",
  test: "کارشناس آزمون",
  technical: "مدیر فنی",
  viewer: "کاربر مشاهده‌کننده",
};
const protectedTables = new Set([
  "users",
  "audit_logs",
  "roles",
  "attachments",
  "engineering_changes",
  "engineering_change_items",
  "change_baselines",
  "change_regulations",
  "impact_assessments",
  "impact_assessment_results",
]);
const technicalTables = [
  "vehicles",
  "vehicle_types",
  "vehicle_variants",
  "vehicle_versions",
  "vehicle_bom",
  "vehicle_regulations",
  "components",
  "systems",
  "subsystems",
  "assemblies",
  "dependencies",
  "component_parameters",
];
const testingTables = [
  "test_plans",
  "test_results",
  "documents",
  "document_revisions",
];
export function canEdit(role, table) {
  if (protectedTables.has(table)) return false;
  if (role === "admin" || role === "homologation" || role === "technical")
    return true;
  return (
    (role === "product" &&
      [...technicalTables, "documents", "document_revisions"].includes(
        table,
      )) ||
    (role === "test" && testingTables.includes(table))
  );
}
export const canApprove = (role) =>
  ["admin", "homologation", "technical"].includes(role);
export const canChange = (role) =>
  ["admin", "product", "homologation", "technical"].includes(role);
export const changeKinds = [
  "تغییر تأمین‌کننده",
  "داخلی‌سازی قطعه",
  "تغییر مواد اولیه",
  "تغییر طراحی",
  "تغییر ابعاد",
  "تغییر وزن",
  "تغییر محل نصب",
  "تغییر روش اتصال",
  "تغییر فرایند تولید",
  "تغییر ظرفیت",
  "تغییر عملکرد",
  "تغییر نرم‌افزار",
  "تغییر کالیبراسیون",
  "تغییر مشخصات الکتریکی",
  "تغییر مشخصات مکانیکی",
  "حذف قطعه",
  "اضافه کردن قطعه",
  "تغییر معماری سیستم",
  "تغییر مشخصات ثبت‌شده خودرو",
];
export const words = {
  pending: "در انتظار بررسی",
  approved: "تأیید کارشناسی",
  rejected: "ردشده",
  red: "شواهد معتبر برای اقدام",
  orange: "آزمون یا گسترش محتمل",
  yellow: "نیازمند بررسی مهندسی",
  blue: "اصلاح مدارک محتمل",
  green: "عدم تأثیر تأییدشده",
  gray: "شواهد ناکافی",
  unknown: "بررسی‌نشده",
  changed: "تغییر مقدار",
  increased: "افزایش",
  decreased: "کاهش",
  equals: "مقدار جدید برابر با",
  crosses_above: "عبور از حد بالا",
  crosses_below: "عبور از حد پایین",
};
export const relationNames = {
  0: "عدم ارتباط تأییدشده",
  1: "غیرمستقیم",
  2: "مشروط",
  3: "مستقیم",
  unknown: "بررسی‌نشده",
};
export const normalize = (v) =>
  String(v ?? "")
    .normalize("NFKC")
    .replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
    .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌\s]+/g, " ")
    .trim()
    .toLowerCase();
export function idLabel(table, r) {
  if (!r) return "";
  if (table === "regulations") return "UN R" + r.number + " · " + r.name;
  return r.name || r.number || r.code || r.reason || r.id;
}
