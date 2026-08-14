import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

let schemaReady: Promise<unknown> | null = null;

function ensureRuntimeSchema(database: D1Database) {
  if (!schemaReady) {
    schemaReady = database.batch([
      database.prepare(`CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY NOT NULL, customer TEXT NOT NULL, initials TEXT NOT NULL, phone TEXT DEFAULT '' NOT NULL, items TEXT NOT NULL, collection TEXT NOT NULL, time TEXT NOT NULL, total REAL NOT NULL, paid REAL DEFAULT 0 NOT NULL, status TEXT DEFAULT 'New' NOT NULL, channel TEXT DEFAULT 'Counter' NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
      database.prepare(`CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, name TEXT NOT NULL, category TEXT NOT NULL, price REAL NOT NULL, cost REAL DEFAULT 0 NOT NULL, stock INTEGER DEFAULT 0 NOT NULL, active INTEGER DEFAULT 1 NOT NULL, initials TEXT NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
      database.prepare(`CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, date TEXT NOT NULL, supplier TEXT NOT NULL, category TEXT NOT NULL, amount REAL NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
      database.prepare(`CREATE TABLE IF NOT EXISTS ledger_entries (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, date TEXT NOT NULL, reference TEXT NOT NULL, account TEXT NOT NULL, description TEXT NOT NULL, debit REAL DEFAULT 0 NOT NULL, credit REAL DEFAULT 0 NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
      database.prepare(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP NOT NULL)`),
    ]);
  }
  return schemaReady;
}

export async function getDb() {
  const { env } = await import("cloudflare:workers");
  if (!env.DB) {
    throw new Error(
      "Cloudflare D1 binding `DB` is unavailable. Set the `d1` field in .openai/hosting.json to `DB` or let your control plane inject the real binding values before using the database."
    );
  }

  await ensureRuntimeSchema(env.DB);

  return drizzle(env.DB, { schema });
}
