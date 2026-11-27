import { normalize } from "./access.js";
const same = (a, b) => normalize(a) === normalize(b);
const contains = (list, value) =>
  String(list || "")
    .split(/[,،|]/)
    .some((x) => same(x, value));
export function compare(op, before, after, threshold) {
  if (
    !String(before ?? "").trim() ||
    !String(after ?? "").trim() ||
    same(before, after)
  )
    return false;
  if (op === "changed") return true;
  if (op === "equals") return same(after, threshold);
  const n = (v) => Number(normalize(v).replace("٫", "."));
  const a = n(before),
    b = n(after),
    t = n(threshold);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  if (op === "increased") return b > a;
  if (op === "decreased") return b < a;
  if (!String(threshold ?? "").trim() || !Number.isFinite(t)) return false;
  return op === "crosses_above"
    ? a <= t && b > t
    : op === "crosses_below"
      ? a >= t && b < t
      : false;
}
export function assess(db, change, items, certIds, declared = []) {
  const results = [];
  const certificates = db.certificates.filter(
    (c) => certIds.includes(c.id) && c.vehicle_id === change.vehicle_id,
  );
  for (const item of items) {
    const links = db.dependencies.filter(
      (x) => x.component_id === item.component_id,
    );
    const related = new Set([item.component_id]);
    const queue = [item.component_id];
    while (queue.length) {
      const id = queue.shift();
      for (const d of db.dependencies.filter((d) => d.component_id === id)) {
        if (!related.has(d.dependent_id)) {
          related.add(d.dependent_id);
          queue.push(d.dependent_id);
          if (!links.includes(d)) links.push(d);
        }
      }
    }
    const regs = new Set(
      [...db.regulation_component_mapping, ...db.impact_rules]
        .filter((x) => related.has(x.component_id))
        .map((x) => x.regulation_id),
    );
    if (!regs.size)
      results.push({
        item_id: item.id,
        outcome: "gray",
        name: "برای این قطعه هنوز قاعده یا ارتباط ثبت‌شده‌ای وجود ندارد.",
        evidence: { item, dependencies: links },
      });
    for (const reg of regs) {
      const docs = db.documents.filter(
        (d) =>
          (!d.vehicle_id || d.vehicle_id === change.vehicle_id) &&
          (related.has(d.component_id) || d.regulation_id === reg),
      );
      const candidates = db.impact_rules.filter(
        (r) => r.regulation_id === reg && r.component_id === item.component_id,
      );
      const maps = db.regulation_component_mapping.filter(
        (r) => r.regulation_id === reg && related.has(r.component_id),
      );
      const versions = db.regulation_versions.filter(
        (v) => v.regulation_id === reg,
      );
      const national = change.market.match(/ایران|iran/i)
        ? db.national_mappings.filter((x) => x.regulation_id === reg)
        : [];
      const relevant = certificates.filter((c) =>
        versions.some((v) => v.id === c.version_id),
      );
      const matches = candidates.filter((r) => {
        const version = versions.find((v) => v.id === r.version_id);
        const baselineAligned =
          !declared.length || declared.includes(r.version_id);
        const domestic = String(change.market).match(/ایران|iran/i);
        const nationalEvidence =
          !domestic ||
          national.some(
            (n) =>
              n.review === "approved" &&
              n.edition &&
              [version?.name, version?.series].some(
                (v) => v && same(n.edition, v),
              ),
          );
        return (
          baselineAligned &&
          nationalEvidence &&
          r.review === "approved" &&
          version?.review === "approved" &&
          r.clause &&
          r.source_id &&
          r.checked &&
          r.scope &&
          r.category &&
          r.parameter &&
          relevant.some(
            (c) =>
              c.version_id === r.version_id &&
              same(c.scope, r.scope) &&
              (!c.expiry || c.expiry >= new Date().toISOString().slice(0, 10)),
          ) &&
          (!r.kind || contains(r.kind, item.kind)) &&
          same(r.parameter, item.parameter) &&
          contains(r.category, change.category) &&
          (!r.market || contains(r.market, change.market)) &&
          (!r.exceptions || same(item.exception_state, r.exceptions)) &&
          (!r.authority || same(item.authority, r.authority)) &&
          (!r.dependency || same(item.dependency, r.dependency)) &&
          compare(r.operator, item.old_value, item.new_value, r.threshold)
        );
      });
      const evidence = {
        item,
        documents: docs,
        baselines: relevant,
        dependencies: links,
        mappings: maps,
        rules: candidates,
        national,
        versions: versions.filter(
          (v) =>
            relevant.some((c) => c.version_id === v.id) ||
            declared.includes(v.id) ||
            candidates.some((c) => c.version_id === v.id),
        ),
      };
      if (!matches.length) {
        results.push({
          item_id: item.id,
          regulation_id: reg,
          outcome: maps.some((m) => m.review === "approved" && m.level !== "0")
            ? "yellow"
            : "gray",
          name: !relevant.length
            ? "نسخه و دامنه گواهینامه مبنا برای این مقرره احراز نشده است."
            : "قاعده تأییدشده‌ای با تمام شرایط این تغییر منطبق نیست.",
          evidence,
        });
        continue;
      }
      const outcomes = new Set(matches.map((r) => r.outcome));
      for (const rule of matches) {
        const conflict = outcomes.has("green") && outcomes.size > 1;
        results.push({
          item_id: item.id,
          regulation_id: reg,
          rule_id: rule.id,
          outcome: conflict ? "yellow" : rule.outcome,
          name: conflict
            ? "نتایج قواعد تأییدشده متعارض‌اند و به نظر کارشناس نیاز دارند."
            : rule.reason,
          evidence: {
            ...evidence,
            rule,
            source: db.official_sources.find((s) => s.id === rule.source_id),
            tests: db.tests.filter(
              (t) =>
                t.version_id === rule.version_id &&
                t.review === "approved" &&
                db.rule_tests.some(
                  (link) =>
                    link.rule_id === rule.id &&
                    link.test_id === t.id &&
                    link.review === "approved",
                ),
            ),
            expertReview: true,
          },
        });
      }
    }
  }
  return results;
}
