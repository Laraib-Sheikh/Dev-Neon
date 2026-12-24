import { games } from "@/lib/games";
import type { GameStats } from "@/lib/gameStats";
import { addPlay, readStats, setVote, statsReady } from "@/lib/statsStore";

export const dynamic = "force-dynamic";

const WINDOW = 60 * 1000;
const LIMIT = 30;
const recent = new Map<string, number[]>();

// Basic spam brake. Each server instance keeps its own count.
function tooMany(ip: string) {
  const now = Date.now();
  if (recent.size > 1000) recent.clear();
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (times.length >= LIMIT) return true;
  recent.set(ip, [...times, now]);
  return false;
}

const fail = (status: number, error: string) => Response.json({ error }, { status });
const known = (slug: unknown): slug is string => games.some((g) => g.slug === slug);

async function answer(work: Promise<GameStats>) {
  try {
    return Response.json(await work, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Game stats failed:", e instanceof Error ? e.message : "unknown");
    return fail(502, "Counts are not available right now.");
  }
}

export async function GET(req: Request) {
  if (!statsReady) return fail(503, "Counts are not set up.");
  const slug = new URL(req.url).searchParams.get("game");
  return known(slug) ? answer(readStats(slug)) : fail(404, "Unknown game.");
}

export async function POST(req: Request) {
  if (!statsReady) return fail(503, "Counts are not set up.");
  const body = await req.json().catch(() => null);
  if (!known(body?.game)) return fail(404, "Unknown game.");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return fail(429, "Too many requests. Please wait a minute.");

  if (body.action === "play") return answer(addPlay(body.game));
  const { visitor, vote } = body;
  if (
    body.action === "vote" &&
    typeof visitor === "string" && /^[0-9a-f-]{36}$/.test(visitor) &&
    (vote === null || vote === "like" || vote === "dislike")
  )
    return answer(setVote(body.game, visitor, vote));
  return fail(400, "Bad request.");
}
