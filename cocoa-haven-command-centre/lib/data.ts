import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { botSessions, customers, messages, orderEvents, orderItems, orders, payments, products, settings } from "@/db/schema";
import { addExpense, issueCreditNote, nextInvoiceNumber, postSaleJournal, recordPayment } from "./accounting";
import { CATEGORY_ORDER, COLLECTION_LOCATION, COLLECTION_LOCATIONS, SEED_PRODUCTS } from "./catalog";
import { isWhatsAppConfigured, isWhatsAppSubscriptionActivated } from "./integration";
import { runtimeString } from "./runtime";

export const ORDER_STATUSES = ["new", "accepted", "baking", "ready", "collected", "declined", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type CartItem = { productId: string; name: string; quantity: number; priceCents: number | null };
export type OrderDraft = { customerPhone: string; customerName: string; whatsappProfileName?: string | null; collectionLocation: string; collectionDate: string; collectionTime: string; notes?: string; source?: string; isDemo?: boolean; items: CartItem[] };

let seeding: Promise<void> | null = null;

// Memoized per worker isolate: without this, every dashboard refresh re-ran two
// catalogue upserts and (until now) 22 individual per-product price-fill
// UPDATEs before it even got to the real query. Isolates are reused across
// requests, so doing this once per isolate — not once per request — is a
// straightforward, safe win, matching the memoization already used for schema
// initialisation in db/index.ts.
export async function seedDatabase() {
  if (!seeding) seeding = seedDatabaseOnce().catch((error) => { seeding = null; throw error; });
  return seeding;
}

async function seedDatabaseOnce() {
  const db = await getDb(); const now = new Date();
  // D1 accepts fewer bound values per statement than desktop SQLite. Seed the
  // catalogue in deliberately small statements so startup never exceeds the
  // platform binding limit as the menu grows.
  for (let index = 0; index < SEED_PRODUCTS.length; index += 8) {
    const batch = SEED_PRODUCTS.slice(index, index + 8).map((product) => ({
      ...product,
      badge: product.badge ?? null,
      createdAt: now,
      updatedAt: now,
    }));
    await db.insert(products).values(batch).onConflictDoNothing();
  }
  // Populate only missing catalogue prices for the temporary end-to-end test.
  // Prices already edited in the command centre remain untouched.
  for (const product of SEED_PRODUCTS) {
    if (product.priceCents !== null) {
      await db.update(products).set({ priceCents: product.priceCents, updatedAt: now }).where(and(eq(products.id, product.id), isNull(products.priceCents)));
    }
  }
  await db.update(orders).set({ collectionLocation: COLLECTION_LOCATION }).where(eq(orders.isDemo, true));
  const [flag] = await db.select().from(settings).where(eq(settings.key, "demo_seeded")).limit(1); if (flag) return;
  await seedSamples();
  await seedFinanceSamples();
  await db.insert(settings).values({ key: "demo_seeded", value: "true", updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value: "true", updatedAt: now } });
}

async function seedFinanceSamples() {
  // A couple of sample expenses and a partial payment so the Finance view has something to show on first look, rather than an empty ledger.
  await addExpense({ date: localDate(-2), supplier: "Baking World SA", category: "Ingredients", amountCents: 84000, note: "Sample expense", recordedBy: "demo" });
  await addExpense({ date: localDate(-1), supplier: "Takealot Packaging", category: "Packaging", amountCents: 21500, note: "Sample expense", recordedBy: "demo" });
  try { await recordPayment({ orderId: "demo-order-1047", amountCents: 8500, method: "eft", reference: "Sample POP", recordedBy: "demo" }); } catch { /* order may not have posted a sale if it was somehow removed already */ }
}

