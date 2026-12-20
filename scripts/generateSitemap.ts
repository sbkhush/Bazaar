import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_PAKISTAN_PROVINCES,
  buildLocationPath,
  buildProvincePath,
  getIndexEligibleLocations,
} from '../src/data/pakistanHierarchy';
import {
  FEATURED_CATEGORY_LOCATION_COMBOS,
  resolveCategoryLocationPageData,
} from '../src/data/seoCategoryLocationData';
import { SEO_GUIDES } from '../src/data/seoGuidesData';
import {
  getHreflangAlternatesForSubPage,
  MULTILINGUAL_SEO_PAGES,
  SeoSubPageKey,
} from '../src/data/seoMultilingualData';
import { SEO_SOLUTIONS } from '../src/data/seoSolutionsData';
import { DEFAULT_HOME_SERVICE_CATEGORIES } from '../src/utils/homeServicesDomain';
import { FEATURE_FLAGS } from '../src/config/featureFlags';

const LASTMOD = '2026-12-20';
const BASE = 'https://sbkhush.com';

interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: string;
  subPageKey?: SeoSubPageKey;
}

const CORE_ENTRIES: SitemapEntry[] = [
  { loc: `${BASE}/`, lastmod: LASTMOD, changefreq: 'daily', priority: '1.0', subPageKey: 'home' },
  { loc: `${BASE}/features`, lastmod: LASTMOD, changefreq: 'weekly', priority: '0.9', subPageKey: 'features' },
  { loc: `${BASE}/pricing`, lastmod: LASTMOD, changefreq: 'weekly', priority: '0.9', subPageKey: 'pricing' },
  { loc: `${BASE}/about`, lastmod: LASTMOD, changefreq: 'monthly', priority: '0.8', subPageKey: 'about' },
  { loc: `${BASE}/contact`, lastmod: LASTMOD, changefreq: 'monthly', priority: '0.8', subPageKey: 'contact' },
  { loc: `${BASE}/faq`, lastmod: LASTMOD, changefreq: 'weekly', priority: '0.8', subPageKey: 'faq' },
  { loc: `${BASE}/privacy-policy`, lastmod: LASTMOD, changefreq: 'monthly', priority: '0.4' },
  { loc: `${BASE}/terms-and-conditions`, lastmod: LASTMOD, changefreq: 'monthly', priority: '0.4' },
  { loc: `${BASE}/solutions`, lastmod: LASTMOD, changefreq: 'weekly', priority: '0.9' },
  { loc: `${BASE}/business-software`, lastmod: LASTMOD, changefreq: 'weekly', priority: '0.9' },
  { loc: `${BASE}/guides`, lastmod: LASTMOD, changefreq: 'weekly', priority: '0.9' },
];

const INDUSTRY_ENTRIES: SitemapEntry[] = SEO_SOLUTIONS.map((s) => ({
  loc: `${BASE}/solutions/${s.slug}`,
  lastmod: LASTMOD,
  changefreq: 'weekly',
  priority: '0.85',
}));

const SERVICES_ENTRIES: SitemapEntry[] = [
  { loc: `${BASE}/services`, lastmod: LASTMOD, changefreq: 'daily', priority: '0.9' },
  ...(FEATURE_FLAGS.REAL_ESTATE_ENABLED
    ? [{ loc: `${BASE}/properties`, lastmod: LASTMOD, changefreq: 'daily', priority: '0.9' }]
    : []),
  ...DEFAULT_HOME_SERVICE_CATEGORIES.map((cat) => ({
    loc: `${BASE}/services/${cat.slug}`,
    lastmod: LASTMOD,
    changefreq: 'weekly',
    priority: '0.8',
  })),
];

