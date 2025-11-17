CREATE TABLE `docker_registries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`registry_type` text NOT NULL,
	`registry_url` text NOT NULL,
	`username` text,
	`password` text,
	`email` text,
	`is_default` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX `docker_registries_is_default_idx` ON `docker_registries` (`is_default`);--> statement-breakpoint
ALTER TABLE `services` ADD `registry_id` text REFERENCES docker_registries(id);--> statement-breakpoint
CREATE INDEX `service_registry_id_idx` ON `services` (`registry_id`);