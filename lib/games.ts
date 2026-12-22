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
    slug: "canyon-post",
    name: "Canyon Post",
    genre: "Flying",
    tagline: "Fly a mail plane through a 3D canyon and drop a parcel on every dock.",
    description:
      "Steer your mail plane down a river canyon that is different on every flight. Fly through the rings, dodge rocks, rope bridges and hot-air balloons, and drop parcels on the docks below. A white circle on the water shows where a parcel will land. The plane gets faster as you go, and the light changes from morning to night. You have three lives.",
    cover: "/play/canyon-post/cover.jpg",
    shareImage: "/play/canyon-post/share.png",
    src: "/play/canyon-post/index.html",
    controls: [
      { input: "Move the mouse", action: "Steer" },
      { input: "W A S D or arrow keys", action: "Steer" },
      { input: "Space, or click", action: "Drop a parcel" },
      { input: "Touch: drag", action: "Steer" },
      { input: "Touch: Drop button", action: "Drop a parcel" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Drop when the white circle turns green. The middle of the dock is worth 5 points instead of 3.",
      "Deliver three parcels in a row to win back a life, or 5 extra points if you have all three.",
      "Every obstacle has a ring in the open space next to it, so follow the rings to stay safe.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "lantern-isle",
    name: "Lantern Isle",
    genre: "Adventure",
    tagline: "Explore a 3D island, gather and build, and light the old lighthouse again.",
    description:
      "The lighthouse has gone dark and it is up to you to light it. Chop trees, mine stone and collect crystals, then use them to build a campfire, a workshop and bridges to two new islands. Day turns to night while you explore, and ten shells are hidden along the beaches. The game is saved in this browser, so you can continue later.",
    cover: "/play/lantern-isle/cover.jpg",
    shareImage: "/play/lantern-isle/share.png",
    src: "/play/lantern-isle/index.html",
    controls: [
      { input: "W A S D or arrow keys", action: "Walk" },
      { input: "Hold E, or click", action: "Gather and build" },
      { input: "Drag the mouse", action: "Look around" },
      { input: "Space", action: "Jump" },
      { input: "Touch: left side", action: "Walk" },
      { input: "Touch: right side", action: "Look around" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Follow the yellow arrow. It points to what you need next, even across a bridge.",
      "Build the workshop as soon as you can. Better tools make gathering twice as fast.",
      "Trees, rocks and crystals grow back after a while, so you can never run out.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "bank-shot",
    name: "Bank Shot",
    genre: "Aiming",
    tagline: "Bounce one shot off the walls and hit every target.",
    description:
      "Aim, let go and watch the shot bounce around the room. You have three shots to hit every target on a level, and you score more when you need fewer. Later levels add walls and more targets, but every level can be cleared with a single shot.",
    cover: "/play/bank-shot/cover.svg",
    shareImage: "/play/bank-shot/share.png",
    src: "/play/bank-shot/index.html",
    controls: [
      { input: "Drag and let go", action: "Aim and shoot" },
      { input: "Left and right arrows", action: "Aim" },
      { input: "Space", action: "Shoot" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "The dotted line shows the first bounce. Picture the rest from there.",
      "Clear a level with one shot for 3 points, two shots for 2 and three shots for 1.",
      "Targets you hit stay hit, so use the last shots for what is left.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
    isNew: true,
  },
  {
    slug: "beat-circle",
    name: "Beat Circle",
    genre: "Music",
    tagline: "Tap the notes in time. Every ring you finish keeps playing, so you build a song.",
    description:
      "Listen to a ring of notes once, then tap each note as the turning line reaches it. A finished ring keeps playing while you add the next one, from drums and bass to keys and bells. The music speeds up and the timing gets stricter. You have five lives.",
    cover: "/play/beat-circle/cover.svg",
    shareImage: "/play/beat-circle/share.png",
    src: "/play/beat-circle/index.html",
    controls: [
      { input: "Tap or click", action: "Play the note" },
      { input: "Space or up arrow", action: "Play the note" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Turn the sound on. The rhythm is easier to hear than to see.",
      "Finish a ring with no mistakes to win back a life and 2 extra points.",
      "Don't tap too often. A tap with no note costs a life.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
    isNew: true,
  },
  {
    slug: "sum-path",
    name: "Sum Path",
    genre: "Number",
    tagline: "Link neighbouring numbers that add up to the target before time runs out.",
    description:
      "You get a target number and a grid of digits. Drag across neighbouring tiles, diagonals included, until they add up to exactly the target. Each sum wins back time, and the time you win gets smaller as you go. The target can always be made.",
    cover: "/play/sum-path/cover.svg",
    shareImage: "/play/sum-path/share.png",
    src: "/play/sum-path/index.html",
    controls: [
      { input: "Drag across numbers", action: "Add them up" },
      { input: "Tap numbers one by one", action: "Add them up" },
      { input: "Arrow keys and Space", action: "Move and pick" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Longer paths give more points and more time.",
      "Look for a big number first, then fill the gap with small ones.",
      "Go back one tile to take back the last number.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
    isNew: true,
  },
  {
    slug: "apex-loop",
    name: "Apex Loop",
    genre: "Racing",
    tagline: "Drift around a new track every race. Every gate you reach wins back time.",
    description:
      "The car accelerates by itself and you do the steering. Drive through each gate to add seconds to the clock. The gates give less time as you go, and every lap makes the car faster. Each race builds a brand new track.",
    cover: "/play/apex-loop/cover.svg",
    shareImage: "/play/apex-loop/share.png",
    src: "/play/apex-loop/index.html",
    controls: [
      { input: "Hold left or right side", action: "Steer" },
      { input: "Left and right arrows", action: "Steer" },
      { input: "Space", action: "Start" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Start turning before the bend. The car slides a little before it grips.",
      "Stay on the road. Grass cuts your speed to less than half.",
      "Follow the green arrow in front of the car to see where the road goes.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
  },
  {
    slug: "word-unlock",
    name: "Word Unlock",
    genre: "Word",
    tagline: "Unscramble the letters before the clock runs out. Every word fits the topic.",
    description:
      "You get a topic and a set of scrambled letters. Put them in order to unlock the word and win more time. Words start at four letters and grow to eight, with topics from animals and food to space and music.",
    cover: "/play/word-unlock/cover.svg",
    shareImage: "/play/word-unlock/share.png",
    src: "/play/word-unlock/index.html",
    controls: [
      { input: "Tap a letter", action: "Add it to the word" },
      { input: "Keyboard", action: "Type the word" },
      { input: "Backspace", action: "Remove a letter" },
      { input: "Space", action: "Start" },
    ],
    tips: [
      "Longer words give more points and more time.",
      "Look for common endings first, such as ER, ING or LE.",
      "Stuck? Skipping costs 5 seconds, which is often cheaper than waiting.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
  },
  {
    slug: "trace-back",
    name: "Trace Back",
    genre: "Memory",
    tagline: "Watch the signal cross the grid, then walk the same path from memory.",
    description:
      "A signal moves across the grid one tile at a time and then disappears. Repeat its path from the start. Paths get longer and faster, and the grid grows from 4 by 4 to 6 by 6. You have three lives.",
    cover: "/play/trace-back/cover.svg",
    shareImage: "/play/trace-back/share.png",
    src: "/play/trace-back/index.html",
    controls: [
      { input: "Tap or click", action: "Choose the next tile" },
      { input: "Arrow keys", action: "Move to the next tile" },
      { input: "Space", action: "Start" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Remember the turns, not every single tile.",
      "Listen as well. Each step has its own note.",
      "The path never crosses itself, so used tiles are ruled out.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
  },
  {
    slug: "exit-node",
    name: "Exit Node",
    genre: "Platform",
    tagline: "The robot walks by itself. You choose when it jumps. Collect every bit and reach the exit.",
    description:
      "Your robot never stops walking and turns around at every wall. Time each jump to climb the ledges, avoid the spikes and collect all the green bits. That opens the exit. There are 12 levels, and your level is saved in this browser.",
    cover: "/play/exit-node/cover.svg",
    shareImage: "/play/exit-node/share.png",
    src: "/play/exit-node/index.html",
    controls: [
      { input: "Tap or click", action: "Jump" },
      { input: "Space or up arrow", action: "Jump" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Use the walls to turn around before a hard jump.",
      "You can tap just before landing and the robot will still jump.",
      "There is no timer, so wait for a better moment if you need one.",
    ],
    builtWith: ["HTML5 Canvas", "JavaScript", "Web Audio"],
  },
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
  },
];

export function randomGame(exceptPath = ""): Game {
  const others = games.filter((g) => !exceptPath.endsWith(`/${g.slug}`));
  const pool = others.length ? others : games;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Categories in the side menu, taken from the games above.
export const genres = Array.from(new Set(games.map((g) => g.genre)));
