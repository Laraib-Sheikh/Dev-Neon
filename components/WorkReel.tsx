"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { CaseStudy } from "@/lib/data";
import CaseStudyCard from "@/components/CaseStudyCard";
import useRichMotion from "@/lib/useRichMotion";

function Header() {
  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        <p className="font-mono text-sm text-neon mb-3">&lt;recent projects&gt;</p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold max-w-[22ch]">
          Products we&apos;ve shipped recently.
        </h2>
      </div>
      <Link
        href="/work"
        className="hidden sm:inline-flex text-sm text-neon hover:text-paper shrink-0 font-medium items-center gap-1 group"
      >
        View all work
        <span className="transition-transform group-hover:translate-x-1">→</span>
      </Link>
    </div>
  );
}

export default function WorkReel({ studies }: { studies: CaseStudy[] }) {
  const rich = useRichMotion();
  const track = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (!rich) return;
    let frame = 0;
    const n = studies.length;

    const render = () => {
      frame = 0;
      const el = track.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / scrollable));
      const active = p * (n - 1);

      cards.current.forEach((card, i) => {
        if (!card) return;
        const d = i - active;
        const a = Math.abs(d);
        card.style.transform = `translate(-50%, -50%) translateX(${d * 58}%) translateZ(${
          -a * 280
        }px) rotateY(${-d * 32}deg)`;
        card.style.opacity = String(Math.max(0, 1 - a * 0.45));
        card.style.zIndex = String(100 - Math.round(a * 10));
        card.style.pointerEvents = a < 0.5 ? "auto" : "none";
      });
      dots.current.forEach((dot, i) => {
        if (!dot) return;
        dot.style.width = Math.abs(i - active) < 0.5 ? "28px" : "8px";
      });
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    render();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [rich, studies.length]);

  if (!rich) {
    return (
      <section className="bg-night text-paper">
        <div className="max-w-wrap mx-auto px-6 py-24">
          <div className="mb-12">
            <Header />
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 text-ink">
            {studies.map((s, i) => (
              <CaseStudyCard key={s.slug} study={s} index={i} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={track}
      className="relative bg-night text-paper"
      style={{ height: `${studies.length * 80 + 40}vh` }}
    >
      <div className="sticky top-0 h-screen flex flex-col overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 50% at 50% 60%, rgba(59,227,180,0.09), transparent 70%)",
          }}
        />
        <div className="relative max-w-wrap w-full mx-auto px-6 pt-24">
          <Header />
        </div>

        <div className="relative flex-1" style={{ perspective: "1600px" }}>
          <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
            {studies.map((s, i) => (
              <Link
                key={s.slug}
                href={`/work/${s.slug}`}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className="group absolute left-1/2 top-1/2 w-[min(760px,62vw)] rounded-2xl overflow-hidden border border-paper/10 bg-[#0f1c18] shadow-[0_30px_80px_rgba(0,0,0,0.55)] will-change-transform"
                style={{ transform: "translate(-50%, -50%)" }}
              >
                {s.images?.[0] && (
                  <div className="relative aspect-[2.2/1] overflow-hidden">
                    <Image
                      src={s.images[0]}
                      alt={s.name}
                      fill
                      sizes="760px"
                      className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                )}
                <div className="flex items-center justify-between gap-6 px-6 py-5">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-neon mb-1">{s.category}</p>
                    <h3 className="font-display text-xl font-semibold">{s.name}</h3>
                    <p className="text-sm text-paper/60 mt-1 line-clamp-1">{s.summary}</p>
                  </div>
                  <span className="shrink-0 text-sm font-medium text-night bg-neon rounded-md px-4 py-2 group-hover:bg-paper transition-colors">
                    View case →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="relative flex justify-center gap-2 pb-10">
          {studies.map((s, i) => (
            <span
              key={s.slug}
              ref={(el) => {
                dots.current[i] = el;
              }}
              className="h-2 w-2 rounded-full bg-neon/70 transition-[width] duration-300"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
