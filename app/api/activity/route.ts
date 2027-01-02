import { cookies } from "next/headers";
import { isAdmin } from "@/lib/adminAuth";
import { saveHits, type Hit } from "@/lib/activityStore";
import { games } from "@/lib/games";
import { ipOf, limiter, sameSite } from "@/lib/rateLimit";
import { statsReady } from "@/lib/statsStore";
import { browserOf, deviceOf, isBot, sourceOf } from "@/lib/visitorInfo";

// Receives page views and playing time from lib/activityTracker.ts.
// The IP address is only used for the spam brake below. It is never saved.
export const dynamic = "force-dynamic";

const tooMany = limiter(120, 60_000);
const MAX_READY = 10 * 60_000; // a game cannot take longer than this to load
const MAX_MS = 5 * 60_000; // messages arrive about once a minute, so more than this is false

const reply = (status: number) => new Response(null, { status });
// Keeps short, plain text only.
const plain = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[^\p{L}\p{N} ._\-/+]/gu, "").trim().slice(0, max) : "";

export async function POST(req: Request) {
  if (!statsReady) return reply(503);
  // Test copies of the site on Vercel share the database, so they do not count.
  if (process.env.VERCEL_ENV === "preview") return reply(204);
  if (!sameSite(req)) return reply(403);

  const agent = req.headers.get("user-agent") ?? "";
  if (isBot(agent) || isAdmin(cookies())) return reply(204);
  if (tooMany(ipOf(req))) return reply(429);

  const text = await req.text().catch(() => "");
  if (!text || text.length > 4000) return reply(400);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return reply(400);
  }
  if (!/^[0-9a-f-]{36}$/.test(String(body?.visitor)) || !Array.isArray(body.items) || body.items.length > 4) return reply(400);

  const hits: Hit[] = [];
  for (const i of body.items) {
    if (!i || typeof i.id !== "string" || !/^[0-9a-f]{16}$/.test(i.id) || typeof i.name !== "string") return reply(400);
    if (!Number.isFinite(i.ms) || i.ms < 0 || !Number.isFinite(i.begun) || Math.abs(i.begun) > 8e15) return reply(400);
    const isPlay = i.kind === "play" && games.some((g) => g.slug === i.name);
    const isView = i.kind === "view" && /^\/[\w\-./%]{0,150}(\?genre=[a-z]{1,20})?$/i.test(i.name) && !/^\/(admin|api)(\/|\?|$)/i.test(i.name);
    if (!isPlay && !isView) return reply(400);
    if (i.ready !== undefined && (!Number.isFinite(i.ready) || i.ready < 0)) return reply(400);
    hits.push({
      id: i.id,
      kind: i.kind,
      name: i.name,
      begun: i.begun,
      ms: Math.round(Math.min(i.ms, MAX_MS)),
      ...(isView && i.ready !== undefined && { ready: Math.round(Math.min(i.ready, MAX_READY)) }),
      ...(isView && i.landing && {
        source: sourceOf(plain(i.landing.tag, 40), plain(i.landing.referrer, 80), agent, plain(i.landing.click, 20)),
        campaign: plain(i.landing.campaign, 60) || undefined,
      }),
    });
  }

  const country = req.headers.get("x-vercel-ip-country") ?? "";
  try {
    await saveHits(
      {
        visitor: body.visitor,
        country: /^[A-Z]{2}$/.test(country) ? country : undefined,
        device: deviceOf(agent),
        browser: browserOf(agent),
      },
      hits,
    );
    return reply(204);
  } catch (e) {
    console.error("Activity not saved:", e instanceof Error ? e.message : "unknown");
    return reply(502);
  }
}
