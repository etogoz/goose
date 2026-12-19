import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Download, Palette, Save, Upload, Wand2 } from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';
import { defineMessages, useIntl } from '../../../i18n';
import {
  createThemeFromPalette,
  EDITABLE_COLOR_TOKENS,
  extractPalette,
  getContrastIssues,
  hexToRgb,
} from '../../../theme/theme-palette';
import {
  parseCustomTheme,
  serializeCustomTheme,
  slugifyThemeName,
} from '../../../theme/theme-schema';
import type { CustomTheme } from '../../../theme/theme-schema';
import { darkTokens, getThemeDefinition, lightTokens } from '../../../theme/theme-tokens';
import type { ThemeTokens } from '../../../theme/theme-tokens';
import { Button } from '../../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../ui/dialog';
import { Input } from '../../ui/input';

const i18n = defineMessages({
  open: {
    id: 'themeStudio.open',
    defaultMessage: 'Open Theme Studio',
  },
  title: {
    id: 'themeStudio.title',
    defaultMessage: 'Theme Studio',
  },
  description: {
    id: 'themeStudio.description',
    defaultMessage: 'Create a theme from an image and try it live in Goose.',
  },
  name: {
    id: 'themeStudio.name',
    defaultMessage: 'Theme name',
  },
  untitled: {
    id: 'themeStudio.untitled',
    defaultMessage: 'My theme',
  },
  baseVariant: {
    id: 'themeStudio.baseVariant',
    defaultMessage: 'Base colors',
  },
  light: {
    id: 'themeStudio.light',
    defaultMessage: 'Light',
  },
  dark: {
    id: 'themeStudio.dark',
    defaultMessage: 'Dark',
  },
  image: {
    id: 'themeStudio.image',
    defaultMessage: 'Inspiration image',
  },
  imageHelp: {
    id: 'themeStudio.imageHelp',
    defaultMessage: 'Choose a JPG, PNG or WebP image. Colors are extracted on your computer.',
  },
  imageAlt: {
    id: 'themeStudio.imageAlt',
    defaultMessage: 'Theme inspiration',
  },
  imageError: {
    id: 'themeStudio.imageError',
    defaultMessage: 'This image could not be read.',
  },
  palette: {
    id: 'themeStudio.palette',
    defaultMessage: 'Extracted palette',
  },
  colors: {
    id: 'themeStudio.colors',
    defaultMessage: 'Colors',
  },
  backgroundPrimary: {
    id: 'themeStudio.backgroundPrimary',
    defaultMessage: 'Main background',
  },
  backgroundSecondary: {
    id: 'themeStudio.backgroundSecondary',
    defaultMessage: 'Secondary background',
  },
  backgroundTertiary: {
    id: 'themeStudio.backgroundTertiary',
    defaultMessage: 'Tertiary background',
  },
  backgroundInverse: {
    id: 'themeStudio.backgroundInverse',
    defaultMessage: 'Inverse background',
  },
  textPrimary: {
    id: 'themeStudio.textPrimary',
    defaultMessage: 'Main text',
  },
  textSecondary: {
    id: 'themeStudio.textSecondary',
    defaultMessage: 'Secondary text',
  },
  textTertiary: {
    id: 'themeStudio.textTertiary',
    defaultMessage: 'Tertiary text',
  },
  textInverse: {
    id: 'themeStudio.textInverse',
    defaultMessage: 'Inverse text',
  },
  borderPrimary: {
    id: 'themeStudio.borderPrimary',
    defaultMessage: 'Main borders',
  },
  borderSecondary: {
    id: 'themeStudio.borderSecondary',
    defaultMessage: 'Secondary borders',
  },
  ringPrimary: {
    id: 'themeStudio.ringPrimary',
    defaultMessage: 'Focus color',
  },
  backgroundInfo: {
    id: 'themeStudio.backgroundInfo',
    defaultMessage: 'Accent background',
  },
  textInfo: {
    id: 'themeStudio.textInfo',
    defaultMessage: 'Accent text',
  },
  contrast: {
    id: 'themeStudio.contrast',
    defaultMessage: 'Contrast check',
  },
  contrastOk: {
    id: 'themeStudio.contrastOk',
    defaultMessage: 'Text contrasts pass the basic accessibility check.',
  },
  contrastWarning: {
    id: 'themeStudio.contrastWarning',
    defaultMessage: '{count} color combinations may be hard to read.',
  },
  save: {
    id: 'themeStudio.save',
    defaultMessage: 'Save and apply',
  },
  export: {
    id: 'themeStudio.export',
    defaultMessage: 'Export file',
  },
  import: {
    id: 'themeStudio.import',
    defaultMessage: 'Import file',
  },
  cancel: {
    id: 'themeStudio.cancel',
    defaultMessage: 'Cancel',
  },
  savedThemes: {
    id: 'themeStudio.savedThemes',
    defaultMessage: 'Saved themes',
  },
  apply: {
    id: 'themeStudio.apply',
    defaultMessage: 'Apply',
  },
  delete: {
    id: 'themeStudio.delete',
    defaultMessage: 'Delete',
  },
  deleteConfirm: {
    id: 'themeStudio.deleteConfirm',
    defaultMessage: 'Delete the theme “{name}”?',
  },
  invalidFile: {
    id: 'themeStudio.invalidFile',
    defaultMessage: 'This file is not a valid Theme Studio theme.',
  },
  invalidTheme: {
    id: 'themeStudio.invalidTheme',
    defaultMessage: 'Check the theme name and colors before saving or exporting.',
  },
});

