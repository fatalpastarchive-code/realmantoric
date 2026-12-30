CREATE TABLE `entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`member_id` integer NOT NULL,
	`work_id` integer NOT NULL,
	`status` text NOT NULL,
	`rating` integer,
	`note` text DEFAULT '' NOT NULL,
	`favourite` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`work_id`) REFERENCES `works`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `entries_member_work_idx` ON `entries` (`member_id`,`work_id`);--> statement-breakpoint
CREATE INDEX `entries_work_idx` ON `entries` (`work_id`);--> statement-breakpoint
CREATE TABLE `works` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`creator` text DEFAULT '' NOT NULL,
	`year` integer,
	`slug` text NOT NULL,
	`added_by` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`added_by`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `works_kind_slug_idx` ON `works` (`kind`,`slug`);--> statement-breakpoint
ALTER TABLE `members` ADD `city` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `members` ADD `ask_me` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `threads` ADD `work_id` integer REFERENCES works(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `threads` ADD `rating` integer;