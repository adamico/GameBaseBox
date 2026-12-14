import { useGamepad } from '../../hooks/useGamepad';

/**
 * Controller navigation inside an Emulation settings Dialog: D-pad moves between
 * controls, Left/Right/A change a select, A presses a button. The Dialog itself
 * closes on B.
 */
export function EmulationControllerNavigation() {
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
