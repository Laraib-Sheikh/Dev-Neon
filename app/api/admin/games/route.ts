import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { isAdmin } from "@/lib/adminAuth";
import { games } from "@/lib/games";
import { changeGame, readGameSettings, SETTINGS_TAG } from "@/lib/gameSettings";
import { sameSite } from "@/lib/rateLimit";
import { statsReady } from "@/lib/statsStore";

export const dynamic = "force-dynamic";
const answer = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (status: number, error: string) => answer({ error }, status);

export async function GET() {
  if (!isAdmin(cookies())) return fail(401, "Please sign in.");
  if (!statsReady) return fail(503, "The database is not connected.");
  try {
    return answer(await readGameSettings());
  } catch {
    return fail(502, "The database did not answer. Please try again.");
  }
}

// { game, change: "hide" | "show" | "feature" | "unfeature" }
export async function POST(req: Request) {
  if (!sameSite(req)) return fail(403, "Not allowed.");
  if (!isAdmin(cookies())) return fail(401, "Please sign in.");
  if (!statsReady) return fail(503, "The database is not connected.");
  const body = await req.json().catch(() => null);
  if (!games.some((g) => g.slug === body?.game) || !["hide", "show", "feature", "unfeature"].includes(body.change))
    return fail(400, "Bad request.");
  try {
    const settings = await changeGame(body.game, body.change);
    revalidateTag(SETTINGS_TAG); // the public pages are made again on their next visit
    return answer(settings);
  } catch (e) {
    if (e instanceof Error && e.message === "last game") return fail(409, "At least one game must stay visible.");
    console.error("Game settings not saved:", e instanceof Error ? e.message : "unknown");
    return fail(502, "The database did not answer. Nothing was changed.");
  }
}
