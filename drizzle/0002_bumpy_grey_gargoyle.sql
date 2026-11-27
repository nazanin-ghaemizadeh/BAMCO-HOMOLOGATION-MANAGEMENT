CREATE TABLE `rule_tests` (
	`id` text PRIMARY KEY NOT NULL,
	`rule_id` text NOT NULL,
	`test_id` text NOT NULL,
	`name` text NOT NULL,
	`review` text,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`rule_id`) REFERENCES `impact_rules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`test_id`) REFERENCES `tests`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rule_tests_pair` ON `rule_tests` (`rule_id`,`test_id`);