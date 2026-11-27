import { ImageResponse } from "next/og";

export const runtime = "edge";

export const alt = "Dev Neon — Software. Designed for Growth.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Social-share card shown when the site link is posted on LinkedIn, X, Slack, etc.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background:
            "linear-gradient(135deg, #08110E 55%, #0E3D31 100%)",
          color: "#FAFAF7",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="88" height="88" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="10" fill="#0D1D18" />
            <rect x="0.5" y="0.5" width="39" height="39" rx="9.5" stroke="#3BE3B4" strokeOpacity="0.35" />
            <path d="M10.5 28.5V11.5L23 28.5C32 28.5 32 11.5 23 11.5" stroke="#3BE3B4" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10.5 28.5V11.5L23 28.5C32 28.5 32 11.5 23 11.5" stroke="#D8FFF2" strokeOpacity="0.7" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="16.6" cy="11.5" r="2.3" fill="#D9622B" />
          </svg>
          <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>Dev Neon</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 900 }}>
            Digital products that move businesses forward.
          </div>
          <div style={{ fontSize: 28, color: "#3BE3B4" }}>
            SaaS · Web · Mobile · AI — Software. Designed for Growth.
          </div>
        </div>
      </div>
    ),
    size
  );
}
