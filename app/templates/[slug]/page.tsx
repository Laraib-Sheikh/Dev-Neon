import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import TagLabel from "@/components/TagLabel";
import Reveal from "@/components/Reveal";
import TemplateCard from "@/components/TemplateCard";
import { included, sharedStack, storeEmail, templates } from "@/lib/templates";

export function generateStaticParams() {
  return templates.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const t = templates.find((x) => x.slug === params.slug);
  if (!t) return {};
  return {
    title: `${t.name} — ${t.niche} template — Dev Neon`,
    description: t.tagline,
    alternates: { canonical: `/templates/${t.slug}` },
    openGraph: { images: t.images[0] ? [t.images[0]] : undefined },
  };
}

export default function TemplatePage({ params }: { params: { slug: string } }) {
  const t = templates.find((x) => x.slug === params.slug);
  if (!t) notFound();

  const index = templates.indexOf(t);
  const num = String(index + 1).padStart(2, "0");
  const buyHref = t.buyUrl ?? `mailto:${storeEmail}?subject=${encodeURIComponent(`Buy the ${t.name} template`)}`;
  const related = templates.filter((x) => x.slug !== t.slug && x.kind === t.kind).slice(0, 3);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${t.name} — ${t.niche} template`,
    description: t.description,
    brand: { "@type": "Brand", name: "Dev Neon" },
    offers: { "@type": "Offer", price: t.price, priceCurrency: "USD", availability: "https://schema.org/InStock" },
  };

  return (
    <article className="max-w-wrap mx-auto px-6 pt-20 pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />

      <Reveal>
        <Link
          href="/templates"
          className="text-sm text-soft hover:text-green mb-8 inline-flex items-center gap-1 group"
        >
          <span className="transition-transform group-hover:-translate-x-1">←</span> All templates
        </Link>

        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end mb-12">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className="font-display text-3xl text-green/35 font-semibold">{num}</span>
              <TagLabel>{t.niche}</TagLabel>
              <span className="text-[0.7rem] font-mono text-green border border-green/30 bg-green-soft px-2 py-0.5 rounded">
                {t.kind}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.1] mb-5">{t.name}</h1>
            <p className="text-lg text-soft max-w-[54ch] leading-relaxed">{t.description}</p>
          </div>

          <div className="border hairline rounded-xl bg-white/80 p-6 shadow-lift">
            <p className="font-display text-4xl font-semibold">${t.price}</p>
            <p className="text-sm text-soft mb-5">One-time payment · lifetime license</p>
            <div className="flex flex-col gap-2.5">
              <a
                href={buyHref}
                className="text-center text-[0.9rem] font-medium bg-green text-paper px-4 py-3 rounded-md hover:bg-green-deep transition-all hover:shadow-lift"
              >
                Buy {t.name} →
              </a>
              {t.demoUrl && (
                <a
                  href={t.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center text-[0.9rem] font-medium border hairline bg-white px-4 py-3 rounded-md hover:border-green hover:text-green transition-colors"
                >
                  Live demo ↗
                </a>
              )}
            </div>
            <p className="mt-4 text-xs text-soft">Instant download after checkout. Use it in unlimited projects.</p>
          </div>
        </div>
      </Reveal>

      {/* Gallery */}
      <div className="grid gap-4 md:grid-cols-2">
        {t.images.map((src, i) => (
          <Reveal key={src} delay={i * 60} className={i === 0 ? "md:col-span-2" : ""}>
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border hairline bg-night shadow-lift">
              <Image
                src={src}
                alt={`${t.name} template screenshot ${i + 1}`}
                fill
                priority={i === 0}
                className="object-cover object-top"
                sizes={i === 0 ? "(max-width: 1180px) 100vw, 1180px" : "(max-width: 768px) 100vw, 590px"}
              />
            </div>
          </Reveal>
        ))}
      </div>

      {/* Details */}
      <div className="mt-16 grid gap-10 md:grid-cols-3">
        <Reveal>
          <p className="tag-label mb-3">&lt;highlights&gt;</p>
          <ul className="space-y-3 text-[0.95rem]">
            {t.highlights.map((h) => (
              <li key={h} className="flex gap-3">
                <span className="text-green" aria-hidden="true">✓</span>
                {h}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={60}>
          <p className="tag-label mb-3">&lt;pages&gt;</p>
          <ul className="space-y-2 text-[0.95rem] text-soft">
            {t.pages.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="text-green/50 font-mono text-xs pt-1" aria-hidden="true">—</span>
                {p}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={120}>
          <p className="tag-label mb-3">&lt;included&gt;</p>
          <ul className="space-y-2 text-[0.95rem] text-soft">
            {included.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-1.5 mt-5">
            {sharedStack.map((s) => (
              <span key={s} className="text-xs font-mono text-soft bg-panel px-2 py-1 rounded">
                {s}
              </span>
            ))}
          </div>
        </Reveal>
      </div>

      {related.length > 0 && (
        <div className="mt-24">
          <h2 className="font-display text-xl font-semibold mb-5">More {t.kind === "SaaS app" ? "SaaS app" : "landing page"} templates</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((r) => (
              <TemplateCard key={r.slug} template={r} index={templates.indexOf(r)} />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
