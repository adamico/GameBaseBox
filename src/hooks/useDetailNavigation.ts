"use client";

import { useState, useRef, useEffect, useCallback, useEffectEvent } from 'react';
import { useGamepad } from './useGamepad';

import { playUiSoundEffect } from '../lib/ui-sound-effects';
import { lastInputWasKeys } from '../lib/input-modality';

export type DetailZone =
  | 'play'
  | 'play-web'
  | 'favorite'
  | 'emulation-settings'
  | 'versions'
  | 'sid'
  | 'screenshot'
  | 'media-gameplay'
  | 'media-titlescreen'
  | 'media-videosna'
  | 'media-boxfront'
  | 'media-extras'
  | 'extras-docs'
  | 'extras-media'
  | 'sidebar-tabs'
  | 'sidebar-content';

type Direction = 'up' | 'down' | 'left' | 'right';

export type NavigationConfig = Record<DetailZone, Partial<Record<Direction, DetailZone>>>;

export interface DetailNavigationHook {
  focusedZone: DetailZone;
  setFocusedZone: (zone: DetailZone) => void;
  /** True once keyboard or controller input has shown the focus ring; it then stays (ADR 0001). */
  focusVisible: boolean;
  /** Whether the zone has Focus and the focus ring is showing. */
  isFocused: (zone: DetailZone) => boolean;
  focusCls: (zone: DetailZone) => string;
  registerAction: (zone: DetailZone, action: () => void) => void;
  registerTabActions: (actions: { previous?: () => void; next?: () => void }) => void;
  registerDirectionalOverride: (zone: DetailZone, handler: (dir: Direction) => boolean) => void;
  isMouseMode: boolean;
  lastAction: string;
}

interface DetailNavProps {
  onBack: () => void;
  initialZone?: DetailZone;
  config: NavigationConfig;
  enabled?: boolean;
}

