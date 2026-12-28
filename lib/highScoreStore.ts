import "server-only";
import { games } from "@/lib/games";
import { PLACES, placeOf, type Board, type HighScore, type PrivateScore } from "@/lib/highScores";
import { exec } from "@/lib/statsStore";

// One Redis hash holds the whole board. Each field is <game>|<player number>, so a browser has one
// place per game. A score that drops out of the top three is deleted, together with its email.
const KEY = "high-scores";
export const SCORES_TAG = "high-scores";
const remember = { tags: [SCORES_TAG], revalidate: 300 };

const best = (a: HighScore, b: HighScore) => b.score - a.score || a.at - b.at;

async function readAll(cached = false): Promise<PrivateScore[]> {
  const [flat] = (await exec([["HGETALL", KEY]], cached ? remember : undefined)) as [string[] | null];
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

// Leaves out the email and the player number.
const open = ({ name, country, score, at }: PrivateScore): HighScore => ({ name, country, score, at });
const topOf = (rows: PrivateScore[], slug: string) => rows.filter((r) => r.slug === slug).slice(0, PLACES);

// The boards visitors can see, with the newest record first.
export async function readBoards(): Promise<Board[]> {
  const rows = await readAll(true);
  const newest = (b: Board) => Math.max(...b.top.map((t) => t.at));
  return games
    .map((g) => ({ slug: g.slug, top: topOf(rows, g.slug).map(open) }))
    .filter((b) => b.top.length)
    .sort((a, b) => newest(b) - newest(a));
}
export const readBoard = async (slug: string) => topOf(await readAll(true), slug).map(open);

// Returns the place that was won, or null when the score is no longer good enough.
export async function addScore(slug: string, player: string, entry: Omit<HighScore, "at"> & { email: string }) {
  const id = `${slug}|${player}`;
  const rows = (await readAll()).filter((r) => r.slug === slug);
  const place = placeOf(entry.score, rows);
  if (place > PLACES || rows.some((r) => r.id === id && r.score >= entry.score)) return null;

  const others = rows.filter((r) => r.id !== id);
  others.splice(place - 1, 0, { ...entry, at: Date.now(), id, slug });
  const dropped = others.slice(PLACES).map((r) => r.id);
  await exec([
    ["HSET", KEY, id, JSON.stringify({ ...entry, at: Date.now() })],
    ...(dropped.length ? [["HDEL", KEY, ...dropped]] : []),
  ]);
  return place;
}

export const readPrivateScores = () => readAll();
export async function removeScore(id: string) {
  await exec([["HDEL", KEY, id]]);
  return readAll();
}
