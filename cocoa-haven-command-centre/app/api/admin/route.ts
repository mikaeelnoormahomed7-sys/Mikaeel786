import { addExpense, getFinanceSnapshot, getMarginEstimate, recordPayment, saveBankDetails, saveVatSettings } from "@/lib/accounting";
import { authorizeAdminRequest, isAdminAllowlistConfigured, listStaff, removeStaffMember, requireOwner, setStaffRole } from "@/lib/auth";
import { clearDemoOrders, createProduct, getDashboardData, setOrderPrice, updateOrderStatus, updateProduct } from "@/lib/data";
import { activateWhatsAppSubscription, saveWhatsAppCredentials } from "@/lib/integration";
import { uploadPaymentProof } from "@/lib/storage";
import { sendStatusUpdate } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const isOwner = auth.identity.role === "owner";
    // getDashboardData() is what actually runs (and awaits) first-time seeding.
    // Awaiting it alone first — rather than racing it inside the Promise.all
    // below — matters on a cold database: the finance/margin queries read the
    // same tables seeding writes to, and running them concurrently let them
    // read an empty ledger moments before the seed data landed.
    const dashboard = await getDashboardData();
    const [finance, margin, staff] = await Promise.all([
      isOwner ? getFinanceSnapshot() : Promise.resolve(null),
      isOwner ? getMarginEstimate() : Promise.resolve(null),
      isOwner ? listStaff() : Promise.resolve(null),
    ]);
    return Response.json({ ...dashboard, identity: auth.identity, adminAllowlistConfigured: isAdminAllowlistConfigured(), finance, margin, staff });
  } catch (error) { return routeError(error); }
}

export async function POST(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "save_whatsapp_credentials") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      if (!body.accessToken || !body.appSecret) return Response.json({ error: "Invalid action" }, { status: 400 });
      return Response.json(await saveWhatsAppCredentials({ accessToken: String(body.accessToken), appSecret: String(body.appSecret) }));
    }
    if (action === "activate_whatsapp_subscription") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      return Response.json(await activateWhatsAppSubscription());
    }
    if (action === "create_product") {
      if (!body.name || !body.category) return Response.json({ error: "Invalid action" }, { status: 400 });
      const product = await createProduct({
        name: String(body.name), category: String(body.category),
        description: body.description !== undefined ? String(body.description) : undefined,
        priceCents: body.priceCents === null ? null : body.priceCents !== undefined ? Number(body.priceCents) : undefined,
        costCents: body.costCents === null ? null : body.costCents !== undefined ? Number(body.costCents) : undefined,
      });
      return Response.json({ product }, { status: 201 });
    }
    if (action === "add_expense") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      const id = await addExpense({
        date: String(body.date ?? new Date().toISOString().slice(0, 10)), supplier: String(body.supplier ?? ""), category: String(body.category ?? ""),
        amountCents: Number(body.amountCents ?? 0), note: body.note !== undefined ? String(body.note) : undefined,
        vatInclusive: body.vatInclusive === undefined ? true : Boolean(body.vatInclusive), recordedBy: auth.identity.email,
      });
      return Response.json({ id, finance: await getFinanceSnapshot() }, { status: 201 });
    }
    if (action === "update_settings") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      if (body.vatRegistered !== undefined || body.vatRatePercent !== undefined) await saveVatSettings({ registered: Boolean(body.vatRegistered), ratePercent: Number(body.vatRatePercent ?? 15) });
      if (body.bankName !== undefined) await saveBankDetails({ bankName: String(body.bankName ?? ""), accountName: String(body.bankAccountName ?? ""), accountNumber: String(body.bankAccountNumber ?? "") });
      return Response.json({ saved: true, finance: await getFinanceSnapshot() });
    }
    if (action === "add_staff") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      if (!body.email) return Response.json({ error: "Invalid action" }, { status: 400 });
      await setStaffRole(String(body.email), body.role === "owner" ? "owner" : "staff", auth.identity.email);
      return Response.json({ staff: await listStaff() }, { status: 201 });
    }
    return Response.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) { return routeError(error); }
}

export async function PATCH(request: Request) {
  const auth = await authorizeAdminRequest(request);
  if (!auth.ok) return auth.response;
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "order_status" && body.id && body.status) {
      const order = await updateOrderStatus(String(body.id), String(body.status), auth.identity.email, body.reason !== undefined ? String(body.reason) : undefined);
      if (!order) throw new Error("Order not found");
      let notification: Record<string, unknown>;
      try { notification = await sendStatusUpdate(order); } catch (error) { notification = { sent: false, error: error instanceof Error ? error.message : "WhatsApp notification failed" }; }
      return Response.json({ order, notification, finance: auth.identity.role === "owner" ? await getFinanceSnapshot() : null });
    }
    if (action === "set_order_price" && body.id && body.totalCents !== undefined) {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      return Response.json({ order: await setOrderPrice(String(body.id), Number(body.totalCents), auth.identity.email) });
    }
    if (action === "update_product" && body.id && body.input) return Response.json({ product: await updateProduct(String(body.id), body.input as Record<string, unknown>) });
    if (action === "record_payment") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      if (!body.orderId || body.amountCents === undefined) return Response.json({ error: "Invalid action" }, { status: 400 });
      let proof: { key: string; filename: string } | null = null;
      if (body.proofDataBase64 && body.proofFilename) {
        const bytes = base64ToBytes(String(body.proofDataBase64));
        proof = await uploadPaymentProof(String(body.orderId), bytes, String(body.proofFilename), String(body.proofContentType ?? "application/octet-stream"));
      }
      const id = await recordPayment({
        orderId: String(body.orderId), amountCents: Number(body.amountCents), method: String(body.method ?? "eft"),
        reference: body.reference !== undefined ? String(body.reference) : undefined, note: body.note !== undefined ? String(body.note) : undefined,
        proofKey: proof?.key ?? null, proofFilename: proof?.filename ?? null, recordedBy: auth.identity.email,
      });
      return Response.json({ id, proofStored: Boolean(proof), finance: await getFinanceSnapshot() }, { status: 201 });
    }
    if (action === "clear_demo_orders") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      return Response.json(await clearDemoOrders());
    }
    if (action === "remove_staff") {
      const owner = requireOwner(auth.identity); if (!owner.ok) return owner.response;
      if (!body.email) return Response.json({ error: "Invalid action" }, { status: 400 });
      await removeStaffMember(String(body.email));
      return Response.json({ staff: await listStaff() });
    }
    return Response.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) { return routeError(error); }
}

function base64ToBytes(value: string) {
  const raw = value.includes(",") ? value.split(",")[1] : value;
  const binary = atob(raw);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function routeError(error: unknown) {
  console.error("Cocoa Haven admin request failed", error);
  return Response.json({ error: error instanceof Error ? error.message : "The bakery could not refresh just now. Please try again." }, { status: 500 });
}