// Quality-gated All-Pakistan location URLs:
// 1. All 7 provinces & territories
// 2. Only verified `indexEligible` regional location nodes (divisions/districts/tehsils/cities)
// 3. Only curated `indexEligible` Business Category + Location landing pages
const LOCATION_ENTRIES: SitemapEntry[] = [
  ...ALL_PAKISTAN_PROVINCES.filter((p) => p.indexEligible).map((p) => ({
    loc: `${BASE}${buildProvincePath(p.slug)}`,
    lastmod: LASTMOD,
    changefreq: 'weekly',
    priority: '0.85',
  })),
  ...getIndexEligibleLocations().map((loc) => ({
    loc: `${BASE}${buildLocationPath(loc.provinceSlug, loc.slug)}`,
    lastmod: LASTMOD,
    changefreq: 'weekly',
    priority: loc.isMajorCommercialHub ? '0.82' : '0.78',
  })),
  ...FEATURED_CATEGORY_LOCATION_COMBOS.map((combo) =>
    resolveCategoryLocationPageData(combo.provinceSlug, combo.locationSlug, combo.categorySlug)
  )
    .filter((resolved): resolved is NonNullable<typeof resolved> => Boolean(resolved && resolved.indexEligible))
    .map((resolved) => ({
      loc: `${BASE}${resolved.canonicalPath}`,
      lastmod: LASTMOD,
      changefreq: 'weekly',
      priority: '0.8',
    })),
];

const GUIDE_ENTRIES: SitemapEntry[] = SEO_GUIDES.map((g) => ({
  loc: `${BASE}/guides/${g.slug}`,
  lastmod: g.dateModified || LASTMOD,
  changefreq: 'monthly',
  priority: '0.8',
}));

const MULTILINGUAL_ENTRIES: SitemapEntry[] = MULTILINGUAL_SEO_PAGES.map((m) => ({
  loc: `${BASE}${m.path}`,
  lastmod: LASTMOD,
  changefreq: 'weekly',
  priority: m.subPageKey === 'home' ? '0.9' : '0.75',
  subPageKey: m.subPageKey,
}));

function renderEntry(entry: SitemapEntry): string {
  const lines = [
    '  <url>',
    `    <loc>${entry.loc}</loc>`,
    `    <lastmod>${entry.lastmod}</lastmod>`,
    `    <changefreq>${entry.changefreq}</changefreq>`,
    `    <priority>${entry.priority}</priority>`,
  ];
  if (entry.subPageKey) {
    const alternates = getHreflangAlternatesForSubPage(entry.subPageKey);
    for (const alt of alternates) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${alt.hrefLang}" href="${alt.href}" />`
      );
    }
  }
  lines.push('  </url>');
  return lines.join('\n');
}

function buildUrlSetXml(entries: SitemapEntry[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries.map(renderEntry),
    '</urlset>',
    '',
  ].join('\n');
}

function main() {
  const publicDir = path.resolve(process.cwd(), 'public');
  const subSitemaps: Array<{ filename: string; entries: SitemapEntry[] }> = [
    { filename: 'sitemap-core.xml', entries: CORE_ENTRIES },
    { filename: 'sitemap-industries.xml', entries: INDUSTRY_ENTRIES },
    { filename: 'sitemap-services.xml', entries: SERVICES_ENTRIES },
    { filename: 'sitemap-locations.xml', entries: LOCATION_ENTRIES },
    { filename: 'sitemap-guides.xml', entries: GUIDE_ENTRIES },
    { filename: 'sitemap-multilingual.xml', entries: MULTILINGUAL_ENTRIES },
  ];

  let totalUrls = 0;
  for (const sub of subSitemaps) {
    const outPath = path.resolve(publicDir, sub.filename);
    fs.writeFileSync(outPath, buildUrlSetXml(sub.entries), 'utf-8');
    totalUrls += sub.entries.length;
    console.log(`[Sitemap] Wrote ${sub.entries.length} URLs to public/${sub.filename}`);
  }

  const indexXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...subSitemaps.map(
      (sub) =>
        `  <sitemap>\n    <loc>${BASE}/${sub.filename}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n  </sitemap>`
    ),
    '</sitemapindex>',
    '',
  ].join('\n');

  fs.writeFileSync(path.resolve(publicDir, 'sitemap.xml'), indexXml, 'utf-8');
  console.log(
    `[Sitemap] Wrote <sitemapindex> (${subSitemaps.length} sub-sitemaps, ${totalUrls} indexed URLs) to public/sitemap.xml`
  );
}

main();

