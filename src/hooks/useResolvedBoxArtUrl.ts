"use client";

import { useEffect, useState } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { getAssetUrl, isTauri, resolveMediaPath as resolveNativeMediaPath } from '../lib/tauri-bridge';
import type { Game } from '../types/game';

const COVER_ART_URL_CACHE = new Map<string, Promise<string | null>>();

function normalizePath(path: string) {
  return path.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\/+/, '');
}

/** Whether the browser can actually display the image at `url`. */
function loadsAsImage(url: string): Promise<boolean> {
  if (typeof Image === 'undefined') return Promise.resolve(true);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 0);
    image.onerror = () => resolve(false);
    image.src = url;
  });
}

function getResolvedCoverArtUrl(basePath: string, relativePath: string) {
  const cacheKey = `${basePath}|${relativePath}`;
  const cached = COVER_ART_URL_CACHE.get(cacheKey);
  if (cached) {
    return cached;
  }

  const promise = (async () => {
    let url: string;
    if (!isTauri()) {
      // In browser dev mode there's no disk check; the load check below decides.
      url = `${basePath}/${normalizePath(relativePath)}`;
    } else {
      const resolved = await resolveNativeMediaPath(basePath, normalizePath(relativePath));
      if (!resolved.exists) {
        return null;
      }
      url = await getAssetUrl(resolved.absolute_path);
    }
    // A file that exists can still fail to display (unreadable, not an image,
    // blocked asset URL). Without this check the cover showed its alt text.
    return (await loadsAsImage(url)) ? url : null;
  })().catch(() => null);

  COVER_ART_URL_CACHE.set(cacheKey, promise);
  return promise;
}

type ResolvedBoxArtGame = Pick<Game, 'boxFrontFilename' | 'coverPath'>;

export function useResolvedBoxArtUrl(game: ResolvedBoxArtGame, fallbackUrl = '') {
  const { settings } = useSettings();
  const activePlatformFolders = settings.platformSettings[settings.activePlatformId]?.folders;
  const activePlatformExtrasPath = activePlatformFolders?.extrasPath ?? '';
  const activePlatformScreenshotsPath = activePlatformFolders?.screenshotsPath ?? '';

  const [artUrl, setArtUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadArt() {
      // 1. Try to load cover path (Atari-style) if available
      if (game.coverPath && activePlatformExtrasPath.trim()) {
        const resolvedCoverUrl = await getResolvedCoverArtUrl(activePlatformExtrasPath.trim(), game.coverPath);
        if (!cancelled && resolvedCoverUrl) {
          setArtUrl(resolvedCoverUrl);
          return;
        }
      }

      // 2. Try to load boxFrontFilename (C64-style) if available
      if (game.boxFrontFilename && activePlatformScreenshotsPath.trim()) {
        const resolvedBoxUrl = await getResolvedCoverArtUrl(activePlatformScreenshotsPath.trim(), game.boxFrontFilename);
        if (!cancelled && resolvedBoxUrl) {
          setArtUrl(resolvedBoxUrl);
          return;
        }
      }

      if (!cancelled) {
        setArtUrl(fallbackUrl || null);
      }
    }

    void loadArt();

    return () => {
      cancelled = true;
    };
  }, [activePlatformExtrasPath, activePlatformScreenshotsPath, fallbackUrl, game.boxFrontFilename, game.coverPath]);

  return artUrl;
}
