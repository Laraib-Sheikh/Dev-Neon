// Measures how long pages and games are really used, and sends it to /api/activity.
// Time only counts while the tab is on screen and the visitor did something in the
// last few minutes, so a forgotten open tab does not count as hours of play.
import { randomId } from "@/lib/randomId";

const IDLE = 5 * 60_000;
const NEW_VISIT = 30 * 60_000; // away this long: coming back is a new visit
const FIRST_BEAT = 15_000;
const BEAT = 60_000;

const VISITOR = "devneon:visitor";
const OFF = "devneon:no-activity";

type Landing = { tag: string; campaign: string; referrer: string; click: string };
// Apps and ads add one of these to a link. Only its name is sent, never the number in it.
const CLICKS = ["igsh", "igshid", "fbclid", "ttclid", "gclid", "gbraid", "wbraid", "msclkid", "twclid", "li_fat_id", "rdt_cid", "epik", "ScCid"];
type Item = { id: string; kind: "view" | "play"; name: string; begun: number; ms: number; sent: boolean; landing?: Landing; ready?: number };

let view: Item | null = null;
let play: Item | null = null;
let since: number | null = null; // when the running stretch of time began; null while hidden
let lastInput = 0;
let lastSent = 0;
let hiddenAt = 0;
let started = false;
let landed = false;
let spare: string | null = null; // the visitor number when the browser blocks storage

export function activityOff() {
  try {
    return localStorage.getItem(OFF) === "1";
  } catch {
    return false;
  }
}

// Returns false when the browser blocks storage.
export function setActivityOff(off: boolean) {
  try {
    if (off) {
      localStorage.setItem(OFF, "1");
      localStorage.removeItem(VISITOR);
      view = play = null;
    } else localStorage.removeItem(OFF);
    return true;
  } catch {
    return false;
  }
}

function visitor() {
  try {
    let id = localStorage.getItem(VISITOR);
    if (!id) localStorage.setItem(VISITOR, (id = randomId()));
    return id;
  } catch {
    return (spare ??= randomId());
  }
}

const newItem = (kind: Item["kind"], name: string, landing?: Landing): Item => ({
  id: randomId().replace(/-/g, "").slice(0, 16),
  kind,
  name,
  begun: Date.now(),
  ms: 0,
  sent: false,
  landing,
});

// Where this visit came from. Empty when the visitor was already on the site.
function landing(): Landing | undefined {
  if (landed) return;
  landed = true;
  const type = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
  if (type === "reload" || type === "back_forward") return;
  let referrer = "";
  try {
    referrer = new URL(document.referrer).hostname;
  } catch {
    // No referrer.
  }
  if (referrer === location.hostname) return;
  const q = new URLSearchParams(location.search);
  return { tag: q.get("utm_source") ?? "", campaign: q.get("utm_campaign") ?? "", referrer, click: CLICKS.find((k) => q.has(k)) ?? "" };
}

// Adds the time since the last call to the open page and game.
function settle() {
  const now = performance.now();
  if (since === null) return;
  const spent = Math.max(0, Math.min(now, lastInput + IDLE) - since);
  since = now;
  if (view) view.ms += spent;
  if (play) play.ms += spent;
}

function send(leaving = false) {
  settle();
  if (activityOff()) return;
  const items = [view, play].filter((i): i is Item => !!i && (!i.sent || i.ms >= 500));
  if (!items.length) return;
  lastSent = performance.now();

  const amounts = items.map((i) => Math.round(i.ms));
  const body = JSON.stringify({
    visitor: visitor(),
    items: items.map(({ id, kind, name, begun, landing, ready }, n) => ({ id, kind, name, begun, landing, ready, ms: amounts[n] })),
  });
  const restore = () => items.forEach((i, n) => (i.ms += amounts[n]));
  items.forEach((i) => {
    i.ms = 0;
    i.sent = true;
  });

  if (leaving && navigator.sendBeacon) {
    if (!navigator.sendBeacon("/api/activity", body)) restore();
    return;
  }
  fetch("/api/activity", { method: "POST", body, keepalive: true }).then((r) => r.status >= 500 && restore(), restore);
}

function onInput() {
  const now = performance.now();
  if (now - lastInput < 1000) return;
  settle(); // first, so a long pause is not counted
  lastInput = now;
}

function hide() {
  if (since === null) return;
  send(true);
  since = null;
  hiddenAt = Date.now();
}

function show() {
  if (since !== null || document.visibilityState !== "visible") return;
  since = lastInput = performance.now();
  if (hiddenAt && Date.now() - hiddenAt > NEW_VISIT) {
    if (view) view = { ...newItem("view", view.name), ready: view.ready };
    if (play) play = newItem("play", play.name);
  }
  if ((view && !view.sent) || (play && !play.sent)) send();
}

// Also used for the game's own frame, because its key presses never reach the page.
export function watchInput(target: Window | null | undefined) {
  try {
    for (const type of ["pointerdown", "pointermove", "keydown", "touchmove", "wheel"])
      target?.addEventListener(type, onInput, { capture: true, passive: true });
  } catch {
    // A frame from another site cannot be watched.
  }
}

function start() {
  if (started) return;
  started = true;
  watchInput(window);
  document.addEventListener("visibilitychange", () => (document.visibilityState === "hidden" ? hide() : show()));
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
  setInterval(() => {
    if (since === null) return;
    const wait = performance.now() - lastSent;
    if (wait >= BEAT || (wait >= FIRST_BEAT - 100 && view && Date.now() - view.begun < BEAT)) send();
  }, FIRST_BEAT);
  show();
}

const pageName = () => {
  const genre = new URLSearchParams(location.search).get("genre");
  return location.pathname + (genre && /^[a-z]{1,20}$/i.test(genre) ? `?genre=${genre.toLowerCase()}` : "");
};

// Counting must never break the page for a visitor, whatever their browser is missing.
const safely = (count: () => void) => {
  try {
    count();
  } catch (e) {
    console.warn("Visit not counted:", e);
  }
};

function countPage() {
  // Private pages carry this mark and are never counted.
  if (navigator.webdriver || activityOff() || document.querySelector("[data-private]")) return;
  start();
  const name = pageName();
  if (view?.name === name) return;
  if (view) send();
  play = null;
  view = newItem("view", name, landing());
  if (since !== null) send();
}

function countPlay(slug: string) {
  countPage(); // makes sure the page itself is counted first
  if (!view || play?.name === slug) return;
  settle();
  play = newItem("play", slug);
  if (since !== null) send();
}

// Notes how long the game took to load. Without this, a visitor who left during loading
// looks the same as one who saw the game and did not want to play.
function countReady(slug: string) {
  countPage();
  if (!view?.name.endsWith(`/${slug}`) || view.ready !== undefined) return;
  view.ready = Math.max(0, Date.now() - view.begun);
  view.sent = false; // so it is sent even when little time has passed
  if (since !== null) send();
}

// Call when the address changes. Leaving a page also ends the game on it.
export const trackPage = () => safely(countPage);
export const trackReady = (slug: string) => safely(() => countReady(slug));
export const trackPlay = (slug: string) => safely(() => countPlay(slug));
