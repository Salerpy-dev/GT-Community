CREATE TABLE IF NOT EXISTS `groups` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`owner_uid` text NOT NULL,
	`invite_code` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`owner_uid`) REFERENCES `members`(`uid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `groups_invite_code_unique` ON `groups` (`invite_code`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `group_members` (
	`group_id` text NOT NULL,
	`uid` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`joined` text NOT NULL,
	PRIMARY KEY(`group_id`, `uid`),
	FOREIGN KEY (`group_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uid`) REFERENCES `members`(`uid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `group_members_uid` ON `group_members` (`uid`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `group_challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`group_id` text NOT NULL,
	`title` text NOT NULL,
	`start_day` text NOT NULL,
	`days` integer NOT NULL,
	`tasks_json` text NOT NULL,
	`created_by` text NOT NULL,
	`created` text NOT NULL,
	FOREIGN KEY (`group_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `members`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `group_challenges_group` ON `group_challenges` (`group_id`, `created`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `challenge_checkins` (
	`challenge_id` text NOT NULL,
	`uid` text NOT NULL,
	`day` text NOT NULL,
	`done_json` text NOT NULL,
	`points` integer DEFAULT 0 NOT NULL,
	`updated` text NOT NULL,
	PRIMARY KEY(`challenge_id`, `uid`, `day`),
	FOREIGN KEY (`challenge_id`) REFERENCES `group_challenges`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uid`) REFERENCES `members`(`uid`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `challenge_checkins_user` ON `challenge_checkins` (`challenge_id`, `uid`);
