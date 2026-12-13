"use client";

import { useRef, useState, type KeyboardEvent } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useTranslation } from '../../i18n/I18nContext';
import { Dialog } from '../ui/Dialog';
import { FOCUS_RING } from '../ui/Button';
import { Icon } from '../ui/Icon';

type ReimportChoice = 'cancel' | 'confirm';

interface ReimportConfirmDialogProps {
  platformName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Warning shown before reimporting a platform's MDB. Like every Dialog it closes
 * (cancels) on Esc, a click outside, Close and controller B. Left and right pick
 * Cancel or Continue, and Enter or controller A activates the pick.
 */
export function ReimportConfirmDialog({ platformName, onCancel, onConfirm }: ReimportConfirmDialogProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [choice, setChoice] = useState<ReimportChoice>('cancel');
  const buttons = useRef<Partial<Record<ReimportChoice, HTMLButtonElement | null>>>({});
  const buttonShape = theme.effects.steppedBorders ? 'border-2' : 'rounded-theme-md border';

  const pick = (next: ReimportChoice) => {
    setChoice(next);
    buttons.current[next]?.focus();
  };
  const activate = () => (choice === 'confirm' ? onConfirm : onCancel)();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') pick('cancel');
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') pick('confirm');
    else if (event.key === 'Enter') activate();
    else return;
    event.preventDefault();
  };

  const handleButton = (button: string) => {
    if (button === 'LEFT' || button === 'UP') pick('cancel');
    if (button === 'RIGHT' || button === 'DOWN') pick('confirm');
    if (button === 'A') activate();
  };

  return (
    <Dialog title={t('settings.reimport.dialogTitle', { platform: platformName })} onClose={onCancel} onControllerButton={handleButton} className="max-w-lg">
      <div data-testid="reimport-confirm-dialog" onKeyDown={handleKeyDown}>
        <div className="mb-2 flex items-center gap-3 text-xs font-black uppercase tracking-[0.2em] text-amber-400">
          <Icon icon={TriangleAlert} size="sm" />
          <span>{t('settings.reimport.sectionTitle')}</span>
        </div>
        <p className="mt-4 text-sm leading-7 text-theme-text">
          {t('settings.reimport.dialogBody', { platform: platformName })}
        </p>
        <p className="mt-3 text-sm leading-7 text-theme-text-muted">{t('settings.reimport.dialogKept')}</p>
        <p className="mt-3 text-sm leading-7 text-theme-text-muted">{t('settings.reimport.dialogSafety')}</p>

        <div className="mt-8 flex flex-col justify-end gap-3 sm:flex-row">
          <button
            ref={(element) => { buttons.current.cancel = element; }}
            type="button"
            onClick={onCancel}
            onFocus={() => setChoice('cancel')}
            className={`${buttonShape} ${FOCUS_RING} px-5 py-3 text-xs font-black uppercase tracking-[0.18em] transition-all ${
              choice === 'cancel'
                ? 'border-theme-primary bg-theme-primary text-theme-background'
                : 'border-theme-outline/30 bg-theme-surface/50 text-theme-text-muted'
            }`}
          >
            {t('common.cancel')}
          </button>
          <button
            ref={(element) => { buttons.current.confirm = element; }}
            type="button"
            onClick={onConfirm}
            onFocus={() => setChoice('confirm')}
            className={`${buttonShape} ${FOCUS_RING} px-5 py-3 text-xs font-black uppercase tracking-[0.18em] transition-all ${
              choice === 'confirm'
                ? 'border-amber-400 bg-amber-400 text-black'
                : 'border-amber-500/60 bg-amber-500/10 text-amber-400'
            }`}
          >
            {t('settings.reimport.confirm')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
