// HTML5 games shown on /games. The listing, play pages and sitemap all read this file.
//
// To add a game:
//   1. Put its files in public/play/<slug>/ with an index.html as the entry point.
//      (Not public/games/ — some hosts would serve that folder instead of the /games/<slug> page.)
//   2. Add a cover image (16:10) to the same folder.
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
    isNew: true,
  },
];
