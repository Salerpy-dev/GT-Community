CREATE TABLE `cheers` (
	`report` text NOT NULL,
	`actor` text NOT NULL,
	PRIMARY KEY(`report`, `actor`),
	FOREIGN KEY (`report`) REFERENCES `reports`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`actor`) REFERENCES `members`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`author` text NOT NULL,
	`day` text NOT NULL,
	`stats` text NOT NULL,
	`updated` text NOT NULL,
	FOREIGN KEY (`author`) REFERENCES `members`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_report_per_day` ON `reports` (`author`,`day`);--> statement-breakpoint
CREATE INDEX `feed_day` ON `reports` (`day`,`updated`);