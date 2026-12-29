import "server-only";
import { exec } from "@/lib/statsStore";

// Saved progress for games that keep nothing in the browser. Each player is one Redis hash,
// named by the random number in their cookie. It deletes itself a year after the last save.
export const KEEP_SECONDS = 365 * 24 * 60 * 60;
const keyOf = (player: string) => `progress:${player}`;

export type Progress = { best: number; muted: boolean };

export async function readProgress(player: string, slug: string): Promise<Progress> {
  const [best, muted] = await exec([["HGET", keyOf(player), `${slug}|best`], ["HGET", keyOf(player), `${slug}|muted`]]);
  return { best: Number(best ?? 0), muted: String(muted) === "1" };
}

export async function saveProgress(player: string, slug: string, { best, muted }: Partial<Progress>) {
  const key = keyOf(player);
  const fields: (string | number)[] = [];
  // Two open tabs must not replace a better score with a worse one.
  if (best !== undefined && best > (await readProgress(player, slug)).best) fields.push(`${slug}|best`, best);
  if (muted !== undefined) fields.push(`${slug}|muted`, muted ? 1 : 0);
  if (fields.length) await exec([["HSET", key, ...fields], ["EXPIRE", key, KEEP_SECONDS]]);
}
