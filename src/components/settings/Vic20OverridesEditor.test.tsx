import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Vic20OverridesEditor } from './Vic20OverridesEditor';
import type { Vic20Resolved } from '../../types/vic20';

const resolved = (overrides: Partial<Vic20Resolved> = {}): Vic20Resolved => ({
  region: { value: null, source: 'Emulator default' },
  memory: { value: 'none', source: 'Database (unexpanded)' },
  trueDrive: { value: null, source: 'Emulator default' },
  virtualDevices: { value: null, source: 'Emulator default' },
  cartridge: null,
  warnings: [],
  ...overrides,
});

describe('VIC-20 override controls', () => {
  it('offers automatic values globally and explicit region, memory, and drive settings', () => {
    const onChange = vi.fn();
    render(<Vic20OverridesEditor value={{}} onChange={onChange} scope="global" />);
    const region = screen.getByLabelText('Region');
    expect((region as HTMLSelectElement).selectedOptions[0].textContent).toBe('Automatic (from each game)');
    fireEvent.change(region, { target: { value: 'pal' } });
    expect(onChange).toHaveBeenCalledWith({ region: 'pal' });
    fireEvent.change(screen.getByLabelText('Memory expansion'), { target: { value: '16k' } });
    expect(onChange).toHaveBeenLastCalledWith({ memory: '16k' });
    fireEvent.change(screen.getByLabelText('Accurate disk drive'), { target: { value: 'false' } });
    expect(onChange).toHaveBeenLastCalledWith({ trueDrive: false });
  });

  it('removes a game override when choosing the default and names the cartridge mapping', () => {
    const onChange = vi.fn();
    render(
      <Vic20OverridesEditor value={{ region: 'pal', memory: '8k' }} onChange={onChange} scope="game"
        resolved={resolved({
          region: { value: 'pal', source: 'Game override' },
          memory: { value: '8k', source: 'Game override' },
          cartridge: '$2000 + $A000',
        })} />,
    );
    expect(screen.getByText('Cartridge: $2000 + $A000, from the game’s GameBase launch instructions')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Region'), { target: { value: '' } });
    expect(onChange).toHaveBeenCalledWith({ memory: '8k' });
  });

  it('names each inherited value and where an effective value comes from', () => {
    render(<Vic20OverridesEditor value={{}} onChange={vi.fn()} scope="game"
      inherited={resolved({ region: { value: 'ntsc', source: 'Database' } })}
      resolved={resolved({ region: { value: 'ntsc', source: 'Database' }, memory: { value: '1,2', source: 'GEMUS' }, virtualDevices: { value: true, source: 'Derived from true-drive' } })} />);
    expect((screen.getByLabelText('Region') as HTMLSelectElement).selectedOptions[0].textContent).toBe('Default: NTSC');
    expect((screen.getByLabelText('Memory expansion') as HTMLSelectElement).selectedOptions[0].textContent).toBe('Default: Unexpanded');
    expect((screen.getByLabelText('Accurate disk drive') as HTMLSelectElement).selectedOptions[0].textContent).toBe('Default: emulator’s choice');
    expect(screen.getByText('Effective: NTSC, from the GameBase database')).toBeTruthy();
    expect(screen.getByText('Effective: Blocks 1,2, from the game’s GameBase launch instructions')).toBeTruthy();
    expect(screen.getByText('Effective: On, follows Accurate disk drive')).toBeTruthy();
    expect(screen.getByText('Effective: the emulator’s own default')).toBeTruthy();
  });

  it('resets all game overrides with one action, and only when there is one', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Vic20OverridesEditor value={{ region: 'pal', memory: '16k' }} onChange={onChange} scope="game" />);
    fireEvent.click(screen.getByRole('button', { name: 'Reset overrides' }));
    expect(onChange).toHaveBeenCalledWith({});
    onChange.mockClear();
    rerender(<Vic20OverridesEditor value={{}} onChange={onChange} scope="game" />);
    const reset = screen.getByRole('button', { name: 'Reset overrides' });
    expect(reset.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(reset);
    expect(onChange).not.toHaveBeenCalled();
  });
});
