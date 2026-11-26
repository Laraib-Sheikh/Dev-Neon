"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Image } from "@react-three/drei";
import * as THREE from "three";
import { showcaseImages, SHOT_ASPECT } from "@/lib/showcase";

const COLUMNS = 6;
const PER_COLUMN = 4;
const TILE_W = 2.2;
const TILE_H = TILE_W / SHOT_ASPECT;
const GAP = 0.28;
const STEP = TILE_H + GAP;
const SPAN = PER_COLUMN * STEP; // height of one full cycle
const RADIUS = 9;
const ARC = 0.29; // radians between columns

function Column({ index }: { index: number }) {
  const tiles = useRef<(THREE.Object3D | null)[]>([]);
  const dir = index % 2 === 0 ? 1 : -1;
  const speed = 0.16 + (index % 3) * 0.05;
  const angle = (index - (COLUMNS - 1) / 2) * ARC;

  // Render each column's images twice so the loop is seamless.
  const urls = Array.from({ length: PER_COLUMN * 2 }, (_, i) => {
    const n = (index * PER_COLUMN + i) % showcaseImages.length;
    return showcaseImages[n];
  });

  useFrame(({ clock }) => {
    const offset = clock.elapsedTime * speed * dir;
    tiles.current.forEach((tile, i) => {
      if (!tile) return;
      const base = i * STEP + offset + index * 0.7;
      const y = THREE.MathUtils.euclideanModulo(base, SPAN * 2) - SPAN;
      tile.position.y = y;
    });
  });

  return (
    <group
      position={[RADIUS * Math.sin(angle), 0, RADIUS - RADIUS * Math.cos(angle)]}
      rotation={[0, -angle, 0]}
    >
      {urls.map((url, i) => (
        <Image
          key={i}
          ref={(el) => {
            tiles.current[i] = el as unknown as THREE.Object3D | null;
          }}
          url={url}
          scale={[TILE_W, TILE_H]}
          radius={0.06}
          transparent
        />
      ))}
    </group>
  );
}

function Wall() {
  const group = useRef<THREE.Group>(null);

  useFrame(({ pointer }, delta) => {
    const g = group.current;
    if (!g) return;
    // Ease toward the pointer for a soft parallax tilt.
    const k = 1 - Math.exp(-delta * 2.5);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, -0.42 + pointer.x * 0.12, k);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.12 - pointer.y * 0.07, k);
  });

  return (
    <group ref={group} position={[1.6, 0, 0]} rotation={[0.12, -0.42, 0.06]}>
      {Array.from({ length: COLUMNS }, (_, i) => (
        <Column key={i} index={i} />
      ))}
    </group>
  );
}

export default function HeroScene({ active = true }: { active?: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 7.5], fov: 42 }}
      dpr={[1, 1.6]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
    >
      <Wall />
    </Canvas>
  );
}
