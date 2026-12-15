/**
 * Rendered contrast harness (ADR 0002).
 *
 * The Theme colour test (src/themes/contrast.test.ts) only checks colour
 * definitions. This harness measures what a screen actually draws, so
 * hard-coded colours, opacity tricks, translucent panels over the platform
 * background and platform-drawn controls cannot slip past it.
 *
 * How a measurement works, for one element:
 * - Foreground: the element's computed `color` (its `::placeholder` colour
 *   when it is an empty field), with the opacity of the element and all its
 *   ancestors folded into its alpha.
 * - Background: a screenshot of the element's content box, narrowed to the
 *   text's own bounding box, taken with its text
 *   (and any icon drawn in `currentColor`) made transparent, so the pixels are
 *   exactly what is drawn behind the text: fills, gradients, translucent panels
 *   and whatever shows through them. Animations are frozen for the shot.
 * - Ratio: the foreground is composited over every background pixel. The
 *   reported ratio is the 2nd percentile of those per-pixel ratios, so text over
 *   a gradient or an image is judged near its worst spot, while a few
 *   anti-aliased corner pixels are ignored.
 *
 * Measure the innermost element that carries the text colour, not a wrapper
 * with its own border or children in other colours. Gradient text
 * (`background-clip: text`) is not supported and is reported as an error.
 *
 * To cover a new screen, add an entry to CONTRAST_SCREENS in
 * e2e/contrast-screens.ts; e2e/contrast.spec.ts runs every screen in every
 * Theme. For one-off checks inside another spec, call `expectAAContrast`.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { composite, contrastRatio, WCAG_AA_NON_TEXT, WCAG_AA_TEXT, type Rgba } from '../src/lib/contrast';

export const THEME_IDS = ['arcade-void', 'cyberpunk-crt', 'c64-edition'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

/** `text` needs 4.5:1; `non-text` (icons drawn in currentColor, large glyphs) needs 3:1. */
export type ContrastKind = 'text' | 'non-text';

export interface ContrastMeasurement {
  foreground: Rgba;
  /** The median background pixel, for reporting. */
  background: Rgba;
  ratio: number;
  required: number;
}

const PROBE_ATTRIBUTE = 'data-contrast-probe';
const PROBE_STYLE_ID = 'contrast-probe-style';
const WORST_PIXEL_PERCENTILE = 0.02;

/**
 * Makes the app start in the given Theme. Call before `page.goto`, after any
 * helper that seeds `gb64_settings` (such as seedImportedAtari800Settings).
 */
export async function useTheme(page: Page, themeId: ThemeId) {
  await page.addInitScript((id) => {
    const settings = JSON.parse(window.localStorage.getItem('gb64_settings') ?? '{}');
    window.localStorage.setItem('gb64_settings', JSON.stringify({ ...settings, themeId: id }));
  }, themeId);
}

