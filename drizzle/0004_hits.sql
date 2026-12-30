CREATE TABLE `hits` (
	`member_id` integer NOT NULL,
	`kind` text NOT NULL,
	`since` integer NOT NULL,
	`n` integer NOT NULL,
	PRIMARY KEY(`member_id`, `kind`, `since`)
);
--> statement-breakpoint
CREATE INDEX `hits_since_idx` ON `hits` (`since`);