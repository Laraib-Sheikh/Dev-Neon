import type { Metadata } from "next";
import GamesLayout from "@/app/devsneongames/layout";

export const metadata: Metadata = {
  title: "Privacy Policy | Dev Neon Games",
  description: "What Dev Neon Games stores on your device, how Google ads use cookies, and how to change your choices.",
  alternates: { canonical: "/privacy" },
};

const link = "text-neon underline underline-offset-4 hover:text-paper";
const heading = "mt-9 mb-2 font-display text-xl font-semibold text-paper";

export default function PrivacyPage() {
  return (
    <GamesLayout>
      <article className="max-w-[68ch] leading-relaxed text-paper/80">
        <h1 className="font-display text-3xl font-semibold text-paper">Privacy policy</h1>
        <p className="mt-2 text-sm text-paper/60">Last updated 24 December 2026</p>

        <p className="mt-6">
          Dev Neon runs this website and its games. You can play without an account, and we never ask for your
          name, email address or payment details to play.
        </p>

        <h2 className={heading}>What stays on your device</h2>
        <p>
          The games save your best scores, current level, sound setting, saved games, likes and recently played games in your
          browser&apos;s local storage. Only likes and play counts are sent to us, as described below. You can remove it at any time by
          clearing the site data in your browser.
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

        <h2 className={heading}>Likes and play counts</h2>
        <p>
          We count how often each game is played. If you like or dislike a game, we store your vote with a random
          number made by your browser, so that it counts only once. The number does not contain your name or
          tell us who you are. The counts are stored in a database run by Upstash. Your IP address is used for a
          short time to stop spam and is not stored with your vote.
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
