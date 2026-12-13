import type { LucideIcon } from 'lucide-react';

export type IconSize = 'sm' | 'md' | 'lg';

const PIXELS: Record<IconSize, number> = { sm: 14, md: 18, lg: 22 };

interface IconProps {
  /** A `lucide-react` icon, for example `Settings` or `Heart`. */
  icon: LucideIcon;
  size?: IconSize;
  /** Accessible name; omit for decorative icons beside a labelled control. */
  label?: string;
  className?: string;
}

/** The one icon set: lucide glyphs drawn in the surrounding text colour. */
export function Icon({ icon: Glyph, size = 'md', label, className }: IconProps) {
  return (
    <Glyph
      size={PIXELS[size]}
      strokeWidth={2}
      color="currentColor"
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
    />
  );
}
