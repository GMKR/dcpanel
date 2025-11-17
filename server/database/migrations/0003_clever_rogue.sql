CREATE TABLE `deployment_history` (
	`id` text PRIMARY KEY NOT NULL,
	`app_id` text NOT NULL,
	`version` integer NOT NULL,
	`config_snapshot` text NOT NULL,
	`deployment_hash` text NOT NULL,
	`dockerfile` text NOT NULL,
	`docker_image` text,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`rollback_from_id` text,
	`deployed_at` integer,
	`metadata` text,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`app_id`) REFERENCES `apps`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `deployment_history_app_id_idx` ON `deployment_history` (`app_id`);--> statement-breakpoint
CREATE INDEX `deployment_history_hash_idx` ON `deployment_history` (`deployment_hash`);--> statement-breakpoint
CREATE INDEX `deployment_history_status_idx` ON `deployment_history` (`status`);--> statement-breakpoint
CREATE TABLE `secret_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`secret_id` text NOT NULL,
	`value` text NOT NULL,
	`version` integer NOT NULL,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`secret_id`) REFERENCES `secrets`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `secret_version_secret_id_idx` ON `secret_versions` (`secret_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `secret_versions_secretId_version_unique` ON `secret_versions` (`secret_id`,`version`);--> statement-breakpoint
CREATE TABLE `secrets` (
	`id` text PRIMARY KEY NOT NULL,
	`app_id` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`app_id`) REFERENCES `apps`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `secret_app_id_idx` ON `secrets` (`app_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `secrets_appId_key_unique` ON `secrets` (`app_id`,`key`);--> statement-breakpoint
ALTER TABLE `apps` ADD `active_deployment_history_id` text;