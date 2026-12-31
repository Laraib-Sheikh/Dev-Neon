import "server-only";
import type { HighScore, PrivateScore } from "@/lib/highScores";
import { exec } from "@/lib/statsStore";

// The site had a high score board until 31 December 2026. Its entries are still in one Redis hash, so
// the owner can look at them and remove them on the admin page. Each field is <game>|<player number>.
const KEY = "high-scores";

const best = (a: HighScore, b: HighScore) => b.score - a.score || a.at - b.at;

export async function readPrivateScores(): Promise<PrivateScore[]> {
  const [flat] = (await exec([["HGETALL", KEY]])) as [string[] | null];
  const rows: PrivateScore[] = [];
  for (let i = 0; i + 1 < (flat?.length ?? 0); i += 2) {
    try {
      const id = flat![i];
      rows.push({ ...JSON.parse(flat![i + 1]), id, slug: id.split("|")[0] });
    } catch {
      // One damaged row must not hide the rest.
    }
  }
  return rows.sort(best);
}

export async function removeScore(id: string) {
  await exec([["HDEL", KEY, id]]);
  return readPrivateScores();
}
