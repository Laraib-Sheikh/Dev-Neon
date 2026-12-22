"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import FeedbackDialog from "@/components/FeedbackDialog";
import type { Game } from "@/lib/games";
import { rememberGame } from "@/lib/recentGames";

type Props = Pick<Game, "slug" | "name" | "genre" | "src" | "cover"> & { feedback: boolean };

const barButton =
  "text-sm font-medium px-3.5 py-2.5 rounded-md bg-white/10 text-paper hover:bg-neon hover:text-night transition-colors focus-visible:outline-neon";

// The game only downloads once the visitor presses Play, so the page stays fast
// even for large games.
export default function GamePlayer({ slug, name, genre, src, cover, feedback }: Props) {
  const [playing, setPlaying] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  // iPhones cannot put a page element in fullscreen; they get the full-page link only.
  useEffect(() => setCanFullscreen(document.fullscreenEnabled === true), []);

  const focusGame = () => frame.current?.contentWindow?.focus();

  const goFullscreen = async () => {
    try {
      await frame.current?.requestFullscreen();
    } catch {
      // The browser refused; the game keeps running in the page.
    }
    focusGame();
  };

  return (
    <div className="overflow-hidden rounded-xl bg-[#10201a] ring-1 ring-white/10">
      <div className="relative w-full aspect-[5/8] sm:aspect-[16/10] max-h-[calc(100svh-11rem)] min-h-[380px] bg-night">
        {playing ? (
          <iframe
            ref={frame}
            src={src}
            title={`${name} game`}
            allow="fullscreen; autoplay; gamepad"
            onLoad={focusGame}
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              rememberGame(slug);
              setPlaying(true);
            }}
            aria-label={`Play ${name}`}
            className="group absolute inset-0 h-full w-full overflow-hidden focus-visible:outline-neon"
          >
            <Image
              src={cover}
              alt=""
              fill
              priority
              unoptimized={cover.endsWith(".svg")}
              className="object-cover blur-md scale-110 opacity-50"
              sizes="100vw"
            />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-5">
              <span className="relative block h-28 w-44 sm:h-36 sm:w-56 overflow-hidden rounded-xl ring-1 ring-white/20">
                <Image src={cover} alt="" fill unoptimized={cover.endsWith(".svg")} className="object-cover" sizes="224px" />
              </span>
              <span className="font-display text-2xl font-semibold text-paper">{name}</span>
              <span className="bg-neon text-night px-10 py-3.5 rounded-md font-semibold transition-colors group-hover:bg-paper">
                Play now
              </span>
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
        <div>
          <h1 className="font-display text-xl font-semibold leading-tight">{name}</h1>
          <p className="text-sm text-paper/60">Free {genre.toLowerCase()} game</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {playing && canFullscreen && (
            <button type="button" onClick={goFullscreen} className={barButton}>
              Fullscreen
            </button>
          )}
          {feedback && <FeedbackDialog slug={slug} name={name} className={barButton} onClose={focusGame} />}
          <a href={src} target="_blank" rel="noopener" className={barButton}>
            Open in new tab ↗
          </a>
        </div>
      </div>
    </div>
  );
}
