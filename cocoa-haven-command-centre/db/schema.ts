import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: text("id").primaryKey(), category: text("category").notNull(), name: text("name").notNull(),
  description: text("description").notNull().default(""), priceCents: integer("price_cents"), badge: text("badge"),
  available: integer("available", { mode: "boolean" }).notNull().default(true), sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (table) => [index("products_category_idx").on(table.category), index("products_available_idx").on(table.available)]);

export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(), orderNumber: text("order_number").notNull(), customerPhone: text("customer_phone").notNull(),
  customerName: text("customer_name").notNull(), whatsappProfileName: text("whatsapp_profile_name"), status: text("status").notNull().default("new"),
  collectionLocation: text("collection_location").notNull(), collectionDate: text("collection_date").notNull(), collectionTime: text("collection_time").notNull(),
  subtotalCents: integer("subtotal_cents"), totalCents: integer("total_cents"), quoteRequired: integer("quote_required", { mode: "boolean" }).notNull().default(false),
  notes: text("notes").notNull().default(""), source: text("source").notNull().default("whatsapp"), isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  acceptedAt: integer("accepted_at", { mode: "timestamp_ms" }), readyAt: integer("ready_at", { mode: "timestamp_ms" }),
}, (table) => [uniqueIndex("orders_order_number_uidx").on(table.orderNumber), index("orders_status_idx").on(table.status), index("orders_customer_phone_idx").on(table.customerPhone), index("orders_collection_date_idx").on(table.collectionDate)]);

export const orderItems = sqliteTable("order_items", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").references(() => products.id, { onDelete: "set null" }), productName: text("product_name").notNull(),
  unitPriceCents: integer("unit_price_cents"), quantity: integer("quantity").notNull(), lineTotalCents: integer("line_total_cents"), notes: text("notes").notNull().default(""),
}, (table) => [index("order_items_order_id_idx").on(table.orderId)]);

export const customers = sqliteTable("customers", {
  phone: text("phone").primaryKey(), name: text("name").notNull(), whatsappProfileName: text("whatsapp_profile_name"),
  orderCount: integer("order_count").notNull().default(0), totalSpendCents: integer("total_spend_cents").notNull().default(0),
  lastOrderAt: integer("last_order_at", { mode: "timestamp_ms" }), notes: text("notes").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const botSessions = sqliteTable("bot_sessions", {
  phone: text("phone").primaryKey(), state: text("state").notNull().default("start"), cartJson: text("cart_json").notNull().default("[]"),
  draftJson: text("draft_json").notNull().default("{}"), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const messages = sqliteTable("messages", {
  id: text("id").primaryKey(), phone: text("phone").notNull(), orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
  direction: text("direction").notNull(), kind: text("kind").notNull(), body: text("body").notNull().default(""), whatsappMessageId: text("whatsapp_message_id"),
  status: text("status").notNull().default("received"), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (table) => [uniqueIndex("messages_whatsapp_id_uidx").on(table.whatsappMessageId), index("messages_phone_idx").on(table.phone)]);

export const orderEvents = sqliteTable("order_events", {
  id: text("id").primaryKey(), orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }), event: text("event").notNull(),
  detail: text("detail").notNull().default(""), actor: text("actor").notNull().default("system"), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
}, (table) => [index("order_events_order_id_idx").on(table.orderId)]);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(), value: text("value").notNull(), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
