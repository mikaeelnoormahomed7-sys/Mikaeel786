import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { expenses, ledgerEntries, orders, products, settings } from "../../../db/schema";

const seedOrders = [
  { id: "TTB-1048", customer: "Aaliyah Khan", initials: "AK", phone: "082 448 9130", items: "2× Baklava Croissant, 1× Opera Cake", collection: "Today", time: "10:30", total: 218, paid: 218, status: "Ready", channel: "WhatsApp" },
  { id: "TTB-1049", customer: "Sarah Moola", initials: "SM", phone: "074 303 1186", items: "1× Chocolate Bounty Cake", collection: "Today", time: "11:00", total: 680, paid: 340, status: "In production", channel: "Online" },
  { id: "TTB-1050", customer: "Yusuf Ismail", initials: "YI", phone: "083 711 4092", items: "3× Classic Country Loaf", collection: "Today", time: "12:30", total: 255, paid: 255, status: "Accepted", channel: "WhatsApp" },
  { id: "TTB-1051", customer: "Nadia Essop", initials: "NE", phone: "079 222 7530", items: "1× Pistachio Knafeh Cheesecake", collection: "Today", time: "14:00", total: 850, paid: 0, status: "New", channel: "WhatsApp" },
  { id: "TTB-1052", customer: "Imraan Patel", initials: "IP", phone: "082 607 2241", items: "4× Banoffee Croissant, 2× Kouign Amann", collection: "Tomorrow", time: "09:30", total: 388, paid: 388, status: "Accepted", channel: "Counter" },
];

const seedProducts = [
  ["Baklava Croissant", "Viennoiserie", 65, 24, 18, true, "BC"], ["Banoffee Croissant", "Viennoiserie", 68, 26, 12, true, "BA"], ["Kouign Amann", "Viennoiserie", 58, 19, 9, true, "KA"],
  ["Classic Country Loaf", "Breads", 85, 31, 14, true, "CL"], ["Olive & Rosemary", "Breads", 90, 36, 8, true, "OR"], ["Traditional Baguette", "Breads", 75, 22, 16, true, "TB"],
  ["Chocolate Bounty Cake", "Cakes & tarts", 85, 34, 6, true, "CB"], ["Lemon Meringue Tart", "Cakes & tarts", 75, 29, 7, true, "LM"], ["Opera Cake", "Cakes & tarts", 88, 39, 4, true, "OC"],
  ["Flat White", "Café & drinks", 42, 12, 40, true, "FW"], ["Signature Soft Serve", "Café & drinks", 55, 17, 25, true, "SS"], ["Pistachio Rose Waffles", "Weekend specials", 95, 38, 0, false, "PW"],
  ["Sourdough Pizza", "Weekend specials", 120, 46, 10, true, "SP"], ["Croissant Breakfast Sandwich", "Savoury", 98, 39, 11, true, "CS"],
];

const seedExpenses = [
  { date: "10 Aug 2026", supplier: "Bidfood SA", category: "Ingredients", amount: 4280 },
  { date: "09 Aug 2026", supplier: "City of Johannesburg", category: "Utilities", amount: 1840 },
  { date: "08 Aug 2026", supplier: "West Pack", category: "Packaging", amount: 965 },
  { date: "06 Aug 2026", supplier: "Henlo Coffee", category: "Ingredients", amount: 2380 },
];

async function seedIfNeeded() {
  const db = await getDb();
  const existing = await db.select({ id: orders.id }).from(orders).limit(1);
  if (existing.length) return;

  await db.insert(orders).values(seedOrders);
  await db.insert(products).values(seedProducts.map(([name, category, price, cost, stock, active, initials]) => ({
    name: String(name), category: String(category), price: Number(price), cost: Number(cost), stock: Number(stock), active: Boolean(active), initials: String(initials),
  })));
  await db.insert(expenses).values(seedExpenses);
  await db.insert(ledgerEntries).values([
    { date: "2026-08-10", reference: "OPENING-AUG", account: "Sales revenue", description: "August sales to date", debit: 0, credit: 42680 },
    { date: "2026-08-10", reference: "OPENING-AUG", account: "Cost of sales", description: "Ingredients and direct production costs", debit: 14938, credit: 0 },
    ...seedExpenses.flatMap((expense, index) => [
      { date: "2026-08-10", reference: `EXP-${index + 1}`, account: `Operating expense: ${expense.category}`, description: expense.supplier, debit: expense.amount, credit: 0 },
      { date: "2026-08-10", reference: `EXP-${index + 1}`, account: "Bank", description: expense.supplier, debit: 0, credit: expense.amount },
    ]),
  ]);
  await db.insert(settings).values([
    { key: "vat_status", value: "not_registered" },
    { key: "default_deposit", value: "50" },
    { key: "currency", value: "ZAR" },
  ]);
}

