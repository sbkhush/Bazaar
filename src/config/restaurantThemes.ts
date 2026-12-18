import type {
  RestaurantSettings,
  RestaurantThemeId,
  RestaurantThemeLayout,
} from '../types/restaurant';

export interface RestaurantThemeDefinition {
  id: RestaurantThemeId;
  name: string;
  subtitle: string;
  description: string;
  bestFor: string;
  isDark: boolean;
  defaultLayout: RestaurantThemeLayout;
  defaultTagline: string;
  // Color tokens (WCAG AA checked)
  pageBg: string;
  surfaceBg: string;
  surfaceMutedBg: string;
  borderColor: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primaryColor: string;
  primaryHoverColor: string;
  primaryTextColor: string;
  accentColor: string;
  accentSoftBg: string;
  accentTextColor: string;
  headerBg: string;
  headerOverlayGradient: string;
  headerTextColor: string;
  headerSubtextColor: string;
  promoBannerBg: string;
  promoBannerText: string;
  priceColor: string;
  // Typography pairings (loaded in index.html)
  displayFont: string;
  bodyFont: string;
  // Card & corner style
  cardRadius: string;
  buttonRadius: string;
  previewSwatches: [string, string, string];
}

export const RESTAURANT_THEME_ORDER: RestaurantThemeId[] = [
  'pakistani',
  'fast_food',
  'bbq',
  'chinese',
  'cafe',
  'fine_dining',
  'bakery_desserts',
  'custom',
];

