CREATE TABLE `apps` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'idle' NOT NULL,
	`last_deployed_at` text,
	`last_error` text,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE TABLE `service_dependencies` (
	`id` text PRIMARY KEY NOT NULL,
	`service_id` text NOT NULL,
	`dependency_service_id` text NOT NULL,
	`condition` text DEFAULT 'service_started',
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE cascade ON DELETE cascade,
	FOREIGN KEY (`dependency_service_id`) REFERENCES `services`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `service_dependency_service_id_idx` ON `service_dependencies` (`service_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `service_dependencies_serviceId_dependencyServiceId_unique` ON `service_dependencies` (`service_id`,`dependency_service_id`);--> statement-breakpoint
CREATE TABLE `service_env_vars` (
	`id` text PRIMARY KEY NOT NULL,
	`service_id` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`is_secret` integer DEFAULT false,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `service_env_vars_service_id_idx` ON `service_env_vars` (`service_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `service_env_vars_serviceId_key_unique` ON `service_env_vars` (`service_id`,`key`);--> statement-breakpoint
CREATE TABLE `service_networks` (
	`id` text PRIMARY KEY NOT NULL,
	`service_id` text NOT NULL,
	`network_name` text NOT NULL,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `service_network_service_id_idx` ON `service_networks` (`service_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `service_networks_serviceId_networkName_unique` ON `service_networks` (`service_id`,`network_name`);--> statement-breakpoint
CREATE TABLE `service_ports` (
	`id` text PRIMARY KEY NOT NULL,
	`service_id` text NOT NULL,
	`container_port` integer NOT NULL,
	`host_port` integer,
	`protocol` text DEFAULT 'tcp' NOT NULL,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `service_port_service_id_idx` ON `service_ports` (`service_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `service_ports_serviceId_containerPort_unique` ON `service_ports` (`service_id`,`container_port`);--> statement-breakpoint
CREATE TABLE `service_volumes` (
	`id` text PRIMARY KEY NOT NULL,
	`service_id` text NOT NULL,
	`name` text NOT NULL,
	`type` text DEFAULT 'volume' NOT NULL,
	`source` text,
	`target` text NOT NULL,
	`read_only` integer DEFAULT false,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `service_volume_service_id_idx` ON `service_volumes` (`service_id`);--> statement-breakpoint
CREATE TABLE `services` (
	`id` text PRIMARY KEY NOT NULL,
	`app_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`image` text,
	`restart_policy` text DEFAULT 'on-failure' NOT NULL,
	`command` text,
	`limits` text,
	`health_check` text,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`app_id`) REFERENCES `apps`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `service_app_id_idx` ON `services` (`app_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `services_appId_name_unique` ON `services` (`app_id`,`name`);