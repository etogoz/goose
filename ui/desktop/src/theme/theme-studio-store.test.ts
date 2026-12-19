import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  getStoredActiveThemeId,
  loadCustomThemes,
  persistCustomThemes,
  restoreCustomThemes,
  setStoredActiveThemeId,
} from './theme-studio-store';
import {
  applyThemeTokens,
  buildMcpHostStyles,
  getThemeDefinition,
  registerCustomTheme,
  themes,
  unregisterCustomTheme,
} from './theme-tokens';
import type { CustomTheme } from './theme-schema';

const theme: CustomTheme = {
  schemaVersion: 1,
  id: 'obsidian',
  name: 'Obsidian',
  baseVariant: 'dark',
  tokens: {
    '--color-background-primary': '#15151b',
    '--color-text-primary': '#f5f3ff',
  },
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  for (const id of Object.keys(themes)) {
    unregisterCustomTheme(id);
  }
  localStorage.clear();
  document.documentElement.removeAttribute('style');
});

describe('Theme Studio storage', () => {
  it('persists, restores and selects custom themes', () => {
    persistCustomThemes({ obsidian: theme });
    expect(loadCustomThemes()).toEqual({ obsidian: theme });

    unregisterCustomTheme(theme.id);
    expect(themes[theme.id]).toBeUndefined();

    const restored = restoreCustomThemes();
    expect(restored).toEqual({ obsidian: theme });
    expect(themes[theme.id].tokens['--color-background-primary']).toBe('#15151b');

    setStoredActiveThemeId(theme.id);
    expect(getStoredActiveThemeId(restored)).toBe(theme.id);
  });

  it('unregisters deleted themes and ignores invalid stored data', () => {
    persistCustomThemes({ obsidian: theme });
    persistCustomThemes({});
    expect(themes[theme.id]).toBeUndefined();

    localStorage.setItem('theme-studio.themes', '{invalid');
    expect(loadCustomThemes()).toEqual({});
  });
});

describe('custom theme registration', () => {
  it('merges partial colors with the base variant and filters unknown tokens', () => {
    registerCustomTheme({
      ...theme,
      tokens: {
        ...theme.tokens,
        '--color-not-a-real-token': '#ffffff',
      },
    });

    const definition = getThemeDefinition(theme.id);
    expect(definition.variant).toBe('dark');
    expect(definition.tokens['--color-background-primary']).toBe('#15151b');
    expect(definition.tokens['--color-text-secondary']).toBe(
      getThemeDefinition('dark').tokens['--color-text-secondary']
    );
    expect(Object.hasOwn(definition.tokens, '--color-not-a-real-token')).toBe(false);
  });

  it('applies custom tokens and emits concrete MCP colors', () => {
    registerCustomTheme(theme);
    applyThemeTokens(theme.id);

    expect(document.documentElement.style.getPropertyValue('--color-background-primary')).toBe(
      '#15151b'
    );
    const styles = buildMcpHostStyles(theme.id);
    expect(styles.variables?.['--color-background-primary']).toBe('#15151b');
    expect(getThemeDefinition('missing-theme')).toBe(getThemeDefinition('light'));
  });
});
