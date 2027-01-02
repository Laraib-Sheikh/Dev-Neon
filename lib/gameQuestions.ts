// Questions and answers under each game, about that game only. When you add a game to lib/games.ts, add
// its questions here too. This file is separate so that it stays on the server and pages load fast.
export const gameQuestions: Record<string, { question: string; answer: string }[]> = {
  "burger-catch": [
    { question: "How do you play Burger Catch?", answer: "Look at the order, then move the plate left and right to catch only the food shown on it. When the order is full, the bun drops and the next customer comes." },
    { question: "What happens if I catch the wrong food?", answer: "You lose one of your three hearts. Food you let fall past costs nothing, so it is safer to wait." },
  ],
  "bunny-up": [
    { question: "How do you make the bunny jump?", answer: "You don't have to. The bunny bounces by itself each time it lands on a cloud, and you only steer left or right." },
    { question: "How do I climb higher in Bunny Up?", answer: "Land on a carrot for a super jump, and plan the next cloud while you are still rising. Be careful with cracked clouds, which hold for one jump only." },
  ],
  "splash-roller": [
    { question: "How do you finish a level in Splash Roller?", answer: "Paint every white tile. The ball only stops at a wall, so each swipe paints a whole line." },
    { question: "Can I get stuck in a level?", answer: "No. Every level can be finished from any position, and you can also start it again with the round arrow button." },
    { question: "Is there a time limit?", answer: "No. Think as long as you like. Your level is saved in the browser you play in." },
  ],
  "slice-party": [
    { question: "How do you score more in Slice Party?", answer: "Cut three or more fruits with one swipe. Wait until several are close together near the top of their flight." },
    { question: "What does the cactus do?", answer: "Slicing it costs one of your three hearts. Let it fall, because a cactus you leave alone costs nothing." },
  ],
  "candy-bricks": [
    { question: "What kind of game is Candy Bricks?", answer: "It is a brick breaker. You bounce a ball off a paddle to break a wall of candies, and each new wall is a bit faster." },
    { question: "What do the falling gifts do?", answer: "Catch one with the paddle and you get a wider paddle, more balls or an extra life." },
    { question: "Why does a toffee not break at once?", answer: "Toffees are harder than the other candies and need two hits." },
  ],
  "wiggle-worm": [
    { question: "Is Wiggle Worm like the classic snake game?", answer: "Yes. You steer a worm, every fruit makes it longer and a little faster, and the game ends when it hits the fence or itself." },
    { question: "How do I get the star?", answer: "A star appears for a few seconds after every fifth fruit. Reach it in time for five points." },
  ],
  "honey-slide": [
    { question: "How do you reach 2048 in Honey Slide?", answer: "Keep the biggest pot in one corner and build a row from big to small beside it. Then the pots can join one after another." },
    { question: "Can I undo a move?", answer: "Yes, up to three times in each game, with the curved arrow button." },
    { question: "Does the game stop at 2048?", answer: "No. You can keep sliding and try for an even bigger number." },
  ],
  "cake-candles": [
    { question: "How do you play Cake Candles?", answer: "Tap to throw a candle into the turning cake. It must land in a free spot, because the try ends if two candles touch." },
    { question: "Do I have to hurry?", answer: "No, there is no timer. Watch the cake turn once or twice before you throw." },
  ],
  "busy-bee": [
    { question: "How do I keep the bee in the air?", answer: "Use short, even taps. Each tap is one flap, and the bee sinks when you stop." },
    { question: "How do you get extra points in Busy Bee?", answer: "Pick up honey on the way for two points each, on top of the gaps you fly through." },
  ],
  "four-frogs": [
    { question: "Can I play Four Frogs with a friend?", answer: "Yes. Choose 2 players at the top and take turns on the same phone or computer." },
    { question: "How do you win at four in a row?", answer: "Get four of your frogs in a line across, up or diagonally. Building two lines of three at once is the surest way, because only one can be blocked." },
    { question: "Can I play against the computer?", answer: "Yes, on Easy, Medium or Hard." },
  ],
  "planet-parade": [
    { question: "How do you make a comet or a black hole?", answer: "Line up four planets for a comet and five in a line for a black hole. An L or T shape makes a nova, and a square makes a rocket ship." },
    { question: "How many levels does Planet Parade have?", answer: "The star map never ends, so there is always a next level." },
    { question: "Do I have to wait for new lives?", answer: "No. There are no lives, so you can try a level again at once." },
  ],
  "jam-jar": [
    { question: "How do you make a watermelon in Jam Jar?", answer: "Keep joining pairs. Two equal fruits become the next bigger one, from blueberry to cherry to lime and on up to the watermelon." },
    { question: "When is the game over?", answer: "When fruit stays above the rim of the jar. Shake the jar if the fruit gets stuck. You start with two shakes." },
  ],
  "baagh-boss": [
    { question: "What can you do in Baagh Boss?", answer: "You can walk, drive, ride a superbike, and fly a helicopter or a jet around a 3D island. You can also buy businesses, race and take selfies." },
    { question: "How do I earn money?", answer: "Drive VIPs, race the ring road and fly through the rings in the sky. Then buy businesses, which pay you while you play." },
    { question: "Is my progress saved?", answer: "Yes, in the browser you play in. Use the same browser to carry on later." },
  ],
  "sneaky-pages": [
    { question: "How many puzzles are in Sneaky Pages?", answer: "There are twenty, each on its own notebook page." },
    { question: "What can I do when I am stuck?", answer: "Press Hint, which every page has, or skip the page and come back later. Try dragging and rubbing things too, not only tapping them." },
  ],
  "afterworld": [
    { question: "How do you win Afterworld?", answer: "Grow your city until you can build the World Spire. Homes bring people, and more people unlock the bigger buildings on the way." },
    { question: "Does my city earn coins when I am away?", answer: "Yes. It keeps earning while the game is closed, so there are coins waiting when you come back." },
    { question: "What if the game runs slowly?", answer: "Open Menu and choose Fast. That makes the picture smoother." },
  ],
  "first-rain": [
    { question: "How do I make it rain on Mars?", answer: "Build climate towers and upgrade them. Clouds form first, then a lake and grass, and at last the rain." },
    { question: "Can I lose in First Rain?", answer: "No. Nothing can go wrong, so it is a calm building game you can play at your own speed." },
  ],
  "highline": [
    { question: "How do I build a railway line?", answer: "Tap a yellow station. The track, bridges and tunnels build themselves, and a train starts to run." },
    { question: "Can I ride the trains?", answer: "Yes. Tap a line and choose Ride this train to see the valley from the engine." },
    { question: "How many stations are there?", answer: "Ten. Join them all to connect the whole valley." },
  ],
  "saltwind": [
    { question: "How do I start trading?", answer: "Tap a yellow island. A ship begins to trade there by itself and brings you coins." },
    { question: "What should I spend coins on?", answer: "Open the next island when you can, because each new one earns more than the last. Between islands, upgrade your ships." },
  ],
  "arrow-unwind": [
    { question: "How do you play Arrow Unwind?", answer: "Tap an arrow to send it off the board in the direction it points. It can only leave if nothing is in its way." },
    { question: "Can I make my own arrow puzzle?", answer: "Yes. Choose Make a shape, then draw something or type a letter or an emoji. You can play it yourself or send it to a friend." },
  ],
  "bear-bakery": [
    { question: "How do you run the bakery?", answer: "Carry warm bread from the oven to the animals at the counter before they lose patience. They pay you coins." },
    { question: "What should I buy first?", answer: "The cupcake oven is a good early choice, because cupcakes and cakes pay much more than bread." },
    { question: "How long is one game?", answer: "One day in the shop. The bakery does not open again the next day, so every customer counts." },
  ],
  "dragon-nap": [
    { question: "What should I do when the dragon wakes up?", answer: "Stand completely still, or hide behind a rock. On a phone, lift your finger and you freeze." },
    { question: "Is it better to carry one gem or many?", answer: "Three or more at once pay extra, but each gem slows you down. Carry fewer when the dragon sleeps lightly." },
  ],
  "curve-kick": [
    { question: "How do I bend the ball?", answer: "Draw a curved line from the ball to the goal. The ball follows the same bend around the wall." },
    { question: "How many misses do I have?", answer: "Three, and then the match is over. Eight goals give you one miss back." },
  ],
  "cabbage-patrol": [
    { question: "Is Cabbage Patrol a tower defense game?", answer: "Yes, in a garden. Plants stand beside the path and stop slugs, ants and beetles before they reach your cabbages." },
    { question: "Where should I put my plants?", answer: "Inside the bends, where they reach the path twice. A frost fern near the start slows every pest that comes." },
    { question: "When does the snail king come?", answer: "In every fifth wave. Save some coins to grow your plants before then." },
  ],
  "fence-farm": [
    { question: "What are the rules of Fence Farm?", answer: "They are the rules of dots and boxes. Players take turns to build one fence, and whoever closes the fourth side of a field wins it and goes again." },
    { question: "Can two people play?", answer: "Yes. Tap Play a friend and share one screen, or play alone against the goat." },
  ],
  "bubble-bay": [
    { question: "How do you pop bubbles?", answer: "Shoot a bubble so that three or more of the same colour touch. Everything hanging below them falls too." },
    { question: "Can I change the bubble I am about to shoot?", answer: "Yes. Tap the small bubble beside it to swap the two." },
    { question: "Why does a new row come down?", answer: "That happens when you miss too often. Try to pop something with most of your shots." },
  ],
  "snack-reef": [
    { question: "Which fish can I eat?", answer: "The bright ones that are smaller than you. Stay away from the dark fish with teeth until you have a star." },
    { question: "What does the star do?", answer: "For a few seconds you can eat anything, even the biggest fish." },
  ],
  "pumpkin-haul": [
    { question: "How do I keep the pumpkins in the truck?", answer: "Drive gently, and slow down just before the top of each hill. Fast landings throw the load out." },
    { question: "Can I just drive slowly all the way?", answer: "Not quite. The market closes after a while, so you need a steady speed." },
  ],
  "ribbit-swing": [
    { question: "How do you swing in Ribbit Swing?", answer: "Hold to grab a lantern with your tongue, and let go to fly. The best moment is when you swing forward and up." },
    { question: "Can I hang on a lantern for as long as I want?", answer: "No. It only holds you for a moment, and it shakes before it drops you." },
  ],
  "quilt-day": [
    { question: "How do you clear patches from the quilt?", answer: "Fill a whole row or column. It is sewn away and leaves room for new patches." },
    { question: "When does the game end?", answer: "When none of your three patches fits. Keep space free for a big square one." },
  ],
  "hedgehog-hearts": [
    { question: "How do you solve a level?", answer: "Pull the golden pins in an order that opens a safe way between the two hedgehogs. Some pins are only there to trick you." },
    { question: "What does the water do?", answer: "It cools hot embers into stones, so the hedgehogs can pass safely." },
    { question: "How many levels are there?", answer: "There are 30 puzzles, and each one can be solved." },
  ],
  "thirsty-sprout": [
    { question: "How do you lead the water to the pot?", answer: "Draw one line from under the tap towards the pot. The water starts to run when you let go." },
    { question: "What do hot stones do?", answer: "They turn the water to steam, so lead your line around them." },
  ],
  "perch-pals": [
    { question: "How do you sort the birds?", answer: "Tap a branch, then tap where its birds should go. They can land on an empty branch or beside a bird of the same kind." },
    { question: "Can I undo a move in Perch Pals?", answer: "Yes, and it is free, so you can try an idea and take it back." },
  ],
  "duck-parade": [
    { question: "How do you score in Duck Parade?", answer: "Pick up ducklings on the grass and lead them across the road to a pond. Five together are worth 15 points, but five one by one only 5." },
    { question: "What happens when a car hits my line?", answer: "Every duckling behind that spot flies off. Lead a long line across only when there is a wide gap." },
  ],
  "marble-tilt": [
    { question: "How do I slow the marble down?", answer: "Tip the board the other way for a moment. Do it before a bend, because the holes are on the outside." },
    { question: "Is every maze different?", answer: "Yes. Every board is new and can always be solved, and later boards are larger with more holes." },
  ],
  "penguin-slide": [
    { question: "How does penguin curling work?", answer: "You slide four penguins over the ice and try to stop them on the target. Only the places at the end count, so a later penguin can still push an earlier one." },
    { question: "How are the points counted?", answer: "The middle is worth 5 points, white 3 and blue 1. Sliding over a fish gives one more." },
  ],
  "canyon-post": [
    { question: "When should I drop the parcel?", answer: "When the white circle on the water turns green. The middle of a dock is worth 5 points instead of 3." },
    { question: "How do I win back a life?", answer: "Deliver three parcels in a row. If you still have all three lives, you get 5 points instead." },
  ],
  "snow-rally": [
    { question: "How do I win a race in Snow Rally?", answer: "You start last, so use the cars in front. Drive close behind one to pick up speed, then pull out and pass." },
    { question: "Which place do I need for the next race?", answer: "The top three. First place is worth 10 points, second 6 and third 4." },
    { question: "Can I play Snow Rally on a phone?", answer: "Yes. Hold the left or right side of the screen to steer." },
  ],
  "fox-dash": [
    { question: "Does Fox Dash ever end?", answer: "The forest doesn't. You run until your three lives are gone, and the pace keeps rising." },
    { question: "How do I get past a low branch?", answer: "Duck with the down arrow, or swipe down on a phone. Logs on the ground need a jump." },
  ],
  "torch-maze": [
    { question: "How do I keep the torch burning?", answer: "Pick up the fire bowls in the maze. The bar at the top shows how much light is left." },
    { question: "How do I get away from a ghost?", answer: "Turn a corner. Ghosts only chase you while they can see you." },
  ],
  "double-drop": [
    { question: "How do you play Double Drop?", answer: "Choose one of five columns for each number block. Equal numbers that touch join into double the value." },
    { question: "Is a full column always lost?", answer: "No. It still takes a block that matches the one on top." },
  ],
  "cloud-steps": [
    { question: "How do I double jump?", answer: "Press Space, or the Jump button, a second time in the air. On long gaps, wait until the end of the first jump." },
    { question: "What are the flags for?", answer: "Every tenth island has one. It gives 5 points and a lost life back." },
  ],
  "spell-train": [
    { question: "How do you play Spell Train?", answer: "Switch tracks so the train drives over the next missing letter. Fill the gaps from left to right." },
    { question: "Is there a hint for the word?", answer: "Yes. The topic is shown under it." },
  ],
  "drum-road": [
    { question: "Which keys play the drums?", answer: "The left, down and right arrows, or A, S and D. On a phone, tap the drums." },
    { question: "How many notes can I miss?", answer: "The sixth missed note ends the song. Hit 20 in a row to win back a lost life, or 10 points." },
  ],
  "tumble-block": [
    { question: "How do you get the block into the hole?", answer: "It must stand upright on the hole. Lying across it is not enough, so plan from which side the last roll comes." },
    { question: "How do I know the best solution?", answer: "The number under your moves is the shortest way there is." },
  ],
  "mole-patch": [
    { question: "What is the golden mole worth?", answer: "Three points. Like the others it hides again fast, so hit it first." },
    { question: "What if I hit a rabbit?", answer: "It costs a life, and you have five. A rabbit goes away by itself, so just wait." },
  ],
  "toy-pairs": [
    { question: "How do you find the pairs?", answer: "All boxes open for a moment at the start. Remember where the toys are, then open two boxes at a time." },
    { question: "How big do the levels get?", answer: "They grow from 6 boxes to 24." },
  ],
  "slab-tower": [
    { question: "Why does my tower get thinner?", answer: "Whatever hangs over the edge is cut off, so the next slab is smaller." },
    { question: "Can the tower get wider again?", answer: "Yes. Three perfect slabs in a row make it wider." },
  ],
  "windy-arrow": [
    { question: "How do I aim in the wind?", answer: "Aim a little into it. The orange windsock shows which way the wind blows." },
    { question: "How many times can I miss?", answer: "You have four misses. A bullseye gives one back and is worth 5 points." },
  ],
  "drift-balloon": [
    { question: "How do I steer the balloon left or right?", answer: "By changing height. The wind blows a different way at each height, and white arrows show you where." },
    { question: "What happens if I run out of gas?", answer: "The flight is over. Collect stars often, because each one gives some gas back, and rising uses gas faster than sinking." },
  ],
  "lantern-isle": [
    { question: "What is the goal of Lantern Isle?", answer: "To light the old lighthouse. You gather wood, stone and crystals, then build a workshop and bridges to reach what you need." },
    { question: "Can I save and continue later?", answer: "Yes. The game is saved in the browser you play in." },
    { question: "What is there to find?", answer: "Ten shells are hidden along the beaches of the islands." },
  ],
  "bank-shot": [
    { question: "Can every level be cleared with one shot?", answer: "Yes. It earns 3 points, while two shots earn 2 and three shots earn 1." },
    { question: "Do I have to hit all targets again after a miss?", answer: "No. Targets you hit stay hit, so use the next shot for the rest." },
  ],
  "beat-circle": [
    { question: "How do you play Beat Circle?", answer: "Listen to a ring of notes once. Then tap each note as the turning line reaches it, and the finished ring keeps playing." },
    { question: "Why did I lose a life?", answer: "A wrong tap costs one too, not only a missed note. Tap only when the line is on a note." },
  ],
  "sum-path": [
    { question: "Can I go diagonally in Sum Path?", answer: "Yes. Drag across any neighbouring numbers, diagonals included, until they add up to the target." },
    { question: "What if there is no answer?", answer: "There always is one. The target can be made from the numbers you see." },
  ],
  "apex-loop": [
    { question: "How do I get more time?", answer: "Drive through the gates. Each one adds seconds, but later gates add fewer." },
    { question: "Do I have to press the gas?", answer: "No. The car speeds up by itself and you only steer." },
  ],
  "word-unlock": [
    { question: "How do you play Word Unlock?", answer: "Put the scrambled letters in order to make a word that fits the topic. Each word you solve gives you more time." },
    { question: "How long are the words?", answer: "They start at four letters and grow to eight." },
    { question: "Can I skip a word?", answer: "Yes. It costs 5 seconds." },
  ],
  "trace-back": [
    { question: "How do you play Trace Back?", answer: "Watch the signal move over the grid, then choose the same tiles in the same order." },
    { question: "Does it get harder?", answer: "Yes. Paths get longer and faster, and the grid grows from 4 by 4 to 6 by 6." },
  ],
  "exit-node": [
    { question: "How do I turn the robot around?", answer: "Let it walk into a wall. It turns by itself, and you only decide when it jumps." },
    { question: "How do I open the exit?", answer: "Collect all the green bits in the level. There are 12 levels." },
  ],
  "pulse-relay": [
    { question: "How do you play Pulse Relay?", answer: "Your signal circles a node. Tap to launch it towards the next one before the node loses power." },
    { question: "Can I skip a node?", answer: "Yes. Fly past it, land on a later one and you score for both." },
  ],
  "circuit-weave": [
    { question: "How do you solve a circuit?", answer: "Turn the tiles until every one is joined to the orange source. Start at the edges, where a wire can only point inwards." },
    { question: "Is there a timer in Circuit Weave?", answer: "No. Each circuit can be solved, and you can take as long as you need." },
  ],
  "core-guard": [
    { question: "What should I block and what should I let in?", answer: "Block the orange threats and let the green data through. Data is worth 2 points and a blocked threat 1." },
    { question: "How many hits can the core take?", answer: "The third hit ends the game." },
  ],
  "split-signal": [
    { question: "How do you control two sparks with one button?", answer: "Hold to spread them apart and let go to bring them together. They always mirror each other." },
    { question: "Are the white diamonds worth it?", answer: "They give 2 points, and a row gives 1. Leave one if it puts you in the wrong place for the next block." },
  ],
};
