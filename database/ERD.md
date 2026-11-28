# نقشه‌ی داده‌های همولوگیشن

شناسه‌ها و روابط اصلی در ستون‌های PostgreSQL و با کلید خارجی ذخیره می‌شوند. مشخصات متغیر هر موجودیت در ستون data از نوع JSONB قرار دارند. جدول‌های مستقل hm_* از داده‌های سامانه‌ی ارزیابی خودرو جدا هستند.

## دانش مقررات و قطعات

```mermaid
erDiagram
 direction TB
 hm_standards {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_versions {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_standards ||--o{ hm_versions : "standard_id"
 hm_clauses {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_versions ||--o{ hm_clauses : "version_id"
 hm_catalog {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_versions ||--o{ hm_catalog : "version_id"
 hm_components {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_components ||--o{ hm_components : "parent_id"
 hm_mappings {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_components ||--o{ hm_mappings : "component_id"
 hm_standards ||--o{ hm_mappings : "standard_id"
 hm_versions ||--o{ hm_mappings : "version_id"
 hm_catalog ||--o{ hm_mappings : "test_id"
 hm_rules {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_components ||--o{ hm_rules : "component_id"
 hm_versions ||--o{ hm_rules : "version_id"
 hm_catalog ||--o{ hm_rules : "test_id"
```

## پرونده و اجرای همولوگیشن

```mermaid
erDiagram
 direction TB
 hm_cases {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_requirements {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_requirements : "case_id"
 hm_standards ||--o{ hm_requirements : "standard_id"
 hm_versions ||--o{ hm_requirements : "version_id"
 hm_bom {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_bom : "case_id"
 hm_components ||--o{ hm_bom : "component_id"
 hm_plans {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_plans : "case_id"
 hm_catalog ||--o{ hm_plans : "catalog_id"
 hm_versions ||--o{ hm_plans : "version_id"
 hm_requirements ||--o{ hm_plans : "requirement_id"
 hm_changes ||--o{ hm_plans : "change_id"
 hm_plans ||--o{ hm_plans : "previous_id"
 hm_emissions {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_emissions : "case_id"
 hm_versions ||--o{ hm_emissions : "version_id"
 hm_documents ||--o{ hm_emissions : "document_id"
 hm_pollutants {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_emissions ||--o{ hm_pollutants : "emission_id"
 hm_plans ||--o{ hm_pollutants : "plan_id"
 hm_documents ||--o{ hm_pollutants : "document_id"
```

## مدارک، تغییرات و پیوند شواهد

```mermaid
erDiagram
 direction TB
 hm_documents {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_documents : "case_id"
 hm_versions ||--o{ hm_documents : "version_id"
 hm_requirements ||--o{ hm_documents : "requirement_id"
 hm_plans ||--o{ hm_documents : "plan_id"
 hm_changes ||--o{ hm_documents : "change_id"
 hm_revisions {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_documents ||--o{ hm_revisions : "document_id"
 hm_changes {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_changes : "case_id"
 hm_items {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_changes ||--o{ hm_items : "change_id"
 hm_components ||--o{ hm_items : "component_id"
 hm_actions {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_actions : "case_id"
 hm_requirements ||--o{ hm_actions : "requirement_id"
 hm_plans ||--o{ hm_actions : "plan_id"
 hm_changes ||--o{ hm_actions : "change_id"
 hm_links {
  uuid id PK
  jsonb data
  integer revision
 }
 hm_cases ||--o{ hm_links : "case_id"
 hm_documents ||--o{ hm_links : "document_id"
 hm_plans ||--o{ hm_links : "plan_id"
 hm_requirements ||--o{ hm_links : "requirement_id"
 hm_emissions ||--o{ hm_links : "emission_id"
 hm_changes ||--o{ hm_links : "change_id"
```

## تاریخچه و دسترسی

- hm_assessments به تغییر مهندسی متصل است و تصویر ثابت ورودی، نسخه و قواعد تحلیل را نگه می‌دارد؛ بازنویسی آن مجاز نیست.
- hm_revisions تاریخچه‌ی مستقل مدارک است و تنها افزودن نسخه مجاز است.
- hm_audit مقدار قبلی، مقدار تازه، کاربر و زمان تغییر را با محرک سمت سرور ثبت می‌کند.
- hm_files پیوست را به موجودیت و شناسه‌ی معتبر متصل می‌کند. فایل‌ها در فضای خصوصی نگهداری می‌شوند.
- hm_members به auth.users متصل است و یکی از شش نقش مجاز را با وضعیت فعال نگه می‌دارد. RLS در تمام جدول‌های عمومی فعال است.
- نسخه‌ی مبنای الزام با تصویر _version_snapshot حفظ می‌شود؛ انتشار اصلاحیه، سوابق تحلیل را بازنویسی نمی‌کند.

## ترتیب نصب روی پایگاه خالی

۱. schema.sql
۲. harden.sql
۳. guards.sql
۴. evidence-links.sql
۵. final-validation.sql

این فایل‌ها برای پروژه‌ی فعلی اجرا شده‌اند و نباید دوباره بدون بررسی migration اجرا شوند. حساب مدیر اولیه از طریق SQL مدیریتی ثبت می‌شود؛ سپس مدیر دسترسی حساب‌های موجود را از داخل سامانه مدیریت می‌کند.
