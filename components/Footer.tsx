import Link from "next/link";
import Logo from "@/components/Logo";
import { GAMES_PATH } from "@/lib/site";
import SocialLinks from "@/components/SocialLinks";

export default function Footer() {
  return (
    <footer className="relative bg-night text-paper mt-32 border-t border-neon/15">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon/60 to-transparent" />
      <div className="max-w-wrap mx-auto px-6 py-16">
        <div className="grid md:grid-cols-[1.3fr_1fr_1fr_1fr] gap-12">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <Logo size={32} className="shrink-0" />
              <span className="font-display font-semibold">Dev Neon</span>
            </div>
            <p className="text-sm text-paper/65 max-w-[28ch] leading-relaxed">
              {/* PORTFOLIO HIDDEN: Software. Designed for Growth. SaaS, web, mobile, and AI products for teams worldwide. */}
              Original games you can play free in your browser.
            </p>
            <SocialLinks tone="dark" className="mt-6 text-paper/80" />
          </div>

          <div>
            <p className="tag-label text-neon mb-3">&lt;sitemap&gt;</p>
            <ul className="space-y-2.5 text-sm text-paper/80">
              {/* <li><Link href="/services" className="hover:text-neon transition-colors">Services</Link></li> */}
              {/* <li><Link href="/work" className="hover:text-neon transition-colors">Work</Link></li> */}
              {/* <li><Link href="/templates" className="hover:text-neon transition-colors">Templates</Link></li> */}
              {/* PORTFOLIO HIDDEN: uncomment the links around this one. */}
              <li><Link href={GAMES_PATH} className="hover:text-neon transition-colors">Games</Link></li>
              {/* <li><Link href="/blog" className="hover:text-neon transition-colors">Blog</Link></li> */}
              {/* <li><Link href="/about" className="hover:text-neon transition-colors">About</Link></li> */}
              {/* <li><Link href="/contact" className="hover:text-neon transition-colors">Contact</Link></li> */}
            </ul>
          </div>

          <div>
            <p className="tag-label text-neon mb-3">&lt;contact&gt;</p>
            <ul className="space-y-2.5 text-sm text-paper/80">
              <li>hello@devneon.com</li>
              <li>Lahore, Pakistan</li>
            </ul>
          </div>

          {/* PORTFOLIO HIDDEN
          <div>
            <p className="tag-label text-neon mb-3">&lt;stack&gt;</p>
            <p className="text-sm text-paper/80 leading-relaxed">
              React · Next.js · Node.js · Django · React Native · PostgreSQL
            </p>
          </div>
          */}
        </div>

        <div className="mt-16 pt-6 border-t border-paper/15 flex flex-col sm:flex-row gap-3 justify-between text-xs text-paper/55">
          <span>© {new Date().getFullYear()} Dev Neon. All rights reserved.</span>
          <span className="font-mono">&lt;/devneon&gt;</span>
        </div>
      </div>
    </footer>
  );
}
