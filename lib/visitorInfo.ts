import { DIRECT } from "@/lib/activity";

// "(?<!cu)" keeps CUBOT phones, which are not bots.
const BOTS =
  /(?<!cu)bot\b|crawl|spider|slurp|headless|lighthouse|pagespeed|externalhit|preview|scrap|curl|wget|python|axios|node-fetch|go-http|java\/|monitor|uptime|pingdom|phantom|puppeteer|playwright|selenium/i;
export const isBot = (agent: string) => !agent || BOTS.test(agent);

const first = (agent: string, list: [RegExp, string][]) => list.find(([test]) => test.test(agent))?.[1] ?? "Other";

export const deviceOf = (agent: string) =>
  /iPad|Tablet/i.test(agent) || (/Android/i.test(agent) && !/Mobi/i.test(agent)) ? "Tablet" : /Mobi|iPhone/i.test(agent) ? "Phone" : "Computer";

export const browserOf = (agent: string) =>
  first(agent, [
    [/Instagram/i, "Instagram app"],
    [/FBAN|FBAV|FB_IAB/i, "Facebook app"],
    [/TikTok|musical_ly/i, "TikTok app"],
    [/EdgA?\/|EdgiOS/, "Edge"],
    [/OPR\/|OPT\/|Opera/, "Opera"],
    [/SamsungBrowser/, "Samsung Internet"],
    [/Firefox|FxiOS/, "Firefox"],
    [/Chrome|CriOS/, "Chrome"],
    [/Safari/, "Safari"],
  ]);

const PLACES: [RegExp, string][] = [
  [/^ig$|instagram/, "Instagram"],
  [/^fb$|facebook|^fb\.(com|me|watch)$|messenger/, "Facebook"],
  [/^yt$|youtube|^youtu\.be$/, "YouTube"],
  [/tiktok/, "TikTok"],
  [/whatsapp|^wa\.me$/, "WhatsApp"],
  [/^(x|t\.co|x\.com)$|twitter/, "X (Twitter)"],
  [/reddit/, "Reddit"],
  [/linkedin|^lnkd\.in$/, "LinkedIn"],
  [/pinterest/, "Pinterest"],
  [/discord/, "Discord"],
  [/^google$|(^|\.)google\.[a-z.]+$/, "Google"],
  [/(^|\.)bing\./, "Bing"],
  [/duckduckgo/, "DuckDuckGo"],
];

// A tag in the link (?utm_source=...) is the surest sign, then the app, then the last website.
export function sourceOf(tag: string, referrer: string, agent: string) {
  const app = browserOf(agent);
  const from = (tag || (app.endsWith(" app") ? app.slice(0, -4) : referrer)).toLowerCase();
  if (!from) return DIRECT;
  return PLACES.find(([test]) => test.test(from))?.[1] ?? from.replace(/^www\./, "");
}