async function snapshot() {
  await seedIfNeeded();
  const db = await getDb();
  const [orderRows, productRows, expenseRows, ledgerRows] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(products).orderBy(asc(products.id)),
    db.select().from(expenses).orderBy(desc(expenses.id)),
    db.select().from(ledgerEntries).orderBy(asc(ledgerEntries.id)),
  ]);
  const sales = ledgerRows.filter((row) => row.account === "Sales revenue").reduce((sum, row) => sum + row.credit - row.debit, 0);
  const cogs = ledgerRows.filter((row) => row.account === "Cost of sales").reduce((sum, row) => sum + row.debit - row.credit, 0);
  const operatingExpenses = ledgerRows.filter((row) => row.account.startsWith("Operating expense:")).reduce((sum, row) => sum + row.debit - row.credit, 0);
  return { orders: orderRows, products: productRows, expenses: expenseRows, financials: { sales, cogs, operatingExpenses, profit: sales - cogs - operatingExpenses } };
}

export async function GET() {
  try { return Response.json(await snapshot()); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Database unavailable" }, { status: 500 }); }
}

export async function POST(request: Request) {
  try {
    await seedIfNeeded();
    const db = await getDb();
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action || "");

    if (action === "create_order") {
      const rows = await db.select({ id: orders.id }).from(orders).orderBy(desc(orders.createdAt)).limit(100);
      const highest = Math.max(1052, ...rows.map((row) => Number(row.id.replace("TTB-", "")) || 0));
      const customer = String(body.customer || "Walk-in customer").trim();
      const order = {
        id: `TTB-${highest + 1}`,
        customer,
        initials: customer.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
        phone: String(body.phone || "—"), items: String(body.items || "Custom order"), collection: String(body.collection || "Today"), time: String(body.time || "12:00"),
        total: Number(body.total || 0), paid: Number(body.paid || 0), status: "New", channel: "Counter",
      };
      await db.insert(orders).values(order);
    } else if (action === "update_status") {
      const id = String(body.id || ""); const status = String(body.status || "New");
      const [before] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
      if (!before) return Response.json({ error: "Order not found" }, { status: 404 });
      await db.update(orders).set({ status, updatedAt: new Date().toISOString() }).where(eq(orders.id, id));
      if (before.status === "New" && status === "Accepted") {
        const journal = [
          { date: new Date().toISOString().slice(0, 10), reference: id, account: "Accounts receivable", description: `${before.customer} order accepted`, debit: before.total, credit: 0 },
          { date: new Date().toISOString().slice(0, 10), reference: id, account: "Sales revenue", description: `${before.customer} order accepted`, debit: 0, credit: before.total },
        ];
        if (before.paid > 0) journal.push(
          { date: new Date().toISOString().slice(0, 10), reference: id, account: "Bank", description: `${before.customer} payment`, debit: before.paid, credit: 0 },
          { date: new Date().toISOString().slice(0, 10), reference: id, account: "Accounts receivable", description: `${before.customer} payment`, debit: 0, credit: before.paid },
        );
        await db.insert(ledgerEntries).values(journal);
      }
    } else if (action === "toggle_product") {
      const id = Number(body.id); const active = Boolean(body.active);
      await db.update(products).set({ active, updatedAt: new Date().toISOString() }).where(eq(products.id, id));
    } else if (action === "add_expense") {
      const supplier = String(body.supplier || "Supplier"); const category = String(body.category || "Other"); const amount = Number(body.amount || 0);
      if (amount <= 0) return Response.json({ error: "A positive amount is required" }, { status: 400 });
      const [expense] = await db.insert(expenses).values({ date: "10 Aug 2026", supplier, category, amount }).returning();
      await db.insert(ledgerEntries).values([
        { date: new Date().toISOString().slice(0, 10), reference: `EXP-${expense.id}`, account: `Operating expense: ${category}`, description: supplier, debit: amount, credit: 0 },
        { date: new Date().toISOString().slice(0, 10), reference: `EXP-${expense.id}`, account: "Bank", description: supplier, debit: 0, credit: amount },
      ]);
    } else return Response.json({ error: "Unsupported action" }, { status: 400 });

    return Response.json(await snapshot());
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Unable to save" }, { status: 500 }); }
}
