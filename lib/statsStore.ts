// Play and like counts live in a small Redis database (Upstash, free plan).
// Connect it in Vercel under Storage. Vercel then adds the two private settings by
// itself; redeploy afterwards. Without them the site works, but shows no counts.
import type { GameStats, Vote } from "@/lib/gameStats";

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

export const statsReady = !!url && !!token;

export type Command = (string | number)[];

// Runs the commands as one transaction and returns the raw answers. Answers are always fresh,
// unless `remember` says how long pages may reuse them.
export async function exec(commands: Command[], remember?: { tags: string[]; revalidate: number }): Promise<unknown[]> {
  const res = await fetch(`${url!.replace(/\/$/, "")}/multi-exec`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    ...(remember ? { next: remember } : { cache: "no-store" as const }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`store answered ${res.status}`);
  const rows: { result?: unknown; error?: string }[] = await res.json();
  return rows.map((r) => {
    if (r.error) throw new Error("store refused a command");
    return r.result;
  });
}

const run = async (commands: Command[]) => (await exec(commands)).map((r) => Number(r ?? 0));

// Runs the changes, then reads the new totals in the same transaction.
async function withTotals(slug: string, changes: Command[]): Promise<GameStats> {
  const [plays, likes, dislikes] = (
    await run([...changes, ["GET", `plays:${slug}`], ["SCARD", `likes:${slug}`], ["SCARD", `dislikes:${slug}`]])
  ).slice(-3);
  return { plays, likes, dislikes };
}

export const readStats = (slug: string) => withTotals(slug, []);
export const addPlay = (slug: string) => withTotals(slug, [["INCR", `plays:${slug}`]]);

// Votes are sets of visitor numbers, so one visitor can never count twice.
export const setVote = (slug: string, visitor: string, vote: Vote) =>
  withTotals(slug, [
    [vote === "like" ? "SADD" : "SREM", `likes:${slug}`, visitor],
    [vote === "dislike" ? "SADD" : "SREM", `dislikes:${slug}`, visitor],
  ]);
