'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { useSettings } from '../../contexts/SettingsContext';
import { vic20Layers } from '../../lib/platform-launch';
import { getVic20LaunchSettings } from '../../lib/tauri-bridge';
import type { Vic20Layers, Vic20Overrides, Vic20Resolved } from '../../types/vic20';
import { Vic20OverridesEditor } from './Vic20OverridesEditor';
import { EmulationControllerNavigation } from './EmulationControllerNavigation';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from '../../i18n';

function GameEditor({ gameId, layers, onChange }: { gameId: string; layers: Vic20Layers; onChange: (value: Vic20Overrides) => void }) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<{ key: string; resolved?: Vic20Resolved; inherited?: Vic20Resolved; error?: string }>();
  const key = JSON.stringify(layers);
  const current = preview?.key === key ? preview : undefined;
  useEffect(() => {
    let cancelled = false;
    // The inherited values are what the launch would use with no Emulation override for this game.
    Promise.all([getVic20LaunchSettings(gameId, layers), getVic20LaunchSettings(gameId, { ...layers, game: {} })])
      .then(([resolved, inherited]) => { if (!cancelled) setPreview({ key, resolved, inherited }); })
      .catch(error => { if (!cancelled) setPreview({ key, error: String(error) }); });
    return () => { cancelled = true; };
  }, [gameId, layers, key]);
  return <>
    <Vic20OverridesEditor value={layers.game} scope="game" resolved={current?.resolved} inherited={current?.inherited} onChange={onChange} />
    {!current && <p role="status" className="text-xs text-theme-text-muted">{t('emulation.reading')}</p>}
    {current?.error && <p role="status" className="text-xs text-theme-text-muted">{current.error}</p>}
  </>;
}

export function Vic20GameSettings({ gameId, className }: { gameId: string; className?: string }) {
  const { settings, updateSettings } = useSettings();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const id = useId();
  const preferences = settings.vic20Emulation;
  const layers = useMemo(() => vic20Layers(preferences, gameId), [preferences, gameId]);
  const save = (overrides: Vic20Overrides) => {
    const games = { ...preferences?.games };
    if (Object.keys(overrides).length) games[gameId] = overrides;
    else delete games[gameId];
    updateSettings({ vic20Emulation: { ...preferences, global: preferences?.global ?? {}, games } });
  };
  return <>
    {/* Matches the Detail top bar's other buttons (Library, tabs). */}
    <Button id="vic20-emulation-settings" variant="secondary" size="sm" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
      className={`uppercase tracking-[0.18em] ${className ?? ''}`}>
      <Icon icon={SlidersHorizontal} size="sm" />
      <span>{t('emulation.button')}</span>
    </Button>
    {open && <Dialog title={t('emulation.vic20.dialogTitle')} onClose={() => setOpen(false)}><div id={id} className="space-y-3">
      <EmulationControllerNavigation />
      <GameEditor gameId={gameId} layers={layers} onChange={save} />
      <p className="text-xs text-theme-text-muted">{t('emulation.saved')}</p>
    </div></Dialog>}
  </>;
}
