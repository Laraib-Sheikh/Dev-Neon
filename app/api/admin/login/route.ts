import { cookies } from "next/headers";
import { adminReady, checkLogin, COOKIE, cookieOptions, newSession, tooManyTries } from "@/lib/adminAuth";
import { ipOf, sameSite } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";
const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!adminReady) return fail(503, "Sign-in is not set up yet.");
  if (!sameSite(req)) return fail(403, "Not allowed.");
  const body = await req.json().catch(() => null);
  const email = body?.email;
  const password = body?.password;
  if (typeof email !== "string" || typeof password !== "string" || !email || !password || email.length > 200 || password.length > 200)
    return fail(400, "Enter your email and password.");
  if (await tooManyTries(ipOf(req))) return fail(429, "Too many tries. Please wait 15 minutes.");
  if (!(await checkLogin(email, password))) return fail(401, "Wrong email or password.");
  cookies().set(COOKIE, newSession(), cookieOptions);
  return Response.json({ ok: true });
}
