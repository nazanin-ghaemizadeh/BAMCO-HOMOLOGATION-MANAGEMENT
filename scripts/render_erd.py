"""Generate the interactive, exact FK reference from the tracked relational model."""
from pathlib import Path
from html import escape
import json
root=Path(__file__).resolve().parents[1]
tables=json.loads((root/'domain/model.json').read_text())['tables']
groups={
'مقررات و منابع':'regulations regulation_versions regulation_clauses regulation_applicability categories regulation_categories official_sources tests test_requirements national_standards national_mappings',
'قطعات و سیستم‌ها':'systems subsystems assemblies components component_parameters dependencies regulation_component_mapping impact_rules rule_tests',
'خودرو و سوابق تأیید':'vehicles vehicle_types vehicle_variants vehicle_versions vehicle_bom vehicle_regulations certificates documents document_revisions',
'تغییر مهندسی و آزمون':'engineering_changes change_baselines change_regulations engineering_change_items impact_assessments impact_assessment_results test_plans test_results attachments',
'مدیریت و بازبینی':'users roles audit_logs assistant_reviews'}
html=['<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مدل داده همولوگیشن</title><style>@font-face{font-family:Naz;src:url(BNazanin.woff2)}body{font:19px Naz,Tahoma;color:#153858;background:#f0f5fa;max-width:1340px;margin:auto;padding:20px}h1,h2,h3{margin:.4em 0}nav,a{color:#086772}section{margin:18px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px}article{background:white;border:1px solid #cddde8;border-radius:12px;padding:12px;scroll-margin:15px}article:target{border:3px solid #07897f}code,bdi{font-size:12px;direction:ltr}a{padding:3px}small{display:block;color:#46617a}.fk{border-top:1px solid #e8eef3;margin:5px 0;padding-top:4px}</style><h1>مدل موجودیت‌ها و ارتباطات همولوگیشن</h1><p>هر کارت یک جدول و هر پیوند یک کلید خارجی است. برای دنبال کردن مسیر ارتباط، نام جدول مقصد را انتخاب کنید. علامت * فیلد الزامی را نشان می‌دهد.</p><nav>']
for i,g in enumerate(groups):html.append(f'<a href="#g{i}">{g}</a> ')
html.append('</nav>')
for i,(group,keys) in enumerate(groups.items()):
 html.append(f'<section id="g{i}"><h2>{group}</h2><div class="grid">')
 for k in keys.split():
  t=tables[k];html.append(f'<article id="{k}"><h3>{t["title"]}</h3><bdi>{k}</bdi><small>کلید اصلی · <code>id</code></small>')
  for f,v in t['fields'].items():
   if 'ref' not in v:continue
   fk=v['ref'];html.append(f'<div class="fk">{escape(v["l"])}{" *" if v.get("req") else ""} ← <a href="#{fk}">{tables[fk]["title"]}</a><small><code>{f} → {fk}.id</code></small></div>')
  html.append('<details><summary>ستون‌ها</summary>')
  for f,v in t['fields'].items():html.append(f'<div>{escape(v["l"])}{" *" if v.get("req") else ""} · <code>{f}</code></div>')
  html.append('</details></article>')
 html.append('</div></section>')
assert set(tables)==set(' '.join(groups.values()).split())
(root/'public/assets/ERD.html').write_text(''.join(html)+'</html>')
