CREATE TABLE `change_regulations` (
	`id` text PRIMARY KEY NOT NULL,
	`change_id` text NOT NULL,
	`version_id` text NOT NULL,
	`stamp` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`change_id`) REFERENCES `engineering_changes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`version_id`) REFERENCES `regulation_versions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `change_regulations_pair` ON `change_regulations` (`change_id`,`version_id`);