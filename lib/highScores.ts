// The high score board: the best three players of each game. These rules are used by the
// browser (to know when to ask for a name) and by the server (to decide what is saved).
export const PLACES = 3;
export const MAX_SCORE = 1_000_000_000;
export const MAX_NAME = 20;
export const MAX_EMAIL = 120;

// What everybody can see. Emails are never part of this.
export type HighScore = { name: string; country: string; score: number; at: number };
export type Board = { slug: string; top: HighScore[] };
// What only the owner sees on the admin page.
export type PrivateScore = HighScore & { id: string; slug: string; email: string };

export const validScore = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= MAX_SCORE;

// The place a new score would take. An equal score stays below the one that was there first.
export const placeOf = (score: number, top: { score: number }[]) => top.filter((t) => t.score >= score).length + 1;

// Letters, numbers and a few marks, so a name can never hold a link.
export const cleanName = (v: unknown) =>
  typeof v === "string" ? v.replace(/[^\p{L}\p{M}\p{N} _'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME).trim() : "";

export const validEmail = (v: string) => v.length <= MAX_EMAIL && /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[^\s@<>"(),;:]{2,}$/.test(v);
