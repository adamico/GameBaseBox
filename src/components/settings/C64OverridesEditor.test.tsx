import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { C64OverridesEditor } from './C64OverridesEditor';
import type { C64Resolved } from '../../types/c64';

const resolved = (overrides: Partial<C64Resolved> = {}): C64Resolved => ({
  region: { value: null, source: 'Emulator default' },
  trueDrive: { value: null, source: 'Emulator default' },
  virtualDevices: { value: null, source: 'Emulator default' },
  reu: { value: null, source: 'Emulator default' },
  rom: { value: null, source: 'Emulator default' },
  warnings: [],
  ...overrides,
});

describe('C64 override controls', () => {
  it('offers automatic values globally and explicit region and drive settings', () => {
    const onChange = vi.fn();
    render(<C64OverridesEditor value={{}} onChange={onChange} scope="global" />);
    const region = screen.getByLabelText('Region');
    expect((region as HTMLSelectElement).selectedOptions[0].textContent).toBe('Automatic (from each game)');
    fireEvent.change(region, { target: { value: 'ntsc' } });
    expect(onChange).toHaveBeenCalledWith({ region: 'ntsc' });
    fireEvent.change(screen.getByLabelText('Accurate disk drive'), { target: { value: 'false' } });
    expect(onChange).toHaveBeenLastCalledWith({ trueDrive: false });
  });

  it('removes a game override when choosing the default and preserves other choices', () => {
    const onChange = vi.fn();
    render(<C64OverridesEditor value={{ region: 'pal', reu: 512 }} onChange={onChange} scope="game" />);
    fireEvent.change(screen.getByLabelText('Region'), { target: { value: '' } });
    expect(onChange).toHaveBeenCalledWith({ reu: 512 });
  });

  it('names each inherited value and where an effective value comes from', () => {
    render(<C64OverridesEditor value={{}} onChange={vi.fn()} scope="game"
      inherited={resolved({ region: { value: 'pal', source: 'Database' }, reu: { value: 512, source: 'GEMUS' } })}
      resolved={resolved({ region: { value: 'pal', source: 'Database' }, reu: { value: 512, source: 'GEMUS' }, virtualDevices: { value: false, source: 'Derived from true-drive' } })} />);
    expect((screen.getByLabelText('Region') as HTMLSelectElement).selectedOptions[0].textContent).toBe('Default: PAL');
    expect((screen.getByLabelText('Extra memory (REU)') as HTMLSelectElement).selectedOptions[0].textContent).toBe('Default: 512 KB');
    expect((screen.getByLabelText('Keyboard ROM') as HTMLSelectElement).selectedOptions[0].textContent).toBe('Default: emulator’s choice');
    expect(screen.getByText('Effective: PAL, from the GameBase database')).toBeTruthy();
    expect(screen.getByText('Effective: 512 KB, from the game’s GameBase launch instructions')).toBeTruthy();
    expect(screen.getByText('Effective: Off, follows Accurate disk drive')).toBeTruthy();
    expect(screen.getAllByText('Effective: the emulator’s own default')).toHaveLength(2);
  });

  it('resets all game overrides with one action, and only when there is one', () => {
    const onChange = vi.fn();
    const { rerender } = render(<C64OverridesEditor value={{ region: 'pal', trueDrive: true }} onChange={onChange} scope="game" />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset overrides' }));
    expect(onChange).toHaveBeenCalledWith({});
    onChange.mockClear();
    rerender(<C64OverridesEditor value={{}} onChange={onChange} scope="game" />);
    const reset = screen.getByRole('button', { name: 'Reset overrides' });
    expect(reset.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(reset);
    expect(onChange).not.toHaveBeenCalled();
  });
});
