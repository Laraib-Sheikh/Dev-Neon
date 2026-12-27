import "server-only";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { cookies } from "next/headers";
import { limiter } from "@/lib/rateLimit";
import { exec, statsReady } from "@/lib/statsStore";

// Private settings. Make them with: node scripts/admin-password.mjs
// Forgives common paste mistakes: spaces, line breaks, quotes, or the whole NAME=value line.
const setting = (name: string) =>
  (process.env[name] ?? "").replace(/\s+/g, "").replace(new RegExp(`^${name}=`), "").replace(/^(["'])(.*)\1$/, "$2");
const email = setting("ADMIN_EMAIL").toLowerCase();
const passwordHash = setting("ADMIN_PASSWORD_HASH");
const secret = setting("ADMIN_SESSION_SECRET");

const [, N, r, p, salt, wanted] = /^scrypt:(\d+):(\d+):(\d+):([\w-]+):([\w-]+)$/.exec(passwordHash) ?? [];
// Names of the settings that are missing or wrong. Never their values.
export const adminProblems = [
  !/^\S+@\S+\.\S+$/.test(email) && "ADMIN_EMAIL",
  !wanted && "ADMIN_PASSWORD_HASH",
  secret.length < 32 && "ADMIN_SESSION_SECRET",
].filter((name): name is string => !!name);
export const adminReady = !adminProblems.length;

export const COOKIE = "devneon_session";
const HOURS = 12;

// Strict: the browser only sends the cookie to pages opened from this site or typed by hand.
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge: HOURS * 60 * 60,
};

const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
// The password hash is part of the key, so a new password ends every old session.
const sign = (text: string) => createHmac("sha256", `${secret}|${passwordHash}|${email}`).update(text).digest();

export function newSession() {
  const text = `${Date.now() + HOURS * 60 * 60 * 1000}.${randomBytes(12).toString("base64url")}`;
  return `${text}.${sign(text).toString("base64url")}`;
}

export function isAdmin(jar: Pick<ReturnType<typeof cookies>, "get">) {
  if (!adminReady) return false;
  const [expires, nonce, signature, more] = (jar.get(COOKIE)?.value ?? "").split(".");
  if (!expires || !nonce || !signature || more !== undefined) return false;
  return same(Buffer.from(signature, "base64url"), sign(`${expires}.${nonce}`)) && Number(expires) > Date.now();
}

export async function checkLogin(givenEmail: string, password: string) {
  if (!adminReady) return false;
  const key = Buffer.from(wanted, "base64url");
  const got = await new Promise<Buffer>((done, fail) =>
    scrypt(password, Buffer.from(salt, "base64url"), key.length, { N: +N, r: +r, p: +p, maxmem: 256 * 1024 * 1024 }, (e, out) =>
      e ? fail(e) : done(out),
    ),
  );
  // Both are always checked, so the answer never shows which one was wrong.
  const rightEmail = same(sign(givenEmail.trim().toLowerCase()), sign(email));
  return same(got, key) && rightEmail;
}

// Every try is counted before the password is checked, so many tries at once cannot slip past.
const WAIT = 15 * 60;
const PER_PERSON = 5;
const EVERYONE = 100;
const spareLimit = limiter(PER_PERSON, WAIT * 1000);
// The IP address is scrambled before it is used as a key, and the key disappears after 15 minutes.
const triesKey = (ip: string) => `admin-tries:${sign(ip).toString("base64url").slice(0, 22)}`;

export async function tooManyTries(ip: string) {
  if (spareLimit(ip)) return true;
  if (!statsReady) return false;
  try {
    const [, mine, , all] = await exec(
      [triesKey(ip), "admin-tries:all"].flatMap((k) => [["SET", k, 0, "EX", WAIT, "NX"], ["INCR", k]]),
    );
    return Number(mine) > PER_PERSON || Number(all) > EVERYONE;
  } catch {
    return false; // the count in memory above still works
  }
}
