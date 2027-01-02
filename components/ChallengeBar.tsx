"use client";

import { useEffect, useState } from "react";
import { MAX_SCORE } from "@/lib/highScores";
import { shareLink } from "@/lib/shareLink";

type Props = {
  slug: string;
  name: string;
  score: number | null; // of the game that just ended
  onDone: () => void; // hands the keyboard back to the game
};

const number = (n: number) => n.toLocaleString("en-US");

// Under the game: the score a friend sent along, and after a game the button to challenge somebody.
// It is never on top of the game, where a fast tap could press it by accident.
export default function ChallengeBar({ slug, name, score, onDone }: Props) {
  const [target, setTarget] = useState<number | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    const beat = new URLSearchParams(window.location.search).get("beat") ?? "";
    setTarget(/^[1-9]\d{0,9}$/.test(beat) && Number(beat) <= MAX_SCORE ? Number(beat) : null);
  }, [slug]);

  useEffect(() => setNote(""), [score]);

  if (score === null && target === null) return null;

  const challenge = async () => {
    const text = `I scored ${number(score!)} in ${name}. Can you beat me?`;
    // The admin page shows these visits as "Shared by a player", campaign "challenge".
    const url = `${window.location.origin}${window.location.pathname}?utm_source=share&utm_campaign=challenge&beat=${score}`;
    const result = await shareLink({ title: name, text, url, copy: `${text} ${url}` });
    if (result === "copied") setNote("Copied. Paste it in a chat with a friend.");
    if (result === "blocked") setNote("Your browser blocks copying. Use the Share button below.");
    onDone();
  };

  const words =
    score === null ? `A friend scored ${number(target!)}. Can you beat it?`
    : target === null ? `You scored ${number(score)}. Can a friend beat it?`
    : score > target ? `You win! ${number(score)} beats your friend's ${number(target)}.`
    : score === target ? `A draw! You both scored ${number(score)}.`
    : `You scored ${number(score)}. Your friend still leads with ${number(target)}.`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-white/10 bg-neon/10 px-3 py-2.5 sm:px-4">
      <p role="status" className="min-w-0 flex-1 basis-40 font-semibold text-paper">{note || words}</p>
      {score !== null && (
        <button type="button" onClick={challenge} className="h-10 shrink-0 rounded-full bg-neon px-5 text-sm font-semibold text-night transition-colors hover:bg-paper focus-visible:outline-neon">
          Challenge a friend
        </button>
      )}
    </div>
  );
}
