"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import useRichMotion from "@/lib/useRichMotion";

const LogoEmblem = dynamic(() => import("@/components/three/LogoEmblem"), {
  ssr: false,
});

// 3D neon logo with a flat SVG fallback (phones, reduced motion, before WebGL loads).
export default function LogoEmblemVisual({ className = "" }: { className?: string }) {
  const rich = useRichMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      rootMargin: "200px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Only mount the WebGL scene once it's first near the viewport.
  useEffect(() => {
    if (rich && inView && !ready) {
      const t = setTimeout(() => setReady(true), 100);
      return () => clearTimeout(t);
    }
  }, [rich, inView, ready]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <div
        className={`absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${
          rich && ready ? "opacity-0" : "opacity-100"
        }`}
      >
        <Logo size={168} glow className="animate-float drop-shadow-[0_0_40px_rgba(59,227,180,0.35)]" />
      </div>
      {rich && ready && (
        <div className="absolute inset-0 animate-fade-up">
          <LogoEmblem active={inView} />
        </div>
      )}
    </div>
  );
}
