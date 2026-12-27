import "server-only";
import { games, type Game } from "@/lib/games";
import { exec, statsReady } from "@/lib/statsStore";

// Which games the owner has hidden, and which one is shown large on the home page.
// Changed on the private admin page and kept in the same database as the play counts.
const HIDDEN = "games:hidden";
const FEATURED = "games:featured";
export const SETTINGS_TAG = "game-settings";

export type GameSettings = { hidden: string[]; featured: string };

const known = (slug: unknown) => games.some((g) => g.slug === slug);

export async function readGameSettings(remember?: Parameters<typeof exec>[1]): Promise<GameSettings> {
  const [hidden, featured] = await exec([["SMEMBERS", HIDDEN], ["GET", FEATURED]], remember);
  return {
    hidden: ((hidden as string[] | null) ?? []).filter(known),
    featured: known(featured) ? String(featured) : "",
  };
}

export type GameChange = "hide" | "show" | "feature" | "unfeature";
export async function changeGame(slug: string, change: GameChange) {
  if (change === "hide") {
    const now = await readGameSettings();
    if (!games.some((g) => g.slug !== slug && !now.hidden.includes(g.slug))) throw new Error("last game");
    await exec([["SADD", HIDDEN, slug], ...(now.featured === slug ? [["DEL", FEATURED]] : [])]);
  } else if (change === "show") await exec([["SREM", HIDDEN, slug]]);
  // A featured game must be visible.
  else if (change === "feature") await exec([["SREM", HIDDEN, slug], ["SET", FEATURED, slug]]);
  else await exec([["DEL", FEATURED]]);
  return readGameSettings();
}

// Saving a change clears this at once. The time limit is only a safety net.
const remember = { tags: [SETTINGS_TAG], revalidate: 300 };

// The games visitors can see, with the featured one first.
export async function visibleGames(): Promise<Game[]> {
  if (!statsReady) return games;
  try {
    const { hidden, featured } = await readGameSettings(remember);
    const shown = games.filter((g) => !hidden.includes(g.slug));
    if (!shown.length) return games;
    return [...shown.filter((g) => g.slug === featured), ...shown.filter((g) => g.slug !== featured)];
  } catch (e) {
    // The site must keep working without the database.
    console.error("Game settings not read:", e instanceof Error ? e.message : "unknown");
    return games;
  }
}
