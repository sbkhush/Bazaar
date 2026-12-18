import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  en,
  ur,
  urLatn,
  getDirectionForLanguage,
  translateKey,
} from '../src/i18n';
import { ALL_INDUSTRY_META } from '../src/config/industryConfig';

const ROOT = path.resolve(__dirname, '..');

function collectLeafKeys(obj: Record<string, any>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      keys.push(...collectLeafKeys(val, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

function getValueByPath(obj: Record<string, any>, dotPath: string): unknown {
  return dotPath.split('.').reduce<any>((acc, k) => (acc && typeof acc === 'object' ? acc[k] : undefined), obj);
}

describe('Phase 3: 3-Language Localization & RTL Layout', () => {
  it('en, ur, and ur-Latn dictionaries have identical keys and non-empty strings', () => {
    const enKeys = collectLeafKeys(en);
    const urKeys = collectLeafKeys(ur);
    const urLatnKeys = collectLeafKeys(urLatn);

    expect(enKeys.length).toBeGreaterThan(100);
    expect(urKeys).toEqual(enKeys);
    expect(urLatnKeys).toEqual(enKeys);

    for (const key of enKeys) {
      for (const dict of [en, ur, urLatn]) {
        const value = getValueByPath(dict, key);
        expect(typeof value).toBe('string');
        expect((value as string).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('all 20 business types exist in industries translations across en, ur, and ur-Latn', () => {
    expect(ALL_INDUSTRY_META.length).toBe(20);
    for (const meta of ALL_INDUSTRY_META) {
      expect(en.industries[meta.id]).toBeTruthy();
      expect(ur.industries[meta.id]).toBeTruthy();
      expect(urLatn.industries[meta.id]).toBeTruthy();
    }
  });

  it('resolves RTL for Urdu and LTR for English and Roman Urdu', () => {
    expect(getDirectionForLanguage('ur')).toBe('rtl');
    expect(getDirectionForLanguage('en')).toBe('ltr');
    expect(getDirectionForLanguage('ur-Latn')).toBe('ltr');
  });

  it('interpolates variables and falls back gracefully on missing keys', () => {
    const enStep = translateKey('en', 'onboarding.stepOf', { step: 2, total: 7 });
    const urStep = translateKey('ur', 'onboarding.stepOf', { step: 2, total: 7 });
    const romanStep = translateKey('ur-Latn', 'onboarding.stepOf', { step: 2, total: 7 });

    expect(enStep).toContain('2');
    expect(enStep).toContain('7');
    expect(urStep).toContain('2');
    expect(urStep).toContain('7');
    expect(romanStep).toContain('2');
    expect(romanStep).toContain('7');

    const fallback = translateKey('ur', 'nonexistent.custom.key', undefined, 'Default Text');
    expect(fallback).toBe('Default Text');
  });

  it('all major shells integrate LanguageSwitcher and RTL-safe logical layout classes', () => {
    const shellsWithSwitcher = [
      'src/platform/components/PublicNavbar.tsx',
      'src/platform/LoginPage.tsx',
      'src/platform/RegisterShopPage.tsx',
      'src/components/common/Header.tsx',
      'src/dashboard/ShopDashboardLayout.tsx',
      'src/superadmin/SuperAdminLayout.tsx',
      'src/salesman/SalesmanLayout.tsx',
      'src/salesmanager/SalesManagerLayout.tsx',
      'src/referral/ReferralLayout.tsx',
    ];

    for (const relPath of shellsWithSwitcher) {
      const content = fs.readFileSync(path.join(ROOT, relPath), 'utf-8');
      expect(content).toContain('LanguageSwitcher');
      expect(content).toContain('useLanguage');
    }

    const rtlDrawerFiles = [
      'src/dashboard/ShopDashboardLayout.tsx',
      'src/superadmin/SuperAdminLayout.tsx',
      'src/salesman/SalesmanLayout.tsx',
      'src/salesmanager/SalesManagerLayout.tsx',
      'src/referral/ReferralLayout.tsx',
    ];
    for (const relPath of rtlDrawerFiles) {
      const content = fs.readFileSync(path.join(ROOT, relPath), 'utf-8');
      expect(content).toContain('start-0');
      expect(content).toContain('translate-x-full');
    }

    const cartDrawer = fs.readFileSync(path.join(ROOT, 'src/components/common/CartDrawer.tsx'), 'utf-8');
    expect(cartDrawer).toContain('end-0');
    expect(cartDrawer).toContain('border-s');
    expect(cartDrawer).toContain('useLanguage');
  });
});
