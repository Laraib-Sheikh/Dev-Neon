"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Logo from "@/components/Logo";
import { GamesProvider, useGames } from "@/components/GamesContext";
import { genresOf, randomGame } from "@/lib/games";
import { GAMES_PATH } from "@/lib/site";

const icons: Record<string, ReactNode> = {
  Home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1Z" />,
  Random: <path d="M4 7h3c5 0 5 10 10 10h3m-3-3 3 3-3 3M4 17h3c1.7 0 2.8-1.1 3.7-2.6M13.3 9.6C14.2 8.1 15.3 7 17 7h3m-3-3 3 3-3 3" />,
  Arcade: <><path d="M7 8h10a4 4 0 0 1 4 4.5l-.5 3.5a2.3 2.3 0 0 1-4 1l-1.5-2H9l-1.5 2a2.3 2.3 0 0 1-4-1L3 12.5A4 4 0 0 1 7 8Z" /><path d="M8 10.5v3M6.5 12h3M16 12h.01" /></>,
  Puzzle: <path d="M5 8h4a2.5 2.5 0 1 1 5 0h4v4a2.5 2.5 0 1 0 0 4v4H5Z" />,
  Reflex: <path d="M13 3 5 14h6l-1 7 9-12h-6Z" />,
  Racing: <><path d="M5 21V4M5 5h14l-3 4.5 3 4.500H5" /></>,
  Word: <path d="M4 18 9 6l5 12M5.8 14h6.400M17 9v9M17 13.500a2.5 2.5 0 1 1 0 .1" />,
  Memory: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><path d="M14 17l2 2 4-4.5" /></>,
  Platform: <path d="M3 20h6v-5h6v-5h6M5 11l3-4 3 3" />,
  Adventure: <><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></>,
  Flying: <path d="M21 3 3 10.5l6.5 3L21 3l-7.5 17.5-4-7M9.5 13.5V20l2.6-3" />,
  Aiming: <><circle cx="12" cy="12" r="7" /><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5" /></>,
  Music: <><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></>,
  Number: <path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16" />,
  Runner: <path d="m5 5 7 7-7 7M12 5l7 7-7 7" />,
  Crossing: <path d="M4 5v14M20 5v14M8 7h8M8 12h8M8 17h8" />,
  Balance: <><path d="M4 16 20 9M12 13l-3.5 7h7Z" /><circle cx="9" cy="9.5" r="2.5" /></>,
  Sport: <><path d="M7 4h10v5a5 5 0 0 1-10 0ZM12 14v4M8.5 20h7" /><path d="M7 6H4a3 3 0 0 0 3.500 4M17 6h3a3 3 0 0 1-3.500 4" /></>,
  Cooking: <><path d="M7 13a4 4 0 1 1 1.5-7.7 4 4 0 0 1 7 0A4 4 0 1 1 17 13v6H7Z" /><path d="M7 16h10" /></>,
  Strategy: <path d="M6 20h12M8 20l1-9h6l1 9M7 11V5h2.500v2h1.300V5h2.400v2h1.300V5H17v6Z" />,
  Board: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 12h16M12 4v16" /><circle cx="8" cy="8" r="1.2" /><circle cx="16" cy="16" r="1.2" /></>,
};
const fallbackIcon = <circle cx="12" cy="12" r="7" />;

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {icons[name] ?? fallbackIcon}
    </svg>
  );
}

type MenuProps = { compact?: boolean; onNavigate?: () => void };

