import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { staffMembers } from "@/db/schema";
import { runtimeString } from "./runtime";

export type StaffRole = "owner" | "staff";
export type AdminIdentity = { email: string; displayName: string; preview: boolean; role: StaffRole };

export function isLocalPreviewHost(host: string | null) { const name = host?.split(":")[0]?.toLowerCase(); return name === "terminal.local" || name === "localhost"; }

export function isAdminAllowlistConfigured() { return Boolean(runtimeString("ADMIN_EMAILS")); }

export function isAdminEmailAllowed(email: string) {
  const raw = runtimeString("ADMIN_EMAILS"); if (!raw) return true;
  return raw.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean).includes(email.trim().toLowerCase());
}

/**
 * Everyone let in by `isAdminEmailAllowed` defaults to the "owner" role — full
 * access — unless the owner has explicitly demoted that email to "staff" in
 * the Team & access settings panel. Roles are opt-in restrictions layered on
 * top of the allowlist, never a way to grant access the allowlist wouldn't
 * already give: an email absent from `staff_members` is never blocked.
 */
async function resolveRole(email: string): Promise<StaffRole> {
  try {
    const db = await getDb();
    const [row] = await db.select().from(staffMembers).where(eq(staffMembers.email, email.trim().toLowerCase())).limit(1);
    return row?.role === "staff" ? "staff" : "owner";
  } catch (error) {
    console.error("Staff role lookup failed; defaulting to owner", error);
    return "owner";
  }
}

export async function authorizeAdminRequest(request: Request): Promise<{ ok: true; identity: AdminIdentity } | { ok: false; response: Response }> {
  const url = new URL(request.url);
  if (isLocalPreviewHost(url.host)) return { ok: true, identity: { email: "preview@thecocoahaven.local", displayName: "Cocoa Haven team", preview: true, role: "owner" } };
  const email = request.headers.get("oai-authenticated-user-email");
  if (!email) return { ok: false, response: Response.json({ error: "Please sign in to access the command centre." }, { status: 401 }) };
  if (!isAdminEmailAllowed(email)) return { ok: false, response: Response.json({ error: "This account is not authorised for The Cocoa Haven." }, { status: 403 }) };
  const role = await resolveRole(email);
  return { ok: true, identity: { email, displayName: decodeName(request.headers) ?? email.split("@")[0] ?? email, preview: false, role } };
}

export function requireOwner(identity: AdminIdentity): { ok: true } | { ok: false; response: Response } {
  if (identity.role === "owner") return { ok: true };
  return { ok: false, response: Response.json({ error: "Only the bakery owner can do this. Ask them to update your access in Settings." }, { status: 403 }) };
}

export async function listStaff() {
  const db = await getDb();
  return db.select().from(staffMembers).orderBy(staffMembers.email);
}

export async function setStaffRole(email: string, role: StaffRole, addedBy: string) {
  const clean = email.trim().toLowerCase();
  if (!clean.includes("@")) throw new Error("Enter a valid email address.");
  const db = await getDb();
  const now = new Date();
  await db.insert(staffMembers).values({ email: clean, role, addedBy, createdAt: now }).onConflictDoUpdate({ target: staffMembers.email, set: { role, addedBy } });
}

export async function removeStaffMember(email: string) {
  const db = await getDb();
  await db.delete(staffMembers).where(eq(staffMembers.email, email.trim().toLowerCase()));
}

function decodeName(headers: Headers) { const value = headers.get("oai-authenticated-user-full-name"); if (!value || headers.get("oai-authenticated-user-full-name-encoding") !== "percent-encoded-utf-8") return null; try { return decodeURIComponent(value); } catch { return null; } }
