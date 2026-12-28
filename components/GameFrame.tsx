"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import HighScoreDialog from "@/components/HighScoreDialog";
import { trackPlay, watchInput } from "@/lib/activityTracker";
import type { Game } from "@/lib/games";

type Props = Pick<Game, "slug" | "name" | "src"> & { counted: boolean; onPlay?: () => void };

// The running game. The first tap, click or key inside it is what counts as a play,
// because a game can open without the visitor asking for it to start.
const GameFrame = forwardRef<HTMLIFrameElement, Props>(function GameFrame({ slug, name, src, counted, onPlay }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);
  useImperativeHandle(ref, () => frame.current!);
  const played = useRef(false);
  const play = () => {
    if (played.current) return;
    played.current = true;
    if (counted) trackPlay(slug);
    onPlay?.();
  };

  return (
    <>
      <iframe
        ref={frame}
        src={src}
        title={`${name} game`}
        allow="fullscreen; autoplay; gamepad"
        onLoad={(e) => {
          const game = e.currentTarget.contentWindow;
          if (counted) watchInput(game);
          try {
            for (const type of ["pointerdown", "keydown"]) game?.addEventListener(type, play, { capture: true, passive: true });
          } catch {
            // A frame from another site cannot be watched.
          }
          game?.focus();
        }}
        className="absolute inset-0 h-full w-full border-0"
      />
      {counted && <HighScoreDialog slug={slug} name={name} onDone={() => frame.current?.contentWindow?.focus()} />}
    </>
  );
});
export default GameFrame;
