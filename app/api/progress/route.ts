import { cookies } from "next/headers";
import { games } from "@/lib/games";
import { validScore } from "@/lib/highScores";
import { KEEP_SECONDS, readProgress, saveProgress, type Progress } from "@/lib/progressStore";
import { randomId } from "@/lib/randomId";
import { ipOf, limiter, sameSite } from "@/lib/rateLimit";
import { statsReady } from "@/lib/statsStore";

// Best scores and settings of games that use public/play/shared/cloud.js. A cookie with a random number
// says which saved progress is yours. It is only made when there is something to save, and scripts
// cannot read it. The IP address is only used for the spam brake below. It is never saved.
export const dynamic = "force-dynamic";

const COOKIE = "devneon-progress";
const tooMany = limiter(60, 10 * 60_000);

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (status: number, error: string) => answer({ error }, status);
const known = (slug: unknown): slug is string => games.some((g) => g.slug === slug);

function player() {
  const id = cookies().get(COOKIE)?.value ?? "";
  return /^[0-9a-f-]{36}$/.test(id) ? id : null;
}

export async function GET(req: Request) {
  if (!statsReady) return fail(503, "Saving is not set up.");
  const slug = new URL(req.url).searchParams.get("game");
  if (!known(slug)) return fail(404, "Unknown game.");
  const id = player();
  if (!id) return answer({ best: 0, muted: false });
  try {
    return answer(await readProgress(id, slug));
  } catch (e) {
    console.error("Progress not read:", e instanceof Error ? e.message : "unknown");
    return fail(502, "Saved progress is not available right now.");
  }
}

// { game, best?, muted? }
export async function POST(req: Request) {
  if (!statsReady) return fail(503, "Saving is not set up.");
  if (!sameSite(req)) return fail(403, "Not allowed.");
  const text = await req.text().catch(() => "");
  let body: Record<string, unknown> | null = null;
  try {
    if (text.length <= 500) body = JSON.parse(text);
  } catch {
    // Answered below.
  }
  if (!body || !known(body.game)) return fail(400, "Bad request.");
  const change: Partial<Progress> = {};
  if (validScore(body.best)) change.best = body.best;
  if (typeof body.muted === "boolean") change.muted = body.muted;
  if (!Object.keys(change).length) return fail(400, "Bad request.");
  if (tooMany(ipOf(req))) return fail(429, "Too many requests. Please try again later.");

  const id = player() ?? randomId();
  try {
    await saveProgress(id, body.game, change);
  } catch (e) {
    console.error("Progress not saved:", e instanceof Error ? e.message : "unknown");
    return fail(502, "Your progress was not saved.");
  }
  cookies().set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/progress", maxAge: KEEP_SECONDS });
  return answer({ saved: true });
}
