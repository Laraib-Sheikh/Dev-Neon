import { games } from "@/lib/games";
import { MAX_FEEDBACK } from "@/lib/site";

// Emails player feedback to the site owner through Resend. The address and the key
// are private settings in Vercel (FEEDBACK_TO, RESEND_API_KEY). Never write them here.
const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;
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

const reply = (status: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status });

export async function POST(req: Request) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.FEEDBACK_TO;
  if (!key || !to) return reply(503, "Feedback is not available right now.");

  let body: Record<string, unknown> | null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const game = games.find((g) => g.slug === body?.game);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const rating = Number(body?.rating);
  if (!body || !game || !message) return reply(400, "Please write a message first.");
  if (message.length > MAX_FEEDBACK) return reply(400, `Please keep it under ${MAX_FEEDBACK} characters.`);

  // People never see this field, only bots fill it in.
  if (body.website) return reply(200);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return reply(429, "You have sent a lot of feedback. Please try again in 10 minutes.");

  const stars = Number.isInteger(rating) && rating >= 1 && rating <= 5 ? `${rating} out of 5` : "Not given";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.FEEDBACK_FROM ?? "Dev Neon Games <onboarding@resend.dev>",
        to: [to],
        subject: `Game feedback: ${game.name}`,
        text: `Game: ${game.name}\nRating: ${stars}\n\n${message}`,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return reply(200);
    console.error("Feedback email refused:", res.status);
  } catch (e) {
    console.error("Feedback email failed:", e instanceof Error ? e.name : "unknown");
  }
  return reply(502, "Your feedback was not sent. Please try again.");
}