async function seedSamples() {
  const rows: Array<OrderDraft & { id: string; orderNumber: string; status: OrderStatus; age: number }> = [
    { id: "demo-order-1048", orderNumber: "CH-1048", status: "new", age: 9, customerPhone: "27825550148", customerName: "Aisha Khan", collectionLocation: COLLECTION_LOCATION, collectionDate: localDate(1), collectionTime: "15:30", notes: "Please pack the flavours separately.", source: "demo", isDemo: true, items: [{ productId: "bun-signature", name: "Signature", quantity: 2, priceCents: 6000 }, { productId: "bun-lotus", name: "Lotus", quantity: 1, priceCents: 6500 }] },
    { id: "demo-order-1047", orderNumber: "CH-1047", status: "accepted", age: 48, customerPhone: "27825550147", customerName: "Farhana Ismail", collectionLocation: COLLECTION_LOCATION, collectionDate: localDate(0), collectionTime: "17:00", source: "demo", isDemo: true, items: [{ productId: "bun-kunafa", name: "Kunafa", quantity: 2, priceCents: 8000 }, { productId: "addon-more-nuts", name: "More Nuts", quantity: 2, priceCents: 500 }] },
    { id: "demo-order-1046", orderNumber: "CH-1046", status: "baking", age: 105, customerPhone: "27825550146", customerName: "Layla Docrat", collectionLocation: COLLECTION_LOCATION, collectionDate: localDate(0), collectionTime: "18:30", notes: "Call when ready for collection.", source: "demo", isDemo: true, items: [{ productId: "bun-pistachio", name: "Pistachio", quantity: 1, priceCents: 7500 }, { productId: "bun-caramel-pecan", name: "Caramel Pecan", quantity: 1, priceCents: 7000 }] },
    { id: "demo-order-1045", orderNumber: "CH-1045", status: "ready", age: 190, customerPhone: "27825550145", customerName: "Zainab Mahomed", collectionLocation: COLLECTION_LOCATION, collectionDate: localDate(0), collectionTime: "16:00", source: "demo", isDemo: true, items: [{ productId: "bun-nutella", name: "Nutella", quantity: 2, priceCents: 7000 }] },
  ];
  const db = await getDb();
  for (const row of rows) {
    const createdAt = new Date(Date.now() - row.age * 60_000); const quote = row.items.some((item) => item.priceCents === null); const subtotal = row.items.reduce((sum, item) => sum + (item.priceCents ?? 0) * item.quantity, 0);
    const invoiceNumber = await nextInvoiceNumber();
    const [created] = await db.insert(orders).values({ id: row.id, orderNumber: row.orderNumber, invoiceNumber, customerPhone: row.customerPhone, customerName: row.customerName, whatsappProfileName: row.customerName, status: row.status, collectionLocation: row.collectionLocation, collectionDate: row.collectionDate, collectionTime: row.collectionTime, subtotalCents: quote ? null : subtotal, totalCents: quote ? null : subtotal, quoteRequired: quote, notes: row.notes ?? "", source: "demo", isDemo: true, createdAt, updatedAt: createdAt, acceptedAt: row.status !== "new" ? createdAt : null, readyAt: row.status === "ready" ? createdAt : null }).onConflictDoNothing().returning({ id: orders.id });
    if (!created) continue;
    await db.insert(orderItems).values(row.items.map((item) => ({ id: crypto.randomUUID(), orderId: row.id, productId: item.productId, productName: item.name, unitPriceCents: item.priceCents, quantity: item.quantity, lineTotalCents: item.priceCents === null ? null : item.priceCents * item.quantity })));
    await db.insert(orderEvents).values({ id: crypto.randomUUID(), orderId: row.id, event: "order_created", detail: "Sample WhatsApp order received", actor: "demo", createdAt });
    // Seeded samples that start past `new` skip the normal accept flow, so post the same sale journal that flow would have, keeping the Finance view consistent with what Overview shows for demo data.
    if (row.status !== "new" && !quote) await postSaleJournal({ id: row.id, orderNumber: row.orderNumber, customerName: row.customerName, totalCents: subtotal });
  }
}

