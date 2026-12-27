// Makes the private settings for the admin page. Run: node scripts/admin-password.mjs
// A password you type is not shown, saved or sent anywhere. If you press Enter instead,
// a strong one is made and shown once, only in this window.
import { spawnSync } from "node:child_process";
import { randomBytes, randomInt, scryptSync } from "node:crypto";
import { createInterface } from "node:readline";

if (!process.stdin.isTTY) {
  console.error("Please run this in a normal terminal window.");
  process.exit(1);
}

let hidden = false;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (text) => !hidden && write(text);
rl.on("SIGINT", () => process.exit(1));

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
    password = make();
    console.log(`\nYOUR PASSWORD:  ${password}\n\nWrite it down now. It is not shown again after you close this window.`);
    await ask("Press Enter when you have saved it. ");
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

console.log(`
Add these three in Vercel (Settings, Environment Variables, Production), then redeploy.
For local use, put the same lines in .env.local. Do not share them.

${settings.map(([name, value]) => `${name}=${value}`).join("\n")}
`);

// On Windows, hand over one value at a time, ready to paste.
if (process.platform === "win32") {
  for (const [i, [name, value]] of settings.entries()) {
    if (spawnSync("clip", { input: value }).status !== 0) break;
    console.log(`${i + 1} of 3. Copied. In Vercel, type the name ${name} and paste (Ctrl+V) into the value box.`);
    await ask(i < 2 ? "   Press Enter for the next one. " : "   Press Enter to finish. ");
  }
  console.log("Done. Now redeploy the site in Vercel.");
}
rl.close();
