// Entries of the old high score board. Only the owner sees them, on the admin page.
export type HighScore = { name: string; country: string; score: number; at: number };
export type PrivateScore = HighScore & { id: string; slug: string; email: string };

// Also used for the best scores that a game keeps in the database (app/api/progress).
export const MAX_SCORE = 1_000_000_000;
export const validScore = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= MAX_SCORE;
