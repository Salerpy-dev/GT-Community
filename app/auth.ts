const COOKIE_NAME = "gt_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 30;
const DEV_FALLBACK_SECRET = "gt-community-local-dev-secret-change-in-prod";

export type SessionUser = {
  uid: string;
  email: string;
};

const enc = new TextEncoder();
const dec = new TextDecoder();

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const pad = "=".repeat((4 - (str.length % 4)) % 4);
    const bin = atob(str.replaceAll("-", "+").replaceAll("_", "/") + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmacKey(req: Request, secret?: string): Promise<CryptoKey> {
  if (!secret) {
    const host = new URL(req.url).hostname;
    if (host !== "127.0.0.1" && host !== "localhost") {
      throw new Error("GT_SESSION_SECRET is required");
    }
    secret = DEV_FALLBACK_SECRET;
  }
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
    key,
    256,
  );
  return `${toHex(salt)}:${toHex(bits)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const salt = fromHex(saltHex);
  const expected = fromHex(hashHex);
  if (!salt || !expected) return false;

  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 100_000, hash: "SHA-256" },
    key,
    256,
  );
  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

export async function createSessionCookie(
  user: SessionUser,
  req: Request,
  secret?: string,
): Promise<string> {
  const payload = {
    uid: user.uid,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const body = toBase64Url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(req, secret), enc.encode(body));
  const token = `${body}.${toBase64Url(new Uint8Array(sig))}`;
  const isHttps = new URL(req.url).protocol === "https:";
  return `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}${isHttps ? "; Secure" : ""}`;
}

export function clearSessionCookie(req: Request): string {
  const isHttps = new URL(req.url).protocol === "https:";
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${isHttps ? "; Secure" : ""}`;
}

export async function getSessionUser(req: Request, secret?: string): Promise<SessionUser | null> {
  const cookieHeader = req.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!match) return null;

  const token = match.slice(COOKIE_NAME.length + 1);
  const [body, sigStr] = token.split(".");
  if (!body || !sigStr) return null;

  const sig = fromBase64Url(sigStr);
  if (!sig) return null;

  const ok = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(req, secret),
    sig as BufferSource,
    enc.encode(body),
  );
  if (!ok) return null;

  const raw = fromBase64Url(body);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(dec.decode(raw)) as { uid?: string; email?: string; exp?: number };
    if (!parsed.uid || !parsed.email || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: parsed.uid, email: parsed.email };
  } catch {
    return null;
  }
}
