'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { useSettings } from '../../contexts/SettingsContext';
import { c64Layers } from '../../lib/platform-launch';
import { getC64LaunchSettings } from '../../lib/tauri-bridge';
import type { C64Layers, C64Overrides, C64Resolved } from '../../types/c64';
import { C64OverridesEditor } from './C64OverridesEditor';
import { useGamepad } from '../../hooks/useGamepad';
import { Dialog } from '../ui/Dialog';

function GameEditor({ gameId, layers, onChange }: { gameId: string; layers: C64Layers; onChange: (value: C64Overrides) => void }) {
  const [preview, setPreview] = useState<{ key: string; resolved?: C64Resolved; error?: string }>();
  const key = JSON.stringify(layers);
  const resolved = preview?.key === key ? preview.resolved : undefined;
  const error = preview?.key === key ? preview.error : undefined;
  useEffect(() => {
    let cancelled = false;
    getC64LaunchSettings(gameId, layers).then(value => { if (!cancelled) setPreview({ key, resolved: value }); }).catch(error => { if (!cancelled) setPreview({ key, error: String(error) }); });
    return () => { cancelled = true; };
  }, [gameId, layers, key]);
  return <>
    <C64OverridesEditor value={layers.game} scope="game" resolved={resolved} onChange={onChange} />
    {!resolved && !error && <p role="status" className="text-xs text-theme-text-muted">Reading game settings…</p>}
    {error && <p role="status" className="text-xs text-theme-text-muted">{error}</p>}
  </>;
}

/** Controller navigation inside the Dialog: D-pad moves between controls, Left/Right/A change a select, A presses a button. */
function ControllerNavigation() {
  useGamepad({ onButtonDown: button => {
    const elements = Array.from(document.activeElement?.closest('[role="dialog"]')?.querySelectorAll<HTMLElement>('select, button') ?? []);
    const index = elements.indexOf(document.activeElement as HTMLElement);
    if (button === 'UP' || button === 'DOWN') elements[(index + (button === 'UP' ? -1 : 1) + elements.length) % elements.length]?.focus();
    if (['LEFT', 'RIGHT', 'A'].includes(button)) {
      const active = document.activeElement;
      if (active instanceof HTMLSelectElement) {
        active.selectedIndex = (active.selectedIndex + (button === 'LEFT' ? -1 : 1) + active.options.length) % active.options.length;
        active.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (button === 'A' && active instanceof HTMLButtonElement) active.click();
    }
  } });
  return null;
}

export function C64GameSettings({ gameId, className }: { gameId: string; className?: string }) {
  const { settings, updateSettings } = useSettings();
  const [open, setOpen] = useState(false);
  const id = useId();
  const preferences = settings.c64Emulation;
  const layers = useMemo(() => c64Layers(preferences, gameId), [preferences, gameId]);
  const save = (overrides: C64Overrides) => {
    const games = { ...preferences?.games };
    if (Object.keys(overrides).length) games[gameId] = overrides;
    else delete games[gameId];
    updateSettings({ c64Emulation: { ...preferences, global: preferences?.global ?? {}, games } });
  };
  return <>
    <button id="c64-emulation-settings" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
      className={`min-h-11 rounded-theme border border-theme-outline-variant bg-theme-surface/60 px-3 text-xs font-semibold text-theme-text focus-visible:outline-2 focus-visible:outline-theme-primary ${className ?? ''}`}>Emulation settings</button>
    {open && <Dialog title="C64 emulation settings" onClose={() => setOpen(false)}><div id={id} className="space-y-3">
      <ControllerNavigation />
      <GameEditor gameId={gameId} layers={layers} onChange={save} />
      <p className="text-xs text-theme-text-muted">Saved automatically. Overrides stay separate from imported GameBase data and do not affect embedded play.</p>
    </div></Dialog>}
  </>;
}
