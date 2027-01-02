// Shapes shared by the activity store (server) and the admin dashboard (browser).
export const KEEP_DAYS = 90;
export const DIRECT = "Direct or unknown";
// What the dashboard says instead, worked out from how the visit began. See readReport().
export const UNCLEAR = {
  home: "Opened the home page directly",
  link: "Opened a shared link, app hidden",
  back: "Came back on their own",
  reopened: "Reopened an old tab",
};
export const isUnclear = (source: string) => source === DIRECT || Object.values(UNCLEAR).includes(source);

// One page opened, or one game started.
export type ActivityEvent = {
  id: string;
  visitor: string; // a random number per browser, never a named person
  kind: "view" | "play";
  name: string; // page address, or game slug
  start: number;
  last: number;
  ms: number; // time actually spent
  country?: string;
  device?: string;
  browser?: string;
  source?: string; // only on the page where a visit began
  campaign?: string;
  ready?: number; // only on a game's page: milliseconds until the game had loaded
};

export type Bucket = { key: string; visitors: number; plays: number; playMs: number };
export type GameRow = { slug: string; plays: number; visitors: number; ms: number; longest: number };
export type PageRow = { path: string; views: number; visitors: number; ms: number };
export type SourceRow = { name: string; campaign: string; visitors: number; visits: number; plays: number; playMs: number };
export type CountRow = { name: string; visitors: number };
export type VisitorRow = {
  id: string;
  first: number;
  last: number;
  views: number;
  plays: number;
  ms: number;
  playMs: number;
  games: string[];
  country?: string;
  device?: string;
  browser?: string;
  source: string;
  returning: boolean; // was here on an earlier day too
};

// "players" are the visitors who started a game.
export type Totals = { visitors: number; players: number; views: number; plays: number; ms: number; playMs: number };

// How many visitors got as far as each step on the way to playing.
export type Steps = {
  opened: number; // a game's page
  loaded: number; // the game was ready to start
  loadMs: number | null; // the usual (median) loading time
  loadedSince: number | null; // loading was not recorded before this moment. Null: never recorded
};

export type ActivityReport = {
  from: number; // when these dates begin
  steps: Steps;
  totals: Totals & { activeNow: number; returning: number };
  // The same length of time just before. Empty when it is too old, or when nothing was recorded then.
  before: (Totals & { from: number; to: number }) | null;
  hours: number[]; // visitors by hour of the day, 0 to 23, counting each visitor once a day
  buckets: Bucket[];
  games: GameRow[];
  pages: PageRow[];
  sources: SourceRow[];
  countries: CountRow[];
  devices: CountRow[];
  browsers: CountRow[];
  visitors: VisitorRow[]; // newest first, at most MAX_VISITORS
  bots: number; // left out of everything above, see findBots()
  dayFull: boolean; // a day reached its limit, so later activity that day was not saved
};
export const MAX_VISITORS = 1000;

// Somebody on the site at this moment, and the page or game they have open.
export const LIVE_MS = 2 * 60_000; // browsers report about once a minute
export type LiveRow = Pick<ActivityEvent, "kind" | "name" | "start" | "ms" | "country" | "device" | "browser"> & { id: string };
