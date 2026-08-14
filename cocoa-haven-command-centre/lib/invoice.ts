import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { BankDetails } from "./accounting";

export const COCOA_HAVEN_PHONE = "074 786 0077";
export const COCOA_HAVEN_EMAIL = "zahragani99@gmail.com";
export const COCOA_HAVEN_COLLECTION = "Forest Grove Estate, Linbro Park, Sandton, 2090";

type InvoiceItem = {
  productName: string;
  unitPriceCents: number | null;
  quantity: number;
  lineTotalCents: number | null;
};

export type InvoiceOrder = {
  orderNumber: string;
  invoiceNumber?: string | null;
  customerName: string;
  customerPhone: string;
  collectionDate: string;
  collectionTime: string;
  totalCents: number | null;
  quoteRequired: boolean;
  createdAt: Date | string;
  items: InvoiceItem[];
};

function documentNumber(order: InvoiceOrder) { return order.invoiceNumber ?? order.orderNumber; }

type Fonts = { regular: PDFFont; bold: PDFFont; serif: PDFFont; serifBold: PDFFont; italic: PDFFont };

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const INK = rgb(0.08, 0.075, 0.07);
const MUTED = rgb(0.36, 0.34, 0.31);
const HAIRLINE = rgb(0.79, 0.77, 0.72);
const SAND = rgb(0.83, 0.74, 0.59);
const GOLD = rgb(0.68, 0.52, 0.25);
const WHITE = rgb(1, 1, 1);

export async function generateInvoicePdf(order: InvoiceOrder, bank: BankDetails): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const [regular, bold, serif, serifBold, italic] = await Promise.all([
    document.embedFont(StandardFonts.Helvetica),
    document.embedFont(StandardFonts.HelveticaBold),
    document.embedFont(StandardFonts.TimesRoman),
    document.embedFont(StandardFonts.TimesRomanBold),
    document.embedFont(StandardFonts.HelveticaOblique),
  ]);
  const fonts: Fonts = { regular, bold, serif, serifBold, italic };
  const chunks = paginate(order.items);
  const number = documentNumber(order);

  document.setTitle(`Invoice ${number}`);
  document.setAuthor("The Cocoa Haven by Zahra Gani");
  document.setSubject(`Collection order ${order.orderNumber}`);
  document.setCreator("The Cocoa Haven Command Centre");

  chunks.forEach((items, index) => {
    const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    drawInvoicePage(page, fonts, order, items, index, chunks.length, bank);
  });

  return document.save();
}

export function invoiceFilename(order: InvoiceOrder) {
  return `Invoice-${documentNumber(order).replace(/[^A-Za-z0-9-]/g, "")}.pdf`;
}

function drawInvoicePage(page: PDFPage, fonts: Fonts, order: InvoiceOrder, items: InvoiceItem[], pageIndex: number, pageCount: number, bank: BankDetails) {
  const isFirst = pageIndex === 0;
  const isLast = pageIndex === pageCount - 1;
  drawFrame(page, fonts, order, pageIndex, pageCount);
  drawRecipient(page, fonts, order, isFirst);
  const tableBottom = drawTable(page, fonts, items, pageCount === 1);
  if (isLast) drawPaymentAndCollection(page, fonts, order, Math.min(tableBottom - 13, 226), bank);
}

function drawFrame(page: PDFPage, fonts: Fonts, order: InvoiceOrder, pageIndex: number, pageCount: number) {
  page.drawRectangle({ x: 0, y: 710, width: PAGE_WIDTH, height: 132, color: SAND });
  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: 64, color: SAND });
  page.drawText(pageIndex === 0 ? "I N V O I C E" : "I N V O I C E  -  C O N T I N U E D", { x: 58, y: 764, size: pageIndex === 0 ? 23 : 13, font: fonts.regular, color: INK });

  page.drawRectangle({ x: 327, y: 695, width: 222, height: 126, color: WHITE });
  page.drawEllipse({ x: 438, y: 796, xScale: 15, yScale: 7, color: rgb(0.82, 0.66, 0.34), rotate: { type: "degrees", angle: -18 } as never });
  page.drawText("THE", { x: 428, y: 776, size: 8, font: fonts.regular, color: GOLD });
  page.drawText("Cocoa Haven", { x: 354, y: 741, size: 27, font: fonts.serif, color: GOLD });
  page.drawText("BY ZAHRA GANI", { x: 411, y: 721, size: 7, font: fonts.bold, color: GOLD });
  page.drawText("EXQUISITE CHOCOLATE DELICACIES", { x: 379, y: 705, size: 6, font: fonts.regular, color: GOLD });

  page.drawText("ZAHRA GANI", { x: 62, y: 28, size: 9, font: fonts.regular, color: INK });
  page.drawText(COCOA_HAVEN_PHONE, { x: 444, y: 32, size: 8, font: fonts.regular, color: INK });
  page.drawText(COCOA_HAVEN_EMAIL, { x: 403, y: 18, size: 8, font: fonts.regular, color: INK });
  page.drawText(`PAGE ${pageIndex + 1} OF ${pageCount}`, { x: 268, y: 18, size: 6.5, font: fonts.regular, color: MUTED });
}

