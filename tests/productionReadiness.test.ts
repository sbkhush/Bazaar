import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AUTHORITATIVE_FREE_TRIAL_CONFIG,
  AUTHORITATIVE_SUBSCRIPTION_PLANS,
  checkPlanResourceLimit,
  resolveAuthoritativePlan,
} from '../src/config/pricing';
import {
  CANONICAL_BUSINESS_TYPES,
  UnknownBusinessTypeError,
  resolveBusinessIdentity,
  resolveShopIdentityOrThrow,
} from '../src/config/businessResolver';
import {
  extractCsvDataset,
  type MerchantBackupBundle,
} from '../src/utils/merchantExport';
import { formatPublicPlanPriceLabel, isApprovedPublicPlanPrice } from '../src/utils/pricingDisplay';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../src/data/seedData';
import { BRAND } from '../src/config/brand';

const ROOT = path.resolve(__dirname, '..');

describe('Final Production Readiness — Pricing, Resolver, Export & Security', () => {
  it('enforces the single authoritative approved pricing and trial limits', () => {
    expect(DEFAULT_SUBSCRIPTION_PLANS).toBe(AUTHORITATIVE_SUBSCRIPTION_PLANS);
    expect(AUTHORITATIVE_FREE_TRIAL_CONFIG.durationDays).toBe(90);
    expect(AUTHORITATIVE_FREE_TRIAL_CONFIG.maxProducts).toBe(100);
    expect(AUTHORITATIVE_FREE_TRIAL_CONFIG.maxStaff).toBe(1);
    expect(AUTHORITATIVE_FREE_TRIAL_CONFIG.maxStorageMB).toBe(1000);

    const trial = resolveAuthoritativePlan('free-trial');
    const growth = resolveAuthoritativePlan('growth-business');
    const enterprise = resolveAuthoritativePlan('enterprise-pro');

    expect(trial.durationDays).toBe(90);
    expect(growth.monthlyPrice).toBe(1000);
    expect(growth.maxProducts).toBe(250);
    expect(growth.maxStaff).toBe(5);
    expect(growth.maxStorageMB).toBe(500);
    expect(enterprise.monthlyPrice).toBe(2500);
    expect(enterprise.maxProducts).toBe(2500);
    expect(enterprise.maxStaff).toBe(20);
    expect(enterprise.maxStorageMB).toBe(2048);

    // Approved vs rejected legacy prices
    expect(isApprovedPublicPlanPrice(1000)).toBe(true);
    expect(isApprovedPublicPlanPrice(2500)).toBe(true);
    expect(isApprovedPublicPlanPrice(799)).toBe(false);
    expect(isApprovedPublicPlanPrice(1499)).toBe(false);
    expect(isApprovedPublicPlanPrice(2499)).toBe(false);

    expect(formatPublicPlanPriceLabel(trial, 'monthly').sub).toContain('90-day Free Trial');
    expect(formatPublicPlanPriceLabel(growth, 'monthly').main).toBe('Rs. 1,000');
    expect(formatPublicPlanPriceLabel(enterprise, 'monthly').main).toBe('Rs. 2,500');

    // Legacy plan ID mapping
    expect(resolveAuthoritativePlan('business').id).toBe('growth-business');
    expect(resolveAuthoritativePlan('professional').id).toBe('enterprise-pro');
  });

  it('enforces product, team-member, and storage limits via checkPlanResourceLimit', () => {
    const trial = resolveAuthoritativePlan('free-trial');
    const growth = resolveAuthoritativePlan('growth-business');

    expect(checkPlanResourceLimit({ plan: trial, resource: 'products', currentUsage: 99, increment: 1 }).allowed).toBe(true);
    expect(checkPlanResourceLimit({ plan: trial, resource: 'products', currentUsage: 100, increment: 1 }).allowed).toBe(false);
    expect(checkPlanResourceLimit({ plan: trial, resource: 'staff', currentUsage: 1, increment: 1 }).allowed).toBe(false);
    expect(checkPlanResourceLimit({ plan: growth, resource: 'staff', currentUsage: 4, increment: 1 }).allowed).toBe(true);
    expect(checkPlanResourceLimit({ plan: growth, resource: 'staff', currentUsage: 5, increment: 1 }).allowed).toBe(false);
    expect(checkPlanResourceLimit({ plan: growth, resource: 'storageMB', currentUsage: 490, increment: 20 }).allowed).toBe(false);
  });

  it('resolves all 22 canonical industries with consistent dashboards, frontends, and routes', () => {
    expect(CANONICAL_BUSINESS_TYPES).toHaveLength(22);

    for (const bt of CANONICAL_BUSINESS_TYPES) {
      const resolved = resolveBusinessIdentity({
        businessType: bt,
        slug: `demo-${bt}`,
        ownerId: 'owner_1',
      });
      expect(resolved.requiresAdminReview).toBe(false);
      if (!resolved.requiresAdminReview) {
        expect(resolved.businessType).toBe(bt);
        expect(resolved.ownerId).toBe('owner_1');
        expect(resolved.publicRoute).toContain(`demo-${bt}`);
        expect(resolved.enabledModules.length).toBeGreaterThan(0);
      }
    }

    // Home services Appliance Repair subcategory must map to service_jobs
    const appliance = resolveBusinessIdentity({
      businessType: 'home_services',
      subcategoryId: 'appliance_repair',
      slug: 'fix-appliance',
      ownerId: 'owner_2',
    });
    expect(appliance.requiresAdminReview).toBe(false);
    if (!appliance.requiresAdminReview) {
      expect(appliance.dashboardType).toBe('service_jobs');
      expect(appliance.frontendType).toBe('service_profile');
      expect(appliance.publicRoute).toBe('/service-provider/fix-appliance');
    }

    // Backward-compatible legacy alias
    const legacy = resolveBusinessIdentity({
      businessType: 'kiryana',
      slug: 'old-shop',
      ownerId: 'owner_3',
    });
    expect(legacy.requiresAdminReview).toBe(false);
    if (!legacy.requiresAdminReview) {
      expect(legacy.businessType).toBe('general_store');
      expect(legacy.isLegacyAlias).toBe(true);
    }
  });

  it('refuses to silently map unknown business types to general_store and flags Super Admin review', () => {
    const unknown = resolveBusinessIdentity({
      businessType: 'mystery_unknown_category',
      slug: 'bad-shop',
      ownerId: 'owner_x',
    });
    expect(unknown.requiresAdminReview).toBe(true);
    expect(unknown.businessType).toBeNull();
    expect(() =>
      resolveShopIdentityOrThrow({
        businessType: 'mystery_unknown_category' as any,
        slug: 'bad-shop',
        ownerId: 'owner_x',
      })
    ).toThrow(UnknownBusinessTypeError);
  });

  it('extracts tenant-scoped merchant export CSV datasets cleanly and keeps draft persistence intact', () => {
    const sampleBundle: MerchantBackupBundle = {
      schemaVersion: 1,
      exportedAt: '2026-12-26T12:00:00.000Z',
      shopId: 'merchant-a',
      businessInfo: { name: 'Mart A', slug: 'merchant-a', businessType: 'general_store', status: 'active' },
      products: [{ id: 'p1', sku: 'SKU1', name: 'Flour 10KG', unit: 'Piece', price: 1400, costPrice: 1200, stock: 10 }],
      customers: [{ id: 'c1', name: 'Ali', phone: '03001234567', khataBalance: 500 }],
      orders: [{ id: 'o1', orderNumber: 'PK-1001', totalAmount: 1400, paymentMethod: 'cod', status: 'pending' }],
      sales: [{ id: 's1', invoiceNumber: 'INV-1', total: 1400, paymentMethod: 'cash' }],
      purchases: [{ id: 'pu1', invoiceNumber: 'PUR-1', supplierName: 'Mill', totalAmount: 12000 }],
      khata: [{ id: 'k1', customerId: 'c1', customerName: 'Ali', type: 'credit', amount: 500, balanceAfter: 500 }],
    };

    expect(extractCsvDataset(sampleBundle, 'business_info').rows[0][0]).toBe('merchant-a');
    expect(extractCsvDataset(sampleBundle, 'products').rows).toHaveLength(1);
    expect(extractCsvDataset(sampleBundle, 'inventory').rows[0][7]).toBe(12000);
    expect(extractCsvDataset(sampleBundle, 'customers').rows[0][5]).toBe(500);
    expect(extractCsvDataset(sampleBundle, 'orders').rows).toHaveLength(1);
    expect(extractCsvDataset(sampleBundle, 'sales').rows).toHaveLength(1);
    expect(extractCsvDataset(sampleBundle, 'purchases').rows).toHaveLength(1);
    expect(extractCsvDataset(sampleBundle, 'khata').rows).toHaveLength(1);

    // Registration preserves accountType & subcategory in draft
    const regSrc = fs.readFileSync(path.join(ROOT, 'src/platform/RegisterShopPage.tsx'), 'utf8');
    expect(regSrc).toContain('accountType,');
    expect(regSrc).toContain('selectedSubcategoryId,');
    expect(regSrc).toContain('DRAFT_STORAGE_KEY');

    // Official support email configured
    expect(BRAND.supportEmail).toBe('support@sbkhush.com');
  });
});
