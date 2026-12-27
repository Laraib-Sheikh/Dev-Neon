"use client";

import { forwardRef, useEffect } from "react";
import { trackPlay, watchInput } from "@/lib/activityTracker";
import type { Game } from "@/lib/games";

type Props = Pick<Game, "slug" | "name" | "src"> & { counted: boolean };

// The running game. Showing it is what counts as a play.
const GameFrame = forwardRef<HTMLIFrameElement, Props>(function GameFrame({ slug, name, src, counted }, ref) {
  useEffect(() => {
    if (counted) trackPlay(slug);
  }, [slug, counted]);

  return (
    <iframe
      ref={ref}
      src={src}
      title={`${name} game`}
      allow="fullscreen; autoplay; gamepad"
      onLoad={(e) => {
        const game = e.currentTarget.contentWindow;
        if (counted) watchInput(game);
        game?.focus();
      }}
      className="absolute inset-0 h-full w-full border-0"
    />
  );
});
export default GameFrame;