export async function getDashboardData() {
  await seedDatabase(); const db = await getDb();
  const [productRows, orderRows, customerRows] = await Promise.all([db.select().from(products).orderBy(asc(products.sortOrder), asc(products.name)), db.select().from(orders).orderBy(desc(orders.createdAt)).limit(200), db.select().from(customers).orderBy(desc(customers.lastOrderAt)).limit(100)]);
  const ids = orderRows.map((order) => order.id);
  const [itemRows, eventRows, paymentRows] = ids.length
    ? await Promise.all([db.select().from(orderItems).where(inArray(orderItems.orderId, ids)), db.select().from(orderEvents).where(inArray(orderEvents.orderId, ids)).orderBy(desc(orderEvents.createdAt)), db.select().from(payments).where(inArray(payments.orderId, ids)).orderBy(desc(payments.createdAt))])
    : [[], [], []];
  const enriched = orderRows.map((order) => ({ ...order, items: itemRows.filter((item) => item.orderId === order.id), events: eventRows.filter((event) => event.orderId === order.id), payments: paymentRows.filter((payment) => payment.orderId === order.id) }));
  const active = new Set(["accepted", "baking", "ready", "collected"]); const today = localDate(); const sevenDaysAgo = Date.now() - 6 * 86_400_000;
  const revenueSeries = Array.from({ length: 7 }, (_, index) => { const date = localDate(index - 6); const value = orderRows.filter((order) => localDateFromDate(order.createdAt) === date && active.has(order.status)).reduce((sum, order) => sum + (order.totalCents ?? 0), 0); return { date, label: new Intl.DateTimeFormat("en-ZA", { weekday: "short", timeZone: "Africa/Johannesburg" }).format(new Date(`${date}T12:00:00+02:00`)), value }; });
  const [connected, subscriptionActivated] = await Promise.all([isWhatsAppConfigured(), isWhatsAppSubscriptionActivated()]);
  return { products: productRows, categories: CATEGORY_ORDER, orders: enriched, customers: customerRows, locations: COLLECTION_LOCATIONS,
    metrics: { newOrders: orderRows.filter((order) => order.status === "new").length, activeOrders: orderRows.filter((order) => ["accepted", "baking", "ready"].includes(order.status)).length, todayCollections: orderRows.filter((order) => order.collectionDate === today && !["declined", "cancelled", "collected"].includes(order.status)).length, weekRevenueCents: orderRows.filter((order) => order.createdAt.getTime() >= sevenDaysAgo && active.has(order.status)).reduce((sum, order) => sum + (order.totalCents ?? 0), 0) },
    revenueSeries, integration: { connected, subscriptionActivated, phoneNumberIdSet: Boolean(runtimeString("WHATSAPP_PHONE_NUMBER_ID")), businessAccountSet: Boolean(runtimeString("WHATSAPP_BUSINESS_ACCOUNT_ID")), graphVersion: runtimeString("WHATSAPP_GRAPH_VERSION") ?? "v26.0", mode: connected && subscriptionActivated ? "live" : "setup", callbackUrl: runtimeString("WHATSAPP_CALLBACK_URL") ?? "", verifyToken: runtimeString("WHATSAPP_VERIFY_TOKEN") ?? "" }, hasDemoOrders: orderRows.some((order) => order.isDemo), generatedAt: new Date().toISOString() };
}

export async function createOrder(draft: OrderDraft) {
  const db = await getDb(); const now = new Date(); const id = crypto.randomUUID(); const orderNumber = `CH-${String(Date.now()).slice(-5)}${Math.floor(Math.random() * 10)}`; const invoiceNumber = await nextInvoiceNumber(); const quote = draft.items.some((item) => item.priceCents === null); const subtotal = draft.items.reduce((sum, item) => sum + (item.priceCents ?? 0) * item.quantity, 0); const phone = normalisePhone(draft.customerPhone);
  await db.insert(orders).values({ id, orderNumber, invoiceNumber, customerPhone: phone, customerName: draft.customerName.trim(), whatsappProfileName: draft.whatsappProfileName?.trim() || null, status: "new", collectionLocation: draft.collectionLocation, collectionDate: draft.collectionDate, collectionTime: draft.collectionTime, subtotalCents: quote ? null : subtotal, totalCents: quote ? null : subtotal, quoteRequired: quote, notes: draft.notes?.trim() ?? "", source: draft.source ?? "whatsapp", isDemo: Boolean(draft.isDemo), createdAt: now, updatedAt: now });
  await db.insert(orderItems).values(draft.items.map((item) => ({ id: crypto.randomUUID(), orderId: id, productId: item.productId, productName: item.name, unitPriceCents: item.priceCents, quantity: item.quantity, lineTotalCents: item.priceCents === null ? null : item.priceCents * item.quantity })));
  await db.insert(orderEvents).values({ id: crypto.randomUUID(), orderId: id, event: "order_created", detail: `Order received through ${draft.source ?? "WhatsApp"}`, actor: "customer", createdAt: now });
  const [existing] = await db.select().from(customers).where(eq(customers.phone, phone)).limit(1);
  if (existing) await db.update(customers).set({ name: draft.customerName.trim(), whatsappProfileName: draft.whatsappProfileName?.trim() || existing.whatsappProfileName, orderCount: existing.orderCount + 1, totalSpendCents: existing.totalSpendCents + (quote ? 0 : subtotal), lastOrderAt: now, updatedAt: now }).where(eq(customers.phone, phone));
  else await db.insert(customers).values({ phone, name: draft.customerName.trim(), whatsappProfileName: draft.whatsappProfileName?.trim() || null, orderCount: 1, totalSpendCents: quote ? 0 : subtotal, lastOrderAt: now, createdAt: now, updatedAt: now });
  return getOrderById(id);
}