function drawRecipient(page: PDFPage, fonts: Fonts, order: InvoiceOrder, isFirst: boolean) {
  const top = 666;
  page.drawText(isFirst ? "TO:" : "ORDER:", { x: 60, y: top, size: 9, font: fonts.bold, color: INK });
  page.drawText(safe(isFirst ? order.customerName.toUpperCase() : order.orderNumber), { x: 60, y: top - 25, size: 9, font: fonts.bold, color: INK });
  if (isFirst) page.drawText(formatPhone(order.customerPhone), { x: 60, y: top - 43, size: 9, font: fonts.bold, color: INK });
  page.drawText(formatDate(order.createdAt).toUpperCase(), { x: 60, y: top - 61, size: 9, font: fonts.bold, color: INK });
  page.drawText(`INVOICE ${safe(documentNumber(order))} · ORDER ${safe(order.orderNumber)}`, { x: 60, y: top - 79, size: 7.5, font: fonts.regular, color: MUTED });
  page.drawText("COLLECTION ONLY", { x: 335, y: top - 14, size: 7, font: fonts.bold, color: GOLD });
  drawWrapped(page, COCOA_HAVEN_COLLECTION, 335, top - 32, 205, 8, 11, fonts.regular, INK, 3);
  page.drawText(`${formatCollectionDate(order.collectionDate)} AT ${safe(order.collectionTime)}`, { x: 335, y: top - 69, size: 7.5, font: fonts.bold, color: INK });
  page.drawText("NO DELIVERY", { x: 335, y: top - 86, size: 7, font: fonts.bold, color: GOLD });
}

function drawTable(page: PDFPage, fonts: Fonts, items: InvoiceItem[], compact: boolean) {
  const left = 60;
  const right = 535;
  const headerTop = 548;
  page.drawLine({ start: { x: left, y: headerTop }, end: { x: right, y: headerTop }, thickness: 0.65, color: HAIRLINE });
  page.drawText("DESCRIPTION", { x: left, y: 526, size: 8, font: fonts.bold, color: INK });
  page.drawText("PRICE", { x: 313, y: 526, size: 8, font: fonts.bold, color: INK });
  page.drawText("QTY", { x: 402, y: 526, size: 8, font: fonts.bold, color: INK });
  page.drawText("TOTAL", { x: 486, y: 526, size: 8, font: fonts.bold, color: INK });
  page.drawLine({ start: { x: left, y: 513 }, end: { x: right, y: 513 }, thickness: 0.65, color: HAIRLINE });

  const rowHeight = compact ? (items.length > 12 ? 18 : items.length > 8 ? 21 : 26) : 18;
  let y = 491;
  for (const item of items) {
    page.drawText(fitText(safe(item.productName.toUpperCase()), fonts.regular, 8, 228), { x: left, y, size: 8, font: fonts.regular, color: INK });
    page.drawText(item.unitPriceCents === null ? "PENDING" : money(item.unitPriceCents), { x: 313, y, size: 7.5, font: fonts.regular, color: MUTED });
    page.drawText(String(item.quantity), { x: 407, y, size: 8, font: fonts.regular, color: INK });
    page.drawText(item.lineTotalCents === null ? "PENDING" : money(item.lineTotalCents), { x: 478, y, size: 7.5, font: fonts.regular, color: INK });
    page.drawLine({ start: { x: left, y: y - 10 }, end: { x: right, y: y - 10 }, thickness: 0.4, color: HAIRLINE });
    y -= rowHeight;
  }
  return y;
}

