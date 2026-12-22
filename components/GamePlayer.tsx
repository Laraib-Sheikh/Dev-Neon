"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Game } from "@/lib/games";

type Props = Pick<Game, "name" | "src" | "cover">;

// The game only downloads once the visitor presses Play, so the page stays fast
// even for large games.
export default function GamePlayer({ name, src, cover }: Props) {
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
    <div>
      <div className="relative w-full aspect-[3/4] sm:aspect-[16/10] max-h-[80svh] overflow-hidden rounded-xl border hairline bg-night shadow-lift">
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
            onClick={() => setPlaying(true)}
            aria-label={`Play ${name}`}
            className="group absolute inset-0 h-full w-full"
          >
            <Image
              src={cover}
              alt=""
              fill
              priority
              unoptimized={cover.endsWith(".svg")}
              className="object-cover"
              sizes="(max-width: 1180px) 100vw, 1180px"
            />
            <span className="absolute inset-0 bg-night/45 transition-colors group-hover:bg-night/30" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-neon text-night px-8 py-4 rounded-md font-semibold shadow-[0_0_32px_rgba(59,227,180,0.35)] transition-colors group-hover:bg-paper">
              Play
            </span>
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        {playing && canFullscreen && (
          <button
            type="button"
            onClick={goFullscreen}
            className="text-sm font-medium border hairline bg-white px-4 py-2.5 rounded-md hover:border-green hover:text-green transition-colors"
          >
            Fullscreen
          </button>
        )}
        <a
          href={src}
          target="_blank"
          rel="noopener"
          className="text-sm font-medium border hairline bg-white px-4 py-2.5 rounded-md hover:border-green hover:text-green transition-colors"
        >
          Open in new tab ↗
        </a>
      </div>
    </div>
  );
}
