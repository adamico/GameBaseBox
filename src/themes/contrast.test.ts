import { describe, expect, it } from 'vitest';
import { BUILT_IN_THEMES, type ThemeColors } from './index';
import { composite, contrastRatio, WCAG_AA_NON_TEXT, WCAG_AA_TEXT } from '../lib/contrast';

// ADR 0002: every Theme meets WCAG AA. Colours drawn as text must reach 4.5:1,
// and outlines, icons and the focus ring (drawn in `primary`) must reach 3:1,
// against both the background and the surface (which may be translucent and is
// drawn over the background). Text also sits on `primaryContainer` in selected
// and focused states.
const TEXT_ROLES = ['text', 'textMuted', 'primary', 'secondary', 'tertiary'] as const;
const NON_TEXT_ROLES = ['outline', 'outlineVariant', 'primary'] as const;
const TEXT_ON_CONTAINER_ROLES = ['text', 'primary'] as const;

function grounds(colors: ThemeColors) {
  const background = composite(colors.background, '#000000');
  const surface = composite(colors.surface, background);
  return { background, surface };
}

describe.each(BUILT_IN_THEMES.map((theme) => [theme.displayName, theme] as const))('%s colours meet WCAG AA', (_name, theme) => {
  const { colors } = theme;
  const { background, surface } = grounds(colors);

  it.each(TEXT_ROLES.flatMap((role) => [[role, 'background'], [role, 'surface']] as const))(
    '%s on %s reaches 4.5:1 as text',
    (role, groundName) => {
      const ground = groundName === 'background' ? background : surface;
      expect(contrastRatio(colors[role], ground)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    },
  );

  it.each(NON_TEXT_ROLES.flatMap((role) => [[role, 'background'], [role, 'surface']] as const))(
    '%s on %s reaches 3:1',
    (role, groundName) => {
      const ground = groundName === 'background' ? background : surface;
      expect(contrastRatio(colors[role], ground)).toBeGreaterThanOrEqual(WCAG_AA_NON_TEXT);
    },
  );

  it.each(TEXT_ON_CONTAINER_ROLES.flatMap((role) => [[role, 'background'], [role, 'surface']] as const))(
    '%s on primaryContainer over %s reaches 4.5:1 as text',
    (role, groundName) => {
      const container = composite(colors.primaryContainer, groundName === 'background' ? background : surface);
      expect(contrastRatio(colors[role], container)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    },
  );

  // Muted text must recede: selected tabs are drawn in `text` and the others in
  // `textMuted`, so the selected one is the most visible (issue #18).
  it.each(['background', 'surface'] as const)('textMuted on %s has less contrast than text', (groundName) => {
    const ground = groundName === 'background' ? background : surface;
    expect(contrastRatio(colors.textMuted, ground)).toBeLessThan(contrastRatio(colors.text, ground));
  });

  // A Theme's own focus colour draws a focus ring and the focused tile's title
  // strip, whose text is drawn in the background colour.
  it.runIf(colors.focus).each(['background', 'surface'] as const)('focus on %s reaches 3:1', (groundName) => {
    const ground = groundName === 'background' ? background : surface;
    expect(contrastRatio(colors.focus!, ground)).toBeGreaterThanOrEqual(WCAG_AA_NON_TEXT);
  });

  it.runIf(colors.focus)('background as text on focus reaches 4.5:1', () => {
    expect(contrastRatio(background, composite(colors.focus!, background))).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
  });
});
