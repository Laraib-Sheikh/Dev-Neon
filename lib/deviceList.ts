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