export const RESTAURANT_THEMES: Record<RestaurantThemeId, RestaurantThemeDefinition> = {
  pakistani: {
    id: 'pakistani',
    name: 'Pakistani Restaurant',
    subtitle: 'Warm Traditional Desi',
    description: 'Deep emerald and burnished brass tones inspired by classic dastarkhwan hospitality.',
    bestFor: 'Karahi, Biryani, Nihari, Desi Cuisine',
    isDark: false,
    defaultLayout: 'grid',
    defaultTagline: 'Freshly prepared desi classics, served warm to your table.',
    pageBg: '#FAF7F2',
    surfaceBg: '#FFFFFF',
    surfaceMutedBg: '#F4EFE6',
    borderColor: '#E5DCCB',
    textPrimary: '#1F1A14',
    textSecondary: '#4E4335',
    textMuted: '#6E6150',
    primaryColor: '#065F46',
    primaryHoverColor: '#044734',
    primaryTextColor: '#FFFFFF',
    accentColor: '#B45309',
    accentSoftBg: '#FEF3C7',
    accentTextColor: '#92400E',
    headerBg: '#1B3A2E',
    headerOverlayGradient:
      'linear-gradient(180deg, rgba(20,16,10,0.28) 0%, rgba(16,32,25,0.68) 55%, rgba(16,24,18,0.92) 100%)',
    headerTextColor: '#FFFFFF',
    headerSubtextColor: '#FDE68A',
    promoBannerBg: '#FEF3C7',
    promoBannerText: '#78350F',
    priceColor: '#065F46',
    displayFont: '"Playfair Display", "Noto Nastaliq Urdu", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
    cardRadius: '0.875rem',
    buttonRadius: '0.625rem',
    previewSwatches: ['#065F46', '#B45309', '#FAF7F2'],
  },
  fast_food: {
    id: 'fast_food',
    name: 'Fast Food',
    subtitle: 'Bold & Energetic',
    description: 'High-contrast crimson and warm amber styling built for quick cravings and combo deals.',
    bestFor: 'Burgers, Pizza, Broast, Fries, Wraps',
    isDark: false,
    defaultLayout: 'grid',
    defaultTagline: 'Hot off the grill. Fast, bold, and made to order.',
    pageBg: '#F8F9FA',
    surfaceBg: '#FFFFFF',
    surfaceMutedBg: '#F1F3F5',
    borderColor: '#E2E6EA',
    textPrimary: '#111827',
    textSecondary: '#374151',
    textMuted: '#6B7280',
    primaryColor: '#C81E1E',
    primaryHoverColor: '#9B1C1C',
    primaryTextColor: '#FFFFFF',
    accentColor: '#D97706',
    accentSoftBg: '#FEF3C7',
    accentTextColor: '#92400E',
    headerBg: '#18181B',
    headerOverlayGradient:
      'linear-gradient(180deg, rgba(17,17,19,0.22) 0%, rgba(17,17,19,0.68) 55%, rgba(17,17,19,0.94) 100%)',
    headerTextColor: '#FFFFFF',
    headerSubtextColor: '#FCD34D',
    promoBannerBg: '#C81E1E',
    promoBannerText: '#FFFFFF',
    priceColor: '#B91C1C',
    displayFont: '"Oswald", "Outfit", sans-serif',
    bodyFont: '"DM Sans", system-ui, sans-serif',
    cardRadius: '0.75rem',
    buttonRadius: '0.5rem',
    previewSwatches: ['#C81E1E', '#D97706', '#18181B'],
  },
  bbq: {
    id: 'bbq',
    name: 'BBQ & Grill',
    subtitle: 'Dark Charcoal & Ember',
    description: 'Smoky dark charcoal canvas paired with glowing ember accents and crisp readable text.',
    bestFor: 'Seekh Kabab, Tikka, Steaks, Charcoal Grill',
    isDark: true,
    defaultLayout: 'grid',
    defaultTagline: 'Live charcoal flames and signature spice blends every evening.',
    pageBg: '#111113',
    surfaceBg: '#1A1A1F',
    surfaceMutedBg: '#23232A',
    borderColor: '#32323D',
    textPrimary: '#F5F5F4',
    textSecondary: '#D6D3D1',
    textMuted: '#A8A29E',
    primaryColor: '#EA580C',
    primaryHoverColor: '#C2410C',
    primaryTextColor: '#FFFFFF',
    accentColor: '#F59E0B',
    accentSoftBg: 'rgba(245, 158, 11, 0.16)',
    accentTextColor: '#FCD34D',
    headerBg: '#09090B',
    headerOverlayGradient:
      'linear-gradient(180deg, rgba(9,9,11,0.35) 0%, rgba(17,17,19,0.72) 55%, rgba(17,17,19,0.96) 100%)',
    headerTextColor: '#FFFFFF',
    headerSubtextColor: '#FDBA74',
    promoBannerBg: '#27272A',
    promoBannerText: '#FDBA74',
    priceColor: '#FB923C',
    displayFont: '"Oswald", "Space Grotesk", sans-serif',
    bodyFont: '"DM Sans", system-ui, sans-serif',
    cardRadius: '0.75rem',
    buttonRadius: '0.5rem',
    previewSwatches: ['#111113', '#EA580C', '#F59E0B'],
  },
  chinese: {
    id: 'chinese',
    name: 'Chinese Restaurant',
    subtitle: 'Crimson & Gold',
    description: 'Elegant lacquer red and antique gold accents over crisp ivory parchment surfaces.',
    bestFor: 'Wok, Dim Sum, Noodles, Pan-Asian',
    isDark: false,
    defaultLayout: 'editorial',
    defaultTagline: 'Crafted over high flame with balanced aromatics and sauces.',
    pageBg: '#FCF9F4',
    surfaceBg: '#FFFFFF',
    surfaceMutedBg: '#F6F0E6',
    borderColor: '#E8D9C5',
    textPrimary: '#1C1917',
    textSecondary: '#44403C',
    textMuted: '#78716C',
    primaryColor: '#991B1B',
    primaryHoverColor: '#7F1D1D',
    primaryTextColor: '#FFFFFF',
    accentColor: '#B45309',
    accentSoftBg: '#FEF3C7',
    accentTextColor: '#92400E',
    headerBg: '#450A0A',
    headerOverlayGradient:
      'linear-gradient(180deg, rgba(45,10,10,0.28) 0%, rgba(55,12,12,0.72) 55%, rgba(30,8,8,0.94) 100%)',
    headerTextColor: '#FFFBEB',
    headerSubtextColor: '#FDE68A',
    promoBannerBg: '#7F1D1D',
    promoBannerText: '#FEF3C7',
    priceColor: '#991B1B',
    displayFont: '"Cormorant Garamond", "Playfair Display", Georgia, serif',
    bodyFont: '"Manrope", system-ui, sans-serif',
    cardRadius: '0.5rem',
    buttonRadius: '0.375rem',
    previewSwatches: ['#991B1B', '#B45309', '#FCF9F4'],
  },
  cafe: {
    id: 'cafe',
    name: 'Cafe & Coffee',
    subtitle: 'Minimal Soft Modern',
    description: 'Airy oat and linen neutrals with rich espresso accents for calm third-wave browsing.',
    bestFor: 'Specialty Coffee, Brunch, Sandwiches, Tea',
    isDark: false,
    defaultLayout: 'grid',
    defaultTagline: 'Small-batch espresso, warm bakes, and easy table ordering.',
    pageBg: '#F7F5F0',
    surfaceBg: '#FFFFFF',
    surfaceMutedBg: '#EFECE5',
    borderColor: '#E2DDD2',
    textPrimary: '#292524',
    textSecondary: '#57534E',
    textMuted: '#78716C',
    primaryColor: '#44403C',
    primaryHoverColor: '#292524',
    primaryTextColor: '#FFFFFF',
    accentColor: '#92400E',
    accentSoftBg: '#F5EFE6',
    accentTextColor: '#78350F',
    headerBg: '#3B342E',
    headerOverlayGradient:
      'linear-gradient(180deg, rgba(41,37,36,0.18) 0%, rgba(41,37,36,0.58) 55%, rgba(28,25,23,0.88) 100%)',
    headerTextColor: '#FFFFFF',
    headerSubtextColor: '#E7E5E4',
    promoBannerBg: '#EFECE5',
    promoBannerText: '#44403C',
    priceColor: '#292524',
    displayFont: '"Outfit", "Manrope", sans-serif',
    bodyFont: '"DM Sans", system-ui, sans-serif',
    cardRadius: '1rem',
    buttonRadius: '0.75rem',
    previewSwatches: ['#44403C', '#92400E', '#F7F5F0'],
  },
  fine_dining: {
    id: 'fine_dining',
    name: 'Fine Dining',
    subtitle: 'Luxury Serif Editorial',
    description: 'Refined monochrome slate and champagne accents with generous editorial breathing room.',
    bestFor: 'Tasting Menus, Steakhouses, Upscale Bistros',
    isDark: false,
    defaultLayout: 'editorial',
    defaultTagline: 'Seasonal plates and composed flavors served with care.',
    pageBg: '#FAFAFA',
    surfaceBg: '#FFFFFF',
    surfaceMutedBg: '#F4F4F5',
    borderColor: '#E4E4E7',
    textPrimary: '#09090B',
    textSecondary: '#3F3F46',
    textMuted: '#71717A',
    primaryColor: '#18181B',
    primaryHoverColor: '#09090B',
    primaryTextColor: '#FFFFFF',
    accentColor: '#A16207',
    accentSoftBg: '#FEF9C3',
    accentTextColor: '#854D0E',
    headerBg: '#111113',
    headerOverlayGradient:
      'radial-gradient(circle at 80% 20%, rgba(161,98,7,0.22) 0%, rgba(17,17,19,0.96) 65%)',
    headerTextColor: '#FFFFFF',
    headerSubtextColor: '#FDE68A',
    promoBannerBg: '#F4F4F5',
    promoBannerText: '#27272A',
    priceColor: '#18181B',
    displayFont: '"Cormorant Garamond", "Playfair Display", Georgia, serif',
    bodyFont: '"Manrope", system-ui, sans-serif',
    cardRadius: '0.375rem',
    buttonRadius: '0.25rem',
    previewSwatches: ['#18181B', '#A16207', '#FAFAFA'],
  },
  bakery_desserts: {
    id: 'bakery_desserts',
    name: 'Bakery & Desserts',
    subtitle: 'Light Patisserie',
    description: 'Soft cream marble backdrop with warm berry rose and pistachio accent tones.',
    bestFor: 'Cakes, Pastries, Ice Cream, Mithai, Cookies',
    isDark: false,
    defaultLayout: 'grid',
    defaultTagline: 'Handcrafted cakes, fresh pastries, and sweet daily bakes.',
    pageBg: '#FFFBF7',
    surfaceBg: '#FFFFFF',
    surfaceMutedBg: '#FDF2F4',
    borderColor: '#F3DDE2',
    textPrimary: '#2D1E22',
    textSecondary: '#5F434A',
    textMuted: '#886770',
    primaryColor: '#9D174D',
    primaryHoverColor: '#831843',
    primaryTextColor: '#FFFFFF',
    accentColor: '#BE185D',
    accentSoftBg: '#FCE7F3',
    accentTextColor: '#9D174D',
    headerBg: '#500724',
    headerOverlayGradient:
      'linear-gradient(180deg, rgba(45,18,30,0.2) 0%, rgba(55,15,32,0.58) 55%, rgba(45,12,26,0.88) 100%)',
    headerTextColor: '#FFFFFF',
    headerSubtextColor: '#FBCFE8',
    promoBannerBg: '#FCE7F3',
    promoBannerText: '#831843',
    priceColor: '#9D174D',
    displayFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
    cardRadius: '1rem',
    buttonRadius: '0.75rem',
    previewSwatches: ['#9D174D', '#FCE7F3', '#FFFBF7'],
  },
  custom: {
    id: 'custom',
    name: 'Custom Brand Theme',
    subtitle: 'Your Colors & Style',
    description: 'Match your own restaurant logo, cover photo, primary brand color, and accent color.',
    bestFor: 'Chains, Unique Brands, Multi-Cuisine Concepts',
    isDark: false,
    defaultLayout: 'grid',
    defaultTagline: 'Crafted fresh to order for our guests.',
    pageBg: '#F8FAFC',
    surfaceBg: '#FFFFFF',
    surfaceMutedBg: '#F1F5F9',
    borderColor: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#64748B',
    primaryColor: '#065F46',
    primaryHoverColor: '#044734',
    primaryTextColor: '#FFFFFF',
    accentColor: '#0F766E',
    accentSoftBg: '#CCFBF1',
    accentTextColor: '#115E59',
    headerBg: '#0F172A',
    headerOverlayGradient:
      'linear-gradient(180deg, rgba(15,23,42,0.32) 0%, rgba(15,23,42,0.72) 55%, rgba(15,23,42,0.94) 100%)',
    headerTextColor: '#FFFFFF',
    headerSubtextColor: '#E2E8F0',
    promoBannerBg: '#F1F5F9',
    promoBannerText: '#0F172A',
    priceColor: '#065F46',
    displayFont: '"Outfit", "Plus Jakarta Sans", sans-serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
    cardRadius: '0.875rem',
    buttonRadius: '0.625rem',
    previewSwatches: ['#065F46', '#0F766E', '#F8FAFC'],
  },
};

