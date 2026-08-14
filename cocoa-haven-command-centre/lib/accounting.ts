import { asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { creditNotes, expenses, ledgerEntries, orderItems, orders, payments, products, settings } from "@/db/schema";

// Double-entry ledger for The Cocoa Haven. Every posting here balances: total
// debits equal total credits. Accounts are plain strings (no chart-of-accounts
// table) to match the rest of this project's lightweight, D1-friendly style.
//
// Deliberately NOT modelled: perpetual inventory / cost-of-sales postings.
// Ingredient purchases are expensed when bought (Dr Operating expense, Cr
// Bank), so posting a second "cost of sales" journal at the point of sale
// would double count the expense. Instead, product cost prices feed a
// separate, clearly-labelled *estimate* of gross margin per order/product —
// informational only, never part of the ledger totals.

export const SALES_ACCOUNT = "Sales revenue";
export const SALES_RETURNS_ACCOUNT = "Sales returns and allowances";
export const AR_ACCOUNT = "Accounts receivable";
export const BANK_ACCOUNT = "Bank";
export const VAT_OUTPUT_ACCOUNT = "VAT output";
export const VAT_INPUT_ACCOUNT = "VAT input";
export const expenseAccount = (category: string) => `Operating expense: ${category}`;

const VAT_REGISTERED_KEY = "vat_registered";
const VAT_RATE_KEY = "vat_rate";
const BANK_NAME_KEY = "bank_name";
const BANK_ACCOUNT_NAME_KEY = "bank_account_name";
const BANK_ACCOUNT_NUMBER_KEY = "bank_account_number";
const INVOICE_SEQUENCE_KEY = "invoice_sequence";
const CREDIT_NOTE_SEQUENCE_KEY = "credit_note_sequence";

export const EXPENSE_CATEGORIES = ["Ingredients", "Packaging", "Utilities", "Rent", "Marketing", "Equipment", "Delivery", "Other"] as const;
export const PAYMENT_METHODS = ["eft", "cash", "card", "other"] as const;

export type VatSettings = { registered: boolean; ratePercent: number };
export type BankDetails = { bankName: string; accountName: string; accountNumber: string };

async function getSetting(key: string) {
  const db = await getDb();
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value;
}

async function setSetting(key: string, value: string) {
  const db = await getDb();
  const now = new Date();
  await db.insert(settings).values({ key, value, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } });
}

export async function getVatSettings(): Promise<VatSettings> {
  const [registered, rate] = await Promise.all([getSetting(VAT_REGISTERED_KEY), getSetting(VAT_RATE_KEY)]);
  return { registered: registered === "true", ratePercent: rate ? Number(rate) : 15 };
}

export async function saveVatSettings(input: { registered: boolean; ratePercent: number }) {
  if (!Number.isFinite(input.ratePercent) || input.ratePercent < 0 || input.ratePercent > 100) throw new Error("VAT rate must be between 0 and 100.");
  await Promise.all([setSetting(VAT_REGISTERED_KEY, input.registered ? "true" : "false"), setSetting(VAT_RATE_KEY, String(input.ratePercent))]);
}

const DEFAULT_BANK: BankDetails = { bankName: "ABSA Bank", accountName: "COCOA HAVEN", accountNumber: "4123473720" };

export async function getBankDetails(): Promise<BankDetails> {
  const [bankName, accountName, accountNumber] = await Promise.all([getSetting(BANK_NAME_KEY), getSetting(BANK_ACCOUNT_NAME_KEY), getSetting(BANK_ACCOUNT_NUMBER_KEY)]);
  return { bankName: bankName ?? DEFAULT_BANK.bankName, accountName: accountName ?? DEFAULT_BANK.accountName, accountNumber: accountNumber ?? DEFAULT_BANK.accountNumber };
}

export async function saveBankDetails(input: BankDetails) {
  const bankName = input.bankName.trim(); const accountName = input.accountName.trim(); const accountNumber = input.accountNumber.trim();
  if (!bankName || !accountName || !accountNumber) throw new Error("Bank name, account name and account number are all required.");
  await Promise.all([setSetting(BANK_NAME_KEY, bankName), setSetting(BANK_ACCOUNT_NAME_KEY, accountName), setSetting(BANK_ACCOUNT_NUMBER_KEY, accountNumber)]);
}

