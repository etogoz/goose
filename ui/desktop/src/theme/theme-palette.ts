import { parseCustomTheme, slugifyThemeName } from './theme-schema';
import type { CustomTheme } from './theme-schema';
import type { ThemeTokens } from './theme-tokens';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface WeightedColor extends RgbColor {
  count: number;
}

export interface ContrastIssue {
  foregroundToken: string;
  backgroundToken: string;
  ratio: number;
  minimum: number;
}

export const EDITABLE_COLOR_TOKENS = [
  '--color-background-primary',
  '--color-background-secondary',
  '--color-background-tertiary',
  '--color-background-inverse',
  '--color-text-primary',
  '--color-text-secondary',
  '--color-text-tertiary',
  '--color-text-inverse',
  '--color-border-primary',
  '--color-border-secondary',
  '--color-ring-primary',
  '--color-background-info',
  '--color-text-info',
] as const;

const DEFAULT_PALETTE = ['#15151b', '#62517f', '#a18bc1', '#f5f3ff'];

export function hexToRgb(hex: string): RgbColor | null {
  const match = /^#([0-9a-fA-F]{6})(?:[0-9a-fA-F]{2})?$/.exec(hex);
  if (!match) return null;
  const value = match[1];
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

export function mixColors(first: string, second: string, amount: number): string {
  const a = hexToRgb(first);
  const b = hexToRgb(second);
  if (!a || !b) return first;
  const ratio = Math.max(0, Math.min(1, amount));
  return rgbToHex({
    r: a.r + (b.r - a.r) * ratio,
    g: a.g + (b.g - a.g) * ratio,
    b: a.b + (b.b - a.b) * ratio,
  });
}

function channelLuminance(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const color = hexToRgb(hex);
  if (!color) return 0;
  return (
    0.2126 * channelLuminance(color.r) +
    0.7152 * channelLuminance(color.g) +
    0.0722 * channelLuminance(color.b)
  );
}

export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function ensureContrast(
  color: string,
  background: string,
  minimum: number,
  target: string
): string {
  let result = color;
  for (let step = 0; step < 20 && contrastRatio(result, background) < minimum; step += 1) {
    result = mixColors(result, target, 0.08);
  }
  return result;
}

function saturation(hex: string): number {
  const color = hexToRgb(hex);
  if (!color) return 0;
  const values = [color.r, color.g, color.b];
  const maximum = Math.max(...values);
  const minimum = Math.min(...values);
  return maximum === 0 ? 0 : (maximum - minimum) / maximum;
}

function normalizePalette(palette: string[]): string[] {
  const colors = palette.flatMap((color) => {
    const rgb = hexToRgb(color);
    return rgb ? [rgbToHex(rgb)] : [];
  });
  const unique = [...new Set(colors.length > 0 ? colors : DEFAULT_PALETTE)];

  for (const fallback of DEFAULT_PALETTE) {
    if (unique.length >= 4) break;
    if (!unique.includes(fallback)) unique.push(fallback);
  }

  return unique;
}

export function createThemeFromPalette(
  name: string,
  palette: string[],
  baseVariant: 'light' | 'dark'
): CustomTheme {
  const colors = normalizePalette(palette).sort(
    (first, second) => relativeLuminance(first) - relativeLuminance(second)
  );
  const darkest = colors[0];
  const lightest = colors[colors.length - 1];
  const primaryBackground =
    baseVariant === 'dark'
      ? ensureContrast(darkest, '#ffffff', 7, '#000000')
      : ensureContrast(lightest, '#000000', 12, '#ffffff');
  const secondaryBackground = mixColors(
    primaryBackground,
    baseVariant === 'dark' ? lightest : darkest,
    0.08
  );
  const tertiaryBackground = mixColors(
    primaryBackground,
    baseVariant === 'dark' ? lightest : darkest,
    0.16
  );
  const primaryText =
    baseVariant === 'dark'
      ? ensureContrast(lightest, primaryBackground, 7, '#ffffff')
      : ensureContrast(darkest, primaryBackground, 7, '#000000');
  const secondaryText = mixColors(primaryText, primaryBackground, 0.25);
  const tertiaryText = mixColors(primaryText, primaryBackground, 0.45);
  const paletteAccent = [...colors].sort(
    (first, second) => saturation(second) - saturation(first)
  )[0];
  const accent = ensureContrast(
    paletteAccent,
    primaryBackground,
    4.5,
    baseVariant === 'dark' ? '#ffffff' : '#000000'
  );
  const primaryBorder = mixColors(primaryBackground, primaryText, 0.2);
  const secondaryBorder = mixColors(primaryBackground, primaryText, 0.32);

  return parseCustomTheme({
    schemaVersion: 1,
    id: slugifyThemeName(name),
    name: name.trim() || 'Custom theme',
    baseVariant,
    tokens: {
      '--color-background-primary': primaryBackground,
      '--color-background-secondary': secondaryBackground,
      '--color-background-tertiary': tertiaryBackground,
      '--color-background-inverse': primaryText,
      '--color-background-info': accent,
      '--color-background-disabled': tertiaryBackground,
      '--color-text-primary': primaryText,
      '--color-text-secondary': secondaryText,
      '--color-text-tertiary': tertiaryText,
      '--color-text-inverse': primaryBackground,
      '--color-text-ghost': secondaryText,
      '--color-text-info': accent,
      '--color-text-disabled': tertiaryText,
      '--color-border-primary': primaryBorder,
      '--color-border-secondary': secondaryBorder,
      '--color-border-disabled': secondaryBorder,
      '--color-ring-primary': accent,
      '--color-ring-info': accent,
    },
  });
}

export function getContrastIssues(theme: CustomTheme, baseTokens: ThemeTokens): ContrastIssue[] {
  const tokens = { ...baseTokens, ...theme.tokens };
  const pairs = [
    ['--color-text-primary', '--color-background-primary'],
    ['--color-text-secondary', '--color-background-secondary'],
    ['--color-text-tertiary', '--color-background-tertiary'],
    ['--color-text-inverse', '--color-background-inverse'],
    ['--color-text-info', '--color-background-primary'],
  ] as const;

  return pairs.flatMap(([foregroundToken, backgroundToken]) => {
    const foreground = tokens[foregroundToken];
    const background = tokens[backgroundToken];
    if (!hexToRgb(foreground) || !hexToRgb(background)) return [];
    const ratio = contrastRatio(foreground, background);
    return ratio < 4.5
      ? [{ foregroundToken, backgroundToken, ratio: Math.round(ratio * 100) / 100, minimum: 4.5 }]
      : [];
  });
}

export function extractPalette(pixels: Uint8ClampedArray, maxColors = 6): string[] {
  const colorMap = new Map<number, WeightedColor>();
  const limit = Math.max(1, Math.min(16, Math.floor(maxColors)));

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    if (pixels[index + 3] < 128) continue;
    const r = pixels[index];
    const g = pixels[index + 1];
    const b = pixels[index + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const existing = colorMap.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      colorMap.set(key, { r, g, b, count: 1 });
    }
  }

  let boxes = [...colorMap.values()].map((color) => [{ ...color }]);
  if (boxes.length === 0) return [...DEFAULT_PALETTE];

  while (boxes.length < limit) {
    let candidateIndex = -1;
    let candidateChannel: 'r' | 'g' | 'b' = 'r';
    let candidateRange = 0;

    boxes.forEach((box, boxIndex) => {
      if (box.length < 2) return;
      for (const channel of ['r', 'g', 'b'] as const) {
        const values = box.map((color) => color[channel] / color.count);
        const range = Math.max(...values) - Math.min(...values);
        if (range > candidateRange) {
          candidateIndex = boxIndex;
          candidateChannel = channel;
          candidateRange = range;
        }
      }
    });

    if (candidateIndex < 0 || candidateRange === 0) break;
    const box = boxes[candidateIndex].sort(
      (first, second) =>
        first[candidateChannel] / first.count - second[candidateChannel] / second.count
    );
    const total = box.reduce((sum, color) => sum + color.count, 0);
    let accumulated = 0;
    let splitIndex = 1;

    for (let index = 0; index < box.length - 1; index += 1) {
      accumulated += box[index].count;
      splitIndex = index + 1;
      if (accumulated >= total / 2) break;
    }

    boxes = [
      ...boxes.slice(0, candidateIndex),
      box.slice(0, splitIndex),
      box.slice(splitIndex),
      ...boxes.slice(candidateIndex + 1),
    ];
  }

  const palette = boxes.map((box) => {
    const total = box.reduce((sum, color) => sum + color.count, 0);
    const averages = box.reduce(
      (result, color) => ({
        r: result.r + color.r,
        g: result.g + color.g,
        b: result.b + color.b,
        count: total,
      }),
      { r: 0, g: 0, b: 0, count: total }
    );
    return {
      color: rgbToHex({
        r: averages.r / total,
        g: averages.g / total,
        b: averages.b / total,
      }),
      count: total,
    };
  });

  return [...new Set(palette.sort((a, b) => b.count - a.count).map((entry) => entry.color))];
}
