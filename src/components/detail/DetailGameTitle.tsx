"use client";

import type { CSSProperties } from 'react';
import { Trophy } from 'lucide-react';
import { Icon } from '../ui/Icon';

interface DetailGameTitleProps {
  className?: string;
  isClassic?: boolean;
  outlined?: boolean;
  style?: CSSProperties;
  title: string;
}

const OUTLINED_TITLE_STYLE = {
  color: '#ffffff',
  textShadow: `
    0 0 2px rgba(0, 0, 0, 0.98),
    1px 1px 0 rgba(0, 0, 0, 0.95),
    -1px 1px 0 rgba(0, 0, 0, 0.95),
    1px -1px 0 rgba(0, 0, 0, 0.95),
    -1px -1px 0 rgba(0, 0, 0, 0.95),
    0 4px 14px rgba(0, 0, 0, 0.82)
  `,
} as const;

export function DetailGameTitle({
  className = '',
  isClassic = false,
  outlined = false,
  style,
  title,
}: DetailGameTitleProps) {
  return (
    <h1 className={className} style={outlined ? { ...OUTLINED_TITLE_STYLE, ...style } : style}>
      <span>{title}</span>
      {/* One decorative trophy after the title, as in the other Themes (no emoji); the heading is named by the title alone. */}
      {isClassic ? (
        <span className="ml-3 inline-flex shrink-0 align-middle text-theme-tertiary">
          <Icon icon={Trophy} size="lg" />
        </span>
      ) : null}
    </h1>
  );
}
