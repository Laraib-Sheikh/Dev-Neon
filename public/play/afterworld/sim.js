// AFTERWORLD city rules: buildings, economy, offline progress, weekly events and neighbours.
// No drawing and no browser features here, so the rules can be tested on their own.

export const KINDS = {
  home: { name: "Homes", cost: { coins: 60 }, levels: ["House", "Apartments", "Tower"], cap: [8, 26, 80], power: [0, 2, 7], unlock: 0, about: "People live here and pay tax." },
  farm: { name: "Farm", cost: { coins: 70 }, levels: ["Field", "Farmstead", "Glasshouses"], food: [10, 26, 66], jobs: [3, 6, 12], power: [0, 1, 5], unlock: 0, about: "Grows food for your people." },
  wind: { name: "Wind power", cost: { coins: 110 }, levels: ["Turbine", "Tall turbine", "Wind and solar"], makes: [9, 24, 62], jobs: [0, 1, 2], power: [0, 0, 0], unlock: 0, about: "Makes electricity." },
  shop: { name: "Shops", cost: { coins: 120, goods: 10 }, levels: ["Corner shops", "Offices", "Glass tower"], coins: [18, 48, 115], jobs: [5, 12, 32], power: [1, 4, 11], unlock: 0, about: "Earns coins. Needs workers." },
  works: { name: "Factory", cost: { coins: 140 }, levels: ["Workshop", "Factory", "Plant"], goods: [5, 14, 36], jobs: [5, 12, 28], power: [2, 5, 13], unlock: 16, about: "Makes goods for building and trade." },
  park: { name: "Park", cost: { coins: 80 }, levels: ["Green", "Garden", "Lake park"], joy: [9, 18, 34], jobs: [0, 1, 2], power: [0, 0, 1], unlock: 16, about: "Makes people happier." },
  hall: { name: "City hall", cost: { coins: 350, goods: 40 }, levels: ["Town hall", "City hall", "Capitol"], joy: [8, 16, 30], store: [600, 2500, 9000], jobs: [4, 10, 20], power: [1, 4, 9], unlock: 40, only: 1, about: "Choose a government and store more." },
  spire: { name: "World Spire", cost: { coins: 60000, goods: 4000 }, levels: ["World Spire"], joy: [60], jobs: [40], power: [40], unlock: 1200, only: 1, about: "The landmark of the new world." },
};
export const ERAS = [[0, "Camp"], [40, "Village"], [150, "Town"], [450, "City"], [1200, "Metropolis"]];
export const GOVERNMENTS = {
  none: { name: "No government", about: "Build a city hall to choose one." },
  council: { name: "People's Council", about: "Happiness +12. People move in 30% faster." },
  merchants: { name: "Merchant League", about: "Shops and taxes earn 20% more." },
  makers: { name: "Makers' Guild", about: "Farms and factories make 20% more." },
};
export const TAXES = [["Low", 0.5, 8], ["Normal", 1, 0], ["High", 1.6, -14]];

// The same event runs for every player in the same week (weeks change on Monday, UTC).
export const WORLD_EVENTS = [
  { name: "The Long Harvest", text: "Warm rain has reached the valleys. Farms grow 40% more food.", mod: { food: 1.4 }, ask: "food", amount: 300 },
  { name: "Gold Road", text: "Traders are travelling again. Shops earn 30% more coins.", mod: { coins: 1.3 }, ask: "goods", amount: 160 },
  { name: "The Great Return", text: "Families are leaving the shelters. People move in twice as fast.", mod: { growth: 2 }, ask: "food", amount: 350 },
  { name: "Still Air", text: "The wind has dropped. Turbines make 20% less power, but people enjoy the calm.", mod: { power: 0.8, joy: 10 }, ask: "coins", amount: 900 },
  { name: "Makers' Fair", text: "Old machines are being repaired. Factories make 40% more goods.", mod: { goods: 1.4 }, ask: "coins", amount: 800 },
  { name: "Northern Lights", text: "The night sky is glowing. Everyone is happier.", mod: { joy: 15 }, ask: "goods", amount: 140 },
];
const WEEK = 6048e5, MONDAY = 4 * 864e5; // 5 January 1970 was a Monday
export const weekOf = (now) => Math.floor((now - MONDAY) / WEEK);
export const weekEnds = (now) => (weekOf(now) + 1) * WEEK + MONDAY;
export const eventFor = (now) => WORLD_EVENTS[weekOf(now) % WORLD_EVENTS.length];

