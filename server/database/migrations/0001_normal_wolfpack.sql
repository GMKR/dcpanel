CREATE TABLE `service_routes` (
	`id` text PRIMARY KEY NOT NULL,
	`service_id` text NOT NULL,
	`type` text DEFAULT 'domain' NOT NULL,
	`domain` text,
	`path` text,
	`priority` integer DEFAULT 0,
	`tls_enabled` integer DEFAULT true,
	`target_port` integer NOT NULL,
	`strip_prefix` integer DEFAULT false,
	`created_at` integer DEFAULT CURRENT_TIMESTAMP,
	`updated_at` integer DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON UPDATE cascade ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `service_route_service_id_idx` ON `service_routes` (`service_id`);--> statement-breakpoint
CREATE INDEX `service_route_domain_idx` ON `service_routes` (`domain`);--> statement-breakpoint
CREATE UNIQUE INDEX `service_routes_domain_path_unique` ON `service_routes` (`domain`,`path`);