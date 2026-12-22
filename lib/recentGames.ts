// Games this visitor played, newest first. Kept only in their own browser.
const KEY = "devneon-games:recent";

export function recentGames(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((s) => typeof s === "string") : [];
  } catch {
    return []; // storage blocked or damaged
  }
}

export function rememberGame(slug: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([slug, ...recentGames().filter((s) => s !== slug)].slice(0, 8)));
  } catch {
    // Storage blocked: the row simply stays hidden.
  }
}
