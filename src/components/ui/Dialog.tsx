"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { GamepadLayerContext, pushGamepadLayer, useGamepad } from '../../hooks/useGamepad';
import { useTranslation } from '../../i18n';
import { Button } from './Button';
import { Icon } from './Icon';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]';

/** Controls Tab can reach, in order; skips roving-tabindex options at -1. */
function tabStops(root: HTMLElement | null) {
  return Array.from(root?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((element) => element.tabIndex >= 0);
}

interface DialogProps {
  /** Accessible name, shown as the Dialog's heading. */
  title: ReactNode;
  /** Called on Esc, a click outside, the Close button and controller B. */
  onClose: () => void;
  children: ReactNode;
  /** Extra classes for the panel, for example a width. A `max-w-` or `max-h-` here replaces the default. */
  className?: string;
  /**
   * Opens the Dialog as a popover under this element instead of centred, with
   * no dimmed backdrop. It still closes and keeps focus like any Dialog.
   */
  anchor?: HTMLElement | null;
  /**
   * Controller buttons other than B, which always closes. A Dialog's owner
   * passes them here because its own `useGamepad` sits outside the Dialog's
   * controller layer and receives nothing while the Dialog is open.
   */
  onControllerButton?: (button: string) => void;
}

const POPOVER_GAP = 6;
const VIEWPORT_MARGIN = 8;

/** Default size of a centred Dialog, leaving out whatever `className` sets itself. */
function centredSize(className: string) {
  return [
    'w-full',
    /(^|\s)max-h-/.test(className) ? '' : 'max-h-[85vh]',
    /(^|\s)max-w-/.test(className) ? '' : 'max-w-lg',
  ].join(' ');
}

function ControllerInput({ onClose, onButton }: { onClose: () => void; onButton?: (button: string) => void }) {
  useGamepad({
    onButtonDown: (button) => {
      if (button === 'B') onClose();
      else onButton?.(button);
    },
  });
  return null;
}

/**
 * The one Dialog. Render it while it is open and unmount it to close it.
 *
 * - Renders in a portal on `document.body`, because the header's blur effect
 *   traps fixed-position content.
 * - Closes on Esc, a click outside, the Close icon button and controller B.
 * - Keeps Tab inside, and keyboard events from reaching window listeners
 *   underneath. Focus moves to the first control in the content (unless the
 *   content already focused one) and returns to the opener on close.
 * - Opens a controller layer: `useGamepad` listeners rendered inside receive
 *   buttons, and nothing underneath does.
 */
export function Dialog({ title, onClose, children, className = '', anchor = null, onControllerButton }: DialogProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  // Read during the first render, before any child effect can move focus.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null));
  const [layer] = useState(() => Symbol('dialog'));

  useEffect(() => pushGamepadLayer(layer), [layer]);

  useLayoutEffect(() => {
    const element = panel.current;
    if (!anchor || !element) return;
    const place = () => {
      const opener = anchor.getBoundingClientRect();
      const top = opener.bottom + POPOVER_GAP;
      const rightmost = window.innerWidth - element.offsetWidth - VIEWPORT_MARGIN;
      element.style.left = `${Math.max(VIEWPORT_MARGIN, Math.min(opener.left, rightmost))}px`;
      element.style.top = `${top}px`;
      element.style.maxHeight = `${window.innerHeight - top - VIEWPORT_MARGIN}px`;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [anchor]);

  useEffect(() => {
    if (!panel.current?.contains(document.activeElement)) {
      (tabStops(content.current)[0] ?? closeButton.current)?.focus();
    }
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'Tab') {
      const controls = tabStops(panel.current);
      const first = controls[0];
      const last = controls.at(-1);
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.current?.contains(active))) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (active === last || !panel.current?.contains(active))) {
        event.preventDefault();
        first?.focus();
      }
    }
  };

  return createPortal(
    <GamepadLayerContext.Provider value={layer}>
      <ControllerInput onClose={onClose} onButton={onControllerButton} />
      <div
        className={`fixed inset-0 z-[120] ${anchor ? '' : 'flex items-center justify-center bg-black/70 p-4'}`}
        onMouseDown={(event) => {
          if (event.target !== event.currentTarget) return;
          // Without this the press would blur the opener that closing refocuses.
          event.preventDefault();
          onClose();
        }}
        onKeyDown={handleKeyDown}
        data-testid="dialog-backdrop"
      >
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={`flex flex-col rounded-theme-xl border border-theme-outline bg-theme-background p-5 text-theme-text shadow-xl ${
            anchor ? 'fixed max-w-[calc(100vw-16px)]' : centredSize(className)
          } ${className}`}
        >
          <div className="mb-4 flex shrink-0 items-center justify-between gap-4">
            <h2 id={titleId} className="text-base font-bold">{title}</h2>
            <Button ref={closeButton} variant="icon" size="sm" aria-label={t('common.close')} onClick={onClose}>
              <Icon icon={X} />
            </Button>
          </div>
          {/* Room on the right for the scrollbar. WebKitGTK and macOS draw overlay
              scrollbars on top of the content (scrollbar-gutter doesn't apply to
              them), so the padding is what keeps the bar off the controls. */}
          <div ref={content} className="-mr-3 min-h-0 flex-1 overflow-y-auto pr-4 [scrollbar-gutter:stable]">
            {children}
          </div>
        </div>
      </div>
    </GamepadLayerContext.Provider>,
    document.body,
  );
}
