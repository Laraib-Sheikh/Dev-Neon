import { randomId } from "@/lib/randomId";

// Lists of game slugs kept only in the visitor's own browser, newest first.
const read = (key: string): string[] => {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(list) ? list.filter((s) => typeof s === "string") : [];
  } catch {
    return []; // storage blocked or damaged
  }
};

// Returns false when the browser blocks storage.
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

const RECENT = "devneon-games:recent";
export const recentGames = () => read(RECENT);
export const rememberGame = (slug: string) =>
  write(RECENT, JSON.stringify([slug, ...recentGames().filter((s) => s !== slug)].slice(0, 8)));

const SAVED = "devneon-games:saved";
export const savedGames = () => read(SAVED);
export const saveGame = (slug: string, on: boolean) => {
  const rest = savedGames().filter((s) => s !== slug);
  return write(SAVED, JSON.stringify(on ? [slug, ...rest] : rest));
};

const voteKey = (slug: string) => `devneon-games:vote:${slug}`;
export function myVote(slug: string) {
  try {
    const v = localStorage.getItem(voteKey(slug));
    return v === "like" || v === "dislike" ? v : null;
  } catch {
    return null;
  }
}
export const keepVote = (slug: string, vote: string | null) => write(voteKey(slug), vote ?? "");

function keptId(key: string) {
  let id: string | null = null;
  try {
    id = localStorage.getItem(key);
  } catch {
    // Storage blocked: this visit gets its own number.
  }
  if (!id) {
    id = randomId();
    write(key, id);
  }
  return id;
}

// A random number that stops one visitor's vote from counting twice. Made on the first vote.
export const visitorId = () => keptId("devneon-games:visitor");
// Marks this browser's places on the high score board. It is a different number, so a name on the
// board can never be matched with votes or activity.
export const playerId = () => keptId("devneon-games:player");

// The last score the visitor was asked about, so only a better one asks again.
const askedKey = (slug: string) => `devneon-games:asked:${slug}`;
export function askedScore(slug: string) {
  try {
    return Number(localStorage.getItem(askedKey(slug))) || 0;
  } catch {
    return 0;
  }
}
export const keepAskedScore = (slug: string, score: number) => write(askedKey(slug), String(score));

// The name and country for the board, to fill in the form next time. The email is not kept.
const PLAYER = "devneon-games:player-name";
export function playerDetails(): { name: string; country: string | null } {
  try {
    const p = JSON.parse(localStorage.getItem(PLAYER) ?? "{}");
    return { name: typeof p?.name === "string" ? p.name : "", country: typeof p?.country === "string" ? p.country : null };
  } catch {
    return { name: "", country: null };
  }
}
export const keepPlayerDetails = (name: string, country: string) => write(PLAYER, JSON.stringify({ name, country }));