export async function getOrderById(id: string) { const db = await getDb(); const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1); if (!order) return null; const [items, events, orderPayments] = await Promise.all([db.select().from(orderItems).where(eq(orderItems.orderId, id)), db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.createdAt)), db.select().from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.createdAt))]); return { ...order, items, events, payments: orderPayments }; }
export async function findCustomerOrder(orderNumber: string, phone: string) { const db = await getDb(); const [order] = await db.select().from(orders).where(and(eq(orders.orderNumber, orderNumber.toUpperCase()), eq(orders.customerPhone, normalisePhone(phone)))).limit(1); return order ?? null; }
export async function updateOrderStatus(id: string, status: string, actor: string, reason?: string) {
  if (!ORDER_STATUSES.includes(status as OrderStatus)) throw new Error("Invalid order status");
  const db = await getDb(); const now = new Date();
  const [before] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!before) throw new Error("Order not found");
  const firstAcceptance = before.status === "new" && status === "accepted";
  if (firstAcceptance && before.totalCents === null) throw new Error("Set a price for this order before accepting it — it is still marked price on request.");

  const [updated] = await db.update(orders).set({ status, updatedAt: now, acceptedAt: status === "accepted" ? now : undefined, readyAt: status === "ready" ? now : undefined }).where(eq(orders.id, id)).returning();
  if (!updated) throw new Error("Order not found");
  await db.insert(orderEvents).values({ id: crypto.randomUUID(), orderId: id, event: `status_${status}`, detail: `Order marked as ${status}`, actor, createdAt: now });

  if (firstAcceptance) {
    await postSaleJournal({ id: updated.id, orderNumber: updated.orderNumber, customerName: updated.customerName, totalCents: updated.totalCents });
  } else if ((status === "declined" || status === "cancelled") && before.status !== "new") {
    // The order had already been accepted (and its sale posted) before being cancelled — reverse it with a credit note rather than silently deleting the sale.
    await issueCreditNote({ orderId: id, reason: reason?.trim() || `Order marked ${status} after acceptance`, issuedBy: actor });
  }

  return getOrderById(id);
}

