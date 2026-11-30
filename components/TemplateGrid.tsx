"use client";

import { useState } from "react";
import TemplateCard from "@/components/TemplateCard";
import type { Template, TemplateKind } from "@/lib/templates";

const filters: ("All" | TemplateKind)[] = ["All", "SaaS app", "Landing page"];

export default function TemplateGrid({ templates }: { templates: Template[] }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const shown = templates.filter((t) => filter === "All" || t.kind === filter);

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Filter templates">
        {filters.map((f) => {
          const count = f === "All" ? templates.length : templates.filter((t) => t.kind === f).length;
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={active}
              className={`text-sm px-4 py-2 rounded-md border transition-colors ${
                active
                  ? "bg-green text-paper border-green"
                  : "hairline bg-white/70 text-soft hover:text-ink hover:border-green/40"
              }`}
            >
              {f} <span className={`font-mono text-xs ${active ? "text-paper/70" : "text-soft/70"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {shown.map((t) => (
          <TemplateCard key={t.slug} template={t} index={templates.indexOf(t)} />
        ))}
      </div>
    </>
  );
}
