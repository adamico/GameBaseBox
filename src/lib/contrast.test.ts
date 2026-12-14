import { describe, expect, it } from 'vitest';
import { composite, contrastRatio, parseColor } from './contrast';

describe('WCAG contrast', () => {
  it('rates black on white at 21:1 and a colour on itself at 1:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#7074c1', '#7074c1')).toBeCloseTo(1, 5);
  });

  it('matches published reference ratios', () => {
    // WebAIM contrast checker: #777777 on white is 4.48:1, #767676 is 4.54:1.
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });

  it('reads rgb() and rgba() as the browser reports them', () => {
    expect(parseColor('rgb(10, 15, 21)')).toEqual({ r: 10, g: 15, b: 21, a: 1 });
    expect(parseColor('rgba(255, 255, 255, 0.14)')).toEqual({ r: 255, g: 255, b: 255, a: 0.14 });
    expect(parseColor('#c0c1ff')).toEqual({ r: 192, g: 193, b: 255, a: 1 });
  });

  it('composites a translucent colour over what is underneath', () => {
    expect(composite('rgba(0, 0, 0, 0.5)', '#ffffff')).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
    // Half-transparent white text on black reads like mid grey, not like white.
    expect(contrastRatio('rgba(255, 255, 255, 0.5)', '#000000')).toBeCloseTo(contrastRatio('rgb(127.5, 127.5, 127.5)', '#000000'), 5);
  });
});