function drawPaymentAndCollection(page: PDFPage, fonts: Fonts, order: InvoiceOrder, requestedTop: number, bank: BankDetails) {
  const top = Math.max(216, requestedTop);
  page.drawLine({ start: { x: 60, y: top }, end: { x: 535, y: top }, thickness: 0.65, color: HAIRLINE });
  page.drawText("TOTAL DUE", { x: 60, y: top - 28, size: 10, font: fonts.bold, color: INK });
  const total = order.quoteRequired || order.totalCents === null ? "PRICE TO BE CONFIRMED" : money(order.totalCents);
  page.drawText(total, { x: order.quoteRequired ? 387 : 474, y: top - 28, size: order.quoteRequired ? 8 : 10, font: fonts.bold, color: INK });

  page.drawText("Thank you", { x: 62, y: top - 67, size: 22, font: fonts.italic, color: INK });
  page.drawText("PAYMENT INFORMATION:", { x: 62, y: top - 91, size: 8, font: fonts.regular, color: INK });
  paymentRow(page, fonts, "Bank:", bank.bankName, top - 107);
  paymentRow(page, fonts, "Account Name:", bank.accountName, top - 120);
  paymentRow(page, fonts, "Account Number:", bank.accountNumber, top - 133);
  paymentRow(page, fonts, "Reference:", `${safe(order.customerName)} / ${safe(order.orderNumber)}`, top - 146);

  page.drawText("PLEASE NOTE", { x: 325, y: top - 91, size: 8, font: fonts.bold, color: INK });
  page.drawText("PAYMENT CONFIRMS THE ORDER.", { x: 325, y: top - 108, size: 7.5, font: fonts.regular, color: INK });
  page.drawText("EFT ONLY.", { x: 325, y: top - 121, size: 7.5, font: fonts.regular, color: INK });
  page.drawText(`KINDLY SEND POP TO ${COCOA_HAVEN_PHONE}.`, { x: 325, y: top - 134, size: 7.5, font: fonts.regular, color: INK });
  if (order.quoteRequired) page.drawText("PRICES MARKED PENDING WILL BE CONFIRMED FIRST.", { x: 325, y: top - 147, size: 6.5, font: fonts.bold, color: GOLD });
}

function paymentRow(page: PDFPage, fonts: Fonts, label: string, value: string, y: number) {
  page.drawText(label, { x: 62, y, size: 7, font: fonts.regular, color: MUTED });
  page.drawText(safe(value), { x: 142, y, size: 7, font: fonts.regular, color: INK });
}

function paginate(items: InvoiceItem[]) {
  if (items.length <= 14) return [items];
  const pages: InvoiceItem[][] = [];
  let remaining = [...items];
  while (remaining.length > 10) {
    const take = Math.min(18, remaining.length - 10);
    pages.push(remaining.slice(0, take));
    remaining = remaining.slice(take);
  }
  pages.push(remaining);
  return pages;
}

function drawWrapped(page: PDFPage, value: string, x: number, y: number, width: number, size: number, lineHeight: number, font: PDFFont, color: ReturnType<typeof rgb>, maxLines: number) {
  const words = safe(value).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= width) line = candidate;
    else { if (line) lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((item, index) => page.drawText(item, { x, y: y - index * lineHeight, size, font, color }));
}

function fitText(value: string, font: PDFFont, size: number, maxWidth: number) {
  if (font.widthOfTextAtSize(value, size) <= maxWidth) return value;
  let result = value;
  while (result.length > 3 && font.widthOfTextAtSize(`${result}...`, size) > maxWidth) result = result.slice(0, -1);
  return `${result.trim()}...`;
}

function money(cents: number) { return `R ${(cents / 100).toFixed(2)}`; }
function formatDate(value: Date | string) { const date = value instanceof Date ? value : new Date(value); return new Intl.DateTimeFormat("en-ZA", { day: "2-digit", month: "long", year: "numeric", timeZone: "Africa/Johannesburg" }).format(date); }
function formatCollectionDate(value: string) { return new Intl.DateTimeFormat("en-ZA", { day: "2-digit", month: "short", year: "numeric", timeZone: "Africa/Johannesburg" }).format(new Date(`${value}T12:00:00+02:00`)).toUpperCase(); }
function formatPhone(value: string) { const digits = value.replace(/\D/g, ""); if (digits.startsWith("27") && digits.length === 11) return `0${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`; return digits.startsWith("+") ? digits : `+${digits}`; }
function safe(value: string) { return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2010-\u2015]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[^\x20-\x7E]/g, "?"); }

