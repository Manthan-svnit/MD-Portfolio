export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const NEON_FALLBACK: RgbColor = { r: 0, g: 212, b: 255 };

function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(255, Math.round(value)));
}

/**
 * Parses `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb(...)`, or `rgba(...)` CSS color strings
 * into an RGB object. Returns a safe neon-blue fallback if parsing fails.
 */
export function parseCssColor(value: string): RgbColor {
  const trimmed = value.trim();
  if (!trimmed) return { ...NEON_FALLBACK };

  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return { r, g, b };
      }
      return { ...NEON_FALLBACK };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return { r, g, b };
      }
      return { ...NEON_FALLBACK };
    }
    return { ...NEON_FALLBACK };
  }

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)(?:\s*[,/]\s*[0-9.]+%?)?\s*\)$/i,
  );
  if (rgbMatch) {
    const parseChannel = (token: string): number => {
      if (token.endsWith("%")) {
        return clampByte((parseFloat(token.slice(0, -1)) / 100) * 255);
      }
      return clampByte(parseFloat(token));
    };

    const r = parseChannel(rgbMatch[1]);
    const g = parseChannel(rgbMatch[2]);
    const b = parseChannel(rgbMatch[3]);
    return { r, g, b };
  }

  return { ...NEON_FALLBACK };
}
