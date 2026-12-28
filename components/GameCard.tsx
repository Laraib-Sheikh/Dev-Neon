import Image from "next/image";
import Link from "next/link";
import type { Game } from "@/lib/games";
import { GAMES_PATH } from "@/lib/site";

type Props = { game: Game; sizes?: string; featured?: boolean };

// Cover tile with the name on top. `featured` fills whatever grid area it is given.
export default function GameCard({ game, sizes, featured = false }: Props) {
  return (
    <Link
      href={`${GAMES_PATH}/${game.slug}`}
      className={`group relative block overflow-hidden rounded-xl bg-[#10201a] transition-shadow duration-200 hover:ring-[3px] hover:ring-neon focus-visible:outline-neon ${
        featured ? "aspect-[16/10] h-full w-full lg:aspect-auto" : "aspect-[16/10]"
      }`}
    >
      <Image
        src={game.cover}
        alt={`${game.name}, a free online ${game.genre.toLowerCase()} game`}
        fill
        priority={featured}
        unoptimized={game.cover.endsWith(".svg")}
        className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        sizes={sizes ?? "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"}
      />
      <span className={`absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent ${featured ? "h-4/5 from-night" : "h-1/2 from-night/85"}`} />
      {game.isNew && (
        <span className="absolute left-2 top-2 text-xs font-medium text-night bg-neon px-2 py-0.5 rounded">New</span>
      )}
      <span className={`absolute inset-x-0 bottom-0 ${featured ? "p-4 sm:p-6" : "p-3"}`}>
        <span className={`block font-display font-semibold leading-tight text-paper ${featured ? "text-xl sm:text-3xl" : "text-[0.95rem]"}`}>
          {game.name}
        </span>
        {featured && (
          <>
            <span className="mt-1.5 hidden max-w-[44ch] text-sm leading-relaxed text-paper/80 sm:block">{game.tagline}</span>
            <span className="mt-3 inline-block rounded-md bg-neon px-5 py-2.5 text-sm font-semibold text-night transition-colors group-hover:bg-paper">Play now</span>
          </>
        )}
      </span>
    </Link>
  );
}
