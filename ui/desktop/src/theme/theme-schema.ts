import { z } from 'zod';

export const THEME_SCHEMA_VERSION = 1;
export const THEME_STUDIO_PREVIEW_ID = 'theme-studio-preview';

const reservedThemeIds = new Set([
  'light',
  'dark',
  'aura',
  'system',
  'constructor',
  'prototype',
  THEME_STUDIO_PREVIEW_ID,
]);
const colorValueSchema = z.string().regex(/^(?:#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|transparent)$/);

export const customThemeSchema = z
  .object({
    schemaVersion: z.literal(THEME_SCHEMA_VERSION),
    id: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]{0,62}$/)
      .refine((id) => !reservedThemeIds.has(id), 'This theme id is reserved'),
    name: z.string().trim().min(1).max(80),
    baseVariant: z.enum(['light', 'dark']),
    tokens: z
      .record(z.string().regex(/^--color-[a-z0-9-]+$/), colorValueSchema)
      .refine((tokens) => Object.keys(tokens).length > 0, 'At least one color is required')
      .refine((tokens) => Object.keys(tokens).length <= 128, 'Too many colors'),
  })
  .strict();

export type CustomTheme = z.infer<typeof customThemeSchema>;

export function parseCustomTheme(input: unknown): CustomTheme {
  return customThemeSchema.parse(input);
}

export function serializeCustomTheme(theme: CustomTheme): string {
  return `${JSON.stringify(customThemeSchema.parse(theme), null, 2)}\n`;
}

export function slugifyThemeName(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63)
    .replace(/-+$/g, '');

  const normalized = slug || 'custom-theme';
  return reservedThemeIds.has(normalized) ? `custom-${normalized}`.slice(0, 63) : normalized;
}
