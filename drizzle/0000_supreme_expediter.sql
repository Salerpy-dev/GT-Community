CREATE TABLE `members` (
	`uid` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`nickname` text NOT NULL,
	`ref` text NOT NULL,
	`status` text NOT NULL,
	`joined` text NOT NULL,
	`changed` text NOT NULL,
	`share` text DEFAULT '[]' NOT NULL,
	`totals` text DEFAULT '{}' NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`journal` text
);
--> statement-breakpoint
CREATE TABLE `owner` (
	`slot` integer PRIMARY KEY NOT NULL,
	`uid` text NOT NULL
);
