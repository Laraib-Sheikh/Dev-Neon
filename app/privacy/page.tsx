import type { Metadata } from "next";
import ActivityChoice from "@/components/ActivityChoice";
import { KEEP_DAYS } from "@/lib/activity";
import GamesLayout from "@/app/devsneongames/layout";

export const metadata: Metadata = {
  title: "Privacy Policy | Dev Neon Games",
  description: "What Dev Neon Games stores on your device, what we record when you visit, how Google ads use cookies, and how to change your choices.",
  alternates: { canonical: "/privacy" },
};

const link = "text-neon underline underline-offset-4 hover:text-paper";
const heading = "mt-9 mb-2 font-display text-xl font-semibold text-paper";

export const revalidate = 300;

export default function PrivacyPage() {
  return (
    <GamesLayout>
      <article className="max-w-[68ch] leading-relaxed text-paper/80">
        <h1 className="font-display text-3xl font-semibold text-paper">Privacy policy</h1>
        <p className="mt-2 text-sm text-paper/60">Last updated 29 December 2026</p>

        <p className="mt-6">
          Dev Neon runs this website and its games. You can play without an account, and we never ask for your
          name, email address or payment details to play. If you reach a high score, you can choose to add your name to our board.
        </p>

        <h2 className={heading}>What stays on your device</h2>
        <p>
          The games save your best scores, current level, sound setting, saved games, likes, recently played games and the name and country you use on the high score board in your
          browser&apos;s local storage. Only likes, play counts, activity statistics and scores you add to the high score board are sent to us, as described below. You can remove it at any time by
          clearing the site data in your browser.
        </p>
        <p className="mt-3">
          Jam Jar is different: it saves your best score and sound setting in our database, run by Upstash. A cookie with a random
          number lets us find them when you come back. The number does not tell us who you are and is not used for anything else.
          Both are deleted one year after your last save. Your IP address is used for a short time to stop spam and is not stored with them.
        </p>

        <h2 className={heading}>Advertising</h2>
        <p>
          We use Google AdSense to show ads in our games. Google and its partners may use cookies or similar
          technology, and your IP address, to show ads, limit how often you see them and measure results. Ads may
          be based on your earlier visits to this site or other sites.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-neon">
          <li>
            Read{" "}
            <a className={link} href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">
              how Google uses information from sites that use its services
            </a>
            .
          </li>
          <li>
            Turn off personalised ads in{" "}
            <a className={link} href="https://adssettings.google.com" target="_blank" rel="noopener">
              Google Ads Settings
            </a>
            .
          </li>
          <li>Where the law requires it, you are asked for consent before personalised ads are shown.</li>
        </ul>

        <h2 className={heading}>Visitor statistics</h2>
        <p>
          We use Vercel Web Analytics to count visits. It records the page viewed, the site you came from, and
          your approximate location, device type and browser. It does not use cookies, and we only see combined
          totals, not who you are.
        </p>

        <h2 className={heading}>Activity statistics</h2>
        <p>
          We also keep our own record of how the site is used, so we can see which games people enjoy and which
          links bring them here. Your browser makes a random number and keeps it in local storage. With that
          number we record:
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-neon">
          <li>the pages you open, the games you play, when, and how long you spend on each</li>
          <li>the website, app or link tag that brought you here</li>
          <li>your country, your type of device and your browser</li>
        </ul>
        <p className="mt-3">
          This lets us see the visits of one browser as a list, but not your name or who you are. We do not store
          your IP address with it. It is used for a short time to stop spam. The records are stored in a database run by
          Upstash, only the site owner can see them, we do not use them for ads or sell them, and they are deleted
          after about {KEEP_DAYS} days. You can turn this off for your browser here:
        </p>
        <ActivityChoice />

        <h2 className={heading}>Likes and play counts</h2>
        <p>
          We count how often each game is played. If you like or dislike a game, we store your vote with a random
          number made by your browser, so that it counts only once. The number does not contain your name or
          tell us who you are. The counts are stored in a database run by Upstash. Your IP address is used for a
          short time to stop spam and is not stored with your vote.
        </p>

        <h2 className={heading}>High score board</h2>
        <p>
          When you reach the top three of a game, we ask if you want to be on the board. This is your choice, and you can use a
          nickname. If you add your score, everybody can see your name, your score and your country if you chose one. Your
          email address is optional. It is never shown on the site, only the site owner can see it, and we use it only to contact you about your score.
        </p>
        <p className="mt-3">
          We store these with a random number made by your browser, in a database run by Upstash. The number is not the one used for likes
          or activity statistics. Your entry and email are deleted when better scores push you out of the top three. To
          have them removed sooner, email us at the address below. If you are a child, ask a parent before you
          add your details.
        </p>

        <h2 className={heading}>Feedback</h2>
        <p>
          If you send feedback about a game, we receive your message, your rating and the name of the game by
          email, delivered by Resend. Your IP address is used for a short time to stop spam and is not included
          in the email. Please do not write private details in your message.
        </p>

        <h2 className={heading}>Hosting</h2>
        <p>
          The site is hosted by Vercel. Like most hosting companies, it processes technical data such as your IP
          address and browser type to deliver pages and keep the service secure.
        </p>

        <h2 className={heading}>Changes and contact</h2>
        <p>
          If this policy changes, we will update this page and the date above. For questions about privacy, email{" "}
          <a className={link} href="mailto:hello@devneon.com">hello@devneon.com</a>.
        </p>
      </article>
    </GamesLayout>
  );
}
