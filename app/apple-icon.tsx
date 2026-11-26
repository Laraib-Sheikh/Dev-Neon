import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0E6B55",
        }}
      >
        <svg width="180" height="180" viewBox="0 0 40 40" fill="none">
          <path d="M13.5 14.5L8 20l5.5 5.5" stroke="#FAFAF7" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26.5 14.5L32 20l-5.5 5.5" stroke="#FAFAF7" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="2.6" fill="#D9622B" />
        </svg>
      </div>
    ),
    size
  );
}
