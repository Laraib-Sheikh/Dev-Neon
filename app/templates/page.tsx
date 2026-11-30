import type { Metadata } from "next";
import TagLabel from "@/components/TagLabel";
import Reveal from "@/components/Reveal";
import TemplateGrid from "@/components/TemplateGrid";
import { bundle, included, sharedStack, storeEmail, templates } from "@/lib/templates";

export const metadata: Metadata = {
  title: "Templates — Dev Neon",
  description:
    "Production-ready Next.js SaaS and landing page templates by Dev Neon. Built with React, TypeScript and Tailwind CSS.",
  alternates: { canonical: "/templates" },
};

export default function TemplatesPage() {
  const total = templates.reduce((sum, t) => sum + t.price, 0);

  return (
    <section className="max-w-wrap mx-auto px-6 pt-20 pb-24">
      <Reveal>
        <TagLabel>templates</TagLabel>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold max-w-[20ch] leading-[1.1] mb-6">
          Launch faster with production-ready templates.
        </h1>
        <p className="text-lg text-soft max-w-[56ch] leading-relaxed mb-6">
          The same quality we build for clients, packaged for you. Full SaaS apps with dashboards and
          sign-in screens, plus high-impact landing pages — all ready to customize and ship.
        </p>
        <div className="flex flex-wrap gap-1.5 mb-14">
          {sharedStack.map((s) => (
            <span key={s} className="text-xs font-mono text-soft bg-panel px-2 py-1 rounded">
              {s}
            </span>
          ))}
        </div>
      </Reveal>

      <TemplateGrid templates={templates} />

      <Reveal>
        <div className="mt-20 relative overflow-hidden rounded-2xl bg-night text-paper p-8 sm:p-12 grid gap-10 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon/60 to-transparent"
          />
          <div>
            <p className="tag-label text-neon mb-3">&lt;bundle&gt;</p>
            <h2 className="font-display text-3xl font-semibold mb-3">{bundle.name}</h2>
            <p className="text-paper/70 max-w-[46ch] leading-relaxed">{bundle.description}</p>
            <ul className="mt-6 grid sm:grid-cols-2 gap-2 text-sm text-paper/80">
              {included.slice(0, 4).map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-neon" aria-hidden="true">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="md:text-right">
            <p className="text-paper/50 line-through font-mono text-sm">${total}</p>
            <p className="font-display text-5xl font-semibold">${bundle.price}</p>
            <p className="text-sm text-paper/60 mt-1">one-time payment</p>
            <a
              href={bundle.buyUrl ?? `mailto:${storeEmail}?subject=${encodeURIComponent("Buy the All-access bundle")}`}
              className="mt-6 inline-flex items-center justify-center text-sm font-medium bg-neon text-night px-6 py-3 rounded-md hover:shadow-[0_0_28px_-4px_#3BE3B4] transition-shadow w-full md:w-auto"
            >
              Get the bundle →
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
