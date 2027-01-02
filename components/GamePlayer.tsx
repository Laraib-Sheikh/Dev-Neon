"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import GameBar from "@/components/GameBar";
import GameFrame from "@/components/GameFrame";
import type { Game } from "@/lib/games";
import { rememberGame } from "@/lib/deviceList";

type Props = Pick<Game, "slug" | "name" | "genre" | "src" | "cover" | "controls"> & { feedback: boolean; counts: boolean };

const MAX_WAIT = 10_000; // a slow game is shown as it is after this long, never hidden for good

// The game loads by itself behind its cover. Its own start screen then needs only one tap, and
// because that tap is a real one inside the game, sound works too.
export default function GamePlayer({ slug, name, genre, src, cover, controls, feedback, counts }: Props) {
  const [open, setOpen] = useState(false); // the game is loading or loaded
  const [ready, setReady] = useState(false); // the cover is gone
  const [played, setPlayed] = useState(false); // the visitor did something in it
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const focusGame = () => frame.current?.contentWindow?.focus();

  // After the first paint, so the page itself never waits for the game.
  useEffect(() => {
    setOpen(true);
    const t = setTimeout(() => setReady(true), MAX_WAIT);
    return () => clearTimeout(t);
  }, []);

  const onPlay = () => {
    rememberGame(slug);
    setPlayed(true);
  };

  const goFullscreen = async () => {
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
        {open && <GameFrame ref={frame} slug={slug} name={name} src={src} counted={counts} onReady={() => setReady(true)} onPlay={onPlay} />}
        {!ready && (
          <div className="absolute inset-0 overflow-hidden bg-night">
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
              <span role="status" className="text-paper/80">Loading game...</span>
            </span>
          </div>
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