export interface ResolvedRestaurantTheme extends RestaurantThemeDefinition {
  layout: RestaurantThemeLayout;
  tagline: string;
}

export function normalizeHexColor(raw: unknown, fallback: string): string {
  const clean = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    const [, r, g, b] = clean;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function getRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const rgb = [0, 2, 4].map((idx) => {
    const c = parseInt(clean.slice(idx, idx + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function pickReadableTextColor(bgHex: string): string {
  return getRelativeLuminance(bgHex) > 0.52 ? '#0F172A' : '#FFFFFF';
}

export function darkenHex(hex: string, factor = 0.84): string {
  const clean = normalizeHexColor(hex, '#065F46').replace('#', '');
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

export function resolveRestaurantTheme(
  settings?: Partial<RestaurantSettings> | null
): ResolvedRestaurantTheme {
  const rawThemeId = settings?.themeId;
  const themeId: RestaurantThemeId =
    rawThemeId && rawThemeId in RESTAURANT_THEMES ? rawThemeId : 'pakistani';
  const base = RESTAURANT_THEMES[themeId];
  const layout: RestaurantThemeLayout =
    settings?.themeLayout && ['grid', 'editorial', 'compact'].includes(settings.themeLayout)
      ? settings.themeLayout
      : base.defaultLayout;

  const tagline = String(settings?.themeTagline || '').trim() || base.defaultTagline;

  if (themeId === 'custom') {
    const primary = normalizeHexColor(settings?.primaryColor, base.primaryColor);
    const accent = normalizeHexColor(settings?.themeAccentColor, base.accentColor);
    return {
      ...base,
      primaryColor: primary,
      primaryHoverColor: darkenHex(primary, 0.82),
      primaryTextColor: pickReadableTextColor(primary),
      accentColor: accent,
      accentTextColor: accent,
      priceColor: primary,
      headerBg: darkenHex(primary, 0.6),
      promoBannerBg: primary,
      promoBannerText: pickReadableTextColor(primary),
      previewSwatches: [primary, accent, base.pageBg],
      layout,
      tagline,
    };
  }

  return {
    ...base,
    layout,
    tagline,
  };
}
