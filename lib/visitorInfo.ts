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
    [/TikTok|musical_ly|BytedanceWebview/i, "TikTok app"],
    [/Barcelona/, "Threads app"],
    [/Snapchat/i, "Snapchat app"],
    [/Pinterest/i, "Pinterest app"],
    [/LinkedInApp/i, "LinkedIn app"],
    [/Twitter/i, "Twitter app"],
    [/Telegram/i, "Telegram app"],
    [/GSA\//, "Google app"],
    [/EdgA?\/|EdgiOS/, "Edge"],
    [/OPR\/|OPT\/|Opera/, "Opera"],
    [/SamsungBrowser/, "Samsung Internet"],
    [/Firefox|FxiOS/, "Firefox"],
    [/Chrome|CriOS/, "Chrome"],
    [/Safari/, "Safari"],
  ]);

const PLACES: [RegExp, string][] = [
  [/^share$/, "Shared by a player"],
  [/telegram|^t\.me$/, "Telegram"], // before Facebook, because its app is called org.telegram.messenger
  [/^ig$|instagram/, "Instagram"],
  [/^fb$|facebook|^fb\.(com|me|watch)$|messenger/, "Facebook"],
  [/^yt$|youtube|^youtu\.be$/, "YouTube"],
  [/^tt$|tiktok/, "TikTok"],
  [/^wa$|whatsapp|^wa\.me$/, "WhatsApp"],
  [/^(x|t\.co|x\.com)$|twitter/, "X (Twitter)"],
  [/reddit/, "Reddit"],
  [/linkedin|^lnkd\.in$/, "LinkedIn"],
  [/pinterest/, "Pinterest"],
  [/discord/, "Discord"],
  [/threads/, "Threads"],
  [/snapchat/, "Snapchat"],
  [/chatgpt|openai/, "ChatGPT"],
  [/^com\.google\.android\.gm$|^mail\.|outlook/, "Email"],
  [/googlequicksearchbox/, "Google"],
  [/^google$|(^|\.)google\.[a-z.]+$/, "Google"],
  [/(^|\.)bing\./, "Bing"],
  [/duckduckgo/, "DuckDuckGo"],
];

// The last sign: what an app or an ad added to the link. Facebook and Instagram add the same one.
const CLICKS: Record<string, string> = {
  igsh: "Instagram", igshid: "Instagram", fbclid: "Facebook or Instagram", ttclid: "TikTok", gclid: "Google ads", gbraid: "Google ads",
  wbraid: "Google ads", msclkid: "Bing ads", twclid: "X (Twitter)", li_fat_id: "LinkedIn", rdt_cid: "Reddit", epik: "Pinterest", ScCid: "Snapchat",
};

// A tag in the link (?utm_source=...) is the surest sign, then the app, then the last website.
export function sourceOf(tag: string, referrer: string, agent: string, click = "") {
  const app = browserOf(agent);
  const from = (tag || (app.endsWith(" app") ? app.slice(0, -4) : referrer)).toLowerCase();
  if (!from) return Object.hasOwn(CLICKS, click) ? CLICKS[click] : DIRECT;
  return PLACES.find(([test]) => test.test(from))?.[1] ?? from.replace(/^www\./, "");
}
