import Image from "next/image";
import Link from "next/link";
import type { Template } from "@/lib/templates";

export default function TemplateCard({
  template,
  index,
}: {
  template: Template;
  index: number;
}) {
  const num = String(index + 1).padStart(2, "0");
  const cover = template.images[0];

  return (
    <Link
      href={`/templates/${template.slug}`}
      className="group card-interactive flex h-full flex-col border hairline rounded-xl overflow-hidden bg-white/80 backdrop-blur-sm hover:border-green"
    >
      <div className="relative aspect-[16/10] bg-night overflow-hidden border-b hairline">
        {cover && (
          <Image
            src={cover}
            alt={`${template.name} template preview`}
            fill
            className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        )}
        <span className="absolute left-3 top-3 font-mono text-[0.7rem] text-paper bg-night/80 backdrop-blur px-2 py-1 rounded">
          {template.kind}
        </span>
        {template.isNew && (
          <span className="absolute right-3 top-3 font-mono text-[0.7rem] text-night bg-neon px-2 py-1 rounded">
            new
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-3 mb-3">
          <span className="font-display text-2xl font-semibold text-green/40 group-hover:text-green transition-colors">
            {num}
          </span>
          <span className="tag-label text-soft truncate">{template.niche}</span>
        </div>
        <h3 className="font-display text-xl font-semibold mb-2 group-hover:text-green transition-colors">
          {template.name}
        </h3>
        <p className="text-[0.925rem] text-soft leading-relaxed mb-5 flex-1">{template.tagline}</p>
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-lg font-semibold">${template.price}</span>
          <span className="text-sm text-green font-medium transition-transform duration-300 group-hover:translate-x-1">
            View template →
          </span>
        </div>
      </div>
    </Link>
  );
}
