import { KEEP_DAYS } from "@/lib/activity";

// Dates in the time zone of this browser.
export type Range = { from: number; to: number };

export const midnight = (daysAgo: number, base = new Date()) => new Date(base.getFullYear(), base.getMonth(), base.getDate() - daysAgo).getTime();
export const CUSTOM = "Choose dates";

// "words" finishes a sentence: "3 visitors came ...".
export const presets: { name: string; words: string; range: () => Range }[] = [
  { name: "Today", words: "today", range: () => ({ from: midnight(0), to: midnight(-1) }) },
  { name: "Yesterday", words: "yesterday", range: () => ({ from: midnight(1), to: midnight(0) }) },
  ...[7, 30, KEEP_DAYS].map((n) => ({ name: `${n} days`, words: `in the last ${n} days`, range: () => ({ from: midnight(n - 1), to: midnight(-1) }) })),
];
export const START = presets[2];

const shortDate = (t: number) => new Date(t).toLocaleDateString("en", { day: "numeric", month: "short" });
export const dateRange = ({ from, to }: Range) => shortDate(from) + (shortDate(from) === shortDate(to - 1) ? "" : ` to ${shortDate(to - 1)}`);

export const dateInput = (t: number) => new Date(t).toLocaleDateString("en-CA");
export const fromInput = (v: string, add = 0) => {
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d + add).getTime();
};
export const hourName = (h: number) => new Date(2000, 0, 1, h % 24).toLocaleTimeString("en", { hour: "numeric" });

// For spreadsheets. Times are in minutes, so they can be added up.
export const minutes = (ms: number) => Math.round(ms / 600) / 100;
export const stamp = (t: number) => `${dateInput(t)} ${new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
