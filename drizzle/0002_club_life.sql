CREATE TABLE `entry_respects` (
	`entry_id` integer NOT NULL,
	`member_id` integer NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`entry_id`, `member_id`),
	FOREIGN KEY (`entry_id`) REFERENCES `entries`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `saves` (
	`member_id` integer NOT NULL,
	`thread_id` integer NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`member_id`, `thread_id`),
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`thread_id`) REFERENCES `threads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `switches` (
	`id` text PRIMARY KEY NOT NULL,
	`on` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tours` (
	`guest_id` integer PRIMARY KEY NOT NULL,
	`host_id` integer NOT NULL,
	`stars` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`guest_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`host_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tours_host_idx` ON `tours` (`host_id`);--> statement-breakpoint
CREATE TABLE `verdicts` (
	`thread_id` integer NOT NULL,
	`member_id` integer NOT NULL,
	`useful` integer NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`thread_id`, `member_id`),
	FOREIGN KEY (`thread_id`) REFERENCES `threads`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `words` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`term` text NOT NULL,
	`slug` text NOT NULL,
	`meaning` text NOT NULL,
	`added_by` integer,
	`approved` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`added_by`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `words_slug_unique` ON `words` (`slug`);--> statement-breakpoint
ALTER TABLE `members` ADD `hosting` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `notices` ADD `work_id` integer REFERENCES works(id);--> statement-breakpoint
ALTER TABLE `threads` ADD `tag` text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX `threads_tag_idx` ON `threads` (`tag`,`id`);