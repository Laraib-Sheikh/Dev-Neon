// Makes the private settings for the admin page. Run: node scripts/admin-password.mjs
// The password is only typed here. It is not shown, saved or sent anywhere.
import { randomBytes, scryptSync } from "node:crypto";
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

let password;
for (;;) {
  password = await ask("Password (hidden while you type): ", true);
  if (password.length < 12) console.log("Too short. Use at least 12 characters. Four or five random words work well.");
  else if (password.length > 200) console.log("Too long. Use at most 200 characters.");
  else if (/neon/i.test(password)) console.log("Too easy to guess. Do not use the name of the site.");
  else if ((await ask("Type it again: ", true)) !== password) console.log("They are not the same. Try again.");
  else break;
}
rl.close();

const [N, r, p] = [2 ** 16, 8, 1];
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 32, { N, r, p, maxmem: 256 * 1024 * 1024 });

console.log(`
Put these three lines in .env.local, and add the same three in Vercel
(Settings, Environment Variables, Production). Do not share them.

ADMIN_EMAIL=${email}
ADMIN_PASSWORD_HASH=scrypt:${N}:${r}:${p}:${salt.toString("base64url")}:${hash.toString("base64url")}
ADMIN_SESSION_SECRET=${randomBytes(32).toString("base64url")}
`);
