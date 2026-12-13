import { afterEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { DetailDebugLabel } from './DetailDebugLabel';

describe('Detail page debug size label', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('is absent from production builds', () => {
    vi.stubEnv('NODE_ENV', 'production');
    render(<DetailDebugLabel label="1604x828 • HD+" />);
    expect(screen.queryByText('1604x828 • HD+')).toBeNull();
  });

  test('shows the window size in development builds', () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(<DetailDebugLabel label="1604x828 • HD+" />);
    expect(screen.getByText('1604x828 • HD+')).toBeTruthy();
  });
});
