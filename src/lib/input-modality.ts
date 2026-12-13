"use client";

// Remembers whether the most recent input came from the pointer or from the
// keyboard/controller. A page that mounts after that input (the Detail page
// opened with Enter or controller A) uses it to decide whether to show its
// focus ring straight away (ADR 0001: the ring only follows key input).

type InputModality = 'pointer' | 'keys';

let lastInput: InputModality = 'pointer';

export function noteInputModality(modality: InputModality) {
  lastInput = modality;
}

export function lastInputWasKeys() {
  return lastInput === 'keys';
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', () => noteInputModality('keys'), true);
  window.addEventListener('pointerdown', () => noteInputModality('pointer'), true);
}