const COLOR_FIELDS: Array<{
  token: (typeof EDITABLE_COLOR_TOKENS)[number];
  label: keyof typeof i18n;
}> = [
  { token: '--color-background-primary', label: 'backgroundPrimary' },
  { token: '--color-background-secondary', label: 'backgroundSecondary' },
  { token: '--color-background-tertiary', label: 'backgroundTertiary' },
  { token: '--color-background-inverse', label: 'backgroundInverse' },
  { token: '--color-text-primary', label: 'textPrimary' },
  { token: '--color-text-secondary', label: 'textSecondary' },
  { token: '--color-text-tertiary', label: 'textTertiary' },
  { token: '--color-text-inverse', label: 'textInverse' },
  { token: '--color-border-primary', label: 'borderPrimary' },
  { token: '--color-border-secondary', label: 'borderSecondary' },
  { token: '--color-ring-primary', label: 'ringPrimary' },
  { token: '--color-background-info', label: 'backgroundInfo' },
  { token: '--color-text-info', label: 'textInfo' },
];

function createDraftFromTokens(
  name: string,
  baseVariant: 'light' | 'dark',
  source: ThemeTokens
): CustomTheme {
  const tokens = Object.fromEntries(
    EDITABLE_COLOR_TOKENS.flatMap((token) => {
      const value = source[token];
      return hexToRgb(value) || value === 'transparent' ? [[token, value]] : [];
    })
  );

  return parseCustomTheme({
    schemaVersion: 1,
    id: slugifyThemeName(name),
    name,
    baseVariant,
    tokens,
  });
}

function colorInputValue(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000';
}