async function nextSequence(key: string) {
  const db = await getDb();
  const current = Number((await getSetting(key)) ?? "0");
  const next = current + 1;
  await setSetting(key, String(next));
  return next;
}

export async function nextInvoiceNumber() { return `INV-${String(await nextSequence(INVOICE_SEQUENCE_KEY)).padStart(5, "0")}`; }
export async function nextCreditNoteNumber() { return `CN-${String(await nextSequence(CREDIT_NOTE_SEQUENCE_KEY)).padStart(5, "0")}`; }

type LedgerLine = { date: string; reference: string; account: string; description: string; debitCents?: number; creditCents?: number };

async function post(entries: LedgerLine[]) {
  const totalDebit = entries.reduce((sum, entry) => sum + (entry.debitCents ?? 0), 0);
  const totalCredit = entries.reduce((sum, entry) => sum + (entry.creditCents ?? 0), 0);
  if (totalDebit !== totalCredit) throw new Error(`Ledger entries do not balance: debit ${totalDebit} vs credit ${totalCredit}`);
  const db = await getDb();
  const now = new Date();
  await db.insert(ledgerEntries).values(entries.map((entry) => ({ id: crypto.randomUUID(), date: entry.date, reference: entry.reference, account: entry.account, description: entry.description, debitCents: entry.debitCents ?? 0, creditCents: entry.creditCents ?? 0, createdAt: now })));
}

/** Split a VAT-inclusive total into its ex-VAT and VAT components. */
function splitVat(grossCents: number, vat: VatSettings) {
  if (!vat.registered || vat.ratePercent <= 0) return { exVatCents: grossCents, vatCents: 0 };
  const exVatCents = Math.round(grossCents / (1 + vat.ratePercent / 100));
  return { exVatCents, vatCents: grossCents - exVatCents };
}

/** Posted when an order first moves from `new` to `accepted`. Dr Accounts receivable, Cr Sales revenue (+ VAT output if registered). */
export async function postSaleJournal(order: { id: string; orderNumber: string; customerName: string; totalCents: number | null }) {
  if (order.totalCents === null) return; // price still pending review; posted once accepted with a real total
  const vat = await getVatSettings();
  const { exVatCents, vatCents } = splitVat(order.totalCents, vat);
  const date = localDateString();
  const entries: LedgerLine[] = [{ date, reference: order.orderNumber, account: AR_ACCOUNT, description: `${order.customerName} order accepted`, debitCents: order.totalCents }, { date, reference: order.orderNumber, account: SALES_ACCOUNT, description: `${order.customerName} order accepted`, creditCents: exVatCents }];
  if (vatCents > 0) entries.push({ date, reference: order.orderNumber, account: VAT_OUTPUT_ACCOUNT, description: `VAT on ${order.orderNumber}`, creditCents: vatCents });
  await post(entries);
}

/** A customer payment (proof of payment confirmed). Dr Bank, Cr Accounts receivable. Updates the order's running paid total. */
export async function recordPayment(input: { orderId: string; amountCents: number; method: string; reference?: string; note?: string; proofKey?: string | null; proofFilename?: string | null; recordedBy: string }) {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) throw new Error("Payment amount must be a positive number.");
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
  if (!order) throw new Error("Order not found");
  const id = crypto.randomUUID(); const now = new Date();
  await db.insert(payments).values({ id, orderId: input.orderId, amountCents: input.amountCents, method: input.method, reference: input.reference?.trim() ?? "", note: input.note?.trim() ?? "", proofKey: input.proofKey ?? null, proofFilename: input.proofFilename ?? null, recordedBy: input.recordedBy, createdAt: now });
  await db.update(orders).set({ paidCents: order.paidCents + input.amountCents, updatedAt: now }).where(eq(orders.id, input.orderId));
  await post([{ date: localDateString(), reference: order.orderNumber, account: BANK_ACCOUNT, description: `Payment received — ${order.customerName}`, debitCents: input.amountCents }, { date: localDateString(), reference: order.orderNumber, account: AR_ACCOUNT, description: `Payment received — ${order.customerName}`, creditCents: input.amountCents }]);
  return id;
}

