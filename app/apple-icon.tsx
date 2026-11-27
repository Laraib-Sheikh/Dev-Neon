import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const MARK = "M10.5 28.5V11.5L23 28.5C32 28.5 32 11.5 23 11.5";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #123329, #08110E)",
        }}
      >
        <svg width="180" height="180" viewBox="0 0 40 40" fill="none">
          <path d={MARK} stroke="#3BE3B4" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={MARK} stroke="#D8FFF2" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16.6" cy="11.5" r="2.3" fill="#D9622B" />
        </svg>
      </div>
    ),
    size
  );
}
