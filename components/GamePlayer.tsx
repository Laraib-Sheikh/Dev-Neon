"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import GameBar from "@/components/GameBar";
import GameFrame from "@/components/GameFrame";
import type { Game } from "@/lib/games";
import { rememberGame } from "@/lib/deviceList";
import { cameFromSite } from "@/lib/firstPage";

type Props = Pick<Game, "slug" | "name" | "genre" | "src" | "cover" | "controls"> & { feedback: boolean; counts: boolean };

// Somebody who picks a game on the site gets it at once. Somebody who arrives on this page from
// outside sees the cover first, and the game downloads when they press Play, so the page opens fast.
export default function GamePlayer({ slug, name, genre, src, cover, controls, feedback, counts }: Props) {
  const [playing, setPlaying] = useState(false); // the game is open
  const [played, setPlayed] = useState(false); // the visitor did something in it
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const focusGame = () => frame.current?.contentWindow?.focus();

  const start = () => setPlaying(true);
  useEffect(() => {
    if (cameFromSite()) start();
  }, []);

  const onPlay = () => {
    rememberGame(slug);
    setPlayed(true);
  };

  const goFullscreen = async () => {
    if (!playing) start();
    try {
      await stage.current?.requestFullscreen();
    } catch {
      // The browser refused; the game keeps running in the page.
    }
    focusGame();
  };

  return (
    <div className="overflow-hidden rounded-xl bg-[#10201a] ring-1 ring-white/10">
      <div ref={stage} className="relative w-full aspect-[5/8] sm:aspect-[16/10] max-h-[calc(100svh-11rem)] min-h-[380px] bg-night">
        {playing ? (
          <GameFrame ref={frame} slug={slug} name={name} src={src} counted={counts} onPlay={onPlay} />
        ) : (
          <button
            type="button"
            onClick={start}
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
              sizes="256px"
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

      <GameBar
        slug={slug}
        name={name}
        genre={genre}
        controls={controls}
        feedback={feedback}
        counts={counts}
        played={played}
        onFullscreen={goFullscreen}
        onDone={focusGame}
      />
    </div>
  );
}
