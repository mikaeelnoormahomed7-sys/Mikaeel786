import { runtimeString } from "./runtime";
export function isLocalPreviewHost(host: string | null) { const name = host?.split(":")[0]?.toLowerCase(); return name === "terminal.local" || name === "localhost"; }
export function isAdminEmailAllowed(email: string) {
  const raw = runtimeString("ADMIN_EMAILS"); if (!raw) return true;
  return raw.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean).includes(email.trim().toLowerCase());
}
export function authorizeAdminRequest(request: Request): { ok: true; identity: { email: string; displayName: string; preview: boolean } } | { ok: false; response: Response } {
  const url = new URL(request.url);
  if (isLocalPreviewHost(url.host)) return { ok: true, identity: { email: "preview@thecocoahaven.local", displayName: "Cocoa Haven team", preview: true } };
  const email = request.headers.get("oai-authenticated-user-email");
  if (!email) return { ok: false, response: Response.json({ error: "Please sign in to access the command centre." }, { status: 401 }) };
  if (!isAdminEmailAllowed(email)) return { ok: false, response: Response.json({ error: "This account is not authorised for The Cocoa Haven." }, { status: 403 }) };
  return { ok: true, identity: { email, displayName: decodeName(request.headers) ?? email.split("@")[0] ?? email, preview: false } };
}
function decodeName(headers: Headers) { const value = headers.get("oai-authenticated-user-full-name"); if (!value || headers.get("oai-authenticated-user-full-name-encoding") !== "percent-encoded-utf-8") return null; try { return decodeURIComponent(value); } catch { return null; } }