export function useDetailNavigation({ onBack, initialZone = 'play', config, enabled = true }: DetailNavProps): DetailNavigationHook {
  const [focusedZone, setFocusedZoneState] = useState<DetailZone>(initialZone);
  const focusedZoneRef = useRef<DetailZone>(initialZone);
  const actionsRef = useRef<Partial<Record<DetailZone, () => void>>>({});
  const tabActionsRef = useRef<{ previous?: () => void; next?: () => void }>({});
  const directionalOverridesRef = useRef<Partial<Record<DetailZone, (dir: Direction) => boolean>>>({});
  
  const [lastAction, setLastAction] = useState<string>('Ready');
  const [isMouseMode, setIsMouseMode] = useState(true);
  const isMouseModeRef = useRef(true);
  // The ring follows key input only: hidden after a pointer opened the page,
  // shown once a key or controller button is pressed, and never hidden again.
  const [focusVisible, setFocusVisible] = useState(lastInputWasKeys);

  const debug = (msg: string) => {
    console.log(`[useDetailNavigation] ${msg}`);
    setLastAction(msg);
  };

  const hasBlockingModal = useCallback(() => {
    if (typeof document === 'undefined') {
      return false;
    }
    return Boolean(document.querySelector('[data-detail-modal="open"]'));
  }, []);

  const setControllerMode = useCallback(() => {
    setFocusVisible(true);
    if (isMouseModeRef.current) {
      isMouseModeRef.current = false;
      setIsMouseMode(false);
    }
  }, []);

  const setFocusedZone = useCallback((zone: DetailZone) => {
    focusedZoneRef.current = zone;
    setFocusedZoneState(zone);
  }, []);

  const moveZone = useCallback((dir: Direction) => {
    const cur = focusedZoneRef.current;
    const override = directionalOverridesRef.current[cur];
    if (override?.(dir)) {
      void playUiSoundEffect('menu-move-1', 0.28);
      debug(`Handled ${dir} in ${cur}`);
      return;
    }
    const next = config[cur]?.[dir];
    if (next) {
      void playUiSoundEffect('menu-move-1', 0.28);
      debug(`Moved ${dir} to ${next}`);
      setFocusedZone(next);
    } else {
      debug(`No exit ${dir} from ${cur}`);
    }
  }, [setFocusedZone, config]);

  const activateFocused = useCallback(() => {
    const zone = focusedZoneRef.current;
    const action = actionsRef.current[zone];
    if (action) {
      debug(`Activating ${zone}`);
      action();
    } else {
      debug(`No action for ${zone}`);
    }
  }, []);

  const registerAction = useCallback((zone: DetailZone, action: () => void) => {
    actionsRef.current[zone] = action;
  }, []);

  const registerTabActions = useCallback((actions: { previous?: () => void; next?: () => void }) => {
    tabActionsRef.current = actions;
  }, []);

  const registerDirectionalOverride = useCallback((zone: DetailZone, handler: (dir: Direction) => boolean) => {
    directionalOverridesRef.current[zone] = handler;
  }, []);

  useEffect(() => {
    const onMouseMove = () => {
      if (!isMouseModeRef.current) {
        isMouseModeRef.current = true;
        setIsMouseMode(true);
      }
    };

    // Hover and the wheel never move Focus (ADR 0001): the wheel is left to the
    // browser so it scrolls the panel under the pointer.
    window.addEventListener('mousemove', onMouseMove);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  // Combined Controller Handler
  useGamepad({
    onButtonDown: (btn) => {
      if (!enabled || hasBlockingModal()) {
        return;
      }
      setControllerMode();
      if (btn === 'LB') {
        void playUiSoundEffect('menu-move-1', 0.28);
        debug('Previous tab');
        tabActionsRef.current.previous?.();
      }
      if (btn === 'RB') {
        void playUiSoundEffect('menu-move-1', 0.28);
        debug('Next tab');
        tabActionsRef.current.next?.();
      }
      if (btn === 'LEFT')  moveZone('left');
      if (btn === 'RIGHT') moveZone('right');
      if (btn === 'UP')    moveZone('up');
      if (btn === 'DOWN')  moveZone('down');
      if (btn === 'A')     activateFocused();
      if (btn === 'B')     { debug('Back Button'); onBack(); }
    }
  });

  // Keyboard fallbacks. The window listener is attached once and reads the latest
  // state through an effect event: re-attaching it on every render dropped key
  // presses, because another keydown listener can re-render the page mid-dispatch,
  // and a listener removed and re-added during dispatch never sees that event.
  const handleKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (!enabled || hasBlockingModal()) return;
    if (document.activeElement?.tagName === 'INPUT') return;

    if (e.key === 'Tab') {
      e.preventDefault();
      setControllerMode();
      if (e.shiftKey) {
        void playUiSoundEffect('menu-move-1', 0.28);
        debug('Previous tab');
        tabActionsRef.current.previous?.();
      } else {
        void playUiSoundEffect('menu-move-1', 0.28);
        debug('Next tab');
        tabActionsRef.current.next?.();
      }
      return;
    }

    if (e.key === 'PageUp' || e.key === '[') {
      e.preventDefault();
      setControllerMode();
      void playUiSoundEffect('menu-move-1', 0.28);
      debug('Previous tab');
      tabActionsRef.current.previous?.();
      return;
    }

    if (e.key === 'PageDown' || e.key === ']') {
      e.preventDefault();
      setControllerMode();
      void playUiSoundEffect('menu-move-1', 0.28);
      debug('Next tab');
      tabActionsRef.current.next?.();
      return;
    }

    setControllerMode();
    if (e.key === 'ArrowLeft')  { e.preventDefault(); moveZone('left'); }
    if (e.key === 'ArrowRight') { e.preventDefault(); moveZone('right'); }
    if (e.key === 'ArrowUp')    { e.preventDefault(); moveZone('up'); }
    if (e.key === 'ArrowDown')  { e.preventDefault(); moveZone('down'); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateFocused(); }
    if (e.key === 'Escape' || e.key === 'Backspace') { debug('Escape/Back'); onBack(); }
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isFocused = useCallback((zone: DetailZone) => focusVisible && focusedZone === zone, [focusVisible, focusedZone]);

  const focusCls = useCallback((zone: DetailZone): string =>
    isFocused(zone)
      ? 'ring-4 ring-[var(--theme-tertiary)] ring-offset-2 ring-offset-[var(--theme-background)] z-50 relative brightness-125 shadow-[0_0_25px_var(--theme-tertiary)] scale-105 transition-all'
      : ''
  , [isFocused]);

  return { focusedZone, setFocusedZone, focusVisible, isFocused, focusCls, registerAction, registerTabActions, registerDirectionalOverride, isMouseMode, lastAction };
}
