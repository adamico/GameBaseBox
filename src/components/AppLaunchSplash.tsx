"use client";

import { useEffect, useState } from 'react';
import { GamepadLayerContext, pushGamepadLayer, useGamepad } from '../hooks/useGamepad';

interface AppLaunchSplashProps {
  /** Called on any key, click or controller button. */
  onDismiss: () => void;
}

function DismissOnAnyButton({ onDismiss }: AppLaunchSplashProps) {
  useGamepad({ onButtonDown: onDismiss });
  return null;
}

/**
 * The Launch splash. Any key, click or controller button dismisses it, and that input
 * goes no further: nothing underneath reacts to it.
 */
export function AppLaunchSplash({ onDismiss }: AppLaunchSplashProps) {
  const [layer] = useState(() => Symbol('launch-splash'));

  useEffect(() => pushGamepadLayer(layer), [layer]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      onDismiss();
    };
    // Capture on window runs before the Library's own key listeners.
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onDismiss]);

  return (
    <div
      aria-hidden="true"
      onPointerDown={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      className="app-launch-splash fixed inset-0 z-[200] flex cursor-pointer items-center justify-center overflow-hidden bg-black"
    >
      <GamepadLayerContext.Provider value={layer}>
        <DismissOnAnyButton onDismiss={onDismiss} />
      </GamepadLayerContext.Provider>
      <div
        className="app-launch-splash-image absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/launch/c64days-wallpaper.png')" }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08),rgba(0,0,0,0.62)_45%,rgba(0,0,0,0.92)_100%)]" />
      <div
        className="relative px-8 text-center text-6xl font-black uppercase tracking-[0.16em] text-white sm:text-7xl lg:text-8xl xl:text-9xl"
        style={{
          textShadow: `
            -3px -3px 0 rgba(0, 0, 0, 0.92),
             3px -3px 0 rgba(0, 0, 0, 0.92),
            -3px  3px 0 rgba(0, 0, 0, 0.92),
             3px  3px 0 rgba(0, 0, 0, 0.92),
             0   12px 38px rgba(0, 0, 0, 0.7)
          `,
        }}
      >
        GBBox
      </div>
    </div>
  );
}
