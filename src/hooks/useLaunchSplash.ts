"use client";

import { useCallback, useEffect, useState } from 'react';
import type { Settings } from '../contexts/SettingsContext';

/** The Launch splash stays at least this long, so it never just flickers. */
export const MIN_LAUNCH_SPLASH_MS = 1000;

/** The "Show splash screen on launch" setting: on in BigBox mode and off in Windowed mode unless set. */
export function isLaunchSplashEnabled(settings: Pick<Settings, 'showLaunchSplash' | 'isFullscreen'>) {
  return settings.showLaunchSplash ?? settings.isFullscreen;
}

// The Launch splash plays once per app session, not each time the Library remounts
// (for example after reimporting a Platform).
let launchSplashSettled = false;

interface LaunchSplashOptions {
  /** Whether the user wants the splash; only read once the settings have loaded. */
  enabled: boolean;
  settingsLoaded: boolean;
  /** Whether the Library has reported it is ready. */
  libraryReady: boolean;
}

/**
 * Decides whether the Launch splash is showing: from when the settings load until the
 * Library is ready, and for at least `MIN_LAUNCH_SPLASH_MS`. `dismiss` ends it early.
 * `appReady` turns true once the Library is ready and the splash has gone.
 */
export function useLaunchSplash({ enabled, settingsLoaded, libraryReady }: LaunchSplashOptions) {
  const [settled, setSettled] = useState(() => launchSplashSettled);
  const [minElapsed, setMinElapsed] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setMinElapsed(true), MIN_LAUNCH_SPLASH_MS);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const visible = !settled && settingsLoaded && enabled && !(libraryReady && minElapsed);

  // Once the splash has ended, or was never wanted, it stays gone for the session.
  if (settingsLoaded && !settled && !visible) {
    setSettled(true);
  }
  useEffect(() => {
    if (settled) launchSplashSettled = true;
  }, [settled]);

  const dismiss = useCallback(() => {
    launchSplashSettled = true;
    setSettled(true);
  }, []);

  return { visible, dismiss, appReady: settingsLoaded && libraryReady && !visible };
}
