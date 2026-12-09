import { ImageResponse } from "next/og";
import { siteConfig } from "@/data/site";
import { getSiteUrl } from "@/lib/siteUrl";

// CSS variables are unavailable inside next/og ImageResponse (Satori),
// so these constants mirror globals.css theme tokens directly.
const OG_THEME = {
  bg: "#02040a",
  bgCard: "#071226",
  neon: "#00d4ff",
  neonDeep: "#0a84ff",
  text: "#e6f6ff",
  textMuted: "#7fa6c4",
  borderStrong: "rgba(0, 212, 255, 0.55)",
  neonSoft: "rgba(0, 212, 255, 0.14)",
  deepSoft: "rgba(10, 132, 255, 0.18)",
} as const;

const STAR_DOTS = [
  { top: 54, left: 96, size: 4, opacity: 0.75 },
  { top: 112, left: 260, size: 3, opacity: 0.5 },
  { top: 78, left: 980, size: 5, opacity: 0.8 },
  { top: 170, left: 1090, size: 3, opacity: 0.55 },
  { top: 440, left: 130, size: 4, opacity: 0.65 },
  { top: 520, left: 320, size: 3, opacity: 0.45 },
  { top: 495, left: 940, size: 4, opacity: 0.7 },
  { top: 560, left: 1110, size: 3, opacity: 0.55 },
] as const;

/**
 * Renders the 1200x630 Open Graph / Twitter share card PNG without remote fonts.
 */
export function createShareImageResponse() {
  const host = getSiteUrl().host;

  return new ImageResponse(
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 72px",
        backgroundColor: OG_THEME.bg,
        color: OG_THEME.text,
        fontFamily: "system-ui, -apple-system, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Subtle neon ambient glows */}
      <div
        style={{
          position: "absolute",
          top: -120,
          right: -80,
          width: 480,
          height: 480,
          borderRadius: "9999px",
          backgroundColor: OG_THEME.neonSoft,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -150,
          left: -100,
          width: 460,
          height: 460,
          borderRadius: "9999px",
          backgroundColor: OG_THEME.deepSoft,
          display: "flex",
        }}
      />

      {/* Decorative star dots */}
      {STAR_DOTS.map((star, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            top: star.top,
            left: star.left,
            width: star.size,
            height: star.size,
            borderRadius: "9999px",
            backgroundColor: OG_THEME.neon,
            opacity: star.opacity,
            display: "flex",
          }}
        />
      ))}

      {/* Top Row: Monogram badge */}
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 92,
            height: 92,
            borderRadius: 20,
            backgroundColor: OG_THEME.bgCard,
            border: `2px solid ${OG_THEME.borderStrong}`,
            color: OG_THEME.neon,
            fontSize: 40,
            fontWeight: 800,
            letterSpacing: 3,
            boxShadow: `0 0 28px ${OG_THEME.neonSoft}`,
          }}
        >
          {siteConfig.initials}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 20,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: OG_THEME.neon,
            fontWeight: 600,
          }}
        >
          PORTFOLIO
        </div>
      </div>

      {/* Center Identity */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            display: "flex",
            fontSize: 72,
            fontWeight: 800,
            letterSpacing: -1,
            lineHeight: 1.08,
            color: OG_THEME.text,
          }}
        >
          {siteConfig.name}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 34,
            fontWeight: 600,
            color: OG_THEME.neon,
          }}
        >
          {siteConfig.tagline}
        </div>
      </div>

      {/* Bottom Host Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1px solid ${OG_THEME.borderStrong}`,
          paddingTop: 22,
        }}
      >
        <div style={{ display: "flex", fontSize: 22, color: OG_THEME.textMuted }}>{host}</div>
        <div style={{ display: "flex", fontSize: 20, color: OG_THEME.textMuted }}>
          NIT Surat · AI · Full-Stack
        </div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}

/**
 * Renders the square app icon / apple-icon PNG matching the neon monogram.
 */
export function createBrandIconResponse(pixelSize: number) {
  const fontSize = Math.round(pixelSize * 0.44);
  const radius = Math.round(pixelSize * 0.22);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: OG_THEME.bg,
        borderRadius: radius,
        border: `${pixelSize >= 120 ? 6 : 2}px solid ${OG_THEME.borderStrong}`,
        color: OG_THEME.neon,
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize,
        fontWeight: 800,
        letterSpacing: pixelSize >= 120 ? 3 : 0.5,
      }}
    >
      {siteConfig.initials}
    </div>,
    { width: pixelSize, height: pixelSize },
  );
}
