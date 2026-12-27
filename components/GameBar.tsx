"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import FeedbackDialog from "@/components/FeedbackDialog";
import { keepVote, myVote, saveGame, savedGames, visitorId } from "@/lib/deviceList";
import type { Game } from "@/lib/games";
import { ratingOf, shortNumber, type GameStats, type Vote } from "@/lib/gameStats";

type Props = Pick<Game, "slug" | "name" | "genre" | "controls"> & {
  feedback: boolean;
  counts: boolean;
  playing: boolean;
  onFullscreen: () => void;
  onDone: () => void; // hands the keyboard back to the game
};

const thumb = "M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Zm0 0 4-8a2.5 2.5 0 0 1 2.5 2.5V9h5.3a2 2 0 0 1 2 2.3l-1.2 7a2 2 0 0 1-2 1.7H7";
const icon: Record<string, ReactNode> = {
  like: <path d={thumb} />,
  dislike: <path d={thumb} transform="rotate(180 12 12)" />,
  controls: <path d="M9 3h6v5l-3 3-3-3ZM9 21h6v-5l-3-3-3 3ZM3 9v6h5l3-3-3-3ZM21 9v6h-5l-3-3 3-3Z" />,
  share: <path d="M12 15V3m-4 4 4-4 4 4M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />,
  save: <path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4.5L6 21Z" />,
  report: <path d="M5 21V4h8l1 2.5h6V15h-7l-1-2.5H5" />,
  fullscreen: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
};

const Icon = ({ name, filled }: { name: string; filled?: boolean }) => (
  <svg viewBox="0 0 24 24" width="21" height="21" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icon[name]}
  </svg>
);

const base =
  "flex h-10 items-center justify-center gap-1.5 bg-white/10 text-sm font-semibold transition-colors hover:bg-white/20 focus-visible:relative focus-visible:outline-neon sm:h-11";
const round = `${base} w-9 rounded-full sm:w-11`;
const tint = (on: boolean) => (on ? "text-neon" : "text-paper");

