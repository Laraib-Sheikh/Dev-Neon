import { useId } from "react";

type LogoProps = {
  size?: number;
  className?: string;
  /** "glow" adds a soft neon halo — use on dark backgrounds at larger sizes. */
  glow?: boolean;
};

// Dev Neon mark: a single neon tube that draws a "D" and an "N" at once.
// The stem and diagonal form the N; the curved right side closes it into a D.
// The rust spark sits where the D's top bar would be — the "spark" of an idea.
export const MARK_PATH = "M10.5 28.5V11.5L23 28.5C32 28.5 32 11.5 23 11.5";
export const SPARK = { cx: 16.6, cy: 11.5, r: 2.3 };

export const BRAND = {
  night: "#08110E",
  tile: "#0D1D18",
  neon: "#3BE3B4",
  rust: "#D9622B",
};

export default function Logo({ size = 32, className = "", glow = false }: LogoProps) {
  const id = useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`tile-${id}`} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#123329" />
          <stop offset="1" stopColor={BRAND.night} />
        </linearGradient>
        <linearGradient id={`edge-${id}`} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor={BRAND.neon} stopOpacity="0.55" />
          <stop offset="0.5" stopColor={BRAND.neon} stopOpacity="0.08" />
          <stop offset="1" stopColor={BRAND.rust} stopOpacity="0.4" />
        </linearGradient>
        {glow && (
          <filter id={`glow-${id}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        )}
      </defs>

      <rect width="40" height="40" rx="10" fill={`url(#tile-${id})`} />
      <rect x="0.5" y="0.5" width="39" height="39" rx="9.5" stroke={`url(#edge-${id})`} />

      {glow && (
        <g filter={`url(#glow-${id})`} opacity="0.85">
          <path d={MARK_PATH} stroke={BRAND.neon} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle {...SPARK} r={3} fill={BRAND.rust} />
        </g>
      )}

      {/* neon tube */}
      <path d={MARK_PATH} stroke={BRAND.neon} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      {/* hot core of the tube */}
      <path d={MARK_PATH} stroke="#D8FFF2" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      <circle {...SPARK} fill={BRAND.rust} />
      <circle cx={SPARK.cx - 0.6} cy={SPARK.cy - 0.6} r="0.8" fill="#FFD9C4" />
    </svg>
  );
}
