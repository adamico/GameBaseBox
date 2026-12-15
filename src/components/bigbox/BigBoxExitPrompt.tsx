"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { useGamepad } from '../../hooks/useGamepad';
import { usePopupOpenSound } from '../../hooks/usePopupOpenSound';
import { useTranslation } from '../../i18n';
import { Button, FOCUS_RING } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/Icon';

type ExitPromptFocus = 'checkbox' | 'cancel' | 'exit';

interface BigBoxExitPromptProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: (dontAskAgain: boolean) => void;
  onGamepadInput: () => void;
}

function ExitPromptBody({
  onCancel,
  onConfirm,
  onGamepadInput,
}: Omit<BigBoxExitPromptProps, 'isOpen'>) {
  const { t } = useTranslation();
  const [focusTarget, setFocusTarget] = useState<ExitPromptFocus>('exit');
  const [dontAskAgain, setDontAskAgain] = useState(false);
  const controls = useRef<Record<ExitPromptFocus, HTMLButtonElement | null>>({ checkbox: null, cancel: null, exit: null });

  // Focus follows the highlighted control, so keyboard, controller and Tab agree.
  useEffect(() => {
    controls.current[focusTarget]?.focus();
  }, [focusTarget]);

  const verticalMove = () => setFocusTarget((current) => (current === 'checkbox' ? 'exit' : 'checkbox'));
  const leftMove = () => setFocusTarget((current) => (current === 'exit' ? 'cancel' : current));
  const rightMove = () => setFocusTarget((current) => (current === 'cancel' ? 'exit' : current));
  const activate = () => {
    if (focusTarget === 'checkbox') setDontAskAgain((current) => !current);
    else if (focusTarget === 'cancel') onCancel();
    else onConfirm(dontAskAgain);
  };

  // B is handled by the Dialog, which closes through onCancel.
  useGamepad({
    onButtonDown: (button) => {
      onGamepadInput();
      if (button === 'UP' || button === 'DOWN') verticalMove();
      if (button === 'LEFT') leftMove();
      if (button === 'RIGHT') rightMove();
      if (button === 'A') activate();
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const action = {
      ArrowUp: verticalMove,
      ArrowDown: verticalMove,
      ArrowLeft: leftMove,
      ArrowRight: rightMove,
      Enter: activate,
    }[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  const focusRing = (target: ExitPromptFocus) => ({
    ref: (element: HTMLButtonElement | null) => { controls.current[target] = element; },
    onFocus: () => setFocusTarget(target),
  });

  return (
    <div onKeyDown={handleKeyDown}>
      <div className="mb-2 text-[11px] font-black uppercase tracking-[0.32em] text-theme-text-muted">
        {t('bigbox.exitTitle')}
      </div>
      <p className="mb-6 max-w-[560px] text-base leading-7 text-theme-text-muted">
        {t('bigbox.exitMessage')}
      </p>

      <button
        type="button"
        aria-pressed={dontAskAgain}
        onClick={() => setDontAskAgain((current) => !current)}
        {...focusRing('checkbox')}
        className={`mb-6 flex w-full items-center gap-4 rounded-theme-lg border border-theme-outline bg-theme-surface px-5 py-4 text-left transition-colors hover:bg-[var(--theme-primary-container)] ${FOCUS_RING}`}
      >
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-theme border ${
            dontAskAgain ? 'border-theme-primary bg-[var(--theme-primary-container)] text-theme-text' : 'border-theme-outline text-transparent'
          }`}
        >
          <Icon icon={Check} />
        </span>
        <span className="text-sm font-black uppercase tracking-[0.18em] text-theme-text">{t('common.disabled')}</span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs font-black uppercase tracking-[0.22em] text-theme-text-muted">
          <span>A {t('common.select')}</span>
          <span>B {t('common.cancel')}</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onCancel} {...focusRing('cancel')}>
            {t('bigbox.cancelExit')}
          </Button>
          <Button variant="destructive" onClick={() => onConfirm(dontAskAgain)} {...focusRing('exit')}>
            {t('common.exitApplication')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function BigBoxExitPrompt({ isOpen, ...bodyProps }: BigBoxExitPromptProps) {
  const { t } = useTranslation();
  usePopupOpenSound(isOpen, 'bigbox-exit-prompt');
  if (!isOpen) {
    return null;
  }
  return (
    <Dialog title={`${t('common.exitApplication')}?`} onClose={bodyProps.onCancel} className="max-w-[760px]">
      <ExitPromptBody {...bodyProps} />
    </Dialog>
  );
}
