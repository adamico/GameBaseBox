"use client";

import { useEffect, useState } from 'react';

// Remembers whether the most recent input came from the pointer or from the
// keyboard/controller. A page that mounts after that input (the Detail page
// opened with Enter or controller A) uses it to decide whether to show its
// focus ring straight away (ADR 0001: the ring only follows key input).

type InputModality = 'pointer' | 'keys';

let lastInput: InputModality = 'pointer';
const keyListeners = new Set<() => void>();

export function noteInputModality(modality: InputModality) {
  lastInput = modality;
  if (modality === 'keys') keyListeners.forEach((listener) => listener());
}

export function lastInputWasKeys() {
  return lastInput === 'keys';
}

/**
 * Whether Focus may be drawn: false until a key or controller button is
 * pressed (or one was pressed before mounting), then true from then on.
 */
export function useKeyFocusVisible() {
  const [visible, setVisible] = useState(lastInputWasKeys);
  useEffect(() => {
    if (visible) return;
    const show = () => setVisible(true);
    keyListeners.add(show);
    return () => {
      keyListeners.delete(show);
    };
  }, [visible]);
  return visible;
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', () => noteInputModality('keys'), true);
  window.addEventListener('pointerdown', () => noteInputModality('pointer'), true);
}
