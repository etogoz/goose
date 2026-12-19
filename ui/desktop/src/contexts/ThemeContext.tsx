import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { McpUiHostStyles } from '@modelcontextprotocol/ext-apps/app-bridge';
import {
  applyThemeTokens,
  buildMcpHostStyles,
  getThemeDefinition,
  registerCustomTheme,
  themes,
} from '../theme/theme-tokens';
import type { ThemeId, ThemeVariant } from '../theme/theme-tokens';
import { parseCustomTheme, THEME_STUDIO_PREVIEW_ID } from '../theme/theme-schema';
import type { CustomTheme } from '../theme/theme-schema';
import {
  getStoredActiveThemeId,
  loadCustomThemes,
  persistCustomThemes,
  restoreCustomThemes,
  setStoredActiveThemeId,
} from '../theme/theme-studio-store';
import { defaultSettings } from '../utils/settings';
import type { Settings } from '../utils/settings';

type ThemePreference = string;
type ResolvedTheme = ThemeVariant;

interface ThemeContextValue {
  userThemePreference: ThemePreference;
  setUserThemePreference: (pref: ThemePreference) => Promise<void>;
  resolvedThemeId: ThemeId;
  resolvedTheme: ResolvedTheme;
  mcpHostStyles: McpUiHostStyles;
  customThemes: Record<string, CustomTheme>;
  saveCustomTheme: (theme: CustomTheme) => Promise<void>;
  deleteCustomTheme: (themeId: string) => Promise<void>;
  previewCustomTheme: (theme: CustomTheme | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveThemeId(preference: ThemePreference): ThemeId {
  if (preference === 'system') return getSystemTheme();
  return Object.hasOwn(themes, preference) ? preference : defaultSettings.theme;
}

function isBuiltInTheme(value: string): value is Settings['theme'] {
  return value === 'light' || value === 'dark' || value === 'aura';
}

function applyThemeToDocument(theme: ResolvedTheme): void {
  const toRemove = theme === 'dark' ? 'light' : 'dark';
  document.documentElement.classList.add(theme);
  document.documentElement.classList.remove(toRemove);
  document.documentElement.style.colorScheme = theme;
}

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [customThemes, setCustomThemes] = useState<Record<string, CustomTheme>>(() =>
    restoreCustomThemes()
  );
  const [userThemePreference, setUserThemePreferenceState] = useState<ThemePreference>(
    () => getStoredActiveThemeId(customThemes) ?? 'light'
  );
  const [resolvedThemeId, setResolvedThemeId] = useState<ThemeId>(
    () => getStoredActiveThemeId(customThemes) ?? 'light'
  );
  const [preview, setPreview] = useState<{ revision: number } | null>(null);
  const activeThemeId = preview ? THEME_STUDIO_PREVIEW_ID : resolvedThemeId;
  const activeDefinition = getThemeDefinition(activeThemeId);
  const resolvedTheme = activeDefinition.variant;
  const mcpHostStyles = buildMcpHostStyles(activeThemeId);

  useEffect(() => {
    let cancelled = false;

    async function loadThemeFromSettings() {
      try {
        const [useSystemTheme, savedTheme] = await Promise.all([
          window.electron.getSetting('useSystemTheme'),
          window.electron.getSetting('theme'),
        ]);
        const storedActiveId = getStoredActiveThemeId(loadCustomThemes());
        const preference =
          storedActiveId ??
          (useSystemTheme
            ? 'system'
            : Object.hasOwn(themes, savedTheme)
              ? savedTheme
              : defaultSettings.theme);

        if (cancelled) return;
        setUserThemePreferenceState(preference);
        setResolvedThemeId(resolveThemeId(preference));
      } catch (error) {
        console.warn('[ThemeContext] Failed to load theme settings:', error);
      }
    }

    loadThemeFromSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  const setUserThemePreference = useCallback(async (preference: ThemePreference) => {
    if (preference !== 'system' && !Object.hasOwn(themes, preference)) return;

    const availableCustomThemes = loadCustomThemes();
    const customTheme = availableCustomThemes[preference];
    const resolvedId = resolveThemeId(preference);

    setStoredActiveThemeId(customTheme?.id ?? null);
    setUserThemePreferenceState(preference);
    setResolvedThemeId(resolvedId);
    setPreview(null);

    try {
      await window.electron.setSetting('useSystemTheme', preference === 'system');
      if (preference !== 'system') {
        const settingsTheme =
          customTheme?.baseVariant ??
          (isBuiltInTheme(preference) ? preference : defaultSettings.theme);
        await window.electron.setSetting('theme', settingsTheme);
      }
    } catch (error) {
      console.warn('[ThemeContext] Failed to save theme settings:', error);
    }

    window.electron?.broadcastThemeChange({
      mode: getThemeDefinition(resolvedId).variant,
      useSystemTheme: preference === 'system',
      theme: resolvedId,
    });
  }, []);

  const saveCustomTheme = useCallback(
    async (theme: CustomTheme) => {
      const parsedTheme = parseCustomTheme(theme);
      const nextThemes = { ...loadCustomThemes(), [parsedTheme.id]: parsedTheme };
      persistCustomThemes(nextThemes);
      setCustomThemes(nextThemes);
      await setUserThemePreference(parsedTheme.id);
    },
    [setUserThemePreference]
  );

  const deleteCustomTheme = useCallback(
    async (themeId: string) => {
      const nextThemes = { ...loadCustomThemes() };
      delete nextThemes[themeId];
      persistCustomThemes(nextThemes);
      setCustomThemes(nextThemes);

      if (userThemePreference === themeId || resolvedThemeId === themeId) {
        await setUserThemePreference('light');
      }
    },
    [resolvedThemeId, setUserThemePreference, userThemePreference]
  );

  const previewCustomTheme = useCallback((theme: CustomTheme | null) => {
    if (!theme) {
      setPreview(null);
      return;
    }

    registerCustomTheme({ ...theme, id: THEME_STUDIO_PREVIEW_ID });
    setPreview((current) => ({ revision: (current?.revision ?? 0) + 1 }));
  }, []);

  useEffect(() => {
    if (userThemePreference !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => setResolvedThemeId(getSystemTheme());

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [userThemePreference]);

  useEffect(() => {
    if (!window.electron) return;

    const handleThemeChanged = (_event: unknown, ...args: unknown[]) => {
      const themeData = args[0] as { useSystemTheme: boolean; theme: ThemeId };
      const availableCustomThemes = restoreCustomThemes();
      const newPreference = themeData.useSystemTheme ? 'system' : themeData.theme;
      if (newPreference !== 'system' && !Object.hasOwn(themes, newPreference)) return;

      const customTheme = availableCustomThemes[newPreference];
      setCustomThemes(availableCustomThemes);
      setStoredActiveThemeId(customTheme?.id ?? null);
      setUserThemePreferenceState(newPreference);
      setResolvedThemeId(resolveThemeId(newPreference));
      setPreview(null);

      if (newPreference === 'system') {
        void window.electron.setSetting('useSystemTheme', true);
      } else {
        const settingsTheme =
          customTheme?.baseVariant ??
          (isBuiltInTheme(newPreference) ? newPreference : defaultSettings.theme);
        void window.electron.setSetting('useSystemTheme', false);
        void window.electron.setSetting('theme', settingsTheme);
      }
    };

    return window.electron.on('theme-changed', handleThemeChanged);
  }, []);

  useEffect(() => {
    const definition = getThemeDefinition(activeThemeId);
    applyThemeToDocument(definition.variant);
    applyThemeTokens(activeThemeId);
    document.documentElement.dataset.theme = activeThemeId;
  }, [activeThemeId, preview]);

  const value: ThemeContextValue = {
    userThemePreference,
    setUserThemePreference,
    resolvedThemeId: activeThemeId,
    resolvedTheme,
    mcpHostStyles,
    customThemes,
    saveCustomTheme,
    deleteCustomTheme,
    previewCustomTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