export const NEIGHBOURS = [
  { id: "harrow", name: "Port Harrow", about: "Fishing harbour", sells: "food", wants: "goods", start: 60, grows: 55 },
  { id: "vesper", name: "Vesper Ridge", about: "Mountain miners", sells: "goods", wants: "food", start: 110, grows: 70 },
  { id: "solace", name: "Solace", about: "Quiet farm towns", sells: "food", wants: "coins", start: 35, grows: 35 },
  { id: "ironmere", name: "Ironmere", about: "Proud and competitive", sells: "goods", wants: "coins", start: 180, grows: 95 },
];
const WORTH = { coins: 1, food: 1.6, goods: 4 };

export const MATTERS = [
  { text: "A group of travellers asks for shelter.", a: ["Welcome them", { food: -30, people: 6 }], b: ["Give them supplies", { food: -15, joy: 4 }] },
  { text: "A school wants a new roof.", a: ["Pay for it", { coins: -90, joy: 8 }], b: ["Ask them to wait", { joy: -4 }] },
  { text: "Explorers found an old warehouse.", a: ["Take the goods", { goods: 25 }], b: ["Sell the goods", { coins: 110 }] },
  { text: "Musicians want to hold a street festival.", a: ["Close the roads", { coins: -60, joy: 10 }], b: ["Not this year", { joy: -3 }] },
  { text: "A trader offers a cart of grain for goods.", a: ["Make the trade", { goods: -12, food: 60 }], b: ["No, thank you", {}] },
  { text: "Workers ask for a day off.", a: ["Give everyone a rest", { coins: -50, joy: 7 }], b: ["Pay a bonus instead", { coins: -90, joy: 11 }] },
];

export const GOALS = [
  { text: "Build 2 homes", hint: "Choose Homes below, then tap an empty lot.", done: (c) => count(c, "home") >= 2, gift: { coins: 60 } },
  { text: "Build a farm", hint: "People need food to stay.", done: (c) => count(c, "farm") >= 1, gift: { food: 40 } },
  { text: "Build wind power", hint: "Shops and factories need electricity.", done: (c) => count(c, "wind") >= 1, gift: { coins: 80 } },
  { text: "Open some shops", hint: "Shops turn workers into coins.", done: (c) => count(c, "shop") >= 1, gift: { coins: 100 } },
  { text: "Reach 30 people", hint: "Build more homes and keep enough food.", done: (c) => c.people >= 30, gift: { coins: 120, goods: 20 } },
  { text: "Build a factory", hint: "Goods pay for upgrades.", done: (c) => count(c, "works") >= 1, gift: { goods: 30 } },
  { text: "Upgrade any building", hint: "Tap a building, then Upgrade.", done: (c) => c.lots.some((b) => b.level > 1), gift: { coins: 150 } },
  { text: "Trade with a neighbour", hint: "Open World to see the other cities.", done: (c) => c.trades > 0, gift: { goods: 30 } },
  { text: "Build the city hall", hint: "It unlocks governments and more storage.", done: (c) => count(c, "hall") >= 1, gift: { coins: 200 } },
  { text: "Claim new land", hint: "Tap the open land next to your city.", done: (c) => c.land.length > 4, gift: { coins: 200, goods: 20 } },
  { text: "Reach 150 people", hint: "Apartments hold three times as many people.", done: (c) => c.people >= 150, gift: { coins: 400, goods: 60 } },
  { text: "Form an alliance", hint: "Raise a neighbour's trust to 60 with trade and gifts.", done: (c) => allies(c) > 0, gift: { coins: 400 } },
  { text: "Reach 450 people", hint: "Towers need plenty of power.", done: (c) => c.people >= 450, gift: { coins: 1200, goods: 150 } },
  { text: "Reach 1,200 people", hint: "Keep happiness high so homes stay full.", done: (c) => c.people >= 1200, gift: { coins: 4000, goods: 500 } },
  { text: "Raise the World Spire", hint: "The last great work of the new world.", done: (c) => count(c, "spire") >= 1, gift: { coins: 5000 } },
];

