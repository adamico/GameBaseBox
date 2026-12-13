import { act } from '@testing-library/react';
import { vi } from 'vitest';

/**
 * A fake controller at the browser's Gamepad API boundary. The real
 * `useGamepad` hook polls it on animation frames, which `press` runs by hand.
 * Call `installFakeGamepad()` in `beforeAll` and `runFrame()` in `beforeEach`.
 */
const BUTTON_INDEX: Record<string, number> = { A: 0, B: 1, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
let frames: FrameRequestCallback[] = [];

export function runFrame() {
  const pending = frames;
  frames = [];
  pending.forEach((frame) => frame(performance.now()));
}

export function installFakeGamepad() {
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
    frames.push(frame);
    return frames.length;
  });
}

export function press(button: 'A' | 'B' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') {
  act(() => {
    pad.buttons[BUTTON_INDEX[button]].pressed = true;
    runFrame();
    pad.buttons[BUTTON_INDEX[button]].pressed = false;
    runFrame();
  });
}
