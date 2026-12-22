// HTML5 games shown on /devsneongames. The listing, play pages and sitemap all read this file.
//
// To add a game:
//   1. Put its files in public/play/<slug>/ with an index.html as the entry point.
//   2. Add a cover image (16:10) and a 1200x630 share.png to the same folder.
//   3. Add an entry below.
//
// Only add games you made or have a licence to host.

export type Game = {
  slug: string;
  name: string;
  genre: string;
  tagline: string;
  description: string;
  cover: string;
  shareImage: string; // 1200x630 PNG for link previews; social sites do not accept SVG
  src: string;
  controls: { input: string; action: string }[];
  tips: string[];
  builtWith: string[];
  isNew?: boolean;
};

export const games: Game[] = [
  {
    slug: "pulse-relay",
    name: "Pulse Relay",
    genre: "Arcade",
    tagline: "Slingshot a signal from node to node before the power runs out. One button, endless run.",
    description:
      "Your signal orbits a network node. Launch it at the right moment to reach the next one before the current node loses power. Rings shrink, orbits speed up and nodes start to move as your score climbs.",
    cover: "/play/pulse-relay/cover.svg",
    shareImage: "/play/pulse-relay/share.png",
    src: "/play/pulse-relay/index.html",
    controls: [
      { input: "Tap or click", action: "Launch the signal" },
      { input: "Space", action: "Launch the signal" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Aim for the centre of a node. Direct hits in a row are worth up to 3 extra points each.",
      "Fly past the next node and land on a later one to score for both.",
      "The aiming line fades out as you score, so learn the timing early.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
  },
  {
    slug: "circuit-weave",
    name: "Circuit Weave",
    genre: "Puzzle",
    tagline: "Turn the tiles until power reaches every one. New circuits on every level, no timer.",
    description:
      "Power starts at the orange source. Turn tiles to join the wires until the whole board is lit. Each circuit is generated fresh and can always be solved, and the boards grow as you go. Your level is saved in this browser.",
    cover: "/play/circuit-weave/cover.svg",
    shareImage: "/play/circuit-weave/share.png",
    src: "/play/circuit-weave/index.html",
    controls: [
      { input: "Tap or click", action: "Turn a tile" },
      { input: "Arrow keys", action: "Choose a tile" },
      { input: "Space", action: "Turn the chosen tile" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Start at the edges. A wire can never point off the board.",
      "Two lamps never connect to each other, so turn them towards longer wires.",
      "The counter shows how many tiles have power.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
    isNew: true,
  },
  {
    slug: "core-guard",
    name: "Core Guard",
    genre: "Reflex",
    tagline: "Spin the shield to stop threats, then swing it clear so good data gets through.",
    description:
      "Orange threats and green data fly at your core from every side. Block the threats, but let the data in. Three hits and the core goes down. The pace keeps building for the first 90 seconds.",
    cover: "/play/core-guard/cover.svg",
    shareImage: "/play/core-guard/share.png",
    src: "/play/core-guard/index.html",
    controls: [
      { input: "Move or drag", action: "Aim the shield" },
      { input: "Arrow keys", action: "Turn the shield" },
      { input: "Space", action: "Start" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Data is worth 2 points and a blocked threat is worth 1.",
      "Block 10 threats in a row without a mistake for 5 extra points.",
      "Watch the dotted lines. They show where each object will arrive.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
    isNew: true,
  },
  {
    slug: "split-signal",
    name: "Split Signal",
    genre: "Runner",
    tagline: "Two sparks, one button. Hold to split them apart, let go to bring them together.",
    description:
      "You steer two mirrored sparks at once. Spread them to pass a block in the middle, and close them to slip between blocks at the sides. The track speeds up as your score grows.",
    cover: "/play/split-signal/cover.svg",
    shareImage: "/play/split-signal/share.png",
    src: "/play/split-signal/index.html",
    controls: [
      { input: "Hold tap or click", action: "Spread the sparks" },
      { input: "Hold Space", action: "Spread the sparks" },
      { input: "Let go", action: "Bring them together" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Each row you pass is worth 1 point and each white diamond is worth 2.",
      "Look at the next row, not at the sparks.",
      "Skip a diamond if it leaves you in the wrong place for the next block.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
    isNew: true,
  },
];

export function randomGame(exceptPath = ""): Game {
  const others = games.filter((g) => !exceptPath.endsWith(`/${g.slug}`));
  const pool = others.length ? others : games;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Categories in the side menu, taken from the games above.
export const genres = Array.from(new Set(games.map((g) => g.genre)));
