CREATE TABLE `login_code_requests` (
	`id` integer PRIMARY KEY NOT NULL,
	`client_hash` text NOT NULL,
	`requested_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `login_code_requests_time_idx` ON `login_code_requests` (`requested_at`);--> statement-breakpoint
CREATE INDEX `login_code_requests_client_time_idx` ON `login_code_requests` (`client_hash`,`requested_at`);