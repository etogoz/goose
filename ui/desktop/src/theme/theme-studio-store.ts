import { parseCustomTheme } from './theme-schema';
import type { CustomTheme } from './theme-schema';
import { registerCustomTheme, unregisterCustomTheme } from './theme-tokens';

const THEMES_STORAGE_KEY = 'theme-studio.themes';
const ACTIVE_THEME_STORAGE_KEY = 'theme-studio.active';

export function loadCustomThemes(): Record<string, CustomTheme> {
  const raw = localStorage.getItem(THEMES_STORAGE_KEY);
  if (!raw) return {};

  try {
    const stored = JSON.parse(raw) as Record<string, unknown>;
    const result: Record<string, CustomTheme> = {};

    for (const [id, value] of Object.entries(stored)) {
      try {
        const theme = parseCustomTheme(value);
        if (theme.id === id) result[id] = theme;
      } catch {
        continue;
      }
    }

    return result;
  } catch {
    return {};
  }
}

export function restoreCustomThemes(): Record<string, CustomTheme> {
  const storedThemes = loadCustomThemes();
  for (const theme of Object.values(storedThemes)) {
    registerCustomTheme(theme);
  }
  return storedThemes;
}

export function persistCustomThemes(themes: Record<string, CustomTheme>): void {
  const previousThemes = loadCustomThemes();
  localStorage.setItem(THEMES_STORAGE_KEY, JSON.stringify(themes));

  for (const id of Object.keys(previousThemes)) {
    if (!themes[id]) unregisterCustomTheme(id);
  }
  for (const theme of Object.values(themes)) {
    registerCustomTheme(theme);
  }
}

export function getStoredActiveThemeId(themes: Record<string, CustomTheme>): string | null {
  const activeId = localStorage.getItem(ACTIVE_THEME_STORAGE_KEY);
  return activeId && themes[activeId] ? activeId : null;
}

export function setStoredActiveThemeId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_THEME_STORAGE_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_THEME_STORAGE_KEY);
  }
}
