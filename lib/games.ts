// HTML5 games shown on /devsneongames. The listing, play pages and sitemap all read this file.
//
// To add a game:
//   1. Put its files in public/play/<slug>/ with an index.html as the entry point.
//   2. Add a cover image (16:10) and a 1200x630 share.png to the same folder.
//   3. Add an entry below.
// 3D games can build on public/play/shared/kit3d.js.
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
    slug: "hedgehog-hearts",
    name: "Hedgehog Hearts",
    genre: "Puzzle",
    tagline: "Pull the pins in the right order and bring two hedgehogs together.",
    description:
      "Two hedgehogs are stuck in different parts of the burrow. Pull out the golden pins to let things fall and roll, and open a safe way between them. Water cools hot embers into stones, but embers and falling boulders end the try. There are 30 puzzles, and each one can be solved.",
    cover: "/play/hedgehog-hearts/cover.jpg",
    shareImage: "/play/hedgehog-hearts/share.png",
    src: "/play/hedgehog-hearts/index.html",
    controls: [
      { input: "Mouse or touch", action: "Tap a pin to pull it out" },
      { input: "Arrow keys", action: "Choose a pin" },
      { input: "Space", action: "Pull the chosen pin" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "You do not have to pull every pin. Some are only there to trick you.",
      "Let water reach the embers before a hedgehog does.",
      "Wait until everything has stopped moving before you pull the next pin.",
    ],
    builtWith: ["JavaScript", "Canvas", "Web Audio"],
    isNew: true,
  },
  {
    slug: "thirsty-sprout",
    name: "Thirsty Sprout",
    genre: "Puzzle",
    tagline: "Draw one line to lead the water into the pot and make the flower bloom.",
    description:
      "The tap is about to run and the sprout needs a drink. Draw one line to catch the water and lead it into the pot, around wooden beams and away from hot stones that turn it to steam. You only have a little ink, so every bit of the line counts. There are 20 levels, and each one can be solved.",
    cover: "/play/thirsty-sprout/cover.jpg",
    shareImage: "/play/thirsty-sprout/share.png",
    src: "/play/thirsty-sprout/index.html",
    controls: [
      { input: "Mouse", action: "Hold and draw a line" },
      { input: "Touch", action: "Draw a line with your finger" },
      { input: "Round arrow button", action: "Start the level again" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "The water starts as soon as you let go, so draw the whole line in one go.",
      "A short, steep line often works better than a long, flat one.",
      "The purple bar shows how much ink you have left.",
    ],
    builtWith: ["JavaScript", "Canvas", "Web Audio"],
    isNew: true,
  },
  {
    slug: "perch-pals",
    name: "Perch Pals",
    genre: "Puzzle",
    tagline: "Sort the birds by colour and send every flock flying home.",
    description:
      "The birds landed on the wrong branches. Move them until four matching birds sit together, then watch them fly home. A bird can only land on an empty branch or next to a bird of its own kind. New levels keep coming, with more kinds of birds, and every one is checked so it can be solved.",
    cover: "/play/perch-pals/cover.jpg",
    shareImage: "/play/perch-pals/share.png",
    src: "/play/perch-pals/index.html",
    controls: [
      { input: "Mouse or touch", action: "Tap a branch, then tap where to fly" },
      { input: "Arrow keys", action: "Choose a branch" },
      { input: "Space", action: "Pick up or land" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Try to empty one branch early. It gives you room to sort.",
      "Matching birds that sit together at the tip fly together.",
      "Undo is free, so try things out.",
    ],
    builtWith: ["JavaScript", "Canvas", "Web Audio"],
    isNew: true,
  },
  {
    slug: "duck-parade",
    name: "Duck Parade",
    genre: "Crossing",
    tagline: "Lead a line of lost ducklings across busy 3D roads to the pond.",
    description:
      "Hop between cars, buses and trucks and pick up the ducklings waiting on the grass. They follow you in a line, so the whole line has to get across. Bring them to a pond to score. A longer line is worth much more, but it is harder to keep safe. You have three lives.",
    cover: "/play/duck-parade/cover.jpg",
    shareImage: "/play/duck-parade/share.png",
    src: "/play/duck-parade/index.html",
    controls: [
      { input: "Arrow keys or W A S D", action: "Hop" },
      { input: "Space", action: "Hop forward" },
      { input: "Touch: tap", action: "Hop forward" },
      { input: "Touch: swipe", action: "Hop any way" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Five ducklings at once are worth 15 points. Five one by one are worth only 5.",
      "When a car reaches the line, every duckling behind that spot flies off too.",
      "Bring four or more home together to win back a lost life.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "marble-tilt",
    name: "Marble Tilt",
    genre: "Balance",
    tagline: "Tip a wooden 3D maze and roll the marble to the flag without losing it.",
    description:
      "Tilt the board and the marble starts to roll. Steer it through the maze, past the holes and over the stars to the flag before the time runs out. Every board is new and can always be solved, and they get larger with more holes. You have three lives.",
    cover: "/play/marble-tilt/cover.jpg",
    shareImage: "/play/marble-tilt/share.png",
    src: "/play/marble-tilt/index.html",
    controls: [
      { input: "Arrow keys or W A S D", action: "Tip the board" },
      { input: "Touch: drag", action: "Tip the board" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Tip the other way to brake before a bend.",
      "The holes wait on the outside of the bends, so stay on the inside.",
      "Time you have left becomes extra points.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "penguin-slide",
    name: "Penguin Slide",
    genre: "Sport",
    tagline: "Curling with penguins: slide them down the ice and stop on the target.",
    description:
      "You have four penguins and a target far down the ice. Choose the direction, hold for power and let go at the right moment. Penguins can push each other into the middle or out of it, and snowmen get in the way. Score enough points to reach the next stage. You have three lives.",
    cover: "/play/penguin-slide/cover.jpg",
    shareImage: "/play/penguin-slide/share.png",
    src: "/play/penguin-slide/index.html",
    controls: [
      { input: "Move the mouse", action: "Aim" },
      { input: "Left and right arrows", action: "Aim" },
      { input: "Hold click or Space, then let go", action: "Choose the power and slide" },
      { input: "Touch: drag, hold and let go", action: "Aim and slide" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "The middle is worth 5 points, white 3 and blue 1.",
      "Only the places at the end count, so you can still push a penguin into the middle.",
      "Slide over a fish for an extra point.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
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
    slug: "snow-rally",
    name: "Snow Rally",
    genre: "Racing",
    tagline: "Overtake seven rivals on an icy 3D mountain road and finish in the top three.",
    description:
      "You start every race in last place. Slide through the bends, pass the other cars and cross the line in the top three to reach the next race, where the rivals are faster. The road is new each time.",
    cover: "/play/snow-rally/cover.jpg",
    shareImage: "/play/snow-rally/share.png",
    src: "/play/snow-rally/index.html",
    controls: [
      { input: "Left and right arrows", action: "Steer" },
      { input: "Hold the left or right side", action: "Steer" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Drive close behind another car to pick up speed, then pull out and pass.",
      "Bends push you outwards, so start turning a little early.",
      "First place is worth 10 points, second 6 and third 4.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "fox-dash",
    name: "Fox Dash",
    genre: "Runner",
    tagline: "Run through a 3D autumn forest, jump over logs and duck under branches.",
    description:
      "The fox never stops running. Change path, jump and duck to get past logs, branches and rocks, and pick up berries on the way. The forest never ends and the pace keeps rising. You have three lives.",
    cover: "/play/fox-dash/cover.jpg",
    shareImage: "/play/fox-dash/share.png",
    src: "/play/fox-dash/index.html",
    controls: [
      { input: "Left and right arrows", action: "Change path" },
      { input: "Up arrow or Space", action: "Jump" },
      { input: "Down arrow", action: "Duck" },
      { input: "Touch: swipe", action: "Change path, jump, duck" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Press down in the air to land sooner.",
      "One path is always free, or can be passed with a jump or a duck.",
      "Berries often show the safe path.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "torch-maze",
    name: "Torch Maze",
    genre: "Adventure",
    tagline: "Find three gems in a dark 3D maze before your torch burns out.",
    description:
      "Explore a dark maze with only a torch for light. Find three gems to open the door, pick up fire bowls to keep your torch alive, and stay out of sight of the ghosts. Every level is a new and larger maze.",
    cover: "/play/torch-maze/cover.jpg",
    shareImage: "/play/torch-maze/share.png",
    src: "/play/torch-maze/index.html",
    controls: [
      { input: "W A S D or arrow keys", action: "Walk" },
      { input: "Touch: drag", action: "Walk" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "The yellow arrow points to the nearest gem, and then to the door.",
      "Ghosts only chase you when they can see you, so turn a corner.",
      "The bar at the top shows how much light is left.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "double-drop",
    name: "Double Drop",
    genre: "Number",
    tagline: "Drop number blocks so equal ones join and double. How high can you go?",
    description:
      "Choose one of five columns for each block. When blocks with the same number touch, they join into one of double the value, and one good drop can start a whole chain. The game ends when no column has room.",
    cover: "/play/double-drop/cover.jpg",
    shareImage: "/play/double-drop/share.png",
    src: "/play/double-drop/index.html",
    controls: [
      { input: "Point and click", action: "Choose a column and drop" },
      { input: "Left and right arrows", action: "Choose a column" },
      { input: "Space", action: "Drop the block" },
      { input: "Touch: tap a column", action: "Drop the block" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "The small block at the side shows what comes next.",
      "Keep big numbers together at the bottom.",
      "A full column still takes a block that matches its top one.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "cloud-steps",
    name: "Cloud Steps",
    genre: "Platform",
    tagline: "Jump across 3D islands in the sky, collect stars and reach the flags.",
    description:
      "Run and jump from island to island high above the clouds. Some islands move, some fall away and some bounce you higher. Every tenth island has a flag worth 5 points, and it gives back a lost life.",
    cover: "/play/cloud-steps/cover.jpg",
    shareImage: "/play/cloud-steps/share.png",
    src: "/play/cloud-steps/index.html",
    controls: [
      { input: "W A S D or arrow keys", action: "Move" },
      { input: "Space", action: "Jump, twice for a double jump" },
      { input: "Touch: drag", action: "Move" },
      { input: "Touch: Jump button", action: "Jump" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Use the shadow under you to see where you will land.",
      "Save the second jump for the end of a long gap.",
      "Don't wait on orange islands. They fall after a moment.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "spell-train",
    name: "Spell Train",
    genre: "Word",
    tagline: "Steer a 3D train to the missing letters and finish every word.",
    description:
      "Each word has gaps, and the letters stand on the tracks ahead. Switch tracks to pick up the right one before you reach it. Words get longer, more letters go missing and the train speeds up. You have three lives.",
    cover: "/play/spell-train/cover.jpg",
    shareImage: "/play/spell-train/share.png",
    src: "/play/spell-train/index.html",
    controls: [
      { input: "Left and right arrows", action: "Switch tracks" },
      { input: "Click the left or right side", action: "Switch tracks" },
      { input: "Touch: tap or swipe", action: "Switch tracks" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "The topic is shown under the word.",
      "Always look for the first gap from the left.",
      "Finish five words to win back a lost life.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "drum-road",
    name: "Drum Road",
    genre: "Music",
    tagline: "Hit three 3D drums in time as the notes roll in.",
    description:
      "Notes roll down the road towards three drums. Hit each drum when its note arrives and you play the tune yourself. The song gets faster and busier as you go, and six missed notes end it.",
    cover: "/play/drum-road/cover.jpg",
    shareImage: "/play/drum-road/share.png",
    src: "/play/drum-road/index.html",
    controls: [
      { input: "Left, down and right arrows", action: "Hit a drum" },
      { input: "A, S and D", action: "Hit a drum" },
      { input: "Click or tap a drum", action: "Hit it" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Turn the sound on and follow the beat.",
      "A perfectly timed hit is worth 2 points instead of 1.",
      "Hit 20 notes in a row for 10 points or a lost life back.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "tumble-block",
    name: "Tumble Block",
    genre: "Puzzle",
    tagline: "Roll a tall block over the tiles and drop it upright into the hole.",
    description:
      "The block is twice as tall as it is wide, so every roll changes how it lies. Find a way across the tiles and stand it up on the hole. Levels are made fresh, can always be solved and have no timer. Your level is saved in this browser.",
    cover: "/play/tumble-block/cover.jpg",
    shareImage: "/play/tumble-block/share.png",
    src: "/play/tumble-block/index.html",
    controls: [
      { input: "W A S D or arrow keys", action: "Roll the block" },
      { input: "Touch: swipe", action: "Roll the block" },
      { input: "R", action: "Start the level again" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Work backwards from the hole. From which side must the block arrive?",
      "Going round a small square changes how the block lies.",
      "The number under your moves is the shortest way there is.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "mole-patch",
    name: "Mole Patch",
    genre: "Reflex",
    tagline: "Bonk the moles in this 3D garden, but leave the rabbits alone.",
    description:
      "Moles pop up from nine holes and hide again fast. Hit them before they get away, look out for golden moles worth 3 points, and never hit a white rabbit. You have five lives.",
    cover: "/play/mole-patch/cover.jpg",
    shareImage: "/play/mole-patch/share.png",
    src: "/play/mole-patch/index.html",
    controls: [
      { input: "Click or tap", action: "Hit a mole" },
      { input: "Q W E, A S D, Z X C", action: "Hit one of the nine holes" },
      { input: "Number pad", action: "Hit one of the nine holes" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Ten moles in a row are worth 5 extra points.",
      "Rest your mouse or finger near the middle.",
      "A rabbit goes away by itself, so just wait.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "toy-pairs",
    name: "Toy Pairs",
    genre: "Memory",
    tagline: "Open 3D gift boxes and find the matching toys from memory.",
    description:
      "All the boxes open for a moment, then close. Remember where the toys are and open two at a time to find the pairs. Levels grow from 6 boxes to 24, and you only have a few misses.",
    cover: "/play/toy-pairs/cover.jpg",
    shareImage: "/play/toy-pairs/share.png",
    src: "/play/toy-pairs/index.html",
    controls: [
      { input: "Click or tap a box", action: "Open it" },
      { input: "Arrow keys", action: "Choose a box" },
      { input: "Space", action: "Open the box" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Pairs in a row are worth more and more points.",
      "Misses you don't use become points at the end of a level.",
      "Learn one row at a time while the boxes are open.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "slab-tower",
    name: "Slab Tower",
    genre: "Arcade",
    tagline: "Stop the sliding slabs and stack a 3D tower as high as you can.",
    description:
      "A slab slides over the tower. Stop it right on top, because whatever hangs over the edge is cut off and the next slab gets smaller. One button, and a colourful tower that grows with every hit.",
    cover: "/play/slab-tower/cover.jpg",
    shareImage: "/play/slab-tower/share.png",
    src: "/play/slab-tower/index.html",
    controls: [
      { input: "Tap or click", action: "Stop the slab" },
      { input: "Space", action: "Stop the slab" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Three perfect slabs in a row make the tower wider again.",
      "Watch the edge of the slab, not its middle.",
      "Slabs come from two sides, one after the other.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "windy-arrow",
    name: "Windy Arrow",
    genre: "Aiming",
    tagline: "3D archery where the wind and the distance both matter.",
    description:
      "Aim your bow, think about how far the arrow drops and how much the wind pushes it, and let go. Targets move further away, hang from balloons and start to slide. You have four misses.",
    cover: "/play/windy-arrow/cover.jpg",
    shareImage: "/play/windy-arrow/share.png",
    src: "/play/windy-arrow/index.html",
    controls: [
      { input: "Move the mouse and click", action: "Aim and shoot" },
      { input: "Arrow keys and Space", action: "Aim and shoot" },
      { input: "Touch: drag and let go", action: "Aim and shoot" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "Aim into the wind. The orange windsock shows its direction.",
      "After a miss, the text tells you what went wrong.",
      "A bullseye is worth 5 points and gives back a miss.",
    ],
    builtWith: ["Three.js", "WebGL", "Web Audio"],
    isNew: true,
  },
  {
    slug: "drift-balloon",
    name: "Drift Balloon",
    genre: "Flying",
    tagline: "Fly a 3D hot-air balloon where only the wind can steer.",
    description:
      "You can go up and down, nothing else. The wind blows left or right at different heights, so pick the right height to drift where you want. Collect stars to refill your gas and keep away from storm clouds.",
    cover: "/play/drift-balloon/cover.jpg",
    shareImage: "/play/drift-balloon/share.png",
    src: "/play/drift-balloon/index.html",
    controls: [
      { input: "Hold Space or the mouse button", action: "Rise" },
      { input: "Let go", action: "Sink" },
      { input: "Touch: hold the screen", action: "Rise" },
      { input: "M", action: "Sound on or off" },
    ],
    tips: [
      "White arrows show where the wind blows at each height.",
      "From low to high the wind goes left, right, left, right.",
      "If you miss a star, the next ones move towards your course.",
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
