import { cookies } from "next/headers";
import { KEEP_DAYS } from "@/lib/activity";
import { readLive, readReport, readVisitor } from "@/lib/activityStore";
import { isAdmin } from "@/lib/adminAuth";
import { statsReady } from "@/lib/statsStore";

export const dynamic = "force-dynamic";
const fail = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

// ?live=1 for who is on the site now, or
// ?from=&to= (milliseconds) &zone= (time zone name), and &visitor= for one visitor's timeline.
export async function GET(req: Request) {
  if (!isAdmin(cookies())) return fail(401, "Please sign in.");
  if (!statsReady) return fail(503, "The database is not connected.");

  const q = new URL(req.url).searchParams;
  if (q.get("live")) {
    try {
      return Response.json({ live: await readLive() }, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      console.error("Live visitors not read:", e instanceof Error ? e.message : "unknown");
      return fail(502, "The database did not answer. Please try again.");
    }
  }
  const from = Number(q.get("from"));
  const to = Number(q.get("to"));
  if (!(from > 0) || !(to > from) || to > 8e15 || to - from > (KEEP_DAYS + 3) * 24 * 60 * 60 * 1000)
    return fail(400, `Choose dates in order, at most ${KEEP_DAYS} days.`);
  let zone = q.get("zone") ?? "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
  } catch {
    zone = "UTC";
  }

  const visitor = q.get("visitor");
  try {
    const answer = visitor ? { events: await readVisitor(visitor, from, to) } : await readReport(from, to, zone);
    return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("Activity not read:", e instanceof Error ? e.message : "unknown");
    return fail(502, "The database did not answer. Please try again.");
  }
}