export default function GameBar({ slug, name, genre, controls, feedback, counts, playing, onFullscreen, onDone }: Props) {
  const [stats, setStats] = useState<GameStats | null>(null);
  const [vote, setVote] = useState<Vote>(null);
  const [saved, setSaved] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [note, setNote] = useState("");
  const help = useRef<HTMLDialogElement>(null);
  const counted = useRef(false);
  const latest = useRef(0);

  // Only the newest answer counts, so a slow one never puts back an old number.
  const ask = async (body?: object) => {
    if (!counts) return true;
    const turn = ++latest.current;
    try {
      const res = body
        ? await fetch("/api/game-stats", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ game: slug, ...body }),
          })
        : await fetch(`/api/game-stats?game=${slug}`);
      if (!res.ok) return false;
      const fresh: GameStats = await res.json();
      if (turn === latest.current) setStats(fresh);
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    // iPhones cannot put a page element in fullscreen; they get a full-page link.
    setCanFullscreen(document.fullscreenEnabled === true);
    setVote(myVote(slug));
    setSaved(savedGames().includes(slug));
    ask();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    if (!playing || counted.current) return;
    counted.current = true;
    ask({ action: "play" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 3000);
    return () => clearTimeout(t);
  }, [note]);

  const choose = async (pick: "like" | "dislike") => {
    const before = vote;
    const next = vote === pick ? null : pick;
    setVote(next);
    keepVote(slug, next);
    if (await ask({ action: "vote", visitor: visitorId(), vote: next })) {
      if (next) setNote(counts ? "Thanks for your vote" : `You ${next} this game`);
    } else {
      setVote(before);
      keepVote(slug, before);
      setNote("Your vote was not saved. Please try again.");
    }
    onDone();
  };

  const toggleSave = () => {
    if (!saveGame(slug, !saved)) return setNote("Your browser blocks saving on this site.");
    setSaved(!saved);
    setNote(saved ? "Removed from saved games" : "Saved. Find it on the home page.");
    onDone();
  };

  const share = async () => {
    const url = window.location.origin + window.location.pathname;
    // Phones get their own share menu; computers copy the link.
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: name, text: `Play ${name} free in your browser`, url });
      } catch {
        // The visitor closed the share menu.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
    } catch {
      setNote("Copy the link from the address bar to share.");
    }
  };

  const rating = stats && ratingOf(stats);
  const pressed = (on: boolean) => ({ "aria-pressed": on });

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-3 py-3 sm:px-4">
      <div className="min-w-0">
        <h1 className="font-display text-xl font-semibold leading-tight">{name}</h1>
        {stats ? (
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-paper/70">
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" className="fill-[#ffb02e]">
              <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.4l6.6-.9Z" />
            </svg>
            {rating ? (
              <span className="font-semibold text-paper">{rating}<span className="sr-only"> out of 10</span></span>
            ) : (
              <span>No rating yet</span>
            )}
            <span aria-hidden="true">·</span>
            <span>{shortNumber(stats.plays)} {stats.plays === 1 ? "play" : "plays"}</span>
          </p>
        ) : (
          <p className="mt-0.5 text-sm text-paper/60">Free {genre.toLowerCase()} game</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1 sm:gap-2">
        <div className="flex gap-0.5">
          <button type="button" onClick={() => choose("like")} {...pressed(vote === "like")} title="Like" aria-label={stats ? `Like, ${stats.likes} so far` : "Like"} className={`${base} ${tint(vote === "like")} rounded-l-full px-2.5 sm:px-3.5`}>
            <Icon name="like" filled={vote === "like"} />
            {stats && <span>{shortNumber(stats.likes)}</span>}
          </button>
          <button type="button" onClick={() => choose("dislike")} {...pressed(vote === "dislike")} title="Dislike" aria-label="Dislike" className={`${base} ${tint(vote === "dislike")} rounded-r-full px-2.5 sm:px-3.5`}>
            <Icon name="dislike" filled={vote === "dislike"} />
          </button>
        </div>
        <button type="button" onClick={() => help.current?.showModal()} title="Controls" aria-label="Controls" className={round}>
          <Icon name="controls" />
        </button>
        <button type="button" onClick={share} title="Share" aria-label="Share" className={round}>
          <Icon name="share" />
        </button>
        <button type="button" onClick={toggleSave} {...pressed(saved)} title={saved ? "Saved" : "Save"} aria-label="Save game" className={`${round} ${tint(saved)}`}>
          <Icon name="save" filled={saved} />
        </button>
        {feedback ? (
          <FeedbackDialog slug={slug} name={name} className={round} onClose={onDone}>
            <Icon name="report" />
          </FeedbackDialog>
        ) : (
          <a href={`mailto:hello@devneon.com?subject=${encodeURIComponent(`Problem with ${name}`)}`} title="Report a problem" aria-label="Report a problem" className={round}>
            <Icon name="report" />
          </a>
        )}
        {canFullscreen ? (
          <button type="button" onClick={onFullscreen} title="Fullscreen" aria-label="Fullscreen" className={round}>
            <Icon name="fullscreen" />
          </button>
        ) : (
          <a href={`/fullscreen/${slug}`} target="_blank" rel="noopener" title="Open full page" aria-label="Open the game on its own page" className={round}>
            <Icon name="fullscreen" />
          </a>
        )}
      </div>

      <p role="status" className={note ? "absolute bottom-full right-4 mb-2 rounded-md bg-paper px-3 py-2 text-sm font-medium text-night shadow-lg" : "sr-only"}>
        {note}
      </p>

      <dialog
        ref={help}
        aria-labelledby="controls-title"
        onClose={onDone}
        onClick={(e) => e.target === e.currentTarget && help.current?.close()}
        className="m-auto w-[min(420px,calc(100vw-1.5rem))] rounded-xl bg-[#162a23] p-0 text-paper ring-1 ring-white/15 backdrop:bg-black/70"
      >
        <div className="p-5 sm:p-6">
          <h2 id="controls-title" className="font-display text-xl font-semibold">How to play {name}</h2>
          <dl className="mt-3 text-[0.95rem]">
            {controls.map((c) => (
              <div key={c.input} className="flex justify-between gap-4 border-b border-white/10 py-2.5">
                <dt className="font-medium">{c.input}</dt>
                <dd className="text-right text-paper/70">{c.action}</dd>
              </div>
            ))}
          </dl>
          <button type="button" autoFocus onClick={() => help.current?.close()} className="mt-5 rounded-md bg-neon px-6 py-3 font-semibold text-night hover:bg-paper focus-visible:outline-neon">
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
}
