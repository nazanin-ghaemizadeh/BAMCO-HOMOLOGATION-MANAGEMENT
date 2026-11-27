CREATE TABLE `assemblies` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`en` text,
	`subsystem_id` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`subsystem_id`) REFERENCES `subsystems`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `assemblies_subsystem_id_idx` ON `assemblies` (`subsystem_id`);--> statement-breakpoint
CREATE TABLE `assistant_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`mode` text,
	`answer` text NOT NULL,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`object_key` text NOT NULL,
	`mime` text,
	`size` integer,
	`change_id` text,
	`plan_id` text,
	`document_id` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`change_id`) REFERENCES `engineering_changes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`plan_id`) REFERENCES `test_plans`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `attachments_change_id_idx` ON `attachments` (`change_id`);--> statement-breakpoint
CREATE INDEX `attachments_plan_id_idx` ON `attachments` (`plan_id`);--> statement-breakpoint
CREATE INDEX `attachments_document_id_idx` ON `attachments` (`document_id`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`entity` text NOT NULL,
	`entity_id` text NOT NULL,
	`old_data` text,
	`new_data` text,
	`at` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `certificates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`vehicle_id` text NOT NULL,
	`version_id` text NOT NULL,
	`document_id` text NOT NULL,
	`scope` text NOT NULL,
	`authority` text,
	`date` text,
	`expiry` text,
	`status` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `certificates_vehicle_id_idx` ON `certificates` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `certificates_version_id_idx` ON `certificates` (`version_id`);--> statement-breakpoint
CREATE INDEX `certificates_document_id_idx` ON `certificates` (`document_id`);--> statement-breakpoint
CREATE TABLE `change_baselines` (
	`id` text PRIMARY KEY NOT NULL,
	`change_id` text NOT NULL,
	`certificate_id` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`change_id`) REFERENCES `engineering_changes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`certificate_id`) REFERENCES `certificates`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `change_baselines_change_id_idx` ON `change_baselines` (`change_id`);--> statement-breakpoint
CREATE INDEX `change_baselines_certificate_id_idx` ON `change_baselines` (`certificate_id`);--> statement-breakpoint
CREATE TABLE `component_parameters` (
	`id` text PRIMARY KEY NOT NULL,
	`component_id` text NOT NULL,
	`name` text NOT NULL,
	`en` text,
	`unit` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`component_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `component_parameters_component_id_idx` ON `component_parameters` (`component_id`);--> statement-breakpoint
CREATE TABLE `components` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`en` text,
	`code` text,
	`assembly_id` text NOT NULL,
	`sensitivity` text,
	`changes` text,
	`docs` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`assembly_id`) REFERENCES `assemblies`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `components_assembly_id_idx` ON `components` (`assembly_id`);--> statement-breakpoint
CREATE TABLE `dependencies` (
	`id` text PRIMARY KEY NOT NULL,
	`component_id` text NOT NULL,
	`dependent_id` text NOT NULL,
	`name` text NOT NULL,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`component_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`dependent_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `dependencies_component_id_idx` ON `dependencies` (`component_id`);--> statement-breakpoint
CREATE INDEX `dependencies_dependent_id_idx` ON `dependencies` (`dependent_id`);--> statement-breakpoint
CREATE TABLE `document_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`document_id` text NOT NULL,
	`name` text NOT NULL,
	`date` text,
	`body` text,
	`clause` text,
	`version_id` text,
	`file_id` text,
	`notes` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `document_revisions_document_id_idx` ON `document_revisions` (`document_id`);--> statement-breakpoint
CREATE INDEX `document_revisions_version_id_idx` ON `document_revisions` (`version_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `document_revisions_unique` ON `document_revisions` (`document_id`,`name`);--> statement-breakpoint
CREATE TABLE `documents` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`number` text,
	`vehicle_id` text,
	`regulation_id` text,
	`component_id` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`component_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `documents_vehicle_id_idx` ON `documents` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `documents_regulation_id_idx` ON `documents` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `documents_component_id_idx` ON `documents` (`component_id`);--> statement-breakpoint
CREATE TABLE `engineering_change_items` (
	`id` text PRIMARY KEY NOT NULL,
	`change_id` text NOT NULL,
	`component_id` text NOT NULL,
	`kind` text NOT NULL,
	`parameter` text NOT NULL,
	`old_value` text NOT NULL,
	`new_value` text NOT NULL,
	`old_part` text,
	`new_part` text,
	`old_supplier` text,
	`new_supplier` text,
	`exception_state` text,
	`authority` text,
	`dependency` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`change_id`) REFERENCES `engineering_changes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`component_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `engineering_change_items_change_id_idx` ON `engineering_change_items` (`change_id`);--> statement-breakpoint
CREATE INDEX `engineering_change_items_component_id_idx` ON `engineering_change_items` (`component_id`);--> statement-breakpoint
CREATE TABLE `engineering_changes` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`vehicle_id` text NOT NULL,
	`type_id` text,
	`variant_id` text,
	`vehicle_version_id` text,
	`market` text NOT NULL,
	`category` text NOT NULL,
	`reason` text NOT NULL,
	`date` text,
	`status` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`type_id`) REFERENCES `vehicle_types`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`variant_id`) REFERENCES `vehicle_variants`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vehicle_version_id`) REFERENCES `vehicle_versions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `engineering_changes_vehicle_id_idx` ON `engineering_changes` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `engineering_changes_type_id_idx` ON `engineering_changes` (`type_id`);--> statement-breakpoint
