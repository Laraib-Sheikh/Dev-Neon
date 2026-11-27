"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

// Same geometry as the SVG mark (components/Logo.tsx), in its 40×40 space.
const S = 1 / 7.5;
const P = (x: number, y: number, z = 0) =>
  new THREE.Vector3((x - 20) * S, -(y - 20) * S, z);

const NEON = new THREE.Color("#3BE3B4");
const RUST = new THREE.Color("#D9622B");
const TUBE_Z = 0.34;

function useMarkPath() {
  return useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    path.add(new THREE.LineCurve3(P(10.5, 28.5, TUBE_Z), P(10.5, 11.5, TUBE_Z)));
    path.add(new THREE.LineCurve3(P(10.5, 11.5, TUBE_Z), P(23, 28.5, TUBE_Z)));
    path.add(
      new THREE.CubicBezierCurve3(
        P(23, 28.5, TUBE_Z),
        P(32, 28.5, TUBE_Z),
        P(32, 11.5, TUBE_Z),
        P(23, 11.5, TUBE_Z)
      )
    );
    return path;
  }, []);
}

// Round joins / caps so the tube reads as one bent piece of glass.
const JOINTS: [number, number][] = [
  [10.5, 28.5],
  [10.5, 11.5],
  [23, 28.5],
  [23, 11.5],
];

function NeonTube() {
  const path = useMarkPath();
  const core = useRef<THREE.MeshStandardMaterial>(null);
  const halo = useRef<THREE.MeshBasicMaterial>(null);
  const spark = useRef<THREE.Mesh>(null);
  const sparkLight = useRef<THREE.PointLight>(null);

  const tube = useMemo(() => new THREE.TubeGeometry(path, 240, 0.21, 20, false), [path]);
  const glow = useMemo(() => new THREE.TubeGeometry(path, 240, 0.48, 16, false), [path]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // Gentle neon hum with the occasional flicker.
    const flicker = Math.sin(t * 23) > 0.985 ? 0.55 : 1;
    const hum = (0.92 + Math.sin(t * 2.1) * 0.08) * flicker;
    if (core.current) core.current.emissiveIntensity = 2.2 * hum;
    if (halo.current) halo.current.opacity = 0.16 * hum;
    const pulse = 1 + Math.sin(t * 3) * 0.12;
    spark.current?.scale.setScalar(pulse);
    if (sparkLight.current) sparkLight.current.intensity = 2 * pulse;
  });

  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial
          ref={core}
          color={NEON}
          emissive={NEON}
          emissiveIntensity={2.2}
          roughness={0.25}
          toneMapped={false}
        />
      </mesh>
      {JOINTS.map(([x, y]) => (
        <mesh key={`${x}-${y}`} position={P(x, y, TUBE_Z)}>
          <sphereGeometry args={[0.21, 20, 20]} />
          <meshStandardMaterial color={NEON} emissive={NEON} emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
      ))}
      <mesh geometry={glow}>
        <meshBasicMaterial
          ref={halo}
          color={NEON}
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <group position={P(16.6, 11.5, TUBE_Z)}>
        <mesh ref={spark}>
          <sphereGeometry args={[0.27, 32, 32]} />
          <meshStandardMaterial color={RUST} emissive={RUST} emissiveIntensity={2.4} toneMapped={false} />
        </mesh>
        <pointLight ref={sparkLight} color={RUST} intensity={3} distance={2.2} />
      </group>
      <pointLight color={NEON} position={[0.4, 0, 2.6]} intensity={2.5} distance={6} />
    </group>
  );
}

function Orbit() {
  const ring = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ring.current) ring.current.rotation.z += delta * 0.35;
  });
  return (
    <group rotation={[1.15, 0.2, 0]}>
      <group ref={ring}>
        <mesh>
          <torusGeometry args={[3.35, 0.012, 8, 160]} />
          <meshBasicMaterial color={NEON} transparent opacity={0.35} toneMapped={false} />
        </mesh>
        <mesh position={[3.35, 0, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color={RUST} toneMapped={false} />
        </mesh>
        <mesh position={[-3.35, 0, 0]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshBasicMaterial color={NEON} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Emblem() {
  const group = useRef<THREE.Group>(null);

  useFrame(({ pointer, clock }, delta) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.exp(-delta * 3);
    const idle = Math.sin(clock.elapsedTime * 0.5) * 0.18;
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, -0.28 + idle + pointer.x * 0.45, k);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.1 - pointer.y * 0.3, k);
  });

  return (
    <group ref={group}>
      <Float speed={1.6} rotationIntensity={0.15} floatIntensity={0.6}>
        {/* dark glass tile */}
        <RoundedBox args={[5.33, 5.33, 0.42]} radius={0.5} smoothness={6}>
          <meshPhysicalMaterial
            color="#0D1D18"
            metalness={0.4}
            roughness={0.32}
            clearcoat={1}
            clearcoatRoughness={0.2}
          />
        </RoundedBox>
        <NeonTube />
      </Float>
      <Orbit />
    </group>
  );
}

export default function LogoEmblem({ active = true }: { active?: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 40 }}
      dpr={[1, 1.8]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <directionalLight position={[-4, -2, 2]} intensity={0.4} color="#3BE3B4" />
      <Emblem />
    </Canvas>
  );
}
