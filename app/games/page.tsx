import type { Metadata } from "next";
import TagLabel from "@/components/TagLabel";
import Reveal from "@/components/Reveal";
import GameCard from "@/components/GameCard";
import { games } from "@/lib/games";

export const metadata: Metadata = {
  title: "Games — Dev Neon",
  description: "Free HTML5 games by Dev Neon. Play in your browser on desktop or mobile, with nothing to install.",
  alternates: { canonical: "/games" },
};

export default function GamesPage() {
  return (
    <section className="max-w-wrap mx-auto px-6 pt-20 pb-24">
      <Reveal>
        <TagLabel>games</TagLabel>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold max-w-[20ch] leading-[1.1] mb-6">
          Games you can play right here.
        </h1>
        <p className="text-lg text-soft max-w-[56ch] leading-relaxed mb-14">
          Original HTML5 games, designed and built by Dev Neon. They run in your browser on desktop
          and mobile, with nothing to install.
        </p>
      </Reveal>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {games.map((g, i) => (
          <Reveal key={g.slug} delay={i * 60}>
            <GameCard game={g} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
