"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { MAX_FEEDBACK } from "@/lib/site";

type Props = { slug: string; name: string; className: string; onClose?: () => void; children: ReactNode };

export default function FeedbackDialog({ slug, name, className, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");

  const open = () => {
    if (status === "sent") setStatus("idle");
    setError("");
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    if (!message.trim()) return setError("Please write a message first.");
    const website = new FormData(e.currentTarget).get("website");
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game: slug, rating, message, website }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Your feedback was not sent. Please try again.");
        return setStatus("idle");
      }
      setMessage("");
      setRating(0);
      setStatus("sent");
    } catch {
      setError("Your feedback was not sent. Check your internet and try again.");
      setStatus("idle");
    }
  };

  return (
    <>
      <button type="button" onClick={open} title="Report or send feedback" aria-label="Report a problem or send feedback" className={className}>
        {children}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="feedback-title"
        onClose={onClose}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[min(460px,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-xl bg-[#162a23] p-0 text-paper ring-1 ring-white/15 backdrop:bg-black/70"
      >
        <div className="p-5 sm:p-6">
          <h2 id="feedback-title" className="font-display text-xl font-semibold">
            {status === "sent" ? "Thank you" : `What do you think of ${name}?`}
          </h2>
          {status === "sent" ? (
            <>
              <p role="status" className="mt-2 text-paper/75">Your feedback was sent.</p>
              <button type="button" autoFocus onClick={close} className="mt-6 rounded-md bg-neon px-6 py-3 font-semibold text-night hover:bg-paper focus-visible:outline-neon">
                Close
              </button>
            </>
          ) : (
            <form onSubmit={send} noValidate>
              <fieldset className="mt-4">
                <legend className="text-sm text-paper/75">Rating (optional)</legend>
                <div className="-ml-2 mt-1 flex">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} className="grid h-11 w-11 cursor-pointer place-items-center rounded-md has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-neon">
                      <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
                      <span className="sr-only">{n} out of 5</span>
                      <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" strokeWidth="1.6" strokeLinejoin="round" className={n <= rating ? "fill-neon stroke-neon" : "fill-none stroke-paper/60"}>
                        <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.7l5.9-.8Z" />
                      </svg>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label htmlFor="feedback-message" className="mt-3 block text-sm text-paper/75">Your feedback</label>
              <textarea
                id="feedback-message"
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setError("");
                }}
                maxLength={MAX_FEEDBACK}
                rows={5}
                aria-invalid={!!error}
                aria-describedby="feedback-error"
                className="mt-1.5 block w-full resize-y rounded-lg bg-black/25 p-3 text-base text-paper ring-1 ring-white/20 focus-visible:outline-neon"
              />
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>
                  Website
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <p id="feedback-error" role="alert" className="mt-2 min-h-6 text-sm text-[#ffb4a2]">{error}</p>
              <div className="mt-2 flex gap-2">
                <button type="submit" disabled={status === "sending"} className="rounded-md bg-neon px-6 py-3 font-semibold text-night hover:bg-paper focus-visible:outline-neon disabled:opacity-60">
                  {status === "sending" ? "Sending…" : "Send"}
                </button>
                <button type="button" onClick={close} className="rounded-md bg-white/10 px-5 py-3 font-medium hover:bg-white/20 focus-visible:outline-neon">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
