import { revalidateTag } from "next/cache";
import { isCountry } from "@/lib/countries";
import { games } from "@/lib/games";
import { cleanName, validEmail, validScore } from "@/lib/highScores";
import { addScore, readBoard, SCORES_TAG } from "@/lib/highScoreStore";
import { ipOf, limiter, sameSite } from "@/lib/rateLimit";
import { statsReady } from "@/lib/statsStore";

// The high score board. The IP address is only used for the spam brake below. It is never saved.
const tooMany = limiter(10, 10 * 60_000);

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (status: number, error: string) => answer({ error }, status);
const known = (slug: unknown): slug is string => games.some((g) => g.slug === slug);

// The best players of one game, and the visitor's country to fill in the form.
export async function GET(req: Request) {
  if (!statsReady) return fail(503, "The board is not set up.");
  const slug = new URL(req.url).searchParams.get("game");
  if (!known(slug)) return fail(404, "Unknown game.");
  const country = req.headers.get("x-vercel-ip-country");
  try {
    return answer({ top: await readBoard(slug), country: isCountry(country) ? country : "" });
  } catch (e) {
    console.error("High scores not read:", e instanceof Error ? e.message : "unknown");
    return fail(502, "The board is not available right now.");
  }
}

// { game, player, score, name, country, email }
export async function POST(req: Request) {
  if (!statsReady) return fail(503, "The board is not set up.");
  if (!sameSite(req)) return fail(403, "Not allowed.");
  const text = await req.text().catch(() => "");
  let body: Record<string, unknown> | null = null;
  try {
    if (text.length <= 2000) body = JSON.parse(text);
  } catch {
    // Answered below.
  }
  if (!body || !known(body.game) || !validScore(body.score) || typeof body.player !== "string" || !/^[0-9a-f-]{36}$/.test(body.player))
    return fail(400, "Bad request.");
  // People never see this field, only bots fill it in.
  if (body.website) return answer({ place: 1 });

  const name = cleanName(body.name);
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (!name) return fail(400, "Please write a name with letters or numbers.");
  if (email && !validEmail(email)) return fail(400, "Please check your email address, or leave it empty.");
  if (tooMany(ipOf(req))) return fail(429, "You have added many scores. Please try again in 10 minutes.");

  try {
    const place = await addScore(body.game, body.player, { score: body.score, name, email, country: isCountry(body.country) ? body.country : "" });
    if (!place) return fail(409, "Somebody just beat this score, so it is no longer in the top three. Play again to win your place.");
    revalidateTag(SCORES_TAG); // the home page is made again on its next visit
    return answer({ place });
  } catch (e) {
    console.error("High score not saved:", e instanceof Error ? e.message : "unknown");
    return fail(502, "Your score was not saved. Please try again.");
  }
}
