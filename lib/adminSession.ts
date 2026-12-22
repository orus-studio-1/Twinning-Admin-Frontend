// Signed admin sessions. The cookie holds an expiry time and an HMAC-SHA256
// signature of it, so it cannot be guessed or forged without the server secret.
// Uses Web Crypto, so it runs in Proxy as well as in Server Actions.

export const ADMIN_SESSION_COOKIE = "twinning_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24; // 24 hours, in seconds

const encoder = new TextEncoder();

// ADMIN_SESSION_SECRET if set; otherwise derived from two server-only settings.
// Changing the admin password therefore signs everyone out.
function sessionSecret(): string | null {
  if (process.env.ADMIN_SESSION_SECRET) return process.env.ADMIN_SESSION_SECRET;
  const apiKey = process.env.ADMIN_API_KEY;
  const password = process.env.ADMIN_PASSWORD;
  return apiKey && password ? `${apiKey}|${password}` : null;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

const toBase64Url = (bytes: ArrayBuffer): string =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export async function createAdminSession(): Promise<string | null> {
  const secret = sessionSecret();
  if (!secret) return null;
  const expires = String(Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE);
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(expires));
  return `${expires}.${toBase64Url(signature)}`;
}

export async function isValidAdminSession(token: string | undefined): Promise<boolean> {
  const secret = sessionSecret();
  if (!secret || !token) return false;
  const [expires, signature, extra] = token.split(".");
  if (!expires || !signature || extra !== undefined || !/^\d+$/.test(expires)) return false;
  if (Number(expires) <= Math.floor(Date.now() / 1000)) return false;
  const signatureBytes = fromBase64Url(signature);
  if (!signatureBytes) return false;
  // crypto.subtle.verify compares in constant time
  return crypto.subtle.verify("HMAC", await hmacKey(secret), signatureBytes, encoder.encode(expires));
}
