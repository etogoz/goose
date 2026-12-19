import React from 'react';
import { Moon, Palette, Sliders, Sparkles, Sun } from 'lucide-react';
import { Button } from '../ui/button';
import { useTheme } from '../../contexts/ThemeContext';
import { defineMessages, useIntl } from '../../i18n';

const i18n = defineMessages({
  theme: {
    id: 'themeSelector.theme',
    defaultMessage: 'Theme',
  },
  light: {
    id: 'themeSelector.light',
    defaultMessage: 'Light',
  },
  dark: {
    id: 'themeSelector.dark',
    defaultMessage: 'Dark',
  },
  aura: {
    id: 'themeSelector.aura',
    defaultMessage: 'Aura',
  },
  system: {
    id: 'themeSelector.system',
    defaultMessage: 'System',
  },
  customThemes: {
    id: 'themeSelector.customThemes',
    defaultMessage: 'Your themes',
  },
});

interface ThemeSelectorProps {
  className: string;
  hideTitle: boolean;
  horizontal: boolean;
}

const ThemeSelector: React.FC<ThemeSelectorProps> = ({ className, hideTitle, horizontal }) => {
  const intl = useIntl();
  const { userThemePreference, setUserThemePreference, customThemes } = useTheme();
  const savedThemes = Object.values(customThemes);

  return (
    <div className={`${!horizontal ? 'px-1 py-2 space-y-2' : ''} ${className}`}>
      {!hideTitle && (
        <div className="text-xs text-text-primary px-3">{intl.formatMessage(i18n.theme)}</div>
      )}
      <div
        className={`${horizontal ? 'flex' : 'grid grid-cols-4'} gap-1 ${!horizontal ? 'px-3' : ''}`}
      >
        <Button
          data-testid="light-mode-button"
          onClick={() => setUserThemePreference('light')}
          className={`flex items-center justify-center gap-1 p-2 rounded-md border transition-colors text-xs ${
            userThemePreference === 'light'
              ? 'bg-background-inverse text-text-inverse border-text-inverse hover:!bg-background-inverse hover:!text-text-inverse'
              : 'border-border-primary hover:!bg-background-secondary text-text-secondary hover:text-text-primary'
          }`}
          variant="ghost"
          size="sm"
        >
          <Sun className="h-3 w-3" />
          <span>{intl.formatMessage(i18n.light)}</span>
        </Button>

        <Button
          data-testid="dark-mode-button"
          onClick={() => setUserThemePreference('dark')}
          className={`flex items-center justify-center gap-1 p-2 rounded-md border transition-colors text-xs ${
            userThemePreference === 'dark'
              ? 'bg-background-inverse text-text-inverse border-text-inverse hover:!bg-background-inverse hover:!text-text-inverse'
              : 'border-border-primary hover:!bg-background-secondary text-text-secondary hover:text-text-primary'
          }`}
          variant="ghost"
          size="sm"
        >
          <Moon className="h-3 w-3" />
          <span>{intl.formatMessage(i18n.dark)}</span>
        </Button>

        <Button
          data-testid="aura-mode-button"
          onClick={() => setUserThemePreference('aura')}
          className={`flex items-center justify-center gap-1 p-2 rounded-md border transition-colors text-xs ${
            userThemePreference === 'aura'
              ? 'bg-background-inverse text-text-inverse border-text-inverse hover:!bg-background-inverse hover:!text-text-inverse'
              : 'border-border-primary hover:!bg-background-secondary text-text-secondary hover:text-text-primary'
          }`}
          variant="ghost"
          size="sm"
        >
          <Sparkles className="h-3 w-3" />
          <span>{intl.formatMessage(i18n.aura)}</span>
        </Button>

        <Button
          data-testid="system-mode-button"
          onClick={() => setUserThemePreference('system')}
          className={`flex items-center justify-center gap-1 p-2 rounded-md border transition-colors text-xs ${
            userThemePreference === 'system'
              ? 'bg-background-inverse text-text-inverse border-text-inverse hover:!bg-background-inverse hover:!text-text-inverse'
              : 'border-border-primary hover:!bg-background-secondary text-text-secondary hover:text-text-primary'
          }`}
          variant="ghost"
          size="sm"
        >
          <Sliders className="h-3 w-3" />
          <span>{intl.formatMessage(i18n.system)}</span>
        </Button>
      </div>
      {savedThemes.length > 0 && (
        <div className={`${horizontal ? 'mt-3' : 'px-3 pt-3'}`}>
          <div className="mb-2 text-xs text-text-secondary">
            {intl.formatMessage(i18n.customThemes)}
          </div>
          <div className="flex flex-wrap gap-1">
            {savedThemes.map((theme) => (
              <Button
                key={theme.id}
                data-testid={`custom-theme-${theme.id}`}
                onClick={() => setUserThemePreference(theme.id)}
                className={`flex items-center justify-center gap-1 rounded-md border p-2 text-xs transition-colors ${
                  userThemePreference === theme.id
                    ? 'border-text-inverse bg-background-inverse text-text-inverse hover:!bg-background-inverse hover:!text-text-inverse'
                    : 'border-border-primary text-text-secondary hover:!bg-background-secondary hover:text-text-primary'
                }`}
                variant="ghost"
                size="sm"
              >
                <Palette className="h-3 w-3" />
                <span>{theme.name}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeSelector;
