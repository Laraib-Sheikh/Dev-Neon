import { cookies } from "next/headers";
import { COOKIE, cookieOptions } from "@/lib/adminAuth";
import { sameSite } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!sameSite(req)) return new Response(null, { status: 403 });
  cookies().set(COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return new Response(null, { status: 204 });
}