/** Sets the price on a `quoteRequired` order once Zahra has confirmed it — required before that order can be accepted. */
export async function setOrderPrice(id: string, totalCents: number, actor: string) {
  if (!Number.isInteger(totalCents) || totalCents <= 0) throw new Error("Enter a valid order total.");
  const db = await getDb(); const now = new Date();
  const [before] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!before) throw new Error("Order not found");
  await db.update(orders).set({ subtotalCents: totalCents, totalCents, quoteRequired: false, updatedAt: now }).where(eq(orders.id, id));
  await db.insert(orderEvents).values({ id: crypto.randomUUID(), orderId: id, event: "price_confirmed", detail: `Price confirmed at ${(totalCents / 100).toFixed(2)}`, actor, createdAt: now });
  return getOrderById(id);
}
export async function updateProduct(id: string, input: { name?: string; description?: string; category?: string; priceCents?: number | null; costCents?: number | null; available?: boolean; badge?: string | null }) { const db = await getDb(); const [updated] = await db.update(products).set({ ...(input.name !== undefined ? { name: input.name.trim() } : {}), ...(input.description !== undefined ? { description: input.description.trim() } : {}), ...(input.category !== undefined ? { category: input.category.trim() } : {}), ...(input.priceCents !== undefined ? { priceCents: input.priceCents } : {}), ...(input.costCents !== undefined ? { costCents: input.costCents } : {}), ...(input.available !== undefined ? { available: input.available } : {}), ...(input.badge !== undefined ? { badge: input.badge?.trim() || null } : {}), updatedAt: new Date() }).where(eq(products.id, id)).returning(); if (!updated) throw new Error("Menu item not found"); return updated; }
export async function createProduct(input: { name: string; description?: string; category: string; priceCents?: number | null; costCents?: number | null }) { const db = await getDb(); const now = new Date(); const base = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40); const [created] = await db.insert(products).values({ id: `${base || "menu-item"}-${crypto.randomUUID().slice(0, 5)}`, name: input.name.trim(), description: input.description?.trim() ?? "", category: input.category.trim(), priceCents: input.priceCents ?? null, costCents: input.costCents ?? null, available: true, sortOrder: 900, createdAt: now, updatedAt: now }).returning(); return created; }
export async function clearDemoOrders() { const db = await getDb(); const rows = await db.select({ id: orders.id }).from(orders).where(eq(orders.isDemo, true)); const ids = rows.map((row) => row.id); if (!ids.length) return { removed: 0 }; await db.delete(orderItems).where(inArray(orderItems.orderId, ids)); await db.delete(orderEvents).where(inArray(orderEvents.orderId, ids)); await db.delete(orders).where(inArray(orders.id, ids)); return { removed: ids.length }; }
export async function getAvailableProducts() { await seedDatabase(); const db = await getDb(); return db.select().from(products).where(eq(products.available, true)).orderBy(asc(products.sortOrder), asc(products.name)); }
export async function getBotSession(phone: string) { const clean = normalisePhone(phone); const db = await getDb(); const [session] = await db.select().from(botSessions).where(eq(botSessions.phone, clean)).limit(1); return session ?? { phone: clean, state: "start", cartJson: "[]", draftJson: "{}", updatedAt: new Date() }; }
export async function saveBotSession(phone: string, state: string, cart: unknown, draft: unknown) { const clean = normalisePhone(phone); const now = new Date(); const db = await getDb(); await db.insert(botSessions).values({ phone: clean, state, cartJson: JSON.stringify(cart), draftJson: JSON.stringify(draft), updatedAt: now }).onConflictDoUpdate({ target: botSessions.phone, set: { state, cartJson: JSON.stringify(cart), draftJson: JSON.stringify(draft), updatedAt: now } }); }
export async function resetBotSession(phone: string) { await saveBotSession(phone, "start", [], {}); }
export async function recordMessage(input: { phone: string; direction: "inbound" | "outbound"; kind: string; body: string; whatsappMessageId?: string | null; status?: string }) { const db = await getDb(); if (input.whatsappMessageId) { const [existing] = await db.select({ id: messages.id }).from(messages).where(eq(messages.whatsappMessageId, input.whatsappMessageId)).limit(1); if (existing) return { duplicate: true, id: existing.id }; } const id = crypto.randomUUID(); await db.insert(messages).values({ id, phone: normalisePhone(input.phone), direction: input.direction, kind: input.kind, body: input.body, whatsappMessageId: input.whatsappMessageId ?? null, status: input.status ?? (input.direction === "inbound" ? "received" : "queued"), createdAt: new Date() }); return { duplicate: false, id }; }
export async function updateOutboundMessageStatus(id: string, status: string) { const db = await getDb(); await db.update(messages).set({ status }).where(eq(messages.whatsappMessageId, id)); }
export function normalisePhone(phone: string) { return phone.replace(/\D/g, ""); }
export function localDate(offsetDays = 0) { return localDateFromDate(new Date(Date.now() + offsetDays * 86_400_000)); }
function localDateFromDate(date: Date) { const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date); const values = Object.fromEntries(parts.map((part) => [part.type, part.value])); return `${values.year}-${values.month}-${values.day}`; }
