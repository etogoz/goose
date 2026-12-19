import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  createThemeFromPalette,
  extractPalette,
  getContrastIssues,
  hexToRgb,
  mixColors,
} from './theme-palette';
import { darkTokens, lightTokens } from './theme-tokens';

function solidPixels(colors: Array<[number, number, number]>, repeat = 1): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(colors.length * repeat * 4);
  let offset = 0;
  for (let index = 0; index < repeat; index += 1) {
    for (const [r, g, b] of colors) {
      pixels[offset] = r;
      pixels[offset + 1] = g;
      pixels[offset + 2] = b;
      pixels[offset + 3] = 255;
      offset += 4;
    }
  }
  return pixels;
}

describe('color utilities', () => {
  it('converts and mixes colors', () => {
    expect(hexToRgb('#ff0080')).toEqual({ r: 255, g: 0, b: 128 });
    expect(hexToRgb('transparent')).toBeNull();
    expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('calculates WCAG contrast', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBe(21);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
  });
});

describe('palette extraction', () => {
  it('extracts dominant colors from pixels', () => {
    const pixels = solidPixels(
      [
        [255, 0, 0],
        [0, 0, 255],
      ],
      4
    );
    expect(extractPalette(pixels, 2)).toEqual(['#ff0000', '#0000ff']);
  });

  it('ignores transparent pixels', () => {
    const pixels = solidPixels([[255, 0, 0]]);
    pixels[3] = 0;
    expect(extractPalette(pixels, 2).length).toBeGreaterThanOrEqual(4);
  });
});

describe('theme generation', () => {
  it('creates readable dark and light themes', () => {
    const palette = ['#ffffff', '#000000', '#ff0000', '#8055c7'];
    const dark = createThemeFromPalette('Forêt', palette, 'dark');
    const light = createThemeFromPalette('Forêt', palette, 'light');

    expect(dark.id).toBe('foret');
    expect(dark.baseVariant).toBe('dark');
    expect(
      contrastRatio(dark.tokens['--color-text-primary'], dark.tokens['--color-background-primary'])
    ).toBeGreaterThanOrEqual(7);
    expect(
      contrastRatio(
        light.tokens['--color-text-primary'],
        light.tokens['--color-background-primary']
      )
    ).toBeGreaterThanOrEqual(7);
  });

  it('normalizes colors with an alpha channel', () => {
    const theme = createThemeFromPalette(
      'Alpha',
      ['#ff000080', '#00000080', '#ffffffff', '#00ff00ff'],
      'dark'
    );
    for (const value of Object.values(theme.tokens)) {
      expect(value).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('reports insufficient contrast', () => {
    const theme = createThemeFromPalette('Test', ['#777777'], 'light');
    theme.tokens['--color-text-primary'] = '#777777';
    theme.tokens['--color-background-primary'] = '#777777';

    const issues = getContrastIssues(theme, lightTokens);
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          foregroundToken: '--color-text-primary',
          backgroundToken: '--color-background-primary',
          ratio: 1,
        }),
      ])
    );
    expect(getContrastIssues(theme, darkTokens).length).toBeGreaterThan(0);
  });
});
