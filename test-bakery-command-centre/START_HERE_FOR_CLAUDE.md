# The Test Bakery Elite Command Centre — Claude hand-off

This archive contains the complete source code for the working command-centre prototype recovered from the live ChatGPT Sites project on 14 August 2026.

## First instruction to Claude

Read this file, `README.md`, `package.json`, `.openai/hosting.json`, `app/page.tsx`, `app/globals.css`, `app/api/data/route.ts`, `db/schema.ts`, `db/index.ts`, and `drizzle/0000_shiny_fenris.sql` before changing anything.

Improve the existing application in place. Do not replace it with a generic dashboard, remove working features, switch persistent records to browser storage, or present demo integrations as live. Preserve the visual identity, responsive layout, current workflows, Cloudflare D1 persistence, and accounting journal logic unless an explicitly agreed improvement requires a controlled migration.

## Technology

- React 19, Next.js 16 and TypeScript
- Vinext/Vite deployment targeting a Cloudflare Worker
- Cloudflare D1 SQLite database
- Drizzle ORM and committed SQL migration
- Lucide React icons
- Responsive CSS in `app/globals.css`

Node.js 22.13 or newer is required. Install and run locally with:

```bash
npm ci
npm run dev
```

Build and validate with:

```bash
npm run build
```

The source was successfully production-built immediately before this archive was created.

## Current application areas

1. Overview dashboard with operational metrics, revenue visual, upcoming collections, bestsellers and capacity indicators.
2. Order management with search, status filters, status progression, invoices and CSV export.
3. Production Kanban board with accepted, in-production and ready stages.
4. Weekly collection calendar and bakery capacity view.
5. Menu catalogue with product categories, pricing, cost, margin, stock and persistent availability toggles.
6. Customer book derived from order records.
7. Finance dashboard with gross sales, debtors, expenses, cost of sales, profit and margin.
8. Cashbook and ledger CSV export.
9. WhatsApp human-takeover demonstration interface.
10. Bakery settings interface and responsive mobile navigation.

## Persistent and functional workflows

The `/api/data` route and D1 database currently support:

- Loading saved orders, products, expenses and financial summaries.
- Creating a new manual/counter order.
- Moving orders through New → Accepted → In production → Ready → Collected.
- Posting a double-entry sales journal when a New order is accepted.
- Posting Bank and Accounts Receivable entries for deposits already received.
- Toggling product availability persistently.
- Adding expenses to both the expense register and double-entry ledger.
- Recalculating sales, cost of sales, operating expenses and operating profit from ledger entries.
- Seeding representative demonstration records when the database is empty.

## Important boundaries — do not misrepresent these as live

- The WhatsApp screen is an interactive demonstration. It is not connected to The Test Bakery's real Meta WhatsApp Business number.
- “Send on WhatsApp” currently shows a confirmation toast; it does not send a message.
- Xero and Sage are supported only through CSV export. There is no OAuth/API synchronisation yet.
- Invoice download uses the browser print flow. A server-generated PDF and invoice-number controls are not yet implemented.
- Customer analytics, overview totals, sales-channel percentages, calendar capacity, notifications and some dates are representative demo values rather than fully calculated live metrics.
- Settings fields and several secondary buttons are interface demonstrations and do not yet persist.
- This archive contains schema and source code, not the hosted D1 database contents, Meta credentials, accounting credentials or live customer records.

## Key accounting behaviour to preserve and strengthen

When an order first changes from `New` to `Accepted`, the server posts:

- Debit Accounts Receivable for the order total.
- Credit Sales Revenue for the order total.
- If a deposit was received: Debit Bank and Credit Accounts Receivable for the deposit.

When an expense is added, the server posts:

- Debit the selected operating-expense account.
- Credit Bank.

The next version should add proper payment events, reversals/cancellations, VAT configuration, cost-of-sales postings per order, invoice numbering, audit logs, period controls, bank reconciliation and export mappings without breaking the existing journal trail.

## Recommended next improvement order

1. Separate bakery/tenant architecture and role-based staff access.
2. Replace remaining static dashboard metrics with database-derived values and real dates.
3. Make products, customers, payments and settings fully editable and persistent.
4. Add order lines instead of storing item descriptions as one text field.
5. Add payment/proof-of-payment records, balances and controlled adjustments.
6. Complete invoice and credit-note generation with South African VAT settings.
7. Add a real WhatsApp Cloud API adapter behind environment variables and webhooks.
8. Add Xero/Sage integration as separate adapters; retain CSV as fallback.
9. Add audit logs, backups, tenant isolation, POPIA controls and automated tests.

## Suggested opening prompt for Claude

> This ZIP contains the existing source of The Test Bakery Elite Command Centre. Read `START_HERE_FOR_CLAUDE.md` and inspect the full codebase before proposing or making changes. Preserve the current visual identity and working functionality. First audit what is genuinely functional versus demonstrative, identify bugs and architectural risks, and give me a prioritised improvement plan. Then help me implement the improvements incrementally, keeping Cloudflare D1 persistence and correct double-entry accounting. Do not claim WhatsApp, Xero or Sage is live unless the required credentials and integrations have actually been connected and tested.

## Source snapshot

- Project: The Test Bakery Elite Command Centre
- Source commit: `6bd6c45` (`Add persistent orders and integrated accounting ledger`)
- Recovered from the owner-only live Sites project
- No dependencies, build output, credentials or live database records are included in the archive
