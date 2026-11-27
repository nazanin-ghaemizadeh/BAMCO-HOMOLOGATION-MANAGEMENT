import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";
export const roles = sqliteTable(
  "roles",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [],
);
export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    role_id: text("role_id")
      .references(() => roles.id)
      .notNull(),
    email: text("email"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [index("users_role_id_idx").on(t.role_id)],
);
export const official_sources = sqliteTable(
  "official_sources",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    url: text("url").notNull(),
    pdf: text("pdf"),
    checked: text("checked"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [],
);
export const regulations = sqliteTable(
  "regulations",
  {
    id: text("id").primaryKey(),
    number: text("number").notNull(),
    name: text("name").notNull(),
    en: text("en"),
    summary: text("summary"),
    topic: text("topic"),
    level: text("level"),
    status: text("status"),
    series: text("series"),
    scope: text("scope"),
    source_id: text("source_id").references(() => official_sources.id),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("regulations_source_id_idx").on(t.source_id),
    uniqueIndex("regulations_unique").on(t.number),
  ],
);
export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [],
);
export const regulation_categories = sqliteTable(
  "regulation_categories",
  {
    id: text("id").primaryKey(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    category_id: text("category_id")
      .references(() => categories.id)
      .notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("regulation_categories_regulation_id_idx").on(t.regulation_id),
    index("regulation_categories_category_id_idx").on(t.category_id),
    uniqueIndex("regulation_categories_unique").on(
      t.regulation_id,
      t.category_id,
    ),
  ],
);
export const regulation_versions = sqliteTable(
  "regulation_versions",
  {
    id: text("id").primaryKey(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    name: text("name").notNull(),
    series: text("series"),
    supplement: text("supplement"),
    corrigendum: text("corrigendum"),
    date: text("date"),
    transition: text("transition"),
    difference: text("difference"),
    replacement: text("replacement").references(() => regulations.id),
    source_id: text("source_id").references(() => official_sources.id),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("regulation_versions_regulation_id_idx").on(t.regulation_id),
    index("regulation_versions_replacement_idx").on(t.replacement),
    index("regulation_versions_source_id_idx").on(t.source_id),
  ],
);
export const regulation_clauses = sqliteTable(
  "regulation_clauses",
  {
    id: text("id").primaryKey(),
    version_id: text("version_id")
      .references(() => regulation_versions.id)
      .notNull(),
    number: text("number").notNull(),
    name: text("name").notNull(),
    kind: text("kind"),
    body: text("body").notNull(),
    source_id: text("source_id").references(() => official_sources.id),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("regulation_clauses_version_id_idx").on(t.version_id),
    index("regulation_clauses_source_id_idx").on(t.source_id),
  ],
);
export const regulation_applicability = sqliteTable(
  "regulation_applicability",
  {
    id: text("id").primaryKey(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    version_id: text("version_id").references(() => regulation_versions.id),
    name: text("name").notNull(),
    scope: text("scope"),
    source_id: text("source_id").references(() => official_sources.id),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("regulation_applicability_regulation_id_idx").on(t.regulation_id),
    index("regulation_applicability_version_id_idx").on(t.version_id),
    index("regulation_applicability_source_id_idx").on(t.source_id),
  ],
);
export const national_standards = sqliteTable(
  "national_standards",
  {
    id: text("id").primaryKey(),
    number: text("number").notNull(),
    name: text("name").notNull(),
    edition: text("edition"),
    category: text("category"),
    status: text("status"),
    date: text("date"),
    foreign_terms: text("foreign_terms"),
    testing: text("testing"),
    witness: text("witness"),
    circular: text("circular"),
    source_id: text("source_id").references(() => official_sources.id),
    clause: text("clause"),
    checked: text("checked"),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [index("national_standards_source_id_idx").on(t.source_id)],
);
export const national_mappings = sqliteTable(
  "national_mappings",
  {
    id: text("id").primaryKey(),
    national_id: text("national_id")
      .references(() => national_standards.id)
      .notNull(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    edition: text("edition"),
    condition: text("condition"),
    clause: text("clause"),
    source_id: text("source_id").references(() => official_sources.id),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("national_mappings_national_id_idx").on(t.national_id),
    index("national_mappings_regulation_id_idx").on(t.regulation_id),
    index("national_mappings_source_id_idx").on(t.source_id),
  ],
);
export const systems = sqliteTable(
  "systems",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    en: text("en"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [],
);
export const subsystems = sqliteTable(
  "subsystems",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    en: text("en"),
    system_id: text("system_id")
      .references(() => systems.id)
      .notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [index("subsystems_system_id_idx").on(t.system_id)],
);
export const assemblies = sqliteTable(
  "assemblies",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    en: text("en"),
    subsystem_id: text("subsystem_id")
      .references(() => subsystems.id)
      .notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [index("assemblies_subsystem_id_idx").on(t.subsystem_id)],
);
export const components = sqliteTable(
  "components",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    en: text("en"),
    code: text("code"),
    assembly_id: text("assembly_id")
      .references(() => assemblies.id)
      .notNull(),
    sensitivity: text("sensitivity"),
    changes: text("changes"),
    docs: text("docs"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [index("components_assembly_id_idx").on(t.assembly_id)],
);
export const component_parameters = sqliteTable(
  "component_parameters",
  {
    id: text("id").primaryKey(),
    component_id: text("component_id")
      .references(() => components.id)
      .notNull(),
    name: text("name").notNull(),
    en: text("en"),
    unit: text("unit"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [index("component_parameters_component_id_idx").on(t.component_id)],
);
export const dependencies = sqliteTable(
  "dependencies",
  {
    id: text("id").primaryKey(),
    component_id: text("component_id")
      .references(() => components.id)
      .notNull(),
    dependent_id: text("dependent_id")
      .references(() => components.id)
      .notNull(),
    name: text("name").notNull(),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("dependencies_component_id_idx").on(t.component_id),
    index("dependencies_dependent_id_idx").on(t.dependent_id),
  ],
);
export const tests = sqliteTable(
  "tests",
  {
    id: text("id").primaryKey(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    version_id: text("version_id")
      .references(() => regulation_versions.id)
      .notNull(),
    name: text("name").notNull(),
    en: text("en"),
    objective: text("objective"),
    method: text("method"),
    conditions: text("conditions"),
    equipment: text("equipment"),
    samples: text("samples"),
    acceptance: text("acceptance"),
    destructive: text("destructive"),
    level: text("level"),
    clause: text("clause"),
    source_id: text("source_id").references(() => official_sources.id),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("tests_regulation_id_idx").on(t.regulation_id),
    index("tests_version_id_idx").on(t.version_id),
    index("tests_source_id_idx").on(t.source_id),
  ],
);
export const test_requirements = sqliteTable(
  "test_requirements",
  {
    id: text("id").primaryKey(),
    test_id: text("test_id")
      .references(() => tests.id)
      .notNull(),
    clause_id: text("clause_id")
      .references(() => regulation_clauses.id)
      .notNull(),
    name: text("name").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("test_requirements_test_id_idx").on(t.test_id),
    index("test_requirements_clause_id_idx").on(t.clause_id),
  ],
);
export const regulation_component_mapping = sqliteTable(
  "regulation_component_mapping",
  {
    id: text("id").primaryKey(),
    component_id: text("component_id")
      .references(() => components.id)
      .notNull(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    version_id: text("version_id").references(() => regulation_versions.id),
    level: text("level").notNull(),
    reason: text("reason").notNull(),
    parameters: text("parameters"),
    changes: text("changes"),
    tests: text("tests"),
    clause: text("clause"),
    source_id: text("source_id").references(() => official_sources.id),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("regulation_component_mapping_component_id_idx").on(t.component_id),
    index("regulation_component_mapping_regulation_id_idx").on(t.regulation_id),
    index("regulation_component_mapping_version_id_idx").on(t.version_id),
    index("regulation_component_mapping_source_id_idx").on(t.source_id),
    uniqueIndex("regulation_component_mapping_unique").on(
      t.component_id,
      t.regulation_id,
      t.version_id,
    ),
  ],
);
export const impact_rules = sqliteTable(
  "impact_rules",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    version_id: text("version_id")
      .references(() => regulation_versions.id)
      .notNull(),
    component_id: text("component_id")
      .references(() => components.id)
      .notNull(),
    kind: text("kind"),
    parameter: text("parameter").notNull(),
    operator: text("operator").notNull(),
    threshold: text("threshold"),
    category: text("category").notNull(),
    market: text("market"),
    scope: text("scope").notNull(),
    exceptions: text("exceptions"),
    authority: text("authority"),
    dependency: text("dependency"),
    outcome: text("outcome").notNull(),
    reason: text("reason").notNull(),
    action: text("action"),
    report: text("report"),
    docs: text("docs"),
    revision: text("revision"),
    extension: text("extension"),
    new_approval: text("new_approval"),
    inquiry: text("inquiry"),
    classification: text("classification"),
    clause: text("clause").notNull(),
    source_id: text("source_id")
      .references(() => official_sources.id)
      .notNull(),
    checked: text("checked").notNull(),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("impact_rules_regulation_id_idx").on(t.regulation_id),
    index("impact_rules_version_id_idx").on(t.version_id),
    index("impact_rules_component_id_idx").on(t.component_id),
    index("impact_rules_source_id_idx").on(t.source_id),
  ],
);
export const vehicles = sqliteTable(
  "vehicles",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    commercial: text("commercial"),
    manufacturer: text("manufacturer"),
    category: text("category").notNull(),
    powertrain: text("powertrain"),
    specs: text("specs"),
    markets: text("markets"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [],
);
export const vehicle_types = sqliteTable(
  "vehicle_types",
  {
    id: text("id").primaryKey(),
    vehicle_id: text("vehicle_id")
      .references(() => vehicles.id)
      .notNull(),
    name: text("name").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("vehicle_types_vehicle_id_idx").on(t.vehicle_id),
    uniqueIndex("vehicle_types_unique").on(t.vehicle_id, t.name),
  ],
);
export const vehicle_variants = sqliteTable(
  "vehicle_variants",
  {
    id: text("id").primaryKey(),
    type_id: text("type_id")
      .references(() => vehicle_types.id)
      .notNull(),
    name: text("name").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("vehicle_variants_type_id_idx").on(t.type_id),
    uniqueIndex("vehicle_variants_unique").on(t.type_id, t.name),
  ],
);
export const vehicle_versions = sqliteTable(
  "vehicle_versions",
  {
    id: text("id").primaryKey(),
    variant_id: text("variant_id")
      .references(() => vehicle_variants.id)
      .notNull(),
    name: text("name").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("vehicle_versions_variant_id_idx").on(t.variant_id),
    uniqueIndex("vehicle_versions_unique").on(t.variant_id, t.name),
  ],
);
export const vehicle_bom = sqliteTable(
  "vehicle_bom",
  {
    id: text("id").primaryKey(),
    vehicle_id: text("vehicle_id")
      .references(() => vehicles.id)
      .notNull(),
    vehicle_version_id: text("vehicle_version_id").references(
      () => vehicle_versions.id,
    ),
    component_id: text("component_id")
      .references(() => components.id)
      .notNull(),
    code: text("code").notNull(),
    quantity: integer("quantity"),
    supplier: text("supplier"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("vehicle_bom_vehicle_id_idx").on(t.vehicle_id),
    index("vehicle_bom_vehicle_version_id_idx").on(t.vehicle_version_id),
    index("vehicle_bom_component_id_idx").on(t.component_id),
  ],
);
export const vehicle_regulations = sqliteTable(
  "vehicle_regulations",
  {
    id: text("id").primaryKey(),
    vehicle_id: text("vehicle_id")
      .references(() => vehicles.id)
      .notNull(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    version_id: text("version_id").references(() => regulation_versions.id),
    status: text("status"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("vehicle_regulations_vehicle_id_idx").on(t.vehicle_id),
    index("vehicle_regulations_regulation_id_idx").on(t.regulation_id),
    index("vehicle_regulations_version_id_idx").on(t.version_id),
  ],
);
export const documents = sqliteTable(
  "documents",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind").notNull(),
    number: text("number"),
    vehicle_id: text("vehicle_id").references(() => vehicles.id),
    regulation_id: text("regulation_id").references(() => regulations.id),
    component_id: text("component_id").references(() => components.id),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("documents_vehicle_id_idx").on(t.vehicle_id),
    index("documents_regulation_id_idx").on(t.regulation_id),
    index("documents_component_id_idx").on(t.component_id),
  ],
);
export const document_revisions = sqliteTable(
  "document_revisions",
  {
    id: text("id").primaryKey(),
    document_id: text("document_id")
      .references(() => documents.id)
      .notNull(),
    name: text("name").notNull(),
    date: text("date"),
    body: text("body"),
    clause: text("clause"),
    version_id: text("version_id").references(() => regulation_versions.id),
    file_id: text("file_id"),
    notes: text("notes"),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("document_revisions_document_id_idx").on(t.document_id),
    index("document_revisions_version_id_idx").on(t.version_id),
    uniqueIndex("document_revisions_unique").on(t.document_id, t.name),
  ],
);
export const certificates = sqliteTable(
  "certificates",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    vehicle_id: text("vehicle_id")
      .references(() => vehicles.id)
      .notNull(),
    version_id: text("version_id")
      .references(() => regulation_versions.id)
      .notNull(),
    document_id: text("document_id")
      .references(() => documents.id)
      .notNull(),
    scope: text("scope").notNull(),
    authority: text("authority"),
    date: text("date"),
    expiry: text("expiry"),
    status: text("status"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("certificates_vehicle_id_idx").on(t.vehicle_id),
    index("certificates_version_id_idx").on(t.version_id),
    index("certificates_document_id_idx").on(t.document_id),
  ],
);
export const engineering_changes = sqliteTable(
  "engineering_changes",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    vehicle_id: text("vehicle_id")
      .references(() => vehicles.id)
      .notNull(),
    type_id: text("type_id").references(() => vehicle_types.id),
    variant_id: text("variant_id").references(() => vehicle_variants.id),
    vehicle_version_id: text("vehicle_version_id").references(
      () => vehicle_versions.id,
    ),
    market: text("market").notNull(),
    category: text("category").notNull(),
    reason: text("reason").notNull(),
    date: text("date"),
    status: text("status"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("engineering_changes_vehicle_id_idx").on(t.vehicle_id),
    index("engineering_changes_type_id_idx").on(t.type_id),
    index("engineering_changes_variant_id_idx").on(t.variant_id),
    index("engineering_changes_vehicle_version_id_idx").on(
      t.vehicle_version_id,
    ),
    uniqueIndex("engineering_changes_unique").on(t.name),
  ],
);
export const change_baselines = sqliteTable(
  "change_baselines",
  {
    id: text("id").primaryKey(),
    change_id: text("change_id")
      .references(() => engineering_changes.id)
      .notNull(),
    certificate_id: text("certificate_id")
      .references(() => certificates.id)
      .notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("change_baselines_change_id_idx").on(t.change_id),
    index("change_baselines_certificate_id_idx").on(t.certificate_id),
  ],
);
export const engineering_change_items = sqliteTable(
  "engineering_change_items",
  {
    id: text("id").primaryKey(),
    change_id: text("change_id")
      .references(() => engineering_changes.id)
      .notNull(),
    component_id: text("component_id")
      .references(() => components.id)
      .notNull(),
    kind: text("kind").notNull(),
    parameter: text("parameter").notNull(),
    old_value: text("old_value").notNull(),
    new_value: text("new_value").notNull(),
    old_part: text("old_part"),
    new_part: text("new_part"),
    old_supplier: text("old_supplier"),
    new_supplier: text("new_supplier"),
    exception_state: text("exception_state"),
    authority: text("authority"),
    dependency: text("dependency"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("engineering_change_items_change_id_idx").on(t.change_id),
    index("engineering_change_items_component_id_idx").on(t.component_id),
  ],
);
export const impact_assessments = sqliteTable(
  "impact_assessments",
  {
    id: text("id").primaryKey(),
    change_id: text("change_id")
      .references(() => engineering_changes.id)
      .notNull(),
    name: text("name").notNull(),
    created_by: text("created_by")
      .references(() => users.id)
      .notNull(),
    date: text("date"),
    context: text("context"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("impact_assessments_change_id_idx").on(t.change_id),
    index("impact_assessments_created_by_idx").on(t.created_by),
  ],
);
export const impact_assessment_results = sqliteTable(
  "impact_assessment_results",
  {
    id: text("id").primaryKey(),
    assessment_id: text("assessment_id")
      .references(() => impact_assessments.id)
      .notNull(),
    item_id: text("item_id")
      .references(() => engineering_change_items.id)
      .notNull(),
    regulation_id: text("regulation_id").references(() => regulations.id),
    rule_id: text("rule_id").references(() => impact_rules.id),
    outcome: text("outcome").notNull(),
    name: text("name").notNull(),
    evidence: text("evidence"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("impact_assessment_results_assessment_id_idx").on(t.assessment_id),
    index("impact_assessment_results_item_id_idx").on(t.item_id),
    index("impact_assessment_results_regulation_id_idx").on(t.regulation_id),
    index("impact_assessment_results_rule_id_idx").on(t.rule_id),
  ],
);
export const test_plans = sqliteTable(
  "test_plans",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    number: text("number").notNull(),
    vehicle_id: text("vehicle_id")
      .references(() => vehicles.id)
      .notNull(),
    regulation_id: text("regulation_id")
      .references(() => regulations.id)
      .notNull(),
    test_id: text("test_id").references(() => tests.id),
    result_id: text("result_id").references(() => impact_assessment_results.id),
    location: text("location"),
    lab: text("lab"),
    inspector: text("inspector"),
    authority: text("authority"),
    witness: text("witness"),
    samples: text("samples"),
    quantity: integer("quantity"),
    cost: real("cost"),
    currency: text("currency"),
    planned: text("planned"),
    owner: text("owner"),
    status: text("status").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("test_plans_vehicle_id_idx").on(t.vehicle_id),
    index("test_plans_regulation_id_idx").on(t.regulation_id),
    index("test_plans_test_id_idx").on(t.test_id),
    index("test_plans_result_id_idx").on(t.result_id),
    uniqueIndex("test_plans_unique").on(t.number),
  ],
);
export const test_results = sqliteTable(
  "test_results",
  {
    id: text("id").primaryKey(),
    plan_id: text("plan_id")
      .references(() => test_plans.id)
      .notNull(),
    name: text("name").notNull(),
    date: text("date").notNull(),
    outcome: text("outcome").notNull(),
    document_id: text("document_id").references(() => documents.id),
    notes: text("notes"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("test_results_plan_id_idx").on(t.plan_id),
    index("test_results_document_id_idx").on(t.document_id),
  ],
);
export const attachments = sqliteTable(
  "attachments",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    object_key: text("object_key").notNull(),
    mime: text("mime"),
    size: integer("size"),
    change_id: text("change_id").references(() => engineering_changes.id),
    plan_id: text("plan_id").references(() => test_plans.id),
    document_id: text("document_id").references(() => documents.id),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [
    index("attachments_change_id_idx").on(t.change_id),
    index("attachments_plan_id_idx").on(t.plan_id),
    index("attachments_document_id_idx").on(t.document_id),
  ],
);
export const assistant_reviews = sqliteTable(
  "assistant_reviews",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    mode: text("mode"),
    answer: text("answer").notNull(),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [],
);
export const audit_logs = sqliteTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entity_id: text("entity_id").notNull(),
    old_data: text("old_data"),
    new_data: text("new_data"),
    at: text("at").notNull(),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [],
);
export const seed_log = sqliteTable("seed_log", {
  id: text("id").primaryKey(),
});

export const change_regulations = sqliteTable(
  "change_regulations",
  {
    id: text("id").primaryKey(),
    change_id: text("change_id")
      .notNull()
      .references(() => engineering_changes.id),
    version_id: text("version_id")
      .notNull()
      .references(() => regulation_versions.id),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [uniqueIndex("change_regulations_pair").on(t.change_id, t.version_id)],
);

export const rule_tests = sqliteTable(
  "rule_tests",
  {
    id: text("id").primaryKey(),
    rule_id: text("rule_id")
      .notNull()
      .references(() => impact_rules.id),
    test_id: text("test_id")
      .notNull()
      .references(() => tests.id),
    name: text("name").notNull(),
    review: text("review"),
    stamp: integer("stamp").notNull().default(1),
  },
  (t) => [uniqueIndex("rule_tests_pair").on(t.rule_id, t.test_id)],
);
