CREATE TABLE `documents` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`load_id` integer NOT NULL,
	`type` text NOT NULL,
	`file_name` text NOT NULL,
	`file_url` text NOT NULL,
	`notes` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `load_lifecycle` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`load_id` integer NOT NULL,
	`status` text NOT NULL,
	`gps_lat` real,
	`gps_lng` real,
	`notes` text,
	`detention_minutes` integer,
	`created_at` text NOT NULL
);
