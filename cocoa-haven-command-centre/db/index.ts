import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

let initialization: Promise<void> | null = null;

export async function getDb() {
  const { env } = await import("cloudflare:workers");
  if (!env.DB) {
    throw new Error(
      "Cloudflare D1 binding `DB` is unavailable. Set the `d1` field in .openai/hosting.json to `DB` or let your control plane inject the real binding values before using the database."
    );
  }

  if (!initialization) initialization = initializeDatabase(env.DB);
  try {
    await initialization;
  } catch (error) {
    initialization = null;
    throw error;
  }

  return drizzle(env.DB, { schema });
}

async function initializeDatabase(database: D1Database) {
  const statements = [
    `CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      price_cents INTEGER,
      cost_cents INTEGER,
      badge TEXT,
      available INTEGER DEFAULT 1 NOT NULL,
      sort_order INTEGER DEFAULT 0 NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS products_category_idx ON products (category)",
    "CREATE INDEX IF NOT EXISTS products_available_idx ON products (available)",
    `CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY NOT NULL,
      order_number TEXT NOT NULL,
      invoice_number TEXT,
      customer_phone TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      whatsapp_profile_name TEXT,
      status TEXT DEFAULT 'new' NOT NULL,
      collection_location TEXT NOT NULL,
      collection_date TEXT NOT NULL,
      collection_time TEXT NOT NULL,
      subtotal_cents INTEGER,
      total_cents INTEGER,
      paid_cents INTEGER DEFAULT 0 NOT NULL,
      quote_required INTEGER DEFAULT 0 NOT NULL,
      notes TEXT DEFAULT '' NOT NULL,
      source TEXT DEFAULT 'whatsapp' NOT NULL,
      is_demo INTEGER DEFAULT 0 NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      accepted_at INTEGER,
      ready_at INTEGER
    )`,
    "CREATE UNIQUE INDEX IF NOT EXISTS orders_order_number_uidx ON orders (order_number)",
    "CREATE UNIQUE INDEX IF NOT EXISTS orders_invoice_number_uidx ON orders (invoice_number)",
    "CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status)",
    "CREATE INDEX IF NOT EXISTS orders_customer_phone_idx ON orders (customer_phone)",
    "CREATE INDEX IF NOT EXISTS orders_collection_date_idx ON orders (collection_date)",
    `CREATE TABLE IF NOT EXISTS customers (
      phone TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      whatsapp_profile_name TEXT,
      order_count INTEGER DEFAULT 0 NOT NULL,
      total_spend_cents INTEGER DEFAULT 0 NOT NULL,
      last_order_at INTEGER,
      notes TEXT DEFAULT '' NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS bot_sessions (
      phone TEXT PRIMARY KEY NOT NULL,
      state TEXT DEFAULT 'start' NOT NULL,
      cart_json TEXT DEFAULT '[]' NOT NULL,
      draft_json TEXT DEFAULT '{}' NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY NOT NULL,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      unit_price_cents INTEGER,
      quantity INTEGER NOT NULL,
      line_total_cents INTEGER,
      notes TEXT DEFAULT '' NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id)",
    `CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY NOT NULL,
      phone TEXT NOT NULL,
      order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
      direction TEXT NOT NULL,
      kind TEXT NOT NULL,
      body TEXT DEFAULT '' NOT NULL,
      whatsapp_message_id TEXT,
      status TEXT DEFAULT 'received' NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    "CREATE UNIQUE INDEX IF NOT EXISTS messages_whatsapp_id_uidx ON messages (whatsapp_message_id)",
    "CREATE INDEX IF NOT EXISTS messages_phone_idx ON messages (phone)",
    `CREATE TABLE IF NOT EXISTS order_events (
      id TEXT PRIMARY KEY NOT NULL,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      event TEXT NOT NULL,
      detail TEXT DEFAULT '' NOT NULL,
      actor TEXT DEFAULT 'system' NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS order_events_order_id_idx ON order_events (order_id)",
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY NOT NULL,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      amount_cents INTEGER NOT NULL,
      method TEXT DEFAULT 'eft' NOT NULL,
      reference TEXT DEFAULT '' NOT NULL,
      note TEXT DEFAULT '' NOT NULL,
      proof_key TEXT,
      proof_filename TEXT,
      recorded_by TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS payments_order_id_idx ON payments (order_id)",
    `CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      supplier TEXT NOT NULL,
      category TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      note TEXT DEFAULT '' NOT NULL,
      recorded_by TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS expenses_date_idx ON expenses (date)",
    `CREATE TABLE IF NOT EXISTS ledger_entries (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      reference TEXT NOT NULL,
      account TEXT NOT NULL,
      description TEXT DEFAULT '' NOT NULL,
      debit_cents INTEGER DEFAULT 0 NOT NULL,
      credit_cents INTEGER DEFAULT 0 NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    "CREATE INDEX IF NOT EXISTS ledger_entries_account_idx ON ledger_entries (account)",
    "CREATE INDEX IF NOT EXISTS ledger_entries_date_idx ON ledger_entries (date)",
    "CREATE INDEX IF NOT EXISTS ledger_entries_reference_idx ON ledger_entries (reference)",
    `CREATE TABLE IF NOT EXISTS credit_notes (
      id TEXT PRIMARY KEY NOT NULL,
      credit_note_number TEXT NOT NULL,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      amount_cents INTEGER NOT NULL,
      reason TEXT DEFAULT '' NOT NULL,
      issued_by TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    "CREATE UNIQUE INDEX IF NOT EXISTS credit_notes_number_uidx ON credit_notes (credit_note_number)",
    "CREATE INDEX IF NOT EXISTS credit_notes_order_id_idx ON credit_notes (order_id)",
    `CREATE TABLE IF NOT EXISTS staff_members (
      email TEXT PRIMARY KEY NOT NULL,
      role TEXT DEFAULT 'staff' NOT NULL,
      added_by TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
  ];

  await database.batch(statements.map((statement) => database.prepare(statement)));
  // `orders` and `products` predate these columns in databases created before this
  // revision. CREATE TABLE IF NOT EXISTS above is a no-op there, so add the columns
  // directly; guard on PRAGMA table_info since D1/SQLite errors on a duplicate
  // ALTER TABLE ADD COLUMN and would otherwise fail this whole batch every request.
  await ensureColumn(database, "orders", "invoice_number", "TEXT");
  await ensureColumn(database, "orders", "paid_cents", "INTEGER DEFAULT 0 NOT NULL");
  await ensureColumn(database, "products", "cost_cents", "INTEGER");
}

async function ensureColumn(database: D1Database, table: string, column: string, definition: string) {
  const info = await database.prepare(`PRAGMA table_info(${table})`).all();
  const rows = (info.results ?? []) as Array<{ name: string }>;
  if (rows.some((row) => row.name === column)) return;
  await database.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
}