CREATE INDEX `engineering_changes_variant_id_idx` ON `engineering_changes` (`variant_id`);--> statement-breakpoint
CREATE INDEX `engineering_changes_vehicle_version_id_idx` ON `engineering_changes` (`vehicle_version_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `engineering_changes_unique` ON `engineering_changes` (`name`);--> statement-breakpoint
CREATE TABLE `impact_assessment_results` (
	`id` text PRIMARY KEY NOT NULL,
	`assessment_id` text NOT NULL,
	`item_id` text NOT NULL,
	`regulation_id` text,
	`rule_id` text,
	`outcome` text NOT NULL,
	`name` text NOT NULL,
	`evidence` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`assessment_id`) REFERENCES `impact_assessments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`item_id`) REFERENCES `engineering_change_items`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`rule_id`) REFERENCES `impact_rules`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `impact_assessment_results_assessment_id_idx` ON `impact_assessment_results` (`assessment_id`);--> statement-breakpoint
CREATE INDEX `impact_assessment_results_item_id_idx` ON `impact_assessment_results` (`item_id`);--> statement-breakpoint
CREATE INDEX `impact_assessment_results_regulation_id_idx` ON `impact_assessment_results` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `impact_assessment_results_rule_id_idx` ON `impact_assessment_results` (`rule_id`);--> statement-breakpoint
CREATE TABLE `impact_assessments` (
	`id` text PRIMARY KEY NOT NULL,
	`change_id` text NOT NULL,
	`name` text NOT NULL,
	`created_by` text NOT NULL,
	`date` text,
	`context` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`change_id`) REFERENCES `engineering_changes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `impact_assessments_change_id_idx` ON `impact_assessments` (`change_id`);--> statement-breakpoint
CREATE INDEX `impact_assessments_created_by_idx` ON `impact_assessments` (`created_by`);--> statement-breakpoint
CREATE TABLE `impact_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`regulation_id` text NOT NULL,
	`version_id` text NOT NULL,
	`component_id` text NOT NULL,
	`kind` text,
	`parameter` text NOT NULL,
	`operator` text NOT NULL,
	`threshold` text,
	`category` text NOT NULL,
	`market` text,
	`scope` text NOT NULL,
	`exceptions` text,
	`authority` text,
	`dependency` text,
	`outcome` text NOT NULL,
	`reason` text NOT NULL,
	`action` text,
	`report` text,
	`docs` text,
	`revision` text,
	`extension` text,
	`new_approval` text,
	`inquiry` text,
	`classification` text,
	`clause` text NOT NULL,
	`source_id` text NOT NULL,
	`checked` text NOT NULL,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`component_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `impact_rules_regulation_id_idx` ON `impact_rules` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `impact_rules_version_id_idx` ON `impact_rules` (`version_id`);--> statement-breakpoint
CREATE INDEX `impact_rules_component_id_idx` ON `impact_rules` (`component_id`);--> statement-breakpoint
CREATE INDEX `impact_rules_source_id_idx` ON `impact_rules` (`source_id`);--> statement-breakpoint
CREATE TABLE `national_mappings` (
	`id` text PRIMARY KEY NOT NULL,
	`national_id` text NOT NULL,
	`regulation_id` text NOT NULL,
	`edition` text,
	`condition` text,
	`clause` text,
	`source_id` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`national_id`) REFERENCES `national_standards`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `national_mappings_national_id_idx` ON `national_mappings` (`national_id`);--> statement-breakpoint
CREATE INDEX `national_mappings_regulation_id_idx` ON `national_mappings` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `national_mappings_source_id_idx` ON `national_mappings` (`source_id`);--> statement-breakpoint
CREATE TABLE `national_standards` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`name` text NOT NULL,
	`edition` text,
	`category` text,
	`status` text,
	`date` text,
	`foreign_terms` text,
	`testing` text,
	`witness` text,
	`circular` text,
	`source_id` text,
	`clause` text,
	`checked` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `national_standards_source_id_idx` ON `national_standards` (`source_id`);--> statement-breakpoint
CREATE TABLE `official_sources` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`pdf` text,
	`checked` text,
	`stamp` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `regulation_applicability` (
	`id` text PRIMARY KEY NOT NULL,
	`regulation_id` text NOT NULL,
	`version_id` text,
	`name` text NOT NULL,
	`scope` text,
	`source_id` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `regulation_applicability_regulation_id_idx` ON `regulation_applicability` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `regulation_applicability_version_id_idx` ON `regulation_applicability` (`version_id`);--> statement-breakpoint
CREATE INDEX `regulation_applicability_source_id_idx` ON `regulation_applicability` (`source_id`);--> statement-breakpoint
CREATE TABLE `regulation_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`regulation_id` text NOT NULL,
	`category_id` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `regulation_categories_regulation_id_idx` ON `regulation_categories` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `regulation_categories_category_id_idx` ON `regulation_categories` (`category_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `regulation_categories_unique` ON `regulation_categories` (`regulation_id`,`category_id`);--> statement-breakpoint
CREATE TABLE `regulation_clauses` (
	`id` text PRIMARY KEY NOT NULL,
	`version_id` text NOT NULL,
	`number` text NOT NULL,
	`name` text NOT NULL,
	`kind` text,
	`body` text NOT NULL,
	`source_id` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `regulation_clauses_version_id_idx` ON `regulation_clauses` (`version_id`);--> statement-breakpoint
CREATE INDEX `regulation_clauses_source_id_idx` ON `regulation_clauses` (`source_id`);--> statement-breakpoint
CREATE TABLE `regulation_component_mapping` (
	`id` text PRIMARY KEY NOT NULL,
	`component_id` text NOT NULL,
	`regulation_id` text NOT NULL,
	`version_id` text,
	`level` text NOT NULL,
	`reason` text NOT NULL,
	`parameters` text,
	`changes` text,
	`tests` text,
	`clause` text,
	`source_id` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`component_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `regulation_component_mapping_component_id_idx` ON `regulation_component_mapping` (`component_id`);--> statement-breakpoint
CREATE INDEX `regulation_component_mapping_regulation_id_idx` ON `regulation_component_mapping` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `regulation_component_mapping_version_id_idx` ON `regulation_component_mapping` (`version_id`);--> statement-breakpoint
CREATE INDEX `regulation_component_mapping_source_id_idx` ON `regulation_component_mapping` (`source_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `regulation_component_mapping_unique` ON `regulation_component_mapping` (`component_id`,`regulation_id`,`version_id`);--> statement-breakpoint
CREATE TABLE `regulation_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`regulation_id` text NOT NULL,
	`name` text NOT NULL,
	`series` text,
	`supplement` text,
	`corrigendum` text,
	`date` text,
	`transition` text,
	`difference` text,
	`replacement` text,
	`source_id` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`replacement`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `regulation_versions_regulation_id_idx` ON `regulation_versions` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `regulation_versions_replacement_idx` ON `regulation_versions` (`replacement`);--> statement-breakpoint
CREATE INDEX `regulation_versions_source_id_idx` ON `regulation_versions` (`source_id`);--> statement-breakpoint
CREATE TABLE `regulations` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`name` text NOT NULL,
	`en` text,
	`summary` text,
	`topic` text,
	`level` text,
	`status` text,
	`series` text,
	`scope` text,
	`source_id` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `regulations_source_id_idx` ON `regulations` (`source_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `regulations_unique` ON `regulations` (`number`);--> statement-breakpoint
CREATE TABLE `roles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `seed_log` (
	`id` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `subsystems` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`en` text,
	`system_id` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`system_id`) REFERENCES `systems`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `subsystems_system_id_idx` ON `subsystems` (`system_id`);--> statement-breakpoint
CREATE TABLE `systems` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`en` text,
	`stamp` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `test_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`number` text NOT NULL,
	`vehicle_id` text NOT NULL,
	`regulation_id` text NOT NULL,
	`test_id` text,
	`result_id` text,
	`location` text,
	`lab` text,
	`inspector` text,
	`authority` text,
	`witness` text,
	`samples` text,
	`quantity` integer,
	`cost` real,
	`currency` text,
	`planned` text,
	`owner` text,
	`status` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`test_id`) REFERENCES `tests`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`result_id`) REFERENCES `impact_assessment_results`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `test_plans_vehicle_id_idx` ON `test_plans` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `test_plans_regulation_id_idx` ON `test_plans` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `test_plans_test_id_idx` ON `test_plans` (`test_id`);--> statement-breakpoint
CREATE INDEX `test_plans_result_id_idx` ON `test_plans` (`result_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `test_plans_unique` ON `test_plans` (`number`);--> statement-breakpoint
CREATE TABLE `test_requirements` (
	`id` text PRIMARY KEY NOT NULL,
	`test_id` text NOT NULL,
	`clause_id` text NOT NULL,
	`name` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`test_id`) REFERENCES `tests`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`clause_id`) REFERENCES `regulation_clauses`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `test_requirements_test_id_idx` ON `test_requirements` (`test_id`);--> statement-breakpoint
CREATE INDEX `test_requirements_clause_id_idx` ON `test_requirements` (`clause_id`);--> statement-breakpoint
CREATE TABLE `test_results` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`name` text NOT NULL,
	`date` text NOT NULL,
	`outcome` text NOT NULL,
	`document_id` text,
	`notes` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`plan_id`) REFERENCES `test_plans`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `test_results_plan_id_idx` ON `test_results` (`plan_id`);--> statement-breakpoint
CREATE INDEX `test_results_document_id_idx` ON `test_results` (`document_id`);--> statement-breakpoint
CREATE TABLE `tests` (
	`id` text PRIMARY KEY NOT NULL,
	`regulation_id` text NOT NULL,
	`version_id` text NOT NULL,
	`name` text NOT NULL,
	`en` text,
	`objective` text,
	`method` text,
	`conditions` text,
	`equipment` text,
	`samples` text,
	`acceptance` text,
	`destructive` text,
	`level` text,
	`clause` text,
	`source_id` text,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `official_sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `tests_regulation_id_idx` ON `tests` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `tests_version_id_idx` ON `tests` (`version_id`);--> statement-breakpoint
CREATE INDEX `tests_source_id_idx` ON `tests` (`source_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`role_id` text NOT NULL,
	`email` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `users_role_id_idx` ON `users` (`role_id`);--> statement-breakpoint
CREATE TABLE `vehicle_bom` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`vehicle_version_id` text,
	`component_id` text NOT NULL,
	`code` text NOT NULL,
	`quantity` integer,
	`supplier` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vehicle_version_id`) REFERENCES `vehicle_versions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`component_id`) REFERENCES `components`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `vehicle_bom_vehicle_id_idx` ON `vehicle_bom` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `vehicle_bom_vehicle_version_id_idx` ON `vehicle_bom` (`vehicle_version_id`);--> statement-breakpoint
CREATE INDEX `vehicle_bom_component_id_idx` ON `vehicle_bom` (`component_id`);--> statement-breakpoint
CREATE TABLE `vehicle_regulations` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`regulation_id` text NOT NULL,
	`version_id` text,
	`status` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`regulation_id`) REFERENCES `regulations`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `vehicle_regulations_vehicle_id_idx` ON `vehicle_regulations` (`vehicle_id`);--> statement-breakpoint
