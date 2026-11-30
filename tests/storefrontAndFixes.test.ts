import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { ALL_INDUSTRY_META } from '../src/config/industryConfig';
import {
  STOREFRONT_THEMES,
  getStorefrontTheme,
  resolveThemeColors,
} from '../src/config/storefrontThemes';
import { normalizeCategorySlug } from '../src/services/tenantService';

const WORKSPACE_ROOT = path.resolve(__dirname, '..');

describe('SB Khush Cloud Functions CORS & Credentials Audit', () => {
  it('defines Access-Control-Allow-Origin: * and CALLABLE_CORS_OPTIONS in functions/src/cors.ts', () => {
    const corsSrc = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'functions/src/cors.ts'),
      'utf-8'
    );
    expect(corsSrc).toContain("export const CORS_ALLOW_ORIGIN = '*' as const");
    expect(corsSrc).toContain("'Access-Control-Allow-Origin': CORS_ALLOW_ORIGIN");
    expect(corsSrc).toContain('export const CALLABLE_CORS_OPTIONS');
    expect(corsSrc).toContain('export function withCallableCors');
    expect(corsSrc).toContain('export function handleCorsPreflight');
  });

  it('wires CORS helper and explicit Firebase Admin projectId/storageBucket in functions/src/index.ts', () => {
    const fnSrc = fs.readFileSync(
      path.join(WORKSPACE_ROOT, 'functions/src/index.ts'),
      'utf-8'
    );
    expect(fnSrc).toContain("from './cors'");
    expect(fnSrc).toContain('withCallableCors({ secrets: [cnicHmacSecret] })');
    expect(fnSrc).toContain('CALLABLE_CORS_OPTIONS');
    expect(fnSrc).toContain('projectId:');
    expect(fnSrc).toContain('storageBucket:');
    expect(fnSrc).toContain('deleteShopCompleteAdmin');
  });
});

describe('Category Slug Normalization', () => {
  it('normalizes spaces, uppercase, symbols, and trims edge hyphens', () => {
    expect(normalizeCategorySlug('Men & Women Apparel!')).toBe('men-women-apparel');
    expect(normalizeCategorySlug('---Fresh   Dairy & Eggs---')).toBe('fresh-dairy-eggs');
    expect(normalizeCategorySlug('Car_Detailing 2026')).toBe('car-detailing-2026');
    expect(normalizeCategorySlug('')).toBe('');
  });
});

describe('12 Distinct Industry-Specific Public Store Themes', () => {
  it('covers all 12 BusinessType IDs with unique theme profiles, typography, trust items, and taglines', () => {
    const allIds = ALL_INDUSTRY_META.map((m) => m.id);
    expect(allIds).toHaveLength(12);
    expect(Object.keys(STOREFRONT_THEMES)).toHaveLength(12);

    const themeNames = new Set<string>();
    const defaultPrimaries = new Set<string>();

    for (const id of allIds) {
      const profile = getStorefrontTheme(id);
      expect(profile.id).toBe(id);
      expect(profile.themeName.trim().length).toBeGreaterThan(3);
      expect(profile.defaultPrimary).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(profile.headingFontClass.trim().length).toBeGreaterThan(3);
      expect(profile.trustItems).toHaveLength(4);
      expect(profile.footerTagline('Demo Store', 'Lahore')).toContain('Lahore');

      themeNames.add(profile.themeName);
      defaultPrimaries.add(profile.defaultPrimary);
    }

    expect(themeNames.size).toBe(12);
    expect(defaultPrimaries.size).toBe(12);
  });

  it('applies industry signature primary colors when store still uses starter #065f46 and respects custom colors', () => {
    const clothingTheme = getStorefrontTheme('clothing');
    const starterResolved = resolveThemeColors(clothingTheme, {
      primaryColor: '#065f46',
      accentColor: '#b45309',
    });
    expect(starterResolved.primaryColor.toLowerCase()).toBe(clothingTheme.defaultPrimary.toLowerCase());

    const customResolved = resolveThemeColors(clothingTheme, {
      primaryColor: '#1E40AF',
      accentColor: '#EA580C',
    });
    expect(customResolved.primaryColor).toBe('#1e40af');
    expect(customResolved.accentColor).toBe('#ea580c');
  });
});
