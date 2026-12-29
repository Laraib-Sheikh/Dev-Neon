"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { countryList } from "@/lib/countries";
import { askedScore, keepAskedScore, keepPlayerDetails, playerDetails, playerId } from "@/lib/deviceList";
import { MAX_EMAIL, MAX_NAME, PLACES, placeOf, validScore, type HighScore } from "@/lib/highScores";

type Props = { slug: string; name: string; onDone: () => void };
type Offer = { score: number; place: number; inBrowser: boolean };

const places = ["", "1st", "2nd", "3rd"];
const field = "mt-1.5 block h-12 w-full rounded-lg bg-black/25 px-3 text-base text-paper ring-1 ring-white/20 focus-visible:outline-neon";

// Opens by itself when a finished run reaches the top three of this game. The games send their
// score with postMessage (see public/play/shared/kit.js and kit3d.js).
export default function HighScoreDialog({ slug, name, onDone }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const top = useRef<HighScore[] | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [found, setFound] = useState(""); // the country this visit comes from
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const countries = useMemo(() => (offer ? countryList() : []), [offer]);

  const readBoard = async () => {
    try {
      const res = await fetch(`/api/high-scores?game=${slug}`);
      if (!res.ok) return;
      const data = await res.json();
      top.current = data.top;
      setFound(data.country);
    } catch {
      // Without the board nobody is asked, and the game carries on.
    }
  };

  useEffect(() => {
    readBoard();
    const listen = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "devneon:score" || !top.current || dialog.current?.open) return;
      const score = Math.round(Number(e.data.score));
      // Games that save in the database say which score there was to beat, so the browser keeps nothing.
      const inBrowser = typeof e.data.best !== "number";
      if (!validScore(score) || score <= (inBrowser ? askedScore(slug) : e.data.best)) return;
      const place = placeOf(score, top.current);
      if (place > PLACES) return;
      setStatus("idle");
      setError("");
      setOffer({ score, place, inBrowser });
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // The form must be on the page first, so that the name box gets the keyboard.
  useEffect(() => {
    if (offer && !dialog.current?.open) dialog.current?.showModal();
  }, [offer]);

  useEffect(() => {
    if (status === "sent") keep.current?.focus();
  }, [status]);

  const close = () => dialog.current?.close();
  const closed = () => {
    if (offer?.inBrowser) keepAskedScore(slug, offer.score);
    setOffer(null);
    onDone();
  };

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!offer || status === "sending") return;
    const form = new FormData(e.currentTarget);
    const get = (key: string) => String(form.get(key) ?? "").trim();
    if (!get("name")) return setError("Please write a name first.");
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/high-scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game: slug, player: playerId(), score: offer.score,
          name: get("name"), country: get("country"), email: get("email"), website: get("website"),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Your score was not saved. Please try again.");
        return setStatus("idle");
      }
      keepPlayerDetails(get("name"), get("country"));
      setOffer({ ...offer, place: data.place });
      setStatus("sent");
      readBoard();
    } catch {
      setError("Your score was not saved. Check your internet and try again.");
      setStatus("idle");
    }
  };

  const saved = offer && playerDetails();

  return (
    <dialog
      ref={dialog}
      aria-labelledby="score-title"
      onClose={closed}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(440px,calc(100vw-1.5rem))] overflow-y-auto rounded-xl bg-[#162a23] p-0 text-paper ring-1 ring-white/15 backdrop:bg-black/70"
    >
      {offer && saved && (
        <div className="p-5 sm:p-6">
          <h2 id="score-title" className="font-display text-2xl font-semibold leading-tight">
            {status === "sent" ? "You are on the board" : "You made the top three!"}
          </h2>
          <p role={status === "sent" ? "status" : undefined} className="mt-1.5 text-paper/80">
            <strong className="font-semibold text-[#ffb02e]">{offer.score.toLocaleString("en")}</strong> points, {places[offer.place]} place in {name}.
          </p>

          {status === "sent" ? (
            <div className="mt-6 flex flex-wrap gap-2">
              <button ref={keep} type="button" onClick={close} className="rounded-md bg-neon px-6 py-3 font-semibold text-night hover:bg-paper focus-visible:outline-neon">
                Keep playing
              </button>
              <a href="/#high-scores" className="rounded-md bg-white/10 px-5 py-3 font-medium hover:bg-white/20 focus-visible:outline-neon">
                See the board
              </a>
            </div>
          ) : (
            <form onSubmit={send} noValidate className="mt-4">
              <label className="block text-sm text-paper/80">
                Name or nickname
                <input name="name" defaultValue={saved.name} maxLength={MAX_NAME} autoComplete="nickname" onChange={() => setError("")} aria-invalid={!!error} aria-describedby="score-error" className={field} />
              </label>
              <label className="mt-4 block text-sm text-paper/80">
                Country (optional)
                <select name="country" defaultValue={saved.country ?? found} className={`${field} bg-[#0f1f19]`}>
                  <option value="">Do not show a country</option>
                  {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
              </label>
              <label className="mt-4 block text-sm text-paper/80">
                Email (optional)
                <input name="email" type="email" maxLength={MAX_EMAIL} autoComplete="email" onChange={() => setError("")} aria-describedby="score-privacy" className={field} />
              </label>
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>
                  Website
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <p id="score-privacy" className="mt-3 text-sm leading-relaxed text-paper/70">
                Everybody can see your name, country and score. Your email stays private: only Dev Neon sees it, to contact you about your score.{" "}
                <a href="/privacy" target="_blank" className="text-neon underline underline-offset-4 hover:text-paper">Privacy policy</a>
              </p>
              <p id="score-error" role="alert" className="mt-2 min-h-6 text-sm text-[#ffb4a2]">{error}</p>
              <div className="mt-1 flex gap-2">
                <button type="submit" disabled={status === "sending"} className="rounded-md bg-neon px-6 py-3 font-semibold text-night hover:bg-paper focus-visible:outline-neon disabled:opacity-60">
                  {status === "sending" ? "Saving…" : "Add my score"}
                </button>
                <button type="button" onClick={close} className="rounded-md bg-white/10 px-5 py-3 font-medium hover:bg-white/20 focus-visible:outline-neon">
                  No thanks
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </dialog>
  );
}
