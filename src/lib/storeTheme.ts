export type StoreThemeMotif =
  | 'sparkles'
  | 'pine'
  | 'gift'
  | 'ornament'
  | 'snowflake'
  | 'heart'
  | 'flower'
  | 'sun'
  | 'leaf'
  | 'diamond'
  | 'ribbon'
  | 'moon'
  | 'star';

export interface StoreThemeConfig {
  themeTitle: string;
  badgeText: string;
  announcementText: string;
  greetingTitle: string;
  greetingSubtitle: string;
  announcementBg: string;
  announcementTextHex: string;
  heroTintHex: string;
  accentHex: string;
  accentSoftBg: string;
  borderTintHex: string;
  motif: StoreThemeMotif;
  decorations: StoreThemeMotif[];
}

export interface StoreThemeState {
  enabled: boolean;
  prompt: string;
  theme: StoreThemeConfig | null;
}

const VALID_MOTIFS: ReadonlySet<StoreThemeMotif> = new Set([
  'sparkles',
  'pine',
  'gift',
  'ornament',
  'snowflake',
  'heart',
  'flower',
  'sun',
  'leaf',
  'diamond',
  'ribbon',
  'moon',
  'star',
]);

export function deriveDefaultDecorations(
  motif: StoreThemeMotif,
  prompt = ''
): StoreThemeMotif[] {
  const normalizedPrompt = prompt
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (
    motif === 'pine' ||
    motif === 'ornament' ||
    motif === 'snowflake' ||
    normalizedPrompt.includes('natal') ||
    normalizedPrompt.includes('arvore') ||
    normalizedPrompt.includes('papai noel')
  ) {
    return ['pine', 'gift', 'ornament', 'snowflake'];
  }

  if (
    motif === 'heart' ||
    motif === 'flower' ||
    normalizedPrompt.includes('mae') ||
    normalizedPrompt.includes('namorad') ||
    normalizedPrompt.includes('mulher') ||
    normalizedPrompt.includes('amor')
  ) {
    return ['heart', 'flower', 'gift', 'ribbon'];
  }

  if (
    normalizedPrompt.includes('ano novo') ||
    normalizedPrompt.includes('reveillon') ||
    normalizedPrompt.includes('virada')
  ) {
    return ['sparkles', 'star', 'gift', 'diamond'];
  }

  if (motif === 'leaf' || motif === 'sun' || normalizedPrompt.includes('primavera') || normalizedPrompt.includes('verao')) {
    return ['flower', 'leaf', 'sun', 'sparkles'];
  }

  if (motif === 'diamond' || normalizedPrompt.includes('black') || normalizedPrompt.includes('oferta')) {
    return ['diamond', 'gift', 'star', 'sparkles'];
  }

  if (motif === 'gift' || normalizedPrompt.includes('presente')) {
    return ['gift', 'ribbon', 'sparkles', 'star'];
  }

  return [motif, 'gift', 'sparkles', 'star'].filter(
    (item, idx, arr) => arr.indexOf(item) === idx
  ) as StoreThemeMotif[];
}

