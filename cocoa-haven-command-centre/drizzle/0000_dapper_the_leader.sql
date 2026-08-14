CREATE TABLE `bot_sessions` (
	`phone` text PRIMARY KEY NOT NULL,
	`state` text DEFAULT 'start' NOT NULL,
	`cart_json` text DEFAULT '[]' NOT NULL,
	`draft_json` text DEFAULT '{}' NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`phone` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`whatsapp_profile_name` text,
	`order_count` integer DEFAULT 0 NOT NULL,
	`total_spend_cents` integer DEFAULT 0 NOT NULL,
	`last_order_at` integer,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` text PRIMARY KEY NOT NULL,
	`phone` text NOT NULL,
	`order_id` text,
	`direction` text NOT NULL,
	`kind` text NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`whatsapp_message_id` text,
	`status` text DEFAULT 'received' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `messages_whatsapp_id_uidx` ON `messages` (`whatsapp_message_id`);--> statement-breakpoint
CREATE INDEX `messages_phone_idx` ON `messages` (`phone`);--> statement-breakpoint
CREATE TABLE `order_events` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`event` text NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`actor` text DEFAULT 'system' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `order_events_order_id_idx` ON `order_events` (`order_id`);--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`product_id` text,
	`product_name` text NOT NULL,
	`unit_price_cents` integer,
	`quantity` integer NOT NULL,
	`line_total_cents` integer,
	`notes` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `order_items_order_id_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`order_number` text NOT NULL,
	`customer_phone` text NOT NULL,
	`customer_name` text NOT NULL,
	`whatsapp_profile_name` text,
	`status` text DEFAULT 'new' NOT NULL,
	`collection_location` text NOT NULL,
	`collection_date` text NOT NULL,
	`collection_time` text NOT NULL,
	`subtotal_cents` integer,
	`total_cents` integer,
	`quote_required` integer DEFAULT false NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`source` text DEFAULT 'whatsapp' NOT NULL,
	`is_demo` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`accepted_at` integer,
	`ready_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_order_number_uidx` ON `orders` (`order_number`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `orders_customer_phone_idx` ON `orders` (`customer_phone`);--> statement-breakpoint
CREATE INDEX `orders_collection_date_idx` ON `orders` (`collection_date`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`category` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`price_cents` integer,
	`badge` text,
	`available` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `products_category_idx` ON `products` (`category`);--> statement-breakpoint
CREATE INDEX `products_available_idx` ON `products` (`available`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
