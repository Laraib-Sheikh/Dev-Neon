import Image from "next/image";
import { showcaseImages } from "@/lib/showcase";

// CSS-only 3D wall: shown before WebGL loads, on phones, and for reduced motion.
export default function StaticWall() {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ perspective: "1400px" }}
      aria-hidden="true"
    >
      <div
        className="absolute top-1/2 left-[42%] grid grid-cols-3 gap-4 w-[960px]"
        style={{
          transform: "translateY(-50%) rotateY(-24deg) rotateX(8deg) rotateZ(3deg)",
          transformStyle: "preserve-3d",
        }}
      >
        {[...showcaseImages, ...showcaseImages.slice(0, 5)].map((src, i) => (
          <div
            key={i}
            className="relative aspect-[2.2/1] rounded-lg overflow-hidden border border-white/10"
          >
            <Image src={src} alt="" fill sizes="320px" className="object-cover object-top" />
          </div>
        ))}
      </div>
    </div>
  );
}
