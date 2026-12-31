// Text for the category pages at /category/<name>-games.
// A new genre in lib/games.ts gets a page without an entry here. Add one so the page says something of its own.
export type Category = {
  label: string; // "Puzzle", as in "Puzzle games"
  description: string; // shown under the link in search results, up to about 155 characters
  intro: string;
};

const categories: Record<string, Category> = {
  Puzzle: {
    label: "Puzzle",
    description: "Play free online puzzle games in your browser: match three, brain teasers, painting mazes and sorting. No download, no sign-up.",
    intro:
      "Line up planets, paint a maze, pull pins, sort birds, turn tiles, roll a block or outsmart a notebook full of trick questions. These puzzle games start easy and get harder as you go, so they suit a short break as well as a long evening.",
  },
  Strategy: {
    label: "Strategy",
    description: "Play free online strategy games in your browser: build a 3D city, a Mars colony, a railway or a trading fleet. No download, no sign-up.",
    intro:
      "Build a city by the sea, warm up Mars, join a valley by rail, trade between islands or defend a cabbage patch. In these strategy games you plan ahead, spend what you earn and watch the place grow.",
  },
  Arcade: {
    label: "Arcade",
    description: "Play free online arcade games in your browser: break candy bricks, steer a worm, join fruit or stack a tower. No download, no sign-up.",
    intro:
      "Quick to learn and hard to put down. Break a wall of candy, steer a hungry worm, join fruit in a jam jar, stack slabs, swing over the water, eat your way up the reef or sling a signal between nodes, then try to beat your own best score.",
  },
  Aiming: {
    label: "Aiming",
    description: "Play free online aiming games in your browser: 3D archery, a bubble shooter, trick shots and cake candles. No download, no sign-up.",
    intro:
      "Line it up and let go. Read the wind in 3D archery, match colours in a bubble shooter, throw candles into a turning cake, or bounce a single shot off the walls to hit every target.",
  },
  Adventure: {
    label: "Adventure",
    description: "Play free online adventure games in your browser: rule a 3D open world, escape a dark maze or slip past a dragon. No download, no sign-up.",
    intro:
      "Run a whole island as a tiger with a phone full of cars, light an old lighthouse, find gems in a maze before your torch burns out, or tiptoe past a sleeping dragon. Every adventure here is in 3D.",
  },
  Word: {
    label: "Word",
    description: "Play free online word games in your browser: unscramble letters against the clock or spell words with a 3D train. No download, no sign-up.",
    intro:
      "Unscramble letters before the clock runs out, or steer a train to the letters that are missing. Both games are good spelling practice, and both work on a phone.",
  },
  Sport: {
    label: "Sports",
    description: "Play free online sports games in your browser: bend 3D free kicks past the keeper or go curling with penguins. No download, no sign-up.",
    intro:
      "Bend a free kick around the wall and past the keeper, or slide penguins down the ice and stop them on the target. Two sports games about aim, power and a steady hand.",
  },
  Runner: {
    label: "Runner",
    description: "Play free online runner games in your browser: dash through a 3D forest or steer two sparks with one button. No download, no sign-up.",
    intro:
      "Keep moving and do not hit anything. Jump logs and duck branches as a fox in an autumn forest, or split and join two sparks with a single button.",
  },
  Reflex: {
    label: "Reflex",
    description: "Play free online reflex games in your browser: slice flying fruit, bonk 3D moles or spin a shield. No download, no sign-up.",
    intro:
      "Test how fast you react, and how well you hold back. Slice the fruit but not the cactus, bonk the moles but spare the rabbits, or block the threats and still let the good data through.",
  },
  Racing: {
    label: "Racing",
    description: "Play free online racing games in your browser: a 3D rally on icy mountain roads and drifting on new tracks. No download, no sign-up.",
    intro:
      "Overtake seven rivals on an icy mountain road, or drift around a track that is new in every race while the gates win you back time.",
  },
  Platform: {
    label: "Platform",
    description: "Play free online platform games in your browser: bounce a bunny up the clouds or jump across 3D sky islands. No download, no sign-up.",
    intro:
      "Bounce a bunny from cloud to cloud, jump between islands in the sky, or time every jump for a robot that never stops walking.",
  },
  Number: {
    label: "Number",
    description: "Play free online number games in your browser: slide and double to 2048 or link numbers to reach a target. No download, no sign-up.",
    intro:
      "Slide honey pots to 2048, drop equal blocks together to double them, or link neighbouring numbers that add up to the target. A little mental arithmetic, with a score to beat.",
  },
  Music: {
    label: "Music",
    description: "Play free online music games in your browser: tap a beat that builds into a song or hit 3D drums in time. No download, no sign-up.",
    intro:
      "Tap in time and build a song ring by ring, or hit three drums as the notes roll in. Turn your sound on for these.",
  },
  Memory: {
    label: "Memory",
    description: "Play free online memory games in your browser: match toys in 3D gift boxes or walk a path from memory. No download, no sign-up.",
    intro:
      "Find matching toys hidden in gift boxes, or watch a signal cross the grid and walk the same path back. Two different ways to test what you remember.",
  },
  Flying: {
    label: "Flying",
    description: "Play free online flying games in your browser: flap a busy bee, pilot a 3D mail plane or drift in a balloon. No download, no sign-up.",
    intro:
      "Flap a bee between the flowers, fly a mail plane through a canyon and drop a parcel on every dock, or take up a hot-air balloon that only the wind can steer.",
  },
  Balance: {
    label: "Balance",
    description: "Play free online balance games in your browser: tilt a 3D marble maze or drive a wobbly pumpkin truck. No download, no sign-up.",
    intro:
      "Tip a wooden maze to roll a marble to the flag, or bring a truck full of pumpkins over the hills without spilling them. Slow and steady usually wins.",
  },
  Crossing: {
    label: "Crossing",
    description: "Play a free online crossing game in your browser and lead lost ducklings across busy 3D roads. No download, no sign-up.",
    intro: "Watch the traffic, wait for a gap and get everyone safely to the other side.",
  },
  Cooking: {
    label: "Cooking",
    description: "Play free online cooking games in your browser: catch burgers to order or run a 3D bakery. No download, no sign-up.",
    intro: "Catch the right food for a burger, or take the orders in a bakery and bake them in time. Hungry animals are waiting in both games.",
  },
  Board: {
    label: "Board",
    description: "Play free online board games in your browser, alone or with a friend: four in a row and a farm game. No download, no sign-up.",
    intro: "Get four frogs in a row, or close off fields on a farm board to claim them. Play alone or with a second player on the same device.",
  },
};

export const categoryOf = (genre: string): Category =>
  categories[genre] ?? {
    label: genre,
    description: `Play free online ${genre.toLowerCase()} games in your browser, on a phone, tablet or computer. No download, no sign-up.`,
    intro: `Free ${genre.toLowerCase()} games that run in your browser.`,
  };

// A page with a single game says little more than the game's own page, so search engines
// are only sent to categories with at least this many games.
export const MIN_LISTED = 2;