/** A business expense. Dr Operating expense: <category> (+ VAT input if registered and VAT-inclusive), Cr Bank. */
export async function addExpense(input: { date: string; supplier: string; category: string; amountCents: number; note?: string; vatInclusive?: boolean; recordedBy: string }) {
  const supplier = input.supplier.trim(); const category = input.category.trim();
  if (!supplier) throw new Error("Supplier is required.");
  if (!category) throw new Error("Category is required.");
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) throw new Error("Amount must be a positive number.");
  const db = await getDb();
  const id = crypto.randomUUID(); const now = new Date();
  await db.insert(expenses).values({ id, date: input.date, supplier, category, amountCents: input.amountCents, note: input.note?.trim() ?? "", recordedBy: input.recordedBy, createdAt: now });
  const vat = await getVatSettings();
  const { exVatCents, vatCents } = input.vatInclusive !== false ? splitVat(input.amountCents, vat) : { exVatCents: input.amountCents, vatCents: 0 };
  const entries: LedgerLine[] = [{ date: input.date, reference: `EXP-${id.slice(0, 8)}`, account: expenseAccount(category), description: supplier, debitCents: exVatCents }];
  if (vatCents > 0) entries.push({ date: input.date, reference: `EXP-${id.slice(0, 8)}`, account: VAT_INPUT_ACCOUNT, description: `VAT on ${supplier}`, debitCents: vatCents });
  entries.push({ date: input.date, reference: `EXP-${id.slice(0, 8)}`, account: BANK_ACCOUNT, description: supplier, creditCents: exVatCents + vatCents });
  await post(entries);
  return id;
}

/**
 * Cancelling/declining an order that was already accepted (and so already posted a sale). Reverses the
 * sale with a credit note.
 *
 * Only the still-unpaid portion is reversed out of Accounts receivable. Anything already paid stays
 * recorded as received cash and recognised revenue — silently crediting the full original total here
 * would double-count against the payment's own Dr Bank / Cr AR entry and understate Accounts
 * receivable. Refunding an already-paid amount is a deliberate, separate action for the owner (e.g.
 * recording it as an expense), not something cancellation does on its own.
 */
export async function issueCreditNote(input: { orderId: string; reason: string; issuedBy: string }) {
  const db = await getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
  if (!order) throw new Error("Order not found");
  if (order.totalCents === null) throw new Error("This order was never priced, so there is nothing to credit.");
  const outstandingCents = order.totalCents - order.paidCents;
  const creditNoteNumber = await nextCreditNoteNumber();
  const id = crypto.randomUUID(); const now = new Date();
  await db.insert(creditNotes).values({ id, creditNoteNumber, orderId: order.id, amountCents: order.totalCents, reason: input.reason.trim(), issuedBy: input.issuedBy, createdAt: now });
  if (outstandingCents > 0) {
    const vat = await getVatSettings();
    const { exVatCents, vatCents } = splitVat(outstandingCents, vat);
    const date = localDateString();
    const entries: LedgerLine[] = [{ date, reference: creditNoteNumber, account: SALES_RETURNS_ACCOUNT, description: `${order.customerName} — ${creditNoteNumber}`, debitCents: exVatCents }];
    if (vatCents > 0) entries.push({ date, reference: creditNoteNumber, account: VAT_OUTPUT_ACCOUNT, description: `VAT reversal — ${creditNoteNumber}`, debitCents: vatCents });
    entries.push({ date, reference: creditNoteNumber, account: AR_ACCOUNT, description: `${order.customerName} — ${creditNoteNumber}`, creditCents: exVatCents + vatCents });
    await post(entries);
  }
  return { creditNoteNumber, id };
}