export const REACH = 3; // districts run from -3 to 3 in both directions
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
export function hash(...n) { // the same inputs always give the same number from 0 to 1
  let h = 2166136261;
  for (const v of n) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; }
  return (h >>> 0) / 4294967296;
}
export const count = (c, kind) => c.lots.filter((b) => b.kind === kind).length;
export const allies = (c) => Object.values(c.ties).filter((t) => t.ally).length;
export const era = (c) => ERAS.filter(([n]) => c.best >= n).length - 1;
export const lotAt = (c, i, j, k) => c.lots.find((b) => b.i === i && b.j === j && b.k === k);
export const owns = (c, i, j) => c.land.some((d) => d[0] === i && d[1] === j);

export function newCity(now, seed = Math.floor(Math.random() * 1e9)) {
  return {
    v: 1, seed, born: now, seen: now, coins: 520, food: 90, goods: 40, people: 6, best: 6, mood: 0, tax: 1, gov: "none",
    land: [[0, 0], [-1, 0], [0, -1], [-1, -1]], goal: 0, trades: 0, week: -1, matter: -1, matterIn: 150, news: [],
    lots: [{ i: 0, j: 0, k: 0, kind: "home", level: 1, seed: 7 }],
    ties: Object.fromEntries(NEIGHBOURS.map((n) => [n.id, { trust: n.id === "ironmere" ? 10 : 25, ally: false }])),
  };
}
export function valid(c) {
  return c && c.v === 1 && Array.isArray(c.lots) && Array.isArray(c.land) && c.ties && GOVERNMENTS[c.gov] &&
    ["coins", "food", "goods", "people", "seen"].every((k) => Number.isFinite(c[k])) && c.lots.every((b) => KINDS[b.kind]);
}

/* Everything the city makes and needs, per minute */
export function report(c, now) {
  const mod = { food: 1, coins: 1, goods: 1, power: 1, growth: 1, joy: 0, ...eventFor(now).mod };
  const r = { cap: 4, jobs: 0, food: 0, coins: 0, goods: 0, makes: 4, uses: 0, joy: 0, store: 500 };
  for (const b of c.lots) {
    const K = KINDS[b.kind], l = b.level - 1;
    for (const k of ["cap", "jobs", "food", "coins", "goods", "makes", "joy", "store"]) r[k] += K[k]?.[l] ?? 0;
    r.uses += K.power[l];
  }
  r.makes *= mod.power;
  r.lit = r.uses ? Math.min(1, r.makes / r.uses) : 1;
  r.staff = r.jobs ? Math.min(1, (c.people * 0.7) / r.jobs) : 1;
  const green = Math.min(34, (r.joy * 90) / (c.people + 40));
  const idle = clamp(c.people * 0.7 - r.jobs, 0, 1e9) / (c.people + 12);
  r.happy = clamp(56 + green + mod.joy + c.mood + TAXES[c.tax][2] + (c.gov === "council" ? 12 : 0)
    - (1 - r.lit) * 30 - idle * 22 - (c.food <= 0 ? 25 : 0), 5, 100);
  const rate = r.staff * r.lit * (0.55 + r.happy / 160) * (1 + allies(c) * 0.05);
  const makers = c.gov === "makers" ? 1.2 : 1, trade = c.gov === "merchants" ? 1.2 : 1;
  r.eats = c.people * 0.22;
  r.foodIn = r.food * rate * mod.food * makers;
  r.goodsIn = r.goods * rate * mod.goods * makers;
  r.tax = c.people * 0.42 * TAXES[c.tax][1] * trade;
  r.coinsIn = r.coins * rate * mod.coins * trade + r.tax;
  r.growth = mod.growth * (c.gov === "council" ? 1.3 : 1);
  r.target = r.cap * clamp(0.35 + r.happy / 110, 0.4, 1);
  return r;
}
export function step(c, minutes, now, away = false) {
  const r = report(c, now);
  c.coins += r.coinsIn * minutes;
  // Going over the limit through gifts or trade is fine; making more then waits.
  const change = (r.foodIn - r.eats) * minutes;
  if (change < 0 || c.food < r.store) c.food = Math.max(0, change > 0 ? Math.min(r.store, c.food + change) : c.food + change);
  c.goods = c.goods >= r.store ? c.goods : Math.min(r.store, c.goods + r.goodsIn * minutes);
  const target = c.food <= 0 ? Math.min(r.target, c.people * 0.9) : r.target;
  const move = (target - c.people) * (1 - Math.exp(-0.9 * r.growth * minutes));
  if (move > 0 || !away) c.people += move; // nobody leaves while the player is away
  c.mood *= Math.exp(-0.25 * minutes);
  c.best = Math.max(c.best, c.people);
  return r;
}

