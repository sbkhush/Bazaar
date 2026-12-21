import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { KNOWN_APP_ROOTS } from '../src/utils/tenantDomain';
import { isNoIndexPath, PUBLIC_PLATFORM_PATHS } from '../src/utils/seoRoutes';
import { BRAND } from '../src/config/brand';
import { FEATURE_FLAGS } from '../src/config/featureFlags';

const ROOT = process.cwd();

describe('Release Routing, CNAME, Feature Gates & Obsidian Luxe Brand Audit', () => {
  it('ships public/CNAME pointing to sbkhush.com', () => {
    const cnamePath = path.join(ROOT, 'public/CNAME');
    expect(fs.existsSync(cnamePath)).toBe(true);
    expect(fs.readFileSync(cnamePath, 'utf-8').trim()).toBe('sbkhush.com');
  });

  it('deploy workflow derives root base path for custom domain and checks built assets', () => {
    const workflow = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy.yml'), 'utf-8');
    expect(workflow).toContain('public/CNAME');
    expect(workflow).toContain('VITE_BASE_PATH="/"');
    expect(workflow).toContain('npm run lint');
    expect(workflow).toContain('npm test');
    expect(workflow).toContain('dist/.nojekyll');
    expect(workflow).toContain('dist/CNAME');
    expect(workflow).toContain('dist/sitemap-services.xml');
  });

  it('keeps tenantDomain.ts KNOWN_APP_ROOTS synced with public/404.html', () => {
    const html404 = fs.readFileSync(path.join(ROOT, 'public/404.html'), 'utf-8');
    const match = html404.match(/var knownAppRoots = \[([\s\S]*?)\];/);
    expect(match).not.toBeNull();
    const roots404 = [...match![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    for (const root of roots404) {
      expect(KNOWN_APP_ROOTS).toContain(root);
    }
  });

  it('excludes and noindexes Real Estate routes when REAL_ESTATE_ENABLED is false', () => {
    if (!FEATURE_FLAGS.REAL_ESTATE_ENABLED) {
      expect(PUBLIC_PLATFORM_PATHS.has('/properties')).toBe(false);
      expect(isNoIndexPath('/properties')).toBe(true);
      expect(isNoIndexPath('/property/demo-house')).toBe(true);
      expect(isNoIndexPath('/agency/demo-agency')).toBe(true);
    }
    expect(PUBLIC_PLATFORM_PATHS.has('/services')).toBe(true);
    expect(isNoIndexPath('/services')).toBe(false);
  });

  it('serves sitemap-services.xml in Express server regex', () => {
    const serverTs = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf-8');
    expect(serverTs).toContain('core|industries|services|locations|guides|multilingual');
  });

  it('guards direct serviceProviders lookup against pending/inactive providers', () => {
    const svc = fs.readFileSync(path.join(ROOT, 'src/services/homeServicesService.ts'), 'utf-8');
    expect(svc).toContain("data.isActive === true && data.verificationStatus === 'approved'");
  });

  it('uses official Obsidian Luxe brand tokens and ships generated vector/raster assets', () => {
    expect(BRAND.tagline).toBe('SHOP • SELL • GROW');
    expect(BRAND.defaultThemePrimary).toBe('#0B1412');
    expect(BRAND.defaultThemeAccent).toBe('#C9A24D');

    const expectedAssets = [
      'public/brand/logo-primary.svg',
      'public/brand/logo-compact.svg',
      'public/brand/logo-icon.svg',
      'public/brand/logo-light.svg',
      'public/brand/logo-dark.svg',
      'public/brand/logo.png',
      'public/favicon.svg',
      'public/favicon.ico',
      'public/pwa-192x192.png',
      'public/pwa-512x512.png',
      'public/maskable-icon-512x512.png',
      'public/apple-touch-icon.png',
      'public/og-image.png',
    ];
    for (const rel of expectedAssets) {
      const full = path.join(ROOT, rel);
      expect(fs.existsSync(full), `Missing ${rel}`).toBe(true);
      expect(fs.statSync(full).size, `Empty ${rel}`).toBeGreaterThan(200);
    }
    // Compact favicon check (was previously 405 KB)
    expect(fs.statSync(path.join(ROOT, 'public/favicon.ico')).size).toBeLessThan(64 * 1024);
  });
});