export async function measureContrast(target: Locator, kind: ContrastKind = 'text'): Promise<ContrastMeasurement> {
  const page = target.page();
  await target.scrollIntoViewIfNeeded();
  // Keep hover styling out of the measurement.
  await page.mouse.move(0, 0);

  const probe = await target.evaluate((element, { attribute, styleId }) => {
    // getComputedStyle is live: read everything before the text is hidden.
    const style = getComputedStyle(element);
    // An empty field draws its placeholder, so measure that instead.
    const showsPlaceholder =
      (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) && !element.value && !!element.placeholder;
    const color = showsPlaceholder ? getComputedStyle(element, '::placeholder').color : style.color;
    const fill = style.getPropertyValue('-webkit-text-fill-color');
    if (style.backgroundClip === 'text' || (fill && fill !== style.color)) {
      throw new Error('Gradient or fill-coloured text is not supported by the contrast harness');
    }

    let opacity = 1;
    for (let node: Element | null = element; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }

    // Measure only where the text is drawn: the content box, narrowed to the
    // text's own bounding box when it has one (form controls do not). This
    // keeps borders, outlines and rounded corners out of the background.
    const box = element.getBoundingClientRect();
    const inset = (side: 'Left' | 'Right' | 'Top' | 'Bottom') =>
      parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) + parseFloat(style.getPropertyValue(`padding-${side.toLowerCase()}`));
    let left = box.left + inset('Left');
    let top = box.top + inset('Top');
    let right = box.right - inset('Right');
    let bottom = box.bottom - inset('Bottom');
    const range = document.createRange();
    range.selectNodeContents(element);
    const textBox = range.getBoundingClientRect();
    if (textBox.width > 0 && textBox.height > 0) {
      left = Math.max(left, textBox.left);
      top = Math.max(top, textBox.top);
      right = Math.min(right, textBox.right);
      bottom = Math.min(bottom, textBox.bottom);
    }
    // Round inward: an element at a fractional position would otherwise put a
    // row or column of its own border into the background.
    left = Math.max(0, Math.ceil(left));
    top = Math.max(0, Math.ceil(top));
    const clip = { x: left, y: top, width: Math.floor(right) - left, height: Math.floor(bottom) - top };
    if (clip.width <= 0 || clip.height <= 0) throw new Error('The measured element draws no text area');

    element.setAttribute(attribute, '');
    const hide = document.createElement('style');
    hide.id = styleId;
    hide.textContent = `[${attribute}], [${attribute}] *, [${attribute}]::placeholder {
      color: transparent !important;
      -webkit-text-fill-color: transparent !important;
      text-shadow: none !important;
      caret-color: transparent !important;
      transition: none !important;
    }`;
    document.head.appendChild(hide);

    return { color, opacity, clip };
  }, { attribute: PROBE_ATTRIBUTE, styleId: PROBE_STYLE_ID });

  let pixels: number[];
  try {
    const shot = await page.screenshot({ clip: probe.clip, animations: 'disabled', caret: 'hide' });
    pixels = await decodePixels(page, shot.toString('base64'));
  } finally {
    await target.evaluate((element, { attribute, styleId }) => {
      element.removeAttribute(attribute);
      document.getElementById(styleId)?.remove();
    }, { attribute: PROBE_ATTRIBUTE, styleId: PROBE_STYLE_ID });
  }

  const color = parseComputedColor(probe.color);
  const foreground = { ...color, a: color.a * probe.opacity };

  const samples: { ratio: number; luminanceKey: number; pixel: Rgba }[] = [];
  for (let index = 0; index < pixels.length; index += 4) {
    const pixel = { r: pixels[index], g: pixels[index + 1], b: pixels[index + 2], a: 1 };
    samples.push({ ratio: contrastRatio(composite(foreground, pixel), pixel), luminanceKey: pixel.r + pixel.g + pixel.b, pixel });
  }
  if (samples.length === 0) throw new Error('The measured element has no visible area');

  samples.sort((left, right) => left.ratio - right.ratio);
  const ratio = samples[Math.floor((samples.length - 1) * WORST_PIXEL_PERCENTILE)].ratio;
  const median = [...samples].sort((left, right) => left.luminanceKey - right.luminanceKey)[Math.floor(samples.length / 2)].pixel;

  return {
    foreground,
    background: median,
    ratio,
    required: kind === 'text' ? WCAG_AA_TEXT : WCAG_AA_NON_TEXT,
  };
}

/** Fails the test when `target` is drawn below WCAG AA. */
export async function expectAAContrast(target: Locator, kind: ContrastKind = 'text', label = target.toString()) {
  const measurement = await measureContrast(target, kind);
  expect(
    measurement.ratio,
    `${label}: ${formatColor(measurement.foreground)} on ${formatColor(measurement.background)} is ` +
      `${measurement.ratio.toFixed(2)}:1, needs ${measurement.required}:1`,
  ).toBeGreaterThanOrEqual(measurement.required);
  return measurement;
}

function parseComputedColor(value: string): Rgba {
  const match = value.match(/^rgba?\(([^)]+)\)$/);
  if (!match) throw new Error(`Unsupported computed colour: ${value}`);
  const [r, g, b, a = 1] = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
}

function formatColor({ r, g, b, a }: Rgba) {
  const hex = [r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('');
  return a < 1 ? `#${hex} at ${Math.round(a * 100)}%` : `#${hex}`;
}

/** Decodes a PNG in the browser and returns its RGBA bytes. */
async function decodePixels(page: Page, base64Png: string): Promise<number[]> {
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D canvas context');
    context.drawImage(image, 0, 0);
    return Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data);
  }, base64Png);
}
