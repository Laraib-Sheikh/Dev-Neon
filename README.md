# Dev Neon — Portfolio Website

A Next.js 14 (App Router) + TypeScript + Tailwind CSS marketing site for Dev Neon.

## Pages

- `/` — home
- `/services` — services + pricing packages
- `/work` — case study grid
- `/work/[slug]` — individual case study
- `/devsneongames` — HTML5 games grid
- `/devsneongames/[slug]` — play page (add games in `lib/games.ts`, files in `public/play/`)
- `/about`
- `/contact` — contact form (UI only, see below)

> The games section is currently the landing page and the portfolio pages are hidden.
> Search the code for `PORTFOLIO HIDDEN` to see how to bring them back.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Visitor activity

`lib/activityTracker.ts` measures pages and playing time in the browser and sends them to
`app/api/activity`. They are stored in the same Redis database as the play counts and deleted
after 90 days. The owner reads them on the private page in `app/admin`.

That page has six sections: Overview (the main numbers, and the steps where visitors stop before they play), Games (how much each one is played, and
buttons to hide it or feature it on the home page), Traffic (where visitors come from, links for your
posts, pages and busy hours), Visitors (countries, devices and what each visitor did), Scores (entries of the old high score
board, with a button to remove them) and Live now. The hide and feature
choices are kept in the same database. Public pages must read games through `visibleGames()` in `lib/gameSettings.ts`.

Run `node scripts/admin-password.mjs` to make the three settings it needs, then add them to
`.env.local` and to Vercel (Settings, Environment Variables), and redeploy:

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`
- `ADMIN_SESSION_SECRET`

## Saving progress in the database

Most games keep the best score in the browser. A game can keep it in Redis instead: load
`public/play/shared/cloud.js` and pass `store: Cloud("<slug>")` to `Arcade` (see Jam Jar). It uses
`app/api/progress`, with one hash per player and a cookie that only holds a random number.

## Editing content

All copy for services, case studies, and pricing packages lives in one file:
`lib/data.ts`. Edit the objects there and every page that uses them updates
automatically — no need to touch component files for text changes.

The case studies are currently labeled as Dev Neon concept/demo projects
(per the brand guideline of not claiming client work you haven't done yet).
Once you have real client projects, add a `concept: false` case study to
`lib/data.ts` with real details, screenshots, and results.

## Wiring up the contact form

`components/ContactForm.tsx` currently just shows a "message received" state
on submit — it doesn't send anywhere yet. Pick one:

- **Formspree / Basin** (fastest): point the form's `action` at your
  Formspree endpoint, or POST the form data with `fetch` in `handleSubmit`.
- **Resend + a Next.js API route**: create `app/api/contact/route.ts` that
  accepts a POST and sends an email via Resend, then call it from
  `handleSubmit`.
- **A no-code form service**: swap the form markup for an embed.

## Brand tokens

Colors, fonts, and spacing live in `tailwind.config.ts`:

- `green` (#0E6B55) — primary brand color, from the logo
- `rust` (#D9622B) — accent, from the logo's dot
- `paper` / `ink` — background / text
- Fonts: Space Grotesk (headings), IBM Plex Sans (body), IBM Plex Mono
  (tags, code-style labels — the `<tag>` motif used throughout)

## Deploying

The fastest path is [Vercel](https://vercel.com): push this to a GitHub repo
and import it — zero config needed for a standard Next.js app. Set your
domain (e.g. `devneon.com`) in the Vercel project settings once you've
registered it.
