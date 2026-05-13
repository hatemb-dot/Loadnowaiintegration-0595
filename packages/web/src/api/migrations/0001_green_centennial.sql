CREATE TABLE `load_actions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`load_id` integer NOT NULL,
	`action` text NOT NULL,
	`counter_amount` real,
	`notes` text,
	`status` text NOT NULL,
	`created_at` text NOT NULL
);
