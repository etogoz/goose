import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IntlTestWrapper } from '../../../i18n/test-utils';
import { ThemeProvider } from '../../../contexts/ThemeContext';
import { getStoredActiveThemeId, loadCustomThemes } from '../../../theme/theme-studio-store';
import ThemeStudio from './ThemeStudio';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute('style');
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.className = '';
});

describe('Theme Studio', () => {
  it('previews, saves and selects a custom theme', async () => {
    render(
      <IntlTestWrapper>
        <ThemeProvider>
          <ThemeStudio />
        </ThemeProvider>
      </IntlTestWrapper>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open Theme Studio' }));
    const dialog = await screen.findByRole('dialog');

    fireEvent.change(within(dialog).getByLabelText('Theme name'), {
      target: { value: 'Obsidian' },
    });
    fireEvent.change(within(dialog).getByLabelText('Main background'), {
      target: { value: '#123456' },
    });

    await waitFor(() => {
      expect(document.documentElement.style.getPropertyValue('--color-background-primary')).toBe(
        '#123456'
      );
    });

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save and apply' }));

    await waitFor(() => {
      const storedThemes = loadCustomThemes();
      expect(storedThemes.obsidian?.tokens['--color-background-primary']).toBe('#123456');
      expect(getStoredActiveThemeId(storedThemes)).toBe('obsidian');
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
