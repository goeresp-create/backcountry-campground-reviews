import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "./db";

const IS_PROD = process.env.NODE_ENV === "production";

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (IS_PROD) throw new Error("SESSION_SECRET (>= 32 chars) must be set in production");
  // Development only: stable per-process secret.
  return ((globalThis as any).__tpDevSecret ||= crypto.randomBytes(32).toString("hex"));
}

/** Privacy-preserving client fingerprint for rate limiting and duplicate-vote prevention. Raw IPs are never stored. */
export async function clientHash(extra = ""): Promise<string> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
  return crypto.createHmac("sha256", secret()).update(`${ip}|${extra}`).digest("hex").slice(0, 32);
}

/** Fixed-window rate limiter stored in SQLite. Returns true if allowed. */
export function rateLimit(key: string, limit: number, windowSec: number): boolean {
  const d = db();
  const now = Math.floor(Date.now() / 1000);
  const row = d.prepare("SELECT window_start, count FROM rate_limits WHERE key = ?").get(key) as
    | { window_start: number; count: number }
    | undefined;
  if (!row || now - row.window_start >= windowSec) {
    d.prepare("INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = 1").run(key, now);
    return true;
  }
  if (row.count >= limit) return false;
  d.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").run(key);
  return true;
}

// ---------- Admin session (signed cookie) ----------
const COOKIE = "tp_admin";
const MAX_AGE = 60 * 60 * 8;

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function checkAdminPassword(pw: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || expected.length < 12) return false; // admin disabled unless a strong password is configured
  const a = crypto.createHash("sha256").update(pw).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function createAdminSession() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `admin.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: IS_PROD,
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroyAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const i = v.lastIndexOf(".");
  const payload = v.slice(0, i);
  const sig = v.slice(i + 1);
  const good = sign(payload);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  const exp = Number(payload.split(".")[1]);
  return Number.isFinite(exp) && exp > Date.now() / 1000;
}

/** Same-origin check for state-changing requests (CSRF defence in addition to SameSite cookies). */
export async function sameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return true; // non-browser clients; admin cookie is SameSite=strict anyway
  const host = h.get("x-forwarded-host") || h.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const newId = () => crypto.randomUUID();

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
