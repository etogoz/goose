import { describe, expect, it } from 'vitest';
import { parseCustomTheme, serializeCustomTheme, slugifyThemeName } from './theme-schema';
import type { CustomTheme } from './theme-schema';

const validTheme: CustomTheme = {
  schemaVersion: 1,
  id: 'obsidian',
  name: 'Obsidian',
  baseVariant: 'dark',
  tokens: {
    '--color-background-primary': '#15151b',
    '--color-text-primary': '#f5f3ff',
  },
};

describe('custom theme schema', () => {
  it('accepts and serializes a valid theme', () => {
    expect(parseCustomTheme(validTheme)).toEqual(validTheme);
    expect(JSON.parse(serializeCustomTheme(validTheme))).toEqual(validTheme);
  });

  it('rejects reserved ids and unsafe values', () => {
    expect(() => parseCustomTheme({ ...validTheme, id: 'dark' })).toThrow();
    expect(() => parseCustomTheme({ ...validTheme, id: 'constructor' })).toThrow();
    expect(() =>
      parseCustomTheme({
        ...validTheme,
        tokens: { '--color-background-primary': 'url(https://example.com)' },
      })
    ).toThrow();
    expect(() =>
      parseCustomTheme({
        ...validTheme,
        tokens: { '--font-sans': 'serif' },
      })
    ).toThrow();
  });

  it('rejects unknown fields and empty palettes', () => {
    expect(() => parseCustomTheme({ ...validTheme, unexpected: true })).toThrow();
    expect(() => parseCustomTheme({ ...validTheme, tokens: {} })).toThrow();
  });

  it('creates readable ids from names', () => {
    expect(slugifyThemeName('Forêt & Lumière')).toBe('foret-lumiere');
    expect(slugifyThemeName('Dark')).toBe('custom-dark');
    expect(slugifyThemeName('***')).toBe('custom-theme');
  });
});
