import { afterEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { DEBUG_LAYOUT_STORAGE_KEY, DetailDebugLabel } from './DetailDebugLabel';

const LABEL = '1604x828 • HD+';

describe('Detail page debug size label', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    window.localStorage.removeItem(DEBUG_LAYOUT_STORAGE_KEY);
    window.history.replaceState(null, '', '/');
  });

  test('is absent from production builds, even with the debug flag set', () => {
    vi.stubEnv('NODE_ENV', 'production');
    window.history.replaceState(null, '', '/?debug=layout');
    render(<DetailDebugLabel label={LABEL} />);
    expect(screen.queryByText(LABEL)).toBeNull();
  });

  test('is hidden in development builds unless the debug flag is set', () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<DetailDebugLabel label={LABEL} />);
    expect(screen.queryByText(LABEL)).toBeNull();
  });

  test('shows in development builds with ?debug=layout', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    window.history.replaceState(null, '', '/?debug=layout');
    render(<DetailDebugLabel label={LABEL} />);
    expect(await screen.findByText(LABEL)).toBeTruthy();
  });

  test('shows in development builds with the localStorage flag', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    window.localStorage.setItem(DEBUG_LAYOUT_STORAGE_KEY, '1');
    render(<DetailDebugLabel label={LABEL} />);
    expect(await screen.findByText(LABEL)).toBeTruthy();
  });
});
