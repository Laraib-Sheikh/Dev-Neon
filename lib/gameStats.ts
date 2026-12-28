export type GameStats = { plays: number; likes: number; dislikes: number };
export type Vote = "like" | "dislike" | null;

// A rating from one or two votes says nothing, so it waits for a few.
export const MIN_VOTES = 5;
// "0 plays" puts people off a new game, so the number also waits.
export const MIN_PLAYS = 20;

export function ratingOf({ likes, dislikes }: GameStats): string | null {
  const votes = likes + dislikes;
  return votes < MIN_VOTES ? null : ((likes / votes) * 10).toFixed(1);
}

// 950 -> "950", 5200 -> "5.2K", 4900000 -> "4.9M"
export const shortNumber = (n: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