export function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  const match = trimmed.match(/^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
  if (!match) return fallback;
  const hex = match[1];
  if (hex.length === 3) {
    return (
      '#' +
      hex
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  return '#' + hex.toUpperCase();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = sanitizeHexColor(hex, '#18181B').slice(1);
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (c: number) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function blendHex(hexA: string, hexB: string, ratioB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

/**
 * Ensures dark atmospheric header/hero surface colors maintain >= 5.5:1 contrast
 * against white/ivory typography and never render neon/garish hues.
 */
export function ensureDarkReadableBg(hex: string, fallback = '#1F2421'): string {
  let candidate = sanitizeHexColor(hex, fallback);
  if (getRelativeLuminance(candidate) > 0.14) {
    candidate = blendHex(candidate, '#161618', 0.65);
  }
  while (getRelativeLuminance(candidate) > 0.14) {
    candidate = blendHex(candidate, '#111113', 0.35);
  }
  return candidate;
}

/**
 * Ensures soft surface tints stay airy and refined (luminance >= 0.89),
 * keeping the storefront light, clean, and welcoming.
 */
export function ensureSoftLightBg(hex: string, fallback = '#FAF8F5'): string {
  let candidate = sanitizeHexColor(hex, fallback);
  if (getRelativeLuminance(candidate) >= 0.89) {
    return candidate;
  }
  candidate = blendHex(candidate, '#FFFFFF', 0.92);
  while (getRelativeLuminance(candidate) < 0.89) {
    candidate = blendHex(candidate, '#FFFFFF', 0.45);
  }
  return candidate;
}

/**
 * Ensures accent color has moderate chroma and good readability on light surfaces.
 */
export function ensureRefinedAccent(hex: string, fallback = '#9A7B4F'): string {
  let candidate = sanitizeHexColor(hex, fallback);
  const lum = getRelativeLuminance(candidate);
  if (lum > 0.48) {
    candidate = blendHex(candidate, '#27272A', 0.45);
  } else if (lum < 0.04) {
    candidate = blendHex(candidate, '#A1A1AA', 0.25);
  }
  return candidate;
}

export function normalizeStoreThemeConfig(
  raw: Partial<StoreThemeConfig> | null | undefined,
  prompt = ''
): StoreThemeConfig {
  const safePrompt = (prompt || '').trim();
  const motif: StoreThemeMotif =
    raw?.motif && VALID_MOTIFS.has(raw.motif)
      ? raw.motif
      : safePrompt.toLowerCase().includes('natal')
        ? 'pine'
        : 'sparkles';

  const rawDecorations = Array.isArray(raw?.decorations)
    ? raw.decorations.filter((item): item is StoreThemeMotif => VALID_MOTIFS.has(item))
    : [];

  const defaultDecorations = deriveDefaultDecorations(motif, safePrompt);
  const mergedDecorations = Array.from(
    new Set<StoreThemeMotif>([...rawDecorations, ...defaultDecorations])
  ).slice(0, 4);

  const accentHex = ensureRefinedAccent(raw?.accentHex || '#9A7B4F', '#9A7B4F');
  const announcementBg = ensureDarkReadableBg(
    raw?.announcementBg || '#1F2421',
    '#1F2421'
  );
  const heroTintHex = ensureDarkReadableBg(
    raw?.heroTintHex || announcementBg,
    announcementBg
  );
  const accentSoftBg = ensureSoftLightBg(
    raw?.accentSoftBg || blendHex(accentHex, '#FFFFFF', 0.92),
    '#FAF8F5'
  );
  const borderTintHex = blendHex(accentHex, '#E5E7EB', 0.72);

  return {
    themeTitle: (raw?.themeTitle || safePrompt || 'Edição Especial').trim().slice(0, 48),
    badgeText: (raw?.badgeText || 'Seleção Especial').trim().slice(0, 36),
    announcementText: (
      raw?.announcementText ||
      'Frete grátis acima de R$ 200,00 · Atendimento exclusivo no WhatsApp'
    )
      .trim()
      .slice(0, 110),
    greetingTitle: (raw?.greetingTitle || 'Bem-vindo à WH Store').trim().slice(0, 60),
    greetingSubtitle: (
      raw?.greetingSubtitle ||
      'Peças selecionadas em Prata 925 e Banho Ouro 18k para momentos especiais.'
    )
      .trim()
      .slice(0, 140),
    announcementBg,
    announcementTextHex: '#FAF8F5',
    heroTintHex,
    accentHex,
    accentSoftBg,
    borderTintHex,
    motif,
    decorations: mergedDecorations,
  };
}

export function parseStoredThemeConfig(
  jsonText: string | null | undefined,
  prompt = ''
): StoreThemeConfig | null {
  if (!jsonText || !jsonText.trim()) return null;
  try {
    const parsed = JSON.parse(jsonText) as Partial<StoreThemeConfig>;
    return normalizeStoreThemeConfig(parsed, prompt);
  } catch {
    return null;
  }
}

export function buildStoreThemeCssVars(
  theme: StoreThemeConfig | null
): Record<string, string> | undefined {
  if (!theme) return undefined;
  return {
    '--wh-bar-bg': theme.announcementBg,
    '--wh-bar-text': theme.announcementTextHex,
    '--wh-hero-tint': theme.heroTintHex,
    '--wh-accent': theme.accentHex,
    '--wh-soft-bg': theme.accentSoftBg,
    '--wh-border-tint': theme.borderTintHex,
  };
}
