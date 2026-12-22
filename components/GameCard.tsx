import Image from "next/image";
import Link from "next/link";
import type { Game } from "@/lib/games";
import { GAMES_PATH } from "@/lib/site";

// Cover-first tile used on the dark games pages.
export default function GameCard({ game, sizes }: { game: Game; sizes?: string }) {
  return (
    <Link href={`${GAMES_PATH}/${game.slug}`} className="group block rounded-xl focus-visible:outline-neon">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#10201a] ring-1 ring-white/10 transition-shadow duration-300 group-hover:ring-2 group-hover:ring-neon">
        <Image
          src={game.cover}
          alt={`${game.name}, a free online ${game.genre.toLowerCase()} game`}
          fill
          unoptimized={game.cover.endsWith(".svg")}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
        />
        {game.isNew && (
          <span className="absolute left-2.5 top-2.5 text-xs font-medium text-night bg-neon px-2 py-0.5 rounded">
            New
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-3">
        <span className="font-display font-semibold text-paper group-hover:text-neon transition-colors">{game.name}</span>
        <span className="text-sm text-paper/60">{game.genre}</span>
      </div>
    </Link>
  );
}