CREATE INDEX `vehicle_regulations_regulation_id_idx` ON `vehicle_regulations` (`regulation_id`);--> statement-breakpoint
CREATE INDEX `vehicle_regulations_version_id_idx` ON `vehicle_regulations` (`version_id`);--> statement-breakpoint
CREATE TABLE `vehicle_types` (
	`id` text PRIMARY KEY NOT NULL,
	`vehicle_id` text NOT NULL,
	`name` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `vehicle_types_vehicle_id_idx` ON `vehicle_types` (`vehicle_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vehicle_types_unique` ON `vehicle_types` (`vehicle_id`,`name`);--> statement-breakpoint
CREATE TABLE `vehicle_variants` (
	`id` text PRIMARY KEY NOT NULL,
	`type_id` text NOT NULL,
	`name` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`type_id`) REFERENCES `vehicle_types`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `vehicle_variants_type_id_idx` ON `vehicle_variants` (`type_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vehicle_variants_unique` ON `vehicle_variants` (`type_id`,`name`);--> statement-breakpoint
CREATE TABLE `vehicle_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`variant_id` text NOT NULL,
	`name` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`variant_id`) REFERENCES `vehicle_variants`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `vehicle_versions_variant_id_idx` ON `vehicle_versions` (`variant_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `vehicle_versions_unique` ON `vehicle_versions` (`variant_id`,`name`);--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`commercial` text,
	`manufacturer` text,
	`category` text NOT NULL,
	`powertrain` text,
	`specs` text,
	`markets` text,
	`stamp` integer DEFAULT 1 NOT NULL
);