function MenuItems({ active, compact, onNavigate }: MenuProps & { active: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const games = useGames();
  const item = (on: boolean) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[0.95rem] transition-colors focus-visible:outline-neon ${
      on ? "bg-white/10 text-neon" : "text-paper/80 hover:bg-white/5 hover:text-paper"
    }`;
  const label = compact ? "sr-only" : "";

  const playRandom = () => {
    router.push(`${GAMES_PATH}/${randomGame(games, pathname).slug}`);
    onNavigate?.();
  };

  return (
    <nav aria-label="Games menu" className="flex flex-col gap-1">
      <Link href="/" onClick={onNavigate} title="Home" className={item(active === "Home")} aria-current={active === "Home" ? "page" : undefined}>
        <Icon name="Home" />
        <span className={label}>Home</span>
      </Link>
      <button type="button" onClick={playRandom} title="Random game" className={item(false)}>
        <Icon name="Random" />
        <span className={label}>Random game</span>
      </button>
      <div className="my-2 h-px bg-white/10" />
      {genresOf(games).map((g) => (
        <Link
          key={g}
          href={`/?genre=${g.toLowerCase()}`}
          onClick={onNavigate}
          title={`${g} games`}
          className={item(active === g)}
          aria-current={active === g ? "page" : undefined}
        >
          <Icon name={g} />
          <span className={label}>{g}</span>
        </Link>
      ))}
      {!compact && (
        <Link href="/about" onClick={onNavigate} className="mt-4 px-3 py-2 text-sm text-paper/60 hover:text-paper focus-visible:outline-neon">
          About
        </Link>
      )}
      {!compact && (
        <Link href="/privacy" onClick={onNavigate} className="px-3 py-2 text-sm text-paper/60 hover:text-paper focus-visible:outline-neon">
          Privacy
        </Link>
      )}
    </nav>
  );
}

function ActiveMenu(props: MenuProps) {
  const genre = useSearchParams().get("genre");
  const games = useGames();
  const pathname = usePathname();
  const onList = pathname === "/" || pathname === GAMES_PATH;
  const active = onList ? genresOf(games).find((g) => g.toLowerCase() === genre) ?? "Home" : null;
  return <MenuItems {...props} active={active} />;
}

const Menu = (props: MenuProps) => (
  <Suspense fallback={<MenuItems {...props} active={null} />}>
    <ActiveMenu {...props} />
  </Suspense>
);

function Search() {
  const router = useRouter();
  const games = useGames();
  const box = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const q = query.trim().toLowerCase();
  const found = q ? games.filter((g) => `${g.name} ${g.genre} ${g.tagline}`.toLowerCase().includes(q)) : [];

  useEffect(() => {
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const done = () => {
    setOpen(false);
    setQuery("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!found[0]) return;
    router.push(`${GAMES_PATH}/${found[0].slug}`);
    done();
  };

  return (
    <form
      ref={box}
      role="search"
      onSubmit={submit}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      className="relative mx-auto w-full max-w-[560px]"
    >
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search games"
        aria-label="Search games"
        autoComplete="off"
        className="h-11 w-full rounded-lg bg-white/10 pl-4 pr-11 text-base text-paper placeholder:text-paper/60 focus:bg-white/15 focus-visible:outline-neon [&::-webkit-search-cancel-button]:hidden"
      />
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute right-3.5 top-3 text-paper/70">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </svg>
      {open && q && (
        <div className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-lg bg-[#162a23] p-1.5 shadow-2xl ring-1 ring-white/10">
          {found.map((g) => (
            <Link
              key={g.slug}
              href={`${GAMES_PATH}/${g.slug}`}
              onClick={done}
              className="flex items-center gap-3 rounded-md p-2 hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-neon"
            >
              <Image src={g.cover} alt="" width={64} height={40} unoptimized={g.cover.endsWith(".svg")} className="h-10 w-16 rounded object-cover" />
              <span className="font-medium">{g.name}</span>
              <span className="ml-auto pr-1 text-sm text-paper/60">{g.genre}</span>
            </Link>
          ))}
          <p role="status" className={found.length ? "sr-only" : "p-3 text-sm text-paper/75"}>
            {found.length ? `${found.length} games found` : `No games match "${query.trim()}". Try a type, like puzzle or arcade.`}
          </p>
        </div>
      )}
    </form>
  );
}

export default function GamesShell({ slugs, children }: { slugs: string[]; children: ReactNode }) {
  return (
    <GamesProvider slugs={slugs}>
      <Shell>{children}</Shell>
    </GamesProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  // On a game page the menu shrinks to icons, so the game gets the room.
  const compact = pathname.startsWith(`${GAMES_PATH}/`);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  return (
    <div className="games-shell min-h-[100svh] bg-night text-paper">
      <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-white/10 bg-night px-3 sm:gap-5 sm:px-4">
        <button
          type="button"
          onClick={() => setDrawer(!drawer)}
          aria-label={drawer ? "Close menu" : "Open menu"}
          aria-expanded={drawer}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-white/10 focus-visible:outline-neon lg:hidden"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d={drawer ? "m6 6 12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
        </button>
        <Link href="/" aria-label="Dev Neon Games home" className="flex shrink-0 items-center gap-2.5 rounded focus-visible:outline-neon">
          <Logo size={34} className="shrink-0" />
          <span className="hidden font-display text-[1.1rem] font-semibold tracking-tight sm:block">Dev Neon Games</span>
        </Link>
        <Search />
      </header>

      <div className="flex">
        <aside className={`sticky top-16 hidden h-[calc(100svh-4rem)] shrink-0 overflow-y-auto border-r border-white/10 p-2.5 lg:block ${compact ? "no-scrollbar w-[68px]" : "menu-scroll w-[208px]"}`}>
          <Menu compact={compact} />
        </aside>

        {drawer && (
          <div className="fixed inset-x-0 bottom-0 top-16 z-30 lg:hidden">
            <button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/60" />
            <div className="absolute inset-y-0 left-0 w-[260px] overflow-y-auto bg-[#10201a] p-3">
              <Menu onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1 px-3 pb-16 pt-4 sm:px-5 sm:pt-5">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
