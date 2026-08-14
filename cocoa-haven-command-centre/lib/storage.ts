// Payment-proof file storage. Uses the optional R2 bucket declared in
// .openai/hosting.json when the hosting platform has bound one; otherwise a
// payment can still be recorded (amount, method, reference), it just has no
// attached file. This mirrors how the WhatsApp integration degrades to a
// simulator when its credentials are absent — the feature never hard-fails
// just because an optional binding isn't configured yet.

export type StoredProof = { key: string; filename: string };

const MAX_PROOF_BYTES = 8 * 1024 * 1024;

export async function isProofStorageAvailable() {
  const { env } = await import("cloudflare:workers");
  return Boolean((env as { PAYMENTS_R2?: R2Bucket }).PAYMENTS_R2);
}

export async function uploadPaymentProof(orderId: string, bytes: Uint8Array, filename: string, contentType: string): Promise<StoredProof | null> {
  if (bytes.byteLength > MAX_PROOF_BYTES) throw new Error("The proof-of-payment file is larger than 8MB.");
  const { env } = await import("cloudflare:workers");
  const bucket = (env as { PAYMENTS_R2?: R2Bucket }).PAYMENTS_R2;
  if (!bucket) return null;
  const key = `payment-proofs/${orderId}/${crypto.randomUUID()}-${sanitizeFilename(filename)}`;
  await bucket.put(key, bytes, { httpMetadata: { contentType } });
  return { key, filename };
}

export async function readPaymentProof(key: string) {
  const { env } = await import("cloudflare:workers");
  const bucket = (env as { PAYMENTS_R2?: R2Bucket }).PAYMENTS_R2;
  if (!bucket) return null;
  return bucket.get(key);
}

function sanitizeFilename(value: string) {
  return value.replace(/[^A-Za-z0-9.\-]+/g, "_").slice(-80) || "proof";
}