export default function ThemeStudio() {
  const intl = useIntl();
  const {
    customThemes,
    saveCustomTheme,
    deleteCustomTheme,
    previewCustomTheme,
    resolvedThemeId,
    resolvedTheme,
    setUserThemePreference,
  } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CustomTheme>(() =>
    createThemeFromPalette(
      intl.formatMessage(i18n.untitled),
      ['#15141b', '#a277ff', '#edecee'],
      'dark'
    )
  );
  const [isNewTheme, setIsNewTheme] = useState(true);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [palette, setPalette] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const baseTokens = draft.baseVariant === 'dark' ? darkTokens : lightTokens;
  const contrastIssues = useMemo(() => getContrastIssues(draft, baseTokens), [draft, baseTokens]);
  const savedThemes = Object.values(customThemes);

  useEffect(() => {
    if (open) previewCustomTheme(draft);
  }, [draft, open, previewCustomTheme]);

  useEffect(() => {
    return () => previewCustomTheme(null);
  }, [previewCustomTheme]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const closeStudio = () => {
    setOpen(false);
    setImageUrl(null);
    setError(null);
    previewCustomTheme(null);
  };

  const openStudio = () => {
    const activeTheme = customThemes[resolvedThemeId];
    const nextDraft = activeTheme
      ? { ...activeTheme, tokens: { ...activeTheme.tokens } }
      : createDraftFromTokens(
          intl.formatMessage(i18n.untitled),
          resolvedTheme,
          getThemeDefinition(resolvedThemeId).tokens
        );

    setDraft(nextDraft);
    setIsNewTheme(!activeTheme);
    setPalette(activeTheme ? Object.values(activeTheme.tokens) : []);
    setImageUrl(null);
    setError(null);
    setOpen(true);
  };

  const updateColor = (token: string, value: string) => {
    setDraft((current) => ({
      ...current,
      tokens: { ...current.tokens, [token]: value },
    }));
  };

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    const name = event.target.value;
    setDraft((current) => ({
      ...current,
      name,
      id: isNewTheme ? slugifyThemeName(name) : current.id,
    }));
  };

  const handleBaseVariantChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const baseVariant = event.target.value as 'light' | 'dark';
    const sourcePalette = palette.length > 0 ? palette : Object.values(draft.tokens);
    const generated = createThemeFromPalette(draft.name, sourcePalette, baseVariant);
    setDraft({ ...generated, id: draft.id });
  };

  const handleImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const nextImageUrl = URL.createObjectURL(file);
    setImageUrl(nextImageUrl);
    setError(null);
    const image = new window.Image();

    image.onload = () => {
      const scale = Math.min(1, 128 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        setError(intl.formatMessage(i18n.imageError));
        return;
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const extracted = extractPalette(pixels, 6);
      setPalette(extracted);
      setDraft((current) => ({
        ...createThemeFromPalette(current.name, extracted, current.baseVariant),
        id: current.id,
      }));
    };
    image.onerror = () => setError(intl.formatMessage(i18n.imageError));
    image.src = nextImageUrl;
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const imported = parseCustomTheme(JSON.parse(await file.text()));
      setDraft(imported);
      setIsNewTheme(false);
      setPalette(Object.values(imported.tokens));
      setImageUrl(null);
      setError(null);
    } catch {
      setError(intl.formatMessage(i18n.invalidFile));
    }
  };

  const handleExport = () => {
    try {
      const content = serializeCustomTheme(draft);
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${draft.id}.goose-theme.json`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch {
      setError(intl.formatMessage(i18n.invalidTheme));
    }
  };

  const handleSave = async () => {
    try {
      await saveCustomTheme(draft);
      closeStudio();
    } catch {
      setError(intl.formatMessage(i18n.invalidTheme));
    }
  };

  const handleDelete = async (theme: CustomTheme) => {
    const message = intl.formatMessage(i18n.deleteConfirm, { name: theme.name });
    if (!window.confirm(message)) return;
    await deleteCustomTheme(theme.id);
    if (draft.id === theme.id) closeStudio();
  };

  return (
    <>
      <Button variant="secondary" size="sm" onClick={openStudio}>
        <Wand2 />
        {intl.formatMessage(i18n.open)}
      </Button>
      <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && closeStudio()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{intl.formatMessage(i18n.title)}</DialogTitle>
            <DialogDescription>{intl.formatMessage(i18n.description)}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-text-primary">
              <span>{intl.formatMessage(i18n.name)}</span>
              <Input value={draft.name} onChange={handleNameChange} maxLength={80} />
            </label>
            <label className="space-y-2 text-sm text-text-primary">
              <span>{intl.formatMessage(i18n.baseVariant)}</span>
              <select
                className="border-border-primary bg-background-primary text-text-primary h-9 w-full rounded-md border px-3 text-sm"
                value={draft.baseVariant}
                onChange={handleBaseVariantChange}
              >
                <option value="light">{intl.formatMessage(i18n.light)}</option>
                <option value="dark">{intl.formatMessage(i18n.dark)}</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-text-primary text-sm font-medium">
                {intl.formatMessage(i18n.image)}
              </h3>
              <p className="text-text-secondary text-xs">{intl.formatMessage(i18n.imageHelp)}</p>
            </div>
            <Input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
            {imageUrl && (
              <img
                src={imageUrl}
                alt={intl.formatMessage(i18n.imageAlt)}
                className="border-border-primary max-h-48 w-full rounded-md border object-cover"
              />
            )}
            {palette.length > 0 && (
              <div>
                <h3 className="text-text-secondary mb-2 text-xs">
                  {intl.formatMessage(i18n.palette)}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {palette.map((color, index) => (
                    <div
                      key={`${color}-${index}`}
                      title={color}
                      className="border-border-primary h-9 w-9 rounded-md border"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-text-primary mb-3 flex items-center gap-2 text-sm font-medium">
              <Palette className="h-4 w-4" />
              {intl.formatMessage(i18n.colors)}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {COLOR_FIELDS.map((field) => {
                const value = draft.tokens[field.token] ?? baseTokens[field.token];
                return (
                  <label
                    key={field.token}
                    className="border-border-primary flex items-center justify-between gap-3 rounded-md border p-2 text-xs"
                  >
                    <span className="text-text-primary">
                      {intl.formatMessage(i18n[field.label])}
                    </span>
                    <span className="flex items-center gap-2">
                      <code className="text-text-secondary">{value}</code>
                      <input
                        aria-label={intl.formatMessage(i18n[field.label])}
                        type="color"
                        className="border-border-primary h-8 w-10 cursor-pointer rounded border bg-transparent p-1"
                        value={colorInputValue(value)}
                        onChange={(event) => updateColor(field.token, event.target.value)}
                      />
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-md border border-border-primary p-3 text-xs">
            <h3 className="text-text-primary mb-1 font-medium">
              {intl.formatMessage(i18n.contrast)}
            </h3>
            <p className={contrastIssues.length > 0 ? 'text-text-warning' : 'text-text-secondary'}>
              {contrastIssues.length > 0
                ? intl.formatMessage(i18n.contrastWarning, { count: contrastIssues.length })
                : intl.formatMessage(i18n.contrastOk)}
            </p>
          </div>

          {error && (
            <p role="alert" className="text-text-danger text-sm">
              {error}
            </p>
          )}

          {savedThemes.length > 0 && (
            <div>
              <h3 className="text-text-primary mb-2 text-sm font-medium">
                {intl.formatMessage(i18n.savedThemes)}
              </h3>
              <div className="space-y-2">
                {savedThemes.map((theme) => (
                  <div
                    key={theme.id}
                    className="border-border-primary flex items-center justify-between rounded-md border p-2"
                  >
                    <span className="text-text-primary text-sm">{theme.name}</span>
                    <span className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={async () => {
                          await setUserThemePreference(theme.id);
                          closeStudio();
                        }}
                      >
                        {intl.formatMessage(i18n.apply)}
                      </Button>
                      <Button variant="ghost" size="xs" onClick={() => handleDelete(theme)}>
                        {intl.formatMessage(i18n.delete)}
                      </Button>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImport}
          />
          <DialogFooter className="flex-wrap">
            <Button variant="ghost" onClick={closeStudio}>
              {intl.formatMessage(i18n.cancel)}
            </Button>
            <Button variant="secondary" onClick={() => importInputRef.current?.click()}>
              <Upload />
              {intl.formatMessage(i18n.import)}
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              <Download />
              {intl.formatMessage(i18n.export)}
            </Button>
            <Button onClick={handleSave} disabled={!draft.name.trim()}>
              <Save />
              {intl.formatMessage(i18n.save)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
