"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import StaticWall from "@/components/three/StaticWall";
import useRichMotion from "@/lib/useRichMotion";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), {
  ssr: false,
});

export default function HeroVisual() {
  const rich = useRichMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [ready, setReady] = useState(false);

  // Pause rendering when the hero scrolls out of view.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!rich) return;
    const t = setTimeout(() => setReady(true), 150);
    return () => clearTimeout(t);
  }, [rich]);

  return (
    <div ref={ref} className="absolute inset-0">
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          rich && ready ? "opacity-0" : "opacity-100"
        }`}
      >
        <StaticWall />
      </div>
      {rich && (
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        >
          <HeroScene active={inView} />
        </div>
      )}
    </div>
  );
}
