# The Cocoa Haven — complete Claude hand-off

This archive contains the complete recovered source for **The Cocoa Haven Command Centre and WhatsApp ordering application**, source commit `e69bc14`, recovered from the latest saved live project on 14 August 2026.

It is the Cocoa Haven project, not The Test Bakery demo.

## First instruction to Claude

Inspect the existing application before changing it. Begin with:

- `app/page.tsx`
- `app/command-centre.tsx`
- `app/globals.css`
- `app/api/admin/route.ts`
- `app/api/simulator/route.ts`
- `app/api/whatsapp/route.ts`
- `lib/bot.ts`
- `lib/data.ts`
- `lib/catalog.ts`
- `lib/whatsapp.ts`
- `lib/integration.ts`
- `lib/invoice.ts`
- `lib/auth.ts`
- `db/schema.ts`
- `db/index.ts`
- `drizzle/0000_dapper_the_leader.sql`
- `.openai/hosting.json`
- `package.json`

Improve the existing project in place. Do not replace it with a generic dashboard, remove its bakery-specific customer flow, or downgrade persistent D1 data to browser storage. Preserve its visual identity, mobile layout, bot state machine, invoice generation, message logging, webhook security and order history unless an agreed improvement requires a controlled migration.

## Technology

- React 19, Next.js 16 and TypeScript
- Vinext/Vite targeting a Cloudflare Worker
- Cloudflare D1 SQLite database
- Drizzle ORM and committed SQL migration
- Meta WhatsApp Cloud API webhook and outbound messaging adapter
- `pdf-lib` for server-generated customer invoices
- ChatGPT sign-in helpers for owner access
- Lucide React icons and responsive CSS

Node.js 22.13 or newer is required.

```bash
npm ci
npm run dev
```

Production build and validation:

```bash
npm run build
```

The recovered source passed a complete production build immediately before this archive was made.

## What is already implemented

### Command Centre

- Owner sign-in and optional approved-email allowlist.
- Overview dashboard calculated from saved data.
- New requests, active orders, today's collections and seven-day revenue.
- New-order attention queue and active production workflow.
- Full order book with search, filters and order drawer.
- Order lifecycle: `new`, `accepted`, `baking`, `ready`, `collected`, `declined`, `cancelled`.
- Order-event audit timeline with the staff actor recorded.
- Menu management: create products, edit details and pricing, and toggle availability.
- Customer records with order count, spend and WhatsApp links.
- Embedded WhatsApp order simulator.
- Meta connection screen, encrypted credential storage and subscription activation repair.
- Responsive desktop and mobile layouts.
- Sample orders that can be cleared before live use.

### Customer WhatsApp ordering assistant

- Welcome and collection-only policy.
- Category and product selection using WhatsApp list messages.
- Quantity capture and multi-product basket.
- Collection date and time capture.
- Customer invoice-name capture.
- Allergy and special-request notes.
- Final order review and confirmation.
- Persistent bot session per customer phone number.
- `MENU`, `CANCEL` and `STATUS CH-xxxx` shortcuts.
- Duplicate inbound-message protection.
- Persistent inbound and outbound message history/status.
- Automatic customer notifications as the order progresses.
- Live Meta webhook verification and HMAC signature validation.
- Simulated delivery when live WhatsApp credentials are absent.

### Invoices and records

- Order-specific PDF invoice generation.
- Multiple-page invoice pagination.
- Product line items, quantities, totals and price-on-request support.
- Collection details, payment instructions and proof-of-payment message.
- PDF upload to Meta and delivery to the customer as a WhatsApp document.
- D1 tables for products, orders, order items, customers, bot sessions, messages, order events and settings.
- Public privacy-policy and data-deletion pages required for the Meta application.

## Environment values required for a live recreation

No real secret values are included in this ZIP. Create a private environment file or hosted secret store with the required values:

```text
ADMIN_EMAILS=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_APP_SECRET=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_CALLBACK_URL=
WHATSAPP_GRAPH_VERSION=v26.0
INTEGRATION_ENCRYPTION_KEY=
```

`INTEGRATION_ENCRYPTION_KEY` must decode to exactly 32 random bytes. Meta access-token and App Secret values may instead be submitted through the secure Command Centre connection form; they are then encrypted before being stored in D1.

Never commit live `.env` files, Meta tokens, App Secrets or encryption keys.

## Business configuration currently embedded in the project

Business contact, collection and EFT details are defined in `lib/invoice.ts`; the collection rule is also reflected in `lib/catalog.ts` and `lib/bot.ts`. Treat these as confidential business configuration and move them to a secured settings model in the next architecture revision.

The current application is specifically configured for:

- The Cocoa Haven by Zahra Gani
- Collection only from Forest Grove Estate, Linbro Park, Sandton, 2090
- No delivery
- Payment confirmation through EFT and proof of payment

Do not silently change those rules.

## Important technical boundaries

- The source contains the full Meta integration code, but live tokens and hosted environment values are intentionally excluded.
- The ZIP contains the database schema, migrations and demo seed records, not the live hosted D1 contents or real customer records.
- Accounting is not yet a full ledger system in this Cocoa Haven version. Revenue is derived from accepted/active order values; payments, expenses, VAT, cost of sales and double-entry accounting still need to be added.
- Proof of payment is requested through WhatsApp but is not yet stored as a dedicated payment/document record.
- Product seed prices were added temporarily for end-to-end testing and should be checked against the approved Cocoa Haven price list.
- The current owner allowlist accepts any signed-in account if `ADMIN_EMAILS` is missing. Production recreation should require an explicit allowlist.
- Current data is designed for one bakery. A saleable multi-bakery platform requires tenant isolation and per-bakery configuration.

## Recommended next development order

1. Replace temporary catalogue prices with the approved Cocoa Haven catalogue and configurable product variants.
2. Add availability limits by date, production capacity and collection-slot controls.
3. Add dedicated payment, deposit, proof-of-payment and balance records.
4. Add invoice acceptance, cancellation, amendment and credit-note controls.
5. Add expenses, cost of sales, VAT settings, double-entry ledger and management accounts.
6. Add staff roles, explicit owner allowlist, audit log expansion and POPIA controls.
7. Add real conversation takeover, inbox assignment and customer-message templates.
8. Move business phone, email, address and banking details into encrypted/configurable settings.
9. Add automated tests for the bot state machine, webhook security, order transitions and invoice totals.
10. Generalise the architecture into an isolated multi-bakery platform only after Cocoa Haven is proven with real customers.

## Suggested opening prompt for Claude

> This ZIP is the complete existing Cocoa Haven Command Centre and WhatsApp ordering application. Read `START_HERE_FOR_CLAUDE.md` and inspect the full codebase before proposing or changing anything. Preserve all working functionality and the Cocoa Haven customer journey. First audit the architecture, identify what is genuinely live versus dependent on missing credentials, and list bugs, security risks and incomplete workflows. Then give me a prioritised improvement plan before implementing changes. Keep Cloudflare D1 persistence, the Meta webhook signature verification, bot session state, PDF invoice generation and all existing order records compatible. Do not replace this with a generic dashboard and do not expose business or Meta secrets.

## Source snapshot

- Project: The Cocoa Haven Command Centre
- Latest saved version: 8
- Source commit: `e69bc14` — `Allow WhatsApp credentials to be updated`
- Archive includes all application source, migrations, package lockfile and build scripts
- Archive excludes Git history, installed dependencies, generated build output, environment files, Meta secrets and live D1 records
