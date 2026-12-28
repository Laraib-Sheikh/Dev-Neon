import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { isAdmin } from "@/lib/adminAuth";
import { readPrivateScores, removeScore, SCORES_TAG } from "@/lib/highScoreStore";
import { sameSite } from "@/lib/rateLimit";
import { statsReady } from "@/lib/statsStore";

export const dynamic = "force-dynamic";
const answer = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (status: number, error: string) => answer({ error }, status);

export async function GET() {
  if (!isAdmin(cookies())) return fail(401, "Please sign in.");
  if (!statsReady) return fail(503, "The database is not connected.");
  try {
    return answer({ scores: await readPrivateScores() });
  } catch {
    return fail(502, "The database did not answer. Please try again.");
  }
}

// { remove: id }
export async function POST(req: Request) {
  if (!sameSite(req)) return fail(403, "Not allowed.");
  if (!isAdmin(cookies())) return fail(401, "Please sign in.");
  if (!statsReady) return fail(503, "The database is not connected.");
  const body = await req.json().catch(() => null);
  if (typeof body?.remove !== "string" || !body.remove) return fail(400, "Bad request.");
  try {
    const scores = await removeScore(body.remove);
    revalidateTag(SCORES_TAG);
    return answer({ scores });
  } catch {
    return fail(502, "The database did not answer. Nothing was removed.");
  }
}
