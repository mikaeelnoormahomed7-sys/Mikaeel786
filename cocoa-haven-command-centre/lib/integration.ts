import { inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { runtimeString } from "./runtime";

const ACCESS_TOKEN_KEY = "whatsapp_access_token_encrypted";
const APP_SECRET_KEY = "whatsapp_app_secret_encrypted";
const SUBSCRIPTION_CONNECTED_KEY = "whatsapp_subscription_connected";

export type WhatsAppCredentials = {
  accessToken: string;
  appSecret: string;
};

export async function getWhatsAppCredentials(): Promise<WhatsAppCredentials | null> {
  const envAccessToken = runtimeString("WHATSAPP_ACCESS_TOKEN");
  const envAppSecret = runtimeString("WHATSAPP_APP_SECRET");
  if (envAccessToken && envAppSecret) return { accessToken: envAccessToken, appSecret: envAppSecret };

  const key = runtimeString("INTEGRATION_ENCRYPTION_KEY");
  if (!key) return null;
  const db = await getDb();
  const rows = await db.select().from(settings).where(inArray(settings.key, [ACCESS_TOKEN_KEY, APP_SECRET_KEY]));
  const values = new Map(rows.map((row) => [row.key, row.value]));
  const encryptedToken = values.get(ACCESS_TOKEN_KEY);
  const encryptedSecret = values.get(APP_SECRET_KEY);
  if (!encryptedToken || !encryptedSecret) return null;
  try {
    return {
      accessToken: await decryptSecret(encryptedToken, key),
      appSecret: await decryptSecret(encryptedSecret, key),
    };
  } catch (error) {
    console.error("Stored WhatsApp credentials could not be decrypted", error);
    return null;
  }
}

export async function saveWhatsAppCredentials(input: { accessToken: string; appSecret: string }) {
  const accessToken = input.accessToken.trim();
  const appSecret = input.appSecret.trim();
  if (accessToken.length < 40) throw new Error("The Meta access token appears incomplete.");
  if (!/^[a-f0-9]{32}$/i.test(appSecret)) throw new Error("The Meta App Secret should be a 32-character code.");
  const encryptionKey = runtimeString("INTEGRATION_ENCRYPTION_KEY");
  const phoneNumberId = runtimeString("WHATSAPP_PHONE_NUMBER_ID");
  const graphVersion = runtimeString("WHATSAPP_GRAPH_VERSION") ?? "v26.0";
  if (!encryptionKey || !phoneNumberId) throw new Error("The secure dashboard connection is not ready yet.");

  const test = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}?fields=id,display_phone_number,verified_name`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const payload = await test.json() as { error?: { message?: string } };
  if (!test.ok) throw new Error(payload.error?.message ?? "Meta rejected the access token.");

  const now = new Date();
  const db = await getDb();
  const encryptedToken = await encryptSecret(accessToken, encryptionKey);
  const encryptedSecret = await encryptSecret(appSecret, encryptionKey);
  await db.insert(settings).values({ key: ACCESS_TOKEN_KEY, value: encryptedToken, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value: encryptedToken, updatedAt: now } });
  await db.insert(settings).values({ key: APP_SECRET_KEY, value: encryptedSecret, updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value: encryptedSecret, updatedAt: now } });
  await db.insert(settings).values({ key: SUBSCRIPTION_CONNECTED_KEY, value: "false", updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value: "false", updatedAt: now } });
  return { connected: true };
}

export async function isWhatsAppConfigured() {
  const credentials = await getWhatsAppCredentials();
  return Boolean(credentials && runtimeString("WHATSAPP_PHONE_NUMBER_ID") && runtimeString("WHATSAPP_VERIFY_TOKEN"));
}

export async function isWhatsAppSubscriptionActivated() {
  const db = await getDb();
  const [row] = await db.select().from(settings).where(inArray(settings.key, [SUBSCRIPTION_CONNECTED_KEY])).limit(1);
  return row?.value === "true";
}

export async function activateWhatsAppSubscription() {
  const credentials = await getWhatsAppCredentials();
  const businessAccountId = runtimeString("WHATSAPP_BUSINESS_ACCOUNT_ID");
  const graphVersion = runtimeString("WHATSAPP_GRAPH_VERSION") ?? "v26.0";
  if (!credentials || !businessAccountId) throw new Error("Save the Meta credentials before activating incoming messages.");

  const response = await fetch(`https://graph.facebook.com/${graphVersion}/${businessAccountId}/subscribed_apps`, {
    method: "POST",
    headers: { Authorization: `Bearer ${credentials.accessToken}` },
  });
  const payload = await response.json() as { success?: boolean; error?: { message?: string } };
  if (!response.ok || payload.success !== true) {
    throw new Error(payload.error?.message ?? "Meta could not activate incoming messages.");
  }

  const db = await getDb();
  const now = new Date();
  await db.insert(settings).values({ key: SUBSCRIPTION_CONNECTED_KEY, value: "true", updatedAt: now }).onConflictDoUpdate({ target: settings.key, set: { value: "true", updatedAt: now } });
  return { subscribed: true };
}

async function encryptSecret(value: string, encodedKey: string) {
  const key = await importEncryptionKey(encodedKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(value));
  return `v1.${toBase64(iv)}.${toBase64(new Uint8Array(encrypted))}`;
}

async function decryptSecret(value: string, encodedKey: string) {
  const [version, ivValue, encryptedValue] = value.split(".");
  if (version !== "v1" || !ivValue || !encryptedValue) throw new Error("Unsupported encrypted value");
  const key = await importEncryptionKey(encodedKey);
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(ivValue) }, key, fromBase64(encryptedValue));
  return new TextDecoder().decode(decrypted);
}

async function importEncryptionKey(value: string) {
  const bytes = fromBase64(value);
  if (bytes.byteLength !== 32) throw new Error("Invalid integration encryption key");
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

function toBase64(value: Uint8Array) {
  return btoa(String.fromCharCode(...value));
}

function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}
