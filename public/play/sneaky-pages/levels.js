// Sneaky Pages: the puzzles. Each page has a question (ask), a hint, a line for when it is
// solved (done) and a build function that draws it. The drawing area is 360 by 470 units.
// To add a page, add an entry to the list. Its place in the list is its page number.
(() => {
  "use strict";
  const INK = "#2b2b38";
  const text = (x, y, size, t, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${t}</text>`;
  const eyes = (x, y, gap, r = 4) => `<g class="plain" fill="${INK}"><circle cx="${x - gap}" cy="${y}" r="${r}"/><circle cx="${x + gap}" cy="${y}" r="${r}"/></g>`;
  const cloud = (fill = "#fff") => `<path fill="${fill}" d="M-45 20a20 20 0 0 1-2-39a26 26 0 0 1 47-12a22 22 0 0 1 40 14a19 19 0 0 1 2 37z"/>`;
  const frame = (fill) => `<rect x="14" y="82" width="332" height="374" rx="18" fill="${fill}"/>`;
  const decoy = (k, line) => ({ drag: true, drop: (it) => { k.wrong(line); it.back(); } });

  const duck = (fill = "#ffd84d") => `<path fill="${fill}" d="M-28 4q12 8 26 0q-10-26 10-28q20 0 16 22q8 22-16 26h-14q-20 0-22-20z"/><path fill="#ff9d3b" d="M23-12l14 5-14 5z"/><circle class="plain" cx="12" cy="-12" r="3" fill="${INK}"/>`;

  window.SNEAKY_LEVELS = [
    {
      ask: ["Light up all of the numbers."],
      hint: "Each button tells you how many times to tap it.",
      done: "One tap for 1, two for 2, and so on.",
      build(k) {
        const lit = [];
        for (let n = 1; n <= 6; n++) {
          let taps = 0;
          const x = 70 + ((n - 1) % 3) * 110, y = n < 4 ? 185 : 315;
          const b = k.item(x, y, `<ellipse cy="13" rx="43" ry="39" fill="#8d93a5"/><g class="top"><circle r="41" fill="#fff"/>${text(0, 0, 38, n)}</g>`, {
            label: `Button ${n}`,
            tap() {
              taps = taps >= n ? 0 : taps + 1;
              lit[n] = taps === n;
              b.g.querySelector("circle").setAttribute("fill", lit[n] ? "#ffd84d" : "#fff");
              k.tone(lit[n] ? 440 + n * 60 : 240, 0.12);
              const top = b.g.querySelector(".top");
              top.style.transform = "translateY(8px)";
              k.later(() => { top.style.transform = ""; }, 90);
              if (lit.filter(Boolean).length === 6) k.win();
            },
          });
        }
      },
    },
    {
      ask: ["Cheer up this face."],
      hint: "A sad mouth is only a smile the wrong way up. Pull it down.",
      done: "That is much better.",
      build(k) {
        k.group(`<circle cx="180" cy="230" r="115" fill="#ffe27a"/>${eyes(180, 195, 42, 9)}`);
        let c = -55;
        const shape = () => { const d = `M125 ${285 - c / 3}Q180 ${285 + c} 235 ${285 - c / 3}`; mouth.g.querySelectorAll("path").forEach((p) => p.setAttribute("d", d)); };
        let start = c;
        const mouth = k.item(0, 0, '<path stroke="transparent" stroke-width="50"/><path stroke-width="7"/>', {
          label: "Mouth",
          down() { start = c; },
          tap() { k.wrong("Hmph."); },
          pull(x, y, dx, dy) { c = k.clamp(start + dy * 1.5, -60, 60); shape(); },
          nudge(dx, dy) { c = k.clamp(c + dy * 15, -60, 60); shape(); },
          drop() { if (c > 28) { c = 55; shape(); k.win(); } },
        });
        shape();
        k.item(70, 405, '<path stroke="#2f8f4e" d="M0 0v38M0 24q14-12 18 0q-10 8-18 0"/><g fill="#ff8fb3"><circle cy="-14" r="9"/><circle cx="13" cy="-4" r="9"/><circle cx="8" cy="10" r="9"/><circle cx="-8" cy="10" r="9"/><circle cx="-13" cy="-4" r="9"/></g><circle r="7" fill="#ffd84d"/>', { label: "Flower", ...decoy(k, "Pretty, but still sad.") });
        k.item(285, 405, '<path fill="#fff" d="M-22-16h44l-9 46h-26z"/><path fill="#ff9d9d" d="M-24-16q-2-24 24-24t24 24z"/>', { label: "Ice cream", ...decoy(k, "Yum, but still sad.") });
      },
    },
    {
      ask: ["How many ducks are there?"],
      hint: "Ducks like to hide. Try moving the reeds.",
      done: "Four in the open and two behind the reeds.",
      build(k) {
        k.group('<rect x="14" y="82" width="332" height="268" rx="18" fill="#bfe6fa"/><path fill="#7cc4e8" d="M14 170q40-14 83 0t83 0t83 0t83 0v162a18 18 0 0 1-18 18h-296a18 18 0 0 1-18-18z"/>', undefined, "still");
        for (const [x, y] of [[90, 205], [195, 200], [75, 305], [205, 310], [285, 232], [140, 258]]) k.group(duck(), undefined, "still").setAttribute("transform", `translate(${x} ${y})`);
        const reeds = '<path fill="#58b368" d="M-44 34q-12-40-4-62q12 14 14 30q-2-34 12-56q12 20 12 48q2-34 18-50q8 24 4 52q8-20 24-28q8 30-8 66z"/><path stroke="#8a5a2b" stroke-width="9" d="M-22-36v-14M12-34v-14"/>';
        k.item(285, 226, reeds, { label: "Reeds", drag: true });
        k.item(140, 254, reeds, { label: "Reeds", drag: true });
        let n = 1;
        const value = k.group(`<rect x="102" y="372" width="60" height="56" rx="12" fill="#fff"/>${text(132, 400, 32, n)}`, undefined, "still").querySelector("text");
        const step = (d) => () => { n = k.clamp(n + d, 0, 20); value.textContent = n; k.tone(380 + n * 25, 0.07); };
        const button = (x, w, fill, t, label, tap) => k.item(x, 400, `<rect x="${-w / 2}" y="-28" width="${w}" height="56" rx="14" fill="${fill}"/>${text(0, 0, w > 60 ? 22 : 32, t)}`, { label, tap });
        button(62, 54, "#fff", "−", "One less", step(-1));
        button(202, 54, "#fff", "+", "One more", step(1));
        button(291, 100, "#ffd84d", "Check", "Check", (it) => (n === 6 ? k.win() : k.wrong(n === 4 ? "Are you sure you see them all?" : "Not quite.", it)));
      },
    },
    {
      ask: ["Wake up the owl."],
      hint: "Owls get up when it is dark. What makes it light?",
      done: "Good evening, owl.",
      build(k) {
        const sky = k.group(frame("#bfe6fa"), undefined, "still").firstChild;
        const stars = k.group('<g class="plain" fill="#fff"><circle cx="60" cy="120" r="3"/><circle cx="120" cy="105" r="2"/><circle cx="190" cy="140" r="3"/><circle cx="250" cy="105" r="2"/><circle cx="315" cy="190" r="3"/><circle cx="290" cy="140" r="2"/></g>', undefined, "still");
        stars.style.opacity = 0;
        const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
        const rays = Array.from({ length: 8 }, (_, i) => `<path d="M0-38v-12" transform="rotate(${i * 45})"/>`).join("");
        k.item(275, 150, `<circle r="50" fill="transparent" stroke="none"/><g stroke="#f0a020">${rays}<circle r="30" fill="#ffd84d"/></g>`, {
          label: "Sun", drag: true,
          tap() { k.say("The sun is wide awake."); },
          move(it) {
            const t = k.clamp((it.y - 150) / 220, 0, 1);
            sky.setAttribute("fill", `rgb(${mix([191, 230, 250], [38, 46, 92], t)})`);
            stars.style.opacity = t;
          },
          drop(it) {
            if (it.y < 365) return;
            it.set(it.x, 455); it.move(it);
            owl.g.querySelector(".shut").remove();
            owl.g.querySelector(".open").style.display = "";
            k.win(1200);
          },
        });
        k.group('<path fill="#8ecf7e" d="M14 372q80-40 170-14t162-18v98a18 18 0 0 1-18 18h-296a18 18 0 0 1-18-18z"/><path fill="#a9743f" d="M62 400l8-150h26l6 150z"/><path fill="#a9743f" d="M88 288l110-12v14l-110 16z"/><circle cx="78" cy="215" r="48" fill="#58b368"/>', undefined, "still");
        const owl = k.item(155, 240, '<path fill="#b98a5e" d="M-32 40q-10-60 2-80l14 10h32l14-10q12 20 2 80z"/><path fill="#f1dcc0" d="M-16 40q-6-34 16-34t16 34z"/><circle cx="-13" cy="-12" r="13" fill="#fff"/><circle cx="13" cy="-12" r="13" fill="#fff"/><path fill="#ff9d3b" d="M-5-4h10l-5 9z"/><g class="shut"><path d="M-21-11q8 7 16 0M5-11q8 7 16 0"/></g><g class="open plain" style="display:none" fill="#2b2b38"><circle cx="-13" cy="-12" r="7"/><circle cx="13" cy="-12" r="7"/></g>', { label: "Sleeping owl", tap: (it) => k.wrong("Zzz... too bright...", it) });
        k.item(280, 405, '<path fill="#ff8b7a" d="M-22 14q6-6 6-20a16 16 0 0 1 32 0q0 14 6 20z"/><path d="M-5 20a5 5 0 0 0 10 0"/>', { label: "Bell", drag: true, tap(it) { k.tone(880, 0.6); k.wrong("Ding! The owl sleeps on.", it); }, drop: (it) => it.back() });
      },
    },
    {
      ask: ["Give the mouse some cheese ."],
      loose: "cheese",
      hint: "There is cheese on this page. Have you read it?",
      done: "You had the cheese all along.",
      build(k, found) {
        const mouse = k.item(180, 320, '<path stroke="#d98aa0" stroke-width="5" d="M52 44q50 10 40-32"/><path fill="#b9bfcc" d="M-58 54q0-92 58-92t58 92z"/><circle cx="-42" cy="-38" r="25" fill="#b9bfcc"/><circle cx="42" cy="-38" r="25" fill="#b9bfcc"/><g class="plain" fill="#f7b3c4"><circle cx="-42" cy="-38" r="14"/><circle cx="42" cy="-38" r="14"/></g><circle cy="12" r="6" fill="#f07a94"/><path d="M-12 24q12 10 24 0M-30 10l-24-5M-30 18l-24 5M30 10l24-5M30 18l24 5"/>' + eyes(0, -8, 20, 5), { label: "Hungry mouse", tap: (it) => k.wrong("Squeak! Cheese, please.", it) });
        const { x, y, w } = found.word;
        const word = k.item(x, y, `<rect class="plain" x="-40" y="-20" width="80" height="40" fill="transparent"/>${text(0, 0, 21, w)}`, {
          label: "The word cheese", drag: true,
          drop(it) {
            if (!it.near(mouse.x, mouse.y, 85)) return void it.back();
            it.g.innerHTML = '<path fill="#ffd84d" d="M-32 16v-18l58-22q8 8 8 22v18z"/><path d="M-32-2h66"/><g fill="#f0b429"><circle cx="-12" cy="7" r="4"/><circle cx="16" cy="8" r="5"/></g>';
            it.glide(180, 352);
            k.win();
          },
        });
        word.g.style.zIndex = 1;
        k.item(75, 170, '<path fill="#f0605a" d="M0-14q-26-14-28 10t20 30q8-3 16 0q22-6 20-30t-28-10z"/><path d="M0-14q0-12 8-16"/>', { label: "Apple", ...decoy(k, "The mouse wants cheese.") });
        k.item(285, 170, '<path fill="#ffe27a" d="M-30-14q4 40 46 34q12-4 12-12q-32 4-46-26z"/>', { label: "Banana", ...decoy(k, "The mouse wants cheese.") });
        word.front();
      },
    },
    {
      ask: ["Tap the smallest circle"],
      hint: "Read the question again, right to the very end.",
      done: "The full stop was the smallest circle.",
      build(k, found) {
        for (const [x, y, r, fill] of [[105, 180, 62, "#ff9d9d"], [255, 170, 46, "#9fd3f5"], [235, 300, 72, "#bdeccb"], [95, 320, 34, "#ffd84d"], [140, 400, 20, "#cdb8f5"], [60, 410, 11, "#ff9d3b"]]) {
          k.item(x, y, `<circle r="${Math.max(r, 20)}" fill="transparent" stroke="none"/><circle r="${r}" fill="${fill}"/>`, { label: `Circle, size ${r}`, tap: (it) => k.wrong(r < 12 ? "Small, but there is a smaller one." : "There is a smaller one.", it) });
        }
        k.item(found.end.x, found.end.y, `<g class="plain"><circle r="20" fill="transparent"/><circle class="dot" r="2.4" fill="${INK}"/></g>`, { label: "Full stop", tap(it) { it.g.querySelector(".dot").setAttribute("r", 9); k.win(); } });
      },
    },
    {
      ask: ["Make the biggest number."],
      hint: "You can swap the cards. You can also turn one upside down.",
      done: "A 6 on its head is a 9, so 981 wins.",
      build(k) {
        const slots = [75, 180, 285];
        const cards = ["1", "6", "8"].map((n, i) => k.item(slots[i], 240, `<rect x="-44" y="-62" width="88" height="124" rx="14" fill="${["#bfe6fa", "#ffe27a", "#ffc2cf"][i]}"/>${text(0, 2, 72, n)}`, {
          label: `Card ${n}`, drag: true, n,
          down(it) { it.front(); },
          tap(it) { it.glide(it.x, it.y, it.rot + 180); k.tone(420, 0.08); look(); },
          drop() { look(); },
        }));
        function look() {
          cards.sort((a, b) => a.x - b.x).forEach((c, i) => c.glide(slots[i], 240));
          const number = cards.map((c) => (c.n === "6" && c.rot % 360 ? "9" : c.n)).join("");
          if (number === "981") k.win(1100);
          else if (number === "861") k.say("Big! But it can be even bigger.");
        }
        k.group(text(180, 350, 17, "Drag the cards to swap them."), undefined, "still");
      },
    },
    {
      ask: ["Open the door."],
      hint: "It does not push and it does not pull. What else can a door do?",
      done: "It was a sliding door.",
      build(k) {
        k.group('<rect x="60" y="120" width="130" height="250" fill="#ffe27a"/><path fill="#8ecf7e" d="M60 310q60-40 130-10v70h-130z"/><circle cx="125" cy="180" r="20" fill="#fff"/><path d="M14 370h332"/>', undefined, "still");
        k.item(125, 245, '<rect x="-65" y="-125" width="130" height="250" fill="#c98b55"/><rect x="-45" y="-104" width="90" height="85" rx="6" fill="#b57743"/><rect x="-45" y="12" width="90" height="92" rx="6" fill="#b57743"/><circle cx="50" cy="-4" r="8" fill="#ffd84d"/>', {
          label: "Door",
          tap: (it) => k.wrong("Knock, knock. It stays shut.", it),
          pull(x, y, dx) { this.set(k.clamp(125 + dx, 125, 265), 245); },
          nudge(dx) { this.set(k.clamp(this.x + dx * 20, 125, 265), 245); },
          drop(it) { if (it.x > 185) { it.glide(265, 245); k.win(); } else it.back(); },
        });
        k.group('<path stroke-width="8" d="M48 118h296M56 118v252"/>', undefined, "still");
        k.item(100, 420, '<g fill="#ffd84d"><circle cx="-22" r="15"/><path d="M-8-4h44v18h-9v-9h-8v9h-9v-9h-18z"/></g><circle cx="-22" r="5" fill="#fff"/>', { label: "Key", ...decoy(k, "This door has no keyhole.") });
        k.item(230, 420, '<path stroke="#8a5a2b" stroke-width="9" d="M-30 16l46-26"/><path fill="#8d93a5" d="M6-22l20-10 14 26-20 10z"/>', { label: "Hammer", ...decoy(k, "Please do not break the door.") });
      },
    },
    {
      ask: ["Do not press the button."],
      hint: "Do exactly what it says, and wait.",
      done: "That took real willpower.",
      build(k) {
        let wait = [];
        const start = () => {
          wait.forEach(clearTimeout);
          wait = [k.later(() => k.say("It is a very nice button..."), 2800), k.later(() => k.say("Nobody would know..."), 5400), k.later(() => k.win(), 8200)];
        };
        k.item(180, 260, '<ellipse cy="52" rx="122" ry="56" fill="#8d93a5"/><ellipse cy="34" rx="122" ry="56" fill="#c9cedb"/><path fill="#c43a3a" d="M-84-8v34q0 38 84 38t84-38v-34z"/><ellipse cy="-8" rx="84" ry="38" fill="#f0605a"/><path class="plain" fill="#ff9d9d" d="M-54-16q14-16 44-18q-24 8-34 22z"/>', { label: "Big red button", down: (it) => { k.wrong("You pressed it! Start again.", it); start(); } });
        start();
      },
    },
    {
      ask: ["Blow out all the candles."],
      hint: "These candles light themselves again. Water would stop that. Look up.",
      done: "Rain beats trick candles. Sorry about the cake.",
      build(k) {
        k.group(frame("#d9d3f7"), undefined, "still");
        k.group('<ellipse cx="180" cy="410" rx="145" ry="26" fill="#fff"/><rect x="60" y="300" width="240" height="108" rx="14" fill="#c98b55"/><path fill="#ffc2cf" d="M60 330v-20q0-14 14-14h212q14 0 14 14v20q-15 24-30 0q-15 24-30 0q-15 24-30 0q-15 24-30 0q-15 24-30 0q-15 24-30 0q-15 24-30 0q-15 24-30 0z"/>', undefined, "still");
        const candles = [92, 136, 180, 224, 268].map((x, i) => k.item(x, 262, `<rect class="plain" x="-20" y="-45" width="40" height="80" fill="transparent"/><rect x="-7" y="-10" width="14" height="44" fill="${i % 2 ? "#9fd3f5" : "#bdeccb"}"/><path class="fire" fill="#ffb02e" d="M0-14q-12-10 0-28q12 18 0 28z"/>`, {
          label: "Candle",
          tap(it) {
            if (it.wet) return;
            it.g.querySelector(".fire").style.display = "none";
            k.tone(200, 0.15, "sine");
            k.later(() => { if (!it.wet) { it.g.querySelector(".fire").style.display = ""; k.say("It lit itself again!"); } }, 1100);
          },
        }));
        k.item(285, 130, `<g class="rain" stroke="#4a90d9" style="display:none"><path d="M-30 30l-5 16M-10 30l-5 16M10 30l-5 16M30 30l-5 16M-22 54l-5 16M-2 54l-5 16M18 54l-5 16"/></g>${cloud("#b9c3d6")}`, {
          label: "Cloud", drag: true,
          tap: () => k.say("A heavy cloud. It looks full."),
          move(it) {
            it.g.querySelector(".rain").style.display = "";
            for (const c of candles) if (!c.wet && Math.abs(c.x - it.x) < 40 && it.y < 260) {
              c.wet = true;
              c.g.querySelector(".fire").style.display = "none";
              k.tone(300, 0.1, "sine");
            }
            if (candles.every((c) => c.wet)) k.win();
          },
          drop(it) { it.g.querySelector(".rain").style.display = "none"; },
        });
      },
    },
    {
      ask: ["Make this sum right."],
      hint: "19 is too much. Could one of its digits be useful somewhere else?",
      done: "The 1 made a plus: 5 + 4 = 9.",
      build(k) {
        const back = (it) => { k.wrong("That does not help."); it.back(); };
        const digit = (x, t) => k.item(x, 240, `<rect class="plain" x="-24" y="-40" width="48" height="80" fill="transparent"/>${text(0, 0, 64, t)}`, { label: t, drag: true, drop: back });
        digit(50, "5");
        k.group('<path stroke-width="8" d="M94 240h40M216 230h34M216 250h34"/>', undefined, "still");
        digit(177, "4");
        digit(322, "9");
        k.item(283, 240, '<rect class="plain" x="-18" y="-40" width="36" height="80" fill="transparent"/><path stroke-width="8" d="M0-22v44"/>', { label: "1", drag: true, drop(it) { if (!it.near(114, 240, 36)) return back(it); it.glide(114, 240); k.win(); } });
      },
    },
    {
      ask: ["The rabbit is hungry."],
      hint: "The best food for a rabbit grows under the ground.",
      done: "Crunch, crunch, crunch.",
      build(k) {
        k.group('<rect x="14" y="82" width="332" height="374" rx="18" fill="#bfe6fa"/>', undefined, "still");
        const leaves = '<path fill="#58b368" d="M0 0q-26-14-24-38q18 8 22 24q-6-26 2-42q10 18 4 42q6-16 22-22q2 24-26 36z"/>';
        const things = [
          ["Boot", '<path fill="#8a5a2b" d="M-14 0h28v40q26 4 26 22h-54z"/>', "That is an old boot."],
          ["Carrot", '<path fill="#ff9d3b" d="M-18 4q18-10 36 0q0 36-18 66q-18-30-18-66z"/><path d="M-14 20h12M4 34h10"/>', ""],
          ["Rock", '<path fill="#a9aebd" d="M-24 10l14-10h20l16 16-6 30h-36l-12-14z"/>', "Rabbits do not eat rocks."],
        ];
        things.forEach(([label, body, no], i) => k.item(60 + i * 78, 330, body + leaves + '<rect class="plain" x="-28" y="-56" width="56" height="60" fill="transparent"/>', {
          label: "Leaves", drag: true,
          tap: () => k.say("Something is growing here."),
          drop(it) {
            if (!it.near(290, 250, 85)) return;
            if (no) { k.wrong(no); return void it.back(); }
            it.glide(262, 262, -35);
            k.win();
          },
        }));
        k.group('<path fill="#a9743f" d="M14 326h332v112a18 18 0 0 1-18 18h-296a18 18 0 0 1-18-18z"/><path stroke="#58b368" stroke-width="9" d="M18 326h324"/>', undefined, "still");
        k.item(292, 262, '<g fill="#fff"><path d="M-22-40q-16-62 2-64q16 2 10 62zM22-40q16-62-2-64q-16 2-10 62z"/><path d="M-40 60q-10-60 40-60t40 60z"/><circle cy="-16" r="34"/></g><path fill="#f7b3c4" d="M-5-8h10l-5 6z"/><path d="M-10 4q10 8 20 0"/>' + eyes(0, -20, 13), { label: "Rabbit", tap: (it) => k.wrong("My tummy is rumbling.", it) }).g.classList.add("rabbit");
      },
    },
    {
      ask: ["Warm up the kitten."],
      hint: "Rub your hands together when you are cold. Now try rubbing the kitten.",
      done: "Purrrrr.",
      build(k) {
        const snow = Array.from({ length: 16 }, (_, i) => `<circle cx="${35 + (i * 83) % 295}" cy="${100 + (i * 57) % 330}" r="4"/>`).join("");
        k.group(`${frame("#cfe6f5")}<g class="plain" fill="#fff">${snow}</g>`, undefined, "still");
        let warm = 0;
        k.item(180, 270, '<path class="fur" fill="#9fc4ea" d="M-62 84q-10-70 24-88q-22-18-18-74l30 20h52l30-20q4 56-18 74q34 18 24 88z"/><path class="fur" fill="#9fc4ea" d="M60 78q44 4 36-46q-14-8-16 6q4 22-22 22"/><path fill="#f07a94" d="M-6-18h12l-6 8z"/><path class="mouth" d="M-14 0l7-6 7 6 7-6 7 6"/><path d="M-28-14l-28-6M-28-8l-28 4M28-14l28-6M28-8l28 4M-14 84v-22M14 84v-22"/>' + eyes(0, -34, 20, 6), {
          label: "Cold kitten",
          tap: (it) => k.wrong("Brrr!", it),
          rub(d) {
            warm = Math.min(1, warm + d / 1100);
            const c = [[159, 196, 234], [255, 176, 84]];
            this.g.querySelectorAll(".fur").forEach((f) => f.setAttribute("fill", `rgb(${c[0].map((v, i) => Math.round(v + (c[1][i] - v) * warm))})`));
            if (warm === 1) { this.g.querySelector(".mouth").setAttribute("d", "M-14-6q7 10 14 0q7 10 14 0"); k.win(); }
          },
        });
        k.item(75, 415, '<path fill="#f0605a" d="M-22-20h40v34q0 10-10 10h-20q-10 0-10-10z"/><path d="M18-10q18 0 14 14q-4 8-14 6M-10-30q-6-6 0-14M6-30q-6-6 0-14"/>', { label: "Cocoa", ...decoy(k, "Kittens do not drink cocoa.") });
      },
    },
    {
      ask: ["The bus comes at 6 o'clock.", "Catch the bus."],
      hint: "Why wait? You can move the time yourself.",
      done: "Right on time.",
      build(k) {
        const marks = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return text((180 + Math.sin(a) * 72).toFixed(1), (195 - Math.cos(a) * 72).toFixed(1), 17, i || 12); }).join("");
        k.group(`<circle cx="180" cy="195" r="94" fill="#fff" stroke-width="6"/>${marks}<path d="M180 195v-54" stroke-width="5"/><path d="M14 420h332"/>`, undefined, "still");
        const bus = k.item(-130, 370, '<path fill="#f0605a" d="M-85 38v-70q0-14 14-14h140q16 0 16 16v68z"/><g fill="#d5f0ff"><rect x="-72" y="-32" width="34" height="28" rx="4"/><rect x="-28" y="-32" width="34" height="28" rx="4"/><rect x="16" y="-32" width="24" height="62" rx="4"/><rect x="52" y="-32" width="32" height="28" rx="4"/></g><g fill="#555a6b"><circle cx="-48" cy="38" r="15"/><circle cx="52" cy="38" r="15"/></g>', { label: "Bus" });
        const hand = k.item(180, 195, '<path stroke="transparent" stroke-width="44" d="M0 0v-40"/><path stroke="#f0605a" stroke-width="9" d="M0 0v-36"/><circle r="6" fill="#2b2b38"/>', {
          label: "Hour hand",
          pull(x, y) { hand.set(180, 195, Math.atan2(x - 180, 195 - y) * 180 / Math.PI); },
          nudge(dx, dy) { hand.set(180, 195, hand.rot + (dx || dy) * 15); },
          tap: () => k.say("It is only 3 o'clock."),
          drop() {
            const rot = ((hand.rot % 360) + 360) % 360;
            if (Math.abs(rot - 180) > 14) return k.say(`It is about ${Math.round(rot / 30) || 12} o'clock now.`);
            hand.set(180, 195, 180);
            bus.glide(180, 366, 0, true);
            k.win(1900);
          },
        });
        hand.set(180, 195, 90);
        k.group('<path stroke-width="5" d="M320 420v-88"/><rect x="297" y="302" width="46" height="32" rx="6" fill="#ffd84d"/>' + text(320, 318, 15, "BUS"), undefined, "still");
      },
    },
    {
      ask: ["Score a goal without", "touching the ball."],
      hint: "If the ball cannot go to the goal, the goal can go to the ball.",
      done: "It counts. Ask any referee.",
      build(k) {
        k.group(`${frame("#8ecf7e")}<path stroke="#fff" d="M14 268h332"/><circle cx="180" cy="268" r="44" stroke="#fff"/>`, undefined, "still");
        const net = Array.from({ length: 6 }, (_, i) => `<path d="M${-45 + i * 18}-34v68"/>`).join("") + '<path d="M-60-14h120M-60 8h120"/>';
        const ball = [90, 390];
        k.item(250, 150, `<rect class="plain" x="-62" y="-40" width="124" height="80" fill="transparent"/><g stroke="#fff" stroke-width="2">${net}</g><path stroke="#fff" stroke-width="8" d="M-62 40v-78h124v78"/>`, {
          label: "Goal", drag: true,
          tap: () => k.say("An empty goal. Easy!"),
          drop(it) { if (it.near(...ball, 48)) { it.glide(ball[0], ball[1] - 12); k.win(); } },
        });
        k.item(...ball, '<circle r="22" fill="#fff"/><path fill="#2b2b38" d="M0-9l9 6-4 10h-10l-4-10z"/><path d="M0-9v-12M9-3l11-5M5 7l7 11M-5 7l-7 11M-9-3l-11-5"/>', { label: "Ball", down: (it) => k.wrong("No touching!", it) });
      },
    },
    {
      ask: ["Catch the fly."],
      hint: "You are too slow, but flies love jam. Open the jar.",
      done: "Stuck in the jam.",
      build(k) {
        let stuck = false;
        const jar = k.item(85, 385, '<rect x="-34" y="-34" width="68" height="76" rx="12" fill="#e2455c"/><rect x="-22" y="-14" width="44" height="34" rx="5" fill="#fff"/>' + text(0, 3, 16, "JAM") + '<rect class="lid" x="-38" y="-50" width="76" height="18" rx="6" fill="#ffd84d"/>', {
          label: "Jar of jam",
          tap(it) {
            if (stuck) return;
            stuck = true;
            it.g.querySelector(".lid").setAttribute("transform", "translate(78 84) rotate(12)");
            k.tone(520, 0.1);
            fly.glide(85, 342, 0);
            k.say("Mmm, jam!");
          },
        });
        const spots = [[70, 140], [290, 130], [180, 210], [300, 270], [60, 260], [210, 120], [250, 330]];
        let last = 2;
        const away = () => {
          let n; do n = Math.floor(Math.random() * spots.length); while (n === last);
          last = n;
          fly.glide(...spots[n], (n * 47) % 60 - 30);
        };
        k.item(280, 400, '<path stroke="#8a5a2b" stroke-width="7" d="M10 14l34 34"/><path fill="#d5f0ff" d="M-34-20a28 28 0 1 1 46 32a28 28 0 0 1-46-32z"/><path stroke-width="1.5" d="M-30-14l42 26M-14-32l30 22M-34 0l32 20M8-30l-32 46M18-10l-22 28"/>', { label: "Net", drag: true, move(it) { if (!stuck && it.near(fly.x, fly.y, 60)) away(); }, drop(it) { k.wrong("The fly is too quick."); it.back(); } });
        const fly = k.item(180, 210, '<circle r="30" fill="transparent" stroke="none"/><g fill="#d5f0ff" stroke-width="2"><ellipse cx="-13" cy="-9" rx="14" ry="7" transform="rotate(25 -13 -9)"/><ellipse cx="13" cy="-9" rx="14" ry="7" transform="rotate(-25 13 -9)"/></g><ellipse rx="8" ry="12" fill="#555a6b"/><g fill="#f0605a" stroke-width="1.5"><circle cx="-5" cy="-11" r="4"/><circle cx="5" cy="-11" r="4"/></g>', {
          label: "Fly",
          down() { if (!stuck) { away(); k.wrong("Too slow!"); } },
          tap() { if (stuck && fly.y === 342) k.win(); },
        });
        const buzz = () => { if (!stuck) { away(); k.later(buzz, 2400); } };
        k.later(buzz, 1600);
      },
    },
    {
      ask: ["It is too noisy.", "Help the baby sleep."],
      hint: "How do you turn the sound off in this game?",
      done: "Shh. Your own sound setting is back to how it was.",
      build(k) {
        k.group(frame("#d9d3f7"), undefined, "still");
        const notes = k.group('<path d="M250 150v-28l20-6v28M300 196v-28l20-6v28"/><g fill="#2b2b38"><ellipse cx="244" cy="151" rx="6" ry="5"/><ellipse cx="264" cy="145" rx="6" ry="5"/><ellipse cx="294" cy="197" rx="6" ry="5"/><ellipse cx="314" cy="191" rx="6" ry="5"/></g>', undefined, "still");
        const baby = k.item(140, 250, '<circle r="54" fill="#ffd9b8"/><path d="M-4-54q-4-18 10-14q8 8-4 10"/><g class="awake"><path d="M-30-14l16 6-16 6M30-14l-16 6 16 6"/><ellipse cy="22" rx="17" ry="15" fill="#c43a3a"/></g><g class="asleep" style="display:none"><path d="M-30-6q8 7 16 0M14-6q8 7 16 0M-7 20q7 6 14 0"/></g>', { label: "Crying baby", tap: (it) => { k.tone(620, 0.4, "sawtooth", 0.04); k.wrong("Waaah!", it); } });
        k.group('<path fill="#9fd3f5" d="M40 300q100-34 200 0v72h-200z"/><path stroke="#a9743f" stroke-width="9" d="M34 270v140M246 270v140M34 376h212"/>', undefined, "still");
        k.item(300, 280, '<rect x="-32" y="-22" width="64" height="48" rx="8" fill="#f0605a"/><circle cx="-10" cy="3" r="13" fill="#fff"/><path d="M12-6h12M12 4h12M-20-22l30-22"/>', { label: "Radio", ...decoy(k, "The radio has no off switch."), tap: (it) => k.wrong("The radio has no off switch.", it) });
        k.item(300, 400, '<circle r="16" cy="6" fill="#fff"/><ellipse rx="20" ry="8" cy="-4" fill="#9fd3f5"/><circle cy="-15" r="8" fill="#ffd84d"/>', { label: "Dummy", ...decoy(k, "Still much too noisy.") });
        let n = 0;
        const play = () => { k.tone([392, 330, 440, 262][n++ % 4], 0.18, "square", 0.03); notes.setAttribute("transform", `translate(0 ${n % 2 * 8})`); k.later(play, 420); };
        let asleep = false;
        k.later(function tick() { if (!asleep) { play(); } }, 300);
        return { quiet() {
          asleep = true;
          notes.style.display = "none";
          baby.g.querySelector(".awake").style.display = "none";
          baby.g.querySelector(".asleep").style.display = "";
          k.group(text(215, 215, 24, "z") + text(235, 190, 32, "z") + text(262, 158, 42, "Z"), undefined, "still");
          k.win(1200);
        } };
      },
    },
    {
      ask: ["Make the elephant fly."],
      hint: "An elephant needs three balloons. One of them is hiding.",
      done: "Up, up and away.",
      build(k) {
        k.group(`${frame("#bfe6fa")}<path fill="#8ecf7e" d="M14 410h332v28a18 18 0 0 1-18 18h-296a18 18 0 0 1-18-18z"/>`, undefined, "still");
        const E = [175, 355];
        const elephant = k.item(...E, '<g fill="#a9b4c9"><path d="M-62 58v-52q0-46 52-46h42q38 0 38 40v18q0 30 24 26q10-2 8-14l12-2q6 34-24 34q-36 0-38-36l-8 2v30h-26v-22h-38v22z"/><path d="M6-28q-36-4-34 26q4 28 34 20z" fill="#c3ccdd"/></g><path d="M-62 14q-14 4-16 18"/><circle class="plain" cx="44" cy="-12" r="4.5" fill="#2b2b38"/>', { label: "Elephant", tap: (it) => k.wrong("Too heavy to jump.", it) });
        const tied = [];
        const balloon = (x, y, fill) => k.item(x, y, `<path d="M0 30q-8 20 0 34t0 30"/><path fill="${fill}" d="M0 32q-28-22-28-42a28 28 0 0 1 56 0q0 20-28 42zl-6 8h12z"/>`, {
          label: "Balloon", drag: true,
          drop(it) {
            if (tied.includes(it) || !(it.near(...E, 95) || it.near(E[0], E[1] - 100, 75))) return;
            tied.push(it);
            it.drag = false;
            it.glide(E[0] - 10 + [0, -44, 44][tied.length - 1], E[1] - 128 + (tied.length > 1 ? 14 : 0));
            if (tied.length < 3) return void k.say(["One is not enough.", "Nearly! It needs one more."][tied.length - 1]);
            k.later(() => { for (const t of [elephant, ...tied]) t.glide(t.x, t.y - 90, 0, true); }, 600);
            k.win(2300);
          },
        });
        balloon(60, 170, "#f0605a");
        balloon(300, 215, "#ffd84d");
        balloon(212, 126, "#58b368").g.querySelector("path").style.display = "none";
        k.item(210, 122, `<g transform="scale(1.25)">${cloud()}</g>`, { label: "Cloud", drag: true });
      },
    },
    {
      ask: ["Which letter comes next?"],
      hint: "You turn over a new one every month.",
      done: "January, February, March, April, May... June!",
      build(k) {
        const box = (x, y, t, fill) => `<g transform="translate(${x} ${y})"><rect x="-23" y="-28" width="46" height="56" rx="10" fill="${fill}"/>${text(0, 1, 30, t)}</g>`;
        k.group([..."JFMAM?"].map((t, i) => box(42 + i * 55, 190, t, t === "?" ? "#ffd84d" : "#fff")).join(""), undefined, "still");
        [..."SJNA"].forEach((t, i) => k.item(60 + i * 80, 330, `<circle r="33" fill="${["#ffc2cf", "#9fd3f5", "#bdeccb", "#cdb8f5"][i]}"/>${text(0, 1, 32, t)}`, {
          label: `Letter ${t}`,
          tap(it) { if (t !== "J") return k.wrong("Not that one.", it); it.glide(317, 190); k.win(); },
        }));
      },
    },
    {
      ask: ["This is the last page.", "Find the end."],
      hint: "The end is already there, in the last three letters. Clear the others away.",
      done: "The end.",
      build(k) {
        const tiles = [..."FRIEND"].map((t, i) => k.item(42 + i * 55, 240, `<rect x="-24" y="-30" width="48" height="60" rx="10" fill="${["#ff9d9d", "#ffd84d", "#bdeccb", "#9fd3f5", "#cdb8f5", "#ffc2cf"][i]}"/>${text(0, 1, 34, t)}`, {
          label: `Letter ${t}`, drag: true,
          down(it) { it.front(); },
          tap: () => k.say("A loose letter."),
          drop() {
            const off = (it) => Math.abs(it.y - 240) > 45;
            if (tiles.slice(0, 3).every(off) && !tiles.slice(3).some(off)) k.win();
          },
        }));
      },
    },
  ];
})();
