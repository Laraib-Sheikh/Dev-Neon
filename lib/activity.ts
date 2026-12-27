// Shapes shared by the activity store (server) and the admin dashboard (browser).
export const KEEP_DAYS = 90;
export const DIRECT = "Direct or unknown";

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
};

export type ActivityReport = {
  totals: { visitors: number; views: number; plays: number; ms: number; playMs: number; activeNow: number };
  buckets: Bucket[];
  games: GameRow[];
  pages: PageRow[];
  sources: SourceRow[];
  countries: CountRow[];
  devices: CountRow[];
  browsers: CountRow[];
  visitors: VisitorRow[]; // newest first, at most MAX_VISITORS
  dayFull: boolean; // a day reached its limit, so later activity that day was not saved
};
export const MAX_VISITORS = 1000;