/* Prices and buying */
export function price(c, kind, level = 1) {
  const K = KINDS[kind], more = level === 1 ? 1 + 0.07 * count(c, kind) : 1, times = [0, 1, 4, 15][level];
  const p = { coins: Math.round((K.cost.coins * times * more) / 5) * 5, goods: Math.round((K.cost.goods ?? 0) * times) };
  if (level > 1) p.goods += [0, 0, 25, 140][level];
  return p;
}
export const landPrice = (c) => ({ coins: Math.round((180 + 130 * (c.land.length - 4) ** 1.45) / 10) * 10, goods: 0 });
export const afford = (c, p) => c.coins >= p.coins && c.goods >= p.goods;
const pay = (c, p) => { c.coins -= p.coins; c.goods -= p.goods; };
export const unlocked = (c, kind) => c.best >= KINDS[kind].unlock;
export function canClaim(c, i, j) {
  return Math.abs(i) <= REACH && Math.abs(j) <= REACH && !owns(c, i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => owns(c, i + x, j + y));
}
export function build(c, i, j, k, kind) {
  const p = price(c, kind);
  if (!owns(c, i, j)) return "You do not own this land yet";
  if (lotAt(c, i, j, k)) return "Something is already here";
  if (!unlocked(c, kind)) return `Needs ${KINDS[kind].unlock.toLocaleString("en")} people`;
  if (KINDS[kind].only && count(c, kind)) return "You can only have one";
  if (!afford(c, p)) return c.coins < p.coins ? "Not enough coins" : "Not enough goods";
  pay(c, p);
  c.lots.push({ i, j, k, kind, level: 1, seed: Math.floor(hash(c.seed, i, j, k, c.lots.length) * 1e6) });
  return null;
}
export function upgrade(c, b) {
  if (b.level >= KINDS[b.kind].levels.length) return "Already the best";
  const p = price(c, b.kind, b.level + 1);
  if (era(c) < b.level) return `Reach ${ERAS[b.level][1]} first`;
  if (!afford(c, p)) return c.coins < p.coins ? "Not enough coins" : "Not enough goods";
  pay(c, p);
  b.level++;
  return null;
}
export function clearLot(c, b) {
  c.coins += Math.round(price(c, b.kind, b.level).coins * 0.4);
  c.lots.splice(c.lots.indexOf(b), 1);
  if (b.kind === "hall") c.gov = "none";
}
export function claim(c, i, j) {
  const p = landPrice(c);
  if (!canClaim(c, i, j)) return "Claim land next to your city";
  if (!afford(c, p)) return "Not enough coins";
  pay(c, p);
  c.land.push([i, j]);
  return null;
}
export function apply(c, change) {
  for (const [k, v] of Object.entries(change)) {
    if (k === "joy") c.mood = clamp(c.mood + v, -25, 25);
    else c[k] = Math.max(0, c[k] + v);
  }
  c.best = Math.max(c.best, c.people);
}
export const canApply = (c, change) => ["coins", "food", "goods"].every((k) => c[k] + (change[k] ?? 0) >= 0);

