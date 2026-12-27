// Makes the private settings for the admin page. Run: node scripts/admin-password.mjs
// A password you type is not shown, saved or sent anywhere. If you press Enter instead,
// a strong one is made and shown once, only in this window.
import { spawnSync } from "node:child_process";
import { randomBytes, randomInt, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

// The settings are kept in .env.local, which git ignores. Copy one again with:
//   node scripts/admin-password.mjs copy hash     (or: email, secret)
const FILE = ".env.local";
const NAMES = { email: "ADMIN_EMAIL", hash: "ADMIN_PASSWORD_HASH", secret: "ADMIN_SESSION_SECRET" };
const saved = () => (existsSync(FILE) ? readFileSync(FILE, "utf8").split(/\r?\n/) : []);
const copy = (text) => process.platform === "win32" && spawnSync("clip", { input: text }).status === 0;

if (process.argv[2] === "copy") {
  const name = NAMES[process.argv[3]];
  const value = name && saved().find((l) => l.startsWith(`${name}=`))?.slice(name.length + 1);
  if (!value) console.log("Not found. Run this first: node scripts/admin-password.mjs");
  else console.log(copy(value) ? `COPIED. Paste it (Ctrl+V) into the VALUE box of ${name} in Vercel.` : value);
  process.exit(value ? 0 : 1);
}

if (!process.stdin.isTTY) {
  console.error("Please run this in a normal terminal window.");
  process.exit(1);
}

let hidden = false;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (text) => !hidden && write(text);
// People press Ctrl+C to copy. Once a password is made, that copies it instead of stopping the script.
let made = "";
rl.on("SIGINT", () => {
  if (!made) process.exit(1);
  if (copy(made)) write("\nPassword copied. Paste it somewhere safe, then press Enter here. ");
});

const ask = (question, secret = false) =>
  new Promise((done) => {
    if (secret) process.stdout.write(question);
    rl.question(secret ? "" : question, (answer) => {
      if (secret) process.stdout.write("\n");
      hidden = false;
      done(answer);
    });
    hidden = secret;
  });

const email = (await ask("Admin email: ")).trim().toLowerCase();
if (!/^\S+@\S+\.\S+$/.test(email)) {
  console.error("That is not an email address. Nothing was made.");
  process.exit(1);
}

// 20 letters and numbers, without ones that look alike.
const letters = "abcdefghjkmnpqrstuvwxyz23456789";
const make = () => Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => letters[randomInt(letters.length)]).join("")).join("-");

console.log("\nPress Enter to get a ready-made password, or type your own (it stays hidden).");
let password;
for (;;) {
  password = await ask("Password: ", true);
  if (!password) {
    password = made = make();
    console.log(`\nYOUR PASSWORD:  ${password}\n\nWrite it down now. It is not shown again after you close this window.`);
    await ask("Press Enter when you have saved it. ");
    made = "";
    break;
  }
  if (password.length < 12) console.log("Too short. Use at least 12 characters. Four or five random words work well.");
  else if (password.length > 200) console.log("Too long. Use at most 200 characters.");
  else if (/neon/i.test(password)) console.log("Too easy to guess. Do not use the name of the site.");
  else if ((await ask("Type it again: ", true)) !== password) console.log("They are not the same. Try again.");
  else break;
}
const [N, r, p] = [2 ** 16, 8, 1];
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 32, { N, r, p, maxmem: 256 * 1024 * 1024 });

const settings = [
  ["ADMIN_EMAIL", email],
  ["ADMIN_PASSWORD_HASH", `scrypt:${N}:${r}:${p}:${salt.toString("base64url")}:${hash.toString("base64url")}`],
  ["ADMIN_SESSION_SECRET", randomBytes(32).toString("base64url")],
];

const lines = settings.map(([name, value]) => `${name}=${value}`);
const others = saved().filter((l) => l && !Object.values(NAMES).some((name) => l.startsWith(`${name}=`)));
writeFileSync(FILE, [...others, ...lines].join("\n") + "\n");

console.log(`
DONE. The three settings are saved in ${FILE} on this computer. Do not share that file.
Copy each one into Vercel (Settings, Environment Variables, Production):

  node scripts/admin-password.mjs copy email
  node scripts/admin-password.mjs copy hash
  node scripts/admin-password.mjs copy secret

Then redeploy. Do not run the setup again: a new run makes a new password.`);
rl.close();
