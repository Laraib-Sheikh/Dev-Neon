"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Logo from "@/components/Logo";
import { GAMES_PATH } from "@/lib/site";

// PORTFOLIO HIDDEN: remove this list and uncomment the full menu below.
const links = [{ href: "/", label: "Games" }];

// const links = [
//   { href: "/services", label: "Services" },
//   { href: "/work", label: "Work" },
//   { href: "/templates", label: "Templates" },
//   { href: GAMES_PATH, label: "Games" },
//   { href: "/blog", label: "Blog" },
//   { href: "/about", label: "About" },
//   { href: "/contact", label: "Contact" },
// ];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Over the dark 3D hero the bar is transparent with light text.
  // PORTFOLIO HIDDEN: uncomment this line and remove the next one.
  // const overHero = pathname === "/" && !scrolled && !open;
  const overHero = false;
  // The games section is dark all the way up.
  // PORTFOLIO HIDDEN: remove `pathname === "/" ||`.
  const inGames = pathname === "/" || pathname.startsWith(GAMES_PATH);
  const onGames = inGames && !open;

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        overHero
          ? "border-transparent bg-transparent text-paper"
          : onGames
            ? "border-white/10 bg-night/90 backdrop-blur-md text-paper"
            : "hairline bg-paper/85 backdrop-blur-md text-ink"
      }`}
    >
      <div className="max-w-wrap mx-auto px-6 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-3 group"
          onClick={() => setOpen(false)}
          aria-label="Dev Neon home"
        >
          <Logo
            size={34}
            className="shrink-0 transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-display font-semibold text-[1.1rem] tracking-tight">
            Dev Neon
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-5 lg:gap-8">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-[0.9rem] transition-colors relative ${
                (pathname === link.href || pathname.startsWith(`${link.href}/`) || (link.label === "Games" && inGames))
                  ? `${onGames ? "text-paper after:bg-neon" : "text-ink after:bg-green"} font-medium after:absolute after:left-0 after:-bottom-1 after:h-0.5 after:w-full after:rounded-full`
                  : overHero || onGames
                    ? "text-paper/70 hover:text-paper"
                    : "text-soft hover:text-ink"
              }`}
            >
              {link.label}
            </Link>
          ))}
          {/* PORTFOLIO HIDDEN
          <Link
            href="/contact"
            className="hidden lg:inline-block text-[0.875rem] font-medium bg-green text-paper px-4 py-2 rounded-md hover:bg-green-deep transition-all hover:shadow-lift hover:-translate-y-0.5"
          >
            Start a project
          </Link>
          */}
        </nav>

        <button
          className="md:hidden flex flex-col gap-1.5 p-2"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className={`block w-5 h-[1.5px] bg-current transition-transform ${open ? "translate-y-[6.5px] rotate-45" : ""}`} />
          <span className={`block w-5 h-[1.5px] bg-current transition-opacity ${open ? "opacity-0" : ""}`} />
          <span className={`block w-5 h-[1.5px] bg-current transition-transform ${open ? "-translate-y-[6.5px] -rotate-45" : ""}`} />
        </button>
      </div>

      {open && (
        <nav className="md:hidden border-t hairline px-6 py-4 flex flex-col gap-4 bg-paper">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="text-[0.95rem] text-soft"
            >
              {link.label}
            </Link>
          ))}
          {/* PORTFOLIO HIDDEN
          <Link
            href="/contact"
            onClick={() => setOpen(false)}
            className="text-[0.9rem] font-medium bg-green text-paper px-4 py-2.5 rounded-md text-center"
          >
            Start a project
          </Link>
          */}
        </nav>
      )}
    </header>
  );
}
