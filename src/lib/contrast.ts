// WCAG 2.x contrast maths, shared by the Theme colour test (Vitest) and the
// rendered contrast harness (Playwright, e2e/contrast-harness.ts).

export const WCAG_AA_TEXT = 4.5;
export const WCAG_AA_NON_TEXT = 3;

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export type ColorInput = string | Rgba;

/** Reads `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()` and `rgba()`. */
export function parseColor(color: ColorInput): Rgba {
  if (typeof color !== 'string') return color;
  const value = color.trim();

  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((digit) => digit + digit).join('');
    if (hex.length !== 6 && hex.length !== 8) throw new Error(`Unsupported colour: ${color}`);
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
    };
  }

  const match = value.match(/^rgba?\(([^)]+)\)$/i);
  if (!match) throw new Error(`Unsupported colour: ${color}`);
  const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) throw new Error(`Unsupported colour: ${color}`);
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
}

/** Draws `top` over `bottom` (source-over) and returns the opaque result. */
export function composite(top: ColorInput, bottom: ColorInput): Rgba {
  const over = parseColor(top);
  const under = parseColor(bottom);
  if (under.a < 1) throw new Error('composite() needs an opaque colour underneath');
  const mix = (front: number, back: number) => front * over.a + back * (1 - over.a);
  return { r: mix(over.r, under.r), g: mix(over.g, under.g), b: mix(over.b, under.b), a: 1 };
}

export function relativeLuminance(color: ColorInput): number {
  const { r, g, b } = parseColor(color);
  const channel = (value: number) => {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Contrast ratio of `foreground` drawn on `background`. A translucent
 * foreground is composited over the background first, so opacity tricks are
 * rated by what they actually draw.
 */
export function contrastRatio(foreground: ColorInput, background: ColorInput): number {
  const ground = parseColor(background);
  if (ground.a < 1) throw new Error('contrastRatio() needs an opaque background');
  const drawn = composite(foreground, ground);
  const lighter = Math.max(relativeLuminance(drawn), relativeLuminance(ground));
  const darker = Math.min(relativeLuminance(drawn), relativeLuminance(ground));
  return (lighter + 0.05) / (darker + 0.05);
}
