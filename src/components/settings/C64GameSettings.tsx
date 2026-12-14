'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { useSettings } from '../../contexts/SettingsContext';
import { c64Layers } from '../../lib/platform-launch';
import { getC64LaunchSettings } from '../../lib/tauri-bridge';
import type { C64Layers, C64Overrides, C64Resolved } from '../../types/c64';
import { C64OverridesEditor } from './C64OverridesEditor';
import { useGamepad } from '../../hooks/useGamepad';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from '../../i18n';

function GameEditor({ gameId, layers, onChange }: { gameId: string; layers: C64Layers; onChange: (value: C64Overrides) => void }) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<{ key: string; resolved?: C64Resolved; inherited?: C64Resolved; error?: string }>();
  const key = JSON.stringify(layers);
  const current = preview?.key === key ? preview : undefined;
  useEffect(() => {
    let cancelled = false;
    // The inherited values are what the launch would use with no Emulation override for this game.
    Promise.all([getC64LaunchSettings(gameId, layers), getC64LaunchSettings(gameId, { ...layers, game: {} })])
      .then(([resolved, inherited]) => { if (!cancelled) setPreview({ key, resolved, inherited }); })
      .catch(error => { if (!cancelled) setPreview({ key, error: String(error) }); });
    return () => { cancelled = true; };
  }, [gameId, layers, key]);
  return <>
    <C64OverridesEditor value={layers.game} scope="game" resolved={current?.resolved} inherited={current?.inherited} onChange={onChange} />
    {!current && <p role="status" className="text-xs text-theme-text-muted">{t('emulation.reading')}</p>}
    {current?.error && <p role="status" className="text-xs text-theme-text-muted">{current.error}</p>}
  </>;
}

/** Controller navigation inside the Dialog: D-pad moves between controls, Left/Right/A change a select, A presses a button. */
function ControllerNavigation() {
  useGamepad({ onButtonDown: button => {
    const elements = Array.from(document.activeElement?.closest('[role="dialog"]')?.querySelectorAll<HTMLElement>('select:not(:disabled), button:not(:disabled)') ?? []);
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
  const { t } = useTranslation();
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
    {/* Matches the Detail top bar's other buttons (Library, tabs). */}
    <Button id="c64-emulation-settings" variant="secondary" size="sm" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
      className={`uppercase tracking-[0.18em] ${className ?? ''}`}>
      <Icon icon={SlidersHorizontal} size="sm" />
      <span>{t('emulation.button')}</span>
    </Button>
    {open && <Dialog title={t('emulation.dialogTitle')} onClose={() => setOpen(false)}><div id={id} className="space-y-3">
      <ControllerNavigation />
      <GameEditor gameId={gameId} layers={layers} onChange={save} />
      <p className="text-xs text-theme-text-muted">{t('emulation.saved')}</p>
    </div></Dialog>}
  </>;
}