export type CreditNoteInput = { creditNoteNumber: string; orderNumber: string; invoiceNumber?: string | null; customerName: string; customerPhone: string; amountCents: number; reason: string; createdAt: Date | string };

export async function generateCreditNotePdf(note: CreditNoteInput): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const [regular, bold, serif, serifBold, italic] = await Promise.all([
    document.embedFont(StandardFonts.Helvetica), document.embedFont(StandardFonts.HelveticaBold),
    document.embedFont(StandardFonts.TimesRoman), document.embedFont(StandardFonts.TimesRomanBold), document.embedFont(StandardFonts.HelveticaOblique),
  ]);
  const fonts: Fonts = { regular, bold, serif, serifBold, italic };
  document.setTitle(`Credit note ${note.creditNoteNumber}`);
  document.setAuthor("The Cocoa Haven by Zahra Gani");
  document.setCreator("The Cocoa Haven Command Centre");

  const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  page.drawRectangle({ x: 0, y: 710, width: PAGE_WIDTH, height: 132, color: SAND });
  page.drawText("C R E D I T   N O T E", { x: 58, y: 764, size: 23, font: fonts.regular, color: INK });
  page.drawRectangle({ x: 327, y: 695, width: 222, height: 126, color: WHITE });
  page.drawText("Cocoa Haven", { x: 354, y: 741, size: 27, font: fonts.serif, color: GOLD });
  page.drawText("BY ZAHRA GANI", { x: 411, y: 721, size: 7, font: fonts.bold, color: GOLD });

  const top = 640;
  page.drawText("ISSUED TO:", { x: 60, y: top, size: 9, font: fonts.bold, color: INK });
  page.drawText(safe(note.customerName.toUpperCase()), { x: 60, y: top - 25, size: 9, font: fonts.bold, color: INK });
  page.drawText(formatPhone(note.customerPhone), { x: 60, y: top - 43, size: 9, font: fonts.bold, color: INK });
  page.drawText(formatDate(note.createdAt).toUpperCase(), { x: 60, y: top - 61, size: 9, font: fonts.bold, color: INK });
  page.drawText(`CREDIT NOTE ${safe(note.creditNoteNumber)}`, { x: 335, y: top - 14, size: 8, font: fonts.bold, color: GOLD });
  page.drawText(`AGAINST ORDER ${safe(note.orderNumber)}`, { x: 335, y: top - 30, size: 8, font: fonts.regular, color: INK });
  if (note.invoiceNumber) page.drawText(`AGAINST INVOICE ${safe(note.invoiceNumber)}`, { x: 335, y: top - 44, size: 8, font: fonts.regular, color: INK });

  page.drawLine({ start: { x: 60, y: top - 90 }, end: { x: 535, y: top - 90 }, thickness: 0.65, color: HAIRLINE });
  page.drawText("REASON", { x: 60, y: top - 108, size: 8, font: fonts.bold, color: INK });
  drawWrapped(page, note.reason || "Order cancelled after acceptance", 60, top - 124, 475, 9, 13, fonts.regular, INK, 4);

  page.drawLine({ start: { x: 60, y: top - 200 }, end: { x: 535, y: top - 200 }, thickness: 0.65, color: HAIRLINE });
  page.drawText("AMOUNT CREDITED", { x: 60, y: top - 228, size: 10, font: fonts.bold, color: INK });
  page.drawText(money(note.amountCents), { x: 440, y: top - 228, size: 12, font: fonts.bold, color: INK });
  page.drawText("This credit note reverses the sale recorded on the invoice above. No payment is due.", { x: 60, y: top - 254, size: 8, font: fonts.regular, color: MUTED });

  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: 64, color: SAND });
  page.drawText("ZAHRA GANI", { x: 62, y: 28, size: 9, font: fonts.regular, color: INK });
  page.drawText(COCOA_HAVEN_PHONE, { x: 444, y: 32, size: 8, font: fonts.regular, color: INK });
  page.drawText(COCOA_HAVEN_EMAIL, { x: 403, y: 18, size: 8, font: fonts.regular, color: INK });

  return document.save();
}

export function creditNoteFilename(creditNoteNumber: string) { return `Credit-Note-${creditNoteNumber.replace(/[^A-Za-z0-9-]/g, "")}.pdf`; }