export async function getFinanceSnapshot() {
  const db = await getDb();
  const [ledgerRows, debtorOrders, expenseRows, vat, bank] = await Promise.all([
    db.select().from(ledgerEntries).orderBy(asc(ledgerEntries.date), asc(ledgerEntries.createdAt)),
    db.select().from(orders).where(inArray(orders.status, ["accepted", "baking", "ready"])),
    db.select().from(expenses).orderBy(desc(expenses.date), desc(expenses.createdAt)).limit(200),
    getVatSettings(),
    getBankDetails(),
  ]);
  const sumPrefix = (prefix: string) => ledgerRows.filter((row) => row.account.startsWith(prefix)).reduce((sum, row) => sum + row.debitCents - row.creditCents, 0);

  const salesCredits = ledgerRows.filter((row) => row.account === SALES_ACCOUNT).reduce((sum, row) => sum + row.creditCents - row.debitCents, 0);
  const salesReturns = ledgerRows.filter((row) => row.account === SALES_RETURNS_ACCOUNT).reduce((sum, row) => sum + row.debitCents - row.creditCents, 0);
  const netSales = salesCredits - salesReturns;
  const operatingExpenses = sumPrefix("Operating expense:");
  const bankBalance = ledgerRows.filter((row) => row.account === BANK_ACCOUNT).reduce((sum, row) => sum + row.debitCents - row.creditCents, 0);
  const accountsReceivable = ledgerRows.filter((row) => row.account === AR_ACCOUNT).reduce((sum, row) => sum + row.debitCents - row.creditCents, 0);
  const vatOutput = ledgerRows.filter((row) => row.account === VAT_OUTPUT_ACCOUNT).reduce((sum, row) => sum + row.creditCents - row.debitCents, 0);
  const vatInput = ledgerRows.filter((row) => row.account === VAT_INPUT_ACCOUNT).reduce((sum, row) => sum + row.debitCents - row.creditCents, 0);
  const netProfit = netSales - operatingExpenses;

  const expenseByCategory = new Map<string, number>();
  for (const row of ledgerRows) if (row.account.startsWith("Operating expense:")) expenseByCategory.set(row.account.slice("Operating expense: ".length), (expenseByCategory.get(row.account.slice("Operating expense: ".length)) ?? 0) + row.debitCents - row.creditCents);

  const debtors = debtorOrders.filter((order) => order.totalCents !== null && order.totalCents - order.paidCents > 0).map((order) => ({ id: order.id, orderNumber: order.orderNumber, customerName: order.customerName, customerPhone: order.customerPhone, totalCents: order.totalCents ?? 0, paidCents: order.paidCents, balanceCents: (order.totalCents ?? 0) - order.paidCents, acceptedAt: order.acceptedAt })).sort((a, b) => (a.acceptedAt && b.acceptedAt ? a.acceptedAt.getTime() - b.acceptedAt.getTime() : 0));

  const cashbook = ledgerRows.filter((row) => row.account === BANK_ACCOUNT).slice().reverse().slice(0, 200);

  return {
    vat, bank, generatedAt: new Date().toISOString(),
    pnl: { grossSales: salesCredits, salesReturns, netSales, operatingExpenses, netProfit, expenseByCategory: Object.fromEntries(expenseByCategory) },
    balances: { bankBalance, accountsReceivable, vatOutput, vatInput, vatPayable: vatOutput - vatInput },
    debtors, cashbook, expenses: expenseRows,
    ledgerEntryCount: ledgerRows.length,
  };
}

/** Informational gross-margin estimate from current product cost prices — not part of the ledger. See file header. */
export async function getMarginEstimate() {
  const db = await getDb();
  const rows = await db.select({ productId: orderItems.productId, productName: orderItems.productName, quantity: orderItems.quantity, lineTotalCents: orderItems.lineTotalCents, costCents: products.costCents }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).leftJoin(products, eq(products.id, orderItems.productId)).where(inArray(orders.status, ["accepted", "baking", "ready", "collected"]));

  const byProduct = new Map<string, { productName: string; quantity: number; revenueCents: number; costCents: number; costKnown: boolean }>();
  for (const row of rows) {
    const key = row.productId ?? row.productName;
    const entry = byProduct.get(key) ?? { productName: row.productName, quantity: 0, revenueCents: 0, costCents: 0, costKnown: true };
    entry.quantity += row.quantity;
    entry.revenueCents += row.lineTotalCents ?? 0;
    if (row.costCents === null) entry.costKnown = false; else entry.costCents += row.costCents * row.quantity;
    byProduct.set(key, entry);
  }
  const products_ = [...byProduct.values()];
  const revenueCents = products_.reduce((sum, item) => sum + item.revenueCents, 0);
  const costCents = products_.reduce((sum, item) => sum + item.costCents, 0);
  const hasUnknownCosts = products_.some((item) => !item.costKnown);
  return { revenueCents, costCents, grossMarginCents: revenueCents - costCents, hasUnknownCosts, byProduct: products_.sort((a, b) => b.revenueCents - a.revenueCents) };
}

function localDateString(offsetDays = 0) {
  const date = new Date(Date.now() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function money(cents: number) { return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 2 }).format(cents / 100); }