/* Neighbour cities, run by the computer. Prices change every hour. */
export function neighbour(c, n, now) {
  const hour = Math.floor(now / 36e5), days = (now - c.born) / 864e5, at = NEIGHBOURS.indexOf(n);
  const size = Math.max(1, era(c)), give = Math.round((n.wants === "coins" ? 120 : n.wants === "food" ? 60 : 24) * size);
  const luck = 0.75 + hash(hour, at, 5) * 0.5 + c.ties[n.id].trust / 400;
  return { people: Math.round(n.start + n.grows * days ** 0.8), give, get: Math.max(1, Math.round((give * WORTH[n.wants] * luck) / WORTH[n.sells])) };
}
export function trade(c, n, now) {
  const o = neighbour(c, n, now), tie = c.ties[n.id];
  if (c[n.wants] < o.give) return `Not enough ${n.wants}`;
  c[n.wants] -= o.give; c[n.sells] += o.get; c.trades++;
  tie.trust = Math.min(100, tie.trust + 3);
  return null;
}
export const giftPrice = (c) => 80 * Math.max(1, era(c));
export function gift(c, n) {
  const p = giftPrice(c), tie = c.ties[n.id];
  if (c.coins < p) return "Not enough coins";
  c.coins -= p;
  tie.trust = Math.min(100, tie.trust + (n.id === "ironmere" ? 5 : 8));
  return null;
}
export function ally(c, n) {
  if (c.ties[n.id].trust < 60) return "Trust must reach 60";
  c.ties[n.id].ally = true;
  return null;
}
export function helpWorld(c, now) {
  const e = eventFor(now);
  if (c.week === weekOf(now)) return "Already done this week";
  const need = e.amount * Math.max(1, era(c));
  if (c[e.ask] < need) return `Not enough ${e.ask}`;
  c[e.ask] -= need;
  c.week = weekOf(now);
  apply(c, { joy: 15, [e.ask === "coins" ? "goods" : "coins"]: e.ask === "coins" ? Math.round(need * 0.4) : need * 5 });
  return null;
}
export function checkGoal(c) {
  const g = GOALS[c.goal];
  if (!g || !g.done(c)) return null;
  apply(c, g.gift);
  c.goal++;
  return g;
}

/* What happened while the player was away. Only good or neutral things: a break is never punished. */
export function catchUp(c, now) {
  const gone = clamp((now - c.seen) / 6e4, 0, 60 * 48);
  const from = c.seen;
  c.seen = now;
  if (gone < 5) { if (gone > 0) step(c, gone, now, true); return null; }
  const old = { coins: c.coins, food: c.food, goods: c.goods, people: c.people };
  // City time runs slower while away: a full night is worth about an hour of play.
  const steps = Math.ceil(gone / 5), worth = Math.min(60, gone * 0.25);
  for (let s = 0; s < steps; s++) step(c, worth / steps, from + (s / steps) * (now - from), true);
  c.food = Math.max(c.food, old.food);
  const stories = [], fresh = [];
  const times = Math.min(5, Math.floor(gone / 90) + (gone > 20 ? 1 : 0));
  for (let t = 0; t < times; t++) {
    const luck = hash(c.seed, from / 1000, t), scale = 1 + era(c);
    const free = [];
    for (const [i, j] of c.land) for (let k = 0; k < 4; k++) if (!lotAt(c, i, j, k)) free.push([i, j, k]);
    if (luck < 0.45 && free.length > 2) {
      const [i, j, k] = free[Math.floor(hash(c.seed, from / 1000, t, 9) * free.length)], r = report(c, now);
      const kind = r.foodIn < r.eats * 1.1 ? "farm" : r.makes < r.uses + 2 ? "wind" : luck < 0.12 && unlocked(c, "park") ? "park" : "home";
      const b = { i, j, k, kind, level: 1, seed: Math.floor(luck * 1e6) };
      c.lots.push(b); fresh.push(b);
      stories.push({ home: "A family built a new house.", farm: "Settlers cleared a field and planted it.", wind: "Engineers put up a turbine.", park: "Neighbours planted a small park." }[kind]);
    } else if (luck < 0.6) { c.coins += 60 * scale; stories.push(`A caravan paid ${60 * scale} coins to pass through.`); }
    else if (luck < 0.74) { c.goods += 12 * scale; stories.push(`Explorers brought back ${12 * scale} goods.`); }
    else if (luck < 0.88) {
      const n = NEIGHBOURS[Math.floor(hash(from / 1000, t) * NEIGHBOURS.length)];
      c.ties[n.id].trust = Math.min(100, c.ties[n.id].trust + 6);
      stories.push(`${n.name} sent a friendly letter. Trust went up.`);
    } else { apply(c, { joy: 8 }); stories.push("The city held a festival. Everyone is in a good mood."); }
  }
  return { minutes: (now - from) / 6e4, stories, fresh, gained: Object.fromEntries(Object.keys(old).map((k) => [k, Math.round(c[k] - old[k])])) };
}
