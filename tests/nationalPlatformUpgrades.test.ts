import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkFeatureEntitlement,
  checkIndustryEntitlement,
  checkRecordQuota,
  getDashboardLayoutMode,
  resolveEffectivePlanFeatures,
} from '../src/services/entitlementService';
import { computeWholesaleUnitPrice } from '../src/services/wholesaleService';
import { computeMicroVendorDailySummary } from '../src/services/microVendorService';
import { SERVICE_JOB_STATUS_FLOW } from '../src/services/serviceRepairService';
import { toDealerPublicVehicle } from '../src/services/carDealerService';
import { buildShopSeoTags } from '../src/utils/seo';
import { isKnownAppRoute, isNoIndexPath } from '../src/utils/seoRoutes';
import { DEFAULT_SUBSCRIPTION_PLANS, DEFAULT_FREE_TRIAL_CONFIG } from '../src/data/seedData';
import type { DealerVehicle, MicroVendorEntry } from '../src/types';

const ROOT = process.cwd();

function readWorkspaceFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf-8');
}

describe('National Multi-Industry Platform Upgrades & Security Audit', () => {
  it('enforces subscription entitlements across trial, free, paid, suspended, and expired states', () => {
    const freePlan = DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.id === 'free-trial')!;
    const businessPlan = DEFAULT_SUBSCRIPTION_PLANS.find((p) => p.id === 'growth-business')!;

    expect(checkFeatureEntitlement({ plan: freePlan, isSuspended: true }, 'pos')).toMatchObject({
      allowed: false,
      reason: 'suspended',
    });
    expect(checkFeatureEntitlement({ plan: businessPlan, isExpired: true }, 'pos')).toMatchObject({
      allowed: false,
      reason: 'expired',
    });
    expect(checkFeatureEntitlement({ plan: freePlan }, 'advancedReports')).toMatchObject({
      allowed: false,
      reason: 'plan_locked',
    });
    expect(checkFeatureEntitlement({ plan: businessPlan }, 'customBranding').allowed).toBe(true);
    expect(checkFeatureEntitlement({ plan: freePlan }, 'wholesaleModule').allowed).toBe(true);

    // Record quota checks
    expect(checkRecordQuota({ plan: freePlan, currentCount: freePlan.maxProducts })).toMatchObject({
      allowed: false,
      reason: 'quota_exceeded',
    });
    expect(checkRecordQuota({ plan: freePlan, currentCount: 0 }).allowed).toBe(true);
    expect(checkRecordQuota({ plan: freePlan, currentCount: 5, isServiceIndustry: true }).allowed).toBe(true);

    // Trial feature resolution & industry entitlement
    const resolvedTrial = resolveEffectivePlanFeatures(businessPlan, DEFAULT_FREE_TRIAL_CONFIG, true);
    expect(resolvedTrial.microVendorModule).toBe(true);
    expect(resolvedTrial.homeSellerModule).toBe(true);
    expect(checkIndustryEntitlement({ plan: businessPlan, businessType: 'wholesaler' }).allowed).toBe(true);
    expect(getDashboardLayoutMode('micro_vendor')).toBe('ultra_simple');
    expect(getDashboardLayoutMode('wholesaler')).toBe('b2b');
    expect(getDashboardLayoutMode('home_seller')).toBe('catalog_whatsapp');
    expect(getDashboardLayoutMode('service_provider')).toBe('job_board');
  });

  it('computes Wholesale MOQ and tiered carton unit pricing accurately', () => {
    const priceList = {
      moq: 12,
      baseWholesalePrice: 850,
      tiers: [
        { minQty: 24, unitPrice: 800, label: '2+ Cartons' },
        { minQty: 60, unitPrice: 740, label: '5+ Cartons' },
      ],
    };

    expect(computeWholesaleUnitPrice(priceList, 10)).toBe(850);
    expect(computeWholesaleUnitPrice(priceList, 24)).toBe(800);
    expect(computeWholesaleUnitPrice(priceList, 50)).toBe(800);
    expect(computeWholesaleUnitPrice(priceList, 60)).toBe(740);
    expect(computeWholesaleUnitPrice(priceList, 120)).toBe(740);
  });

  it('calculates Micro-Vendor profit strictly conditionally—never inventing margins without explicit costAmount', () => {
    const today = '2026-05-10';
    const noCostEntries: MicroVendorEntry[] = [
      {
        id: 'e1',
        shopId: 's1',
        type: 'quick_sale',
        title: 'Fruit chaat cups',
        amount: 3500,
        paymentMode: 'cash',
        date: today,
        createdBy: 'owner_1',
        createdAt: `${today}T09:00:00Z`,
      },
      {
        id: 'e2',
        shopId: 's1',
        type: 'udhaar_given',
        title: 'Evening udhaar',
        amount: 1200,
        paymentMode: 'udhaar',
        date: today,
        createdBy: 'owner_1',
        createdAt: `${today}T10:00:00Z`,
      },
      {
        id: 'e3',
        shopId: 's1',
        type: 'expense',
        title: 'Ice & disposable plates',
        amount: 400,
        paymentMode: 'cash',
        date: today,
        createdBy: 'owner_1',
        createdAt: `${today}T11:00:00Z`,
      },
    ];

    const noCostSummary = computeMicroVendorDailySummary(noCostEntries, today);
    expect(noCostSummary.totalSales).toBe(3500);
    expect(noCostSummary.cashReceived).toBe(3500);
    expect(noCostSummary.udhaarGiven).toBe(1200);
    expect(noCostSummary.totalExpenses).toBe(400);
    expect(noCostSummary.netCashBalance).toBe(3100);
    expect(noCostSummary.hasExplicitCostData).toBe(false);
    expect(noCostSummary.netProfit).toBeNull();

    const withCostEntries: MicroVendorEntry[] = [
      {
        ...noCostEntries[0],
        costAmount: 2400,
      },
      noCostEntries[2],
    ];
    const withCostSummary = computeMicroVendorDailySummary(withCostEntries, today);
    expect(withCostSummary.hasExplicitCostData).toBe(true);
    expect(withCostSummary.netProfit).toBe(700); // 3500 - 2400 - 400
  });

  it('verifies Service & Repair job workflow, /service/:slug SEO & route classification, and Car Dealer public stripping', () => {
    expect(SERVICE_JOB_STATUS_FLOW).toEqual([
      'Received',
      'Diagnosing',
      'Quoted',
      'In Progress',
      'Ready',
      'Delivered',
      'Cancelled',
    ]);

    expect(isKnownAppRoute('/service/lahore-ac-repair')).toBe(true);
    expect(isKnownAppRoute('/service/lahore-ac-repair/contact')).toBe(true);
    expect(isNoIndexPath('/service/lahore-ac-repair')).toBe(false);
    expect(isNoIndexPath('/dashboard/service/jobs')).toBe(true);

    const seoTags = buildShopSeoTags({
      shop: {
        id: 'lahore-ac-repair',
        slug: 'lahore-ac-repair',
        name: 'Lahore AC & Appliance Care',
        businessType: 'service_provider',
        city: 'Lahore',
        status: 'active',
      },
      canonicalUrl: 'https://sbkhush.com/service/lahore-ac-repair',
    });
    expect(seoTags.title).toContain('Repair & Service Booking');
    expect(seoTags.jsonLd['@type']).toBe('LocalBusiness');

    const privateVehicle: DealerVehicle = {
      id: 'v1',
      shopId: 'motors',
      title: '2022 Honda Civic RS',
      make: 'Honda',
      model: 'Civic',
      year: 2022,
      registrationCity: 'Lahore',
      askingPrice: 8950000,
      condition: 'Used',
      mileageKm: 28000,
      fuelType: 'Petrol',
      transmission: 'Automatic',
      engineCapacity: '1500cc',
      color: 'White',
      status: 'Available',
      featured: false,
      images: [],
      purchasePrice: 8200000,
      expectedProfit: 700000,
      commissionAmount: 75000,
      registrationNumber: 'LEA-22-9999',
      internalNotes: 'Owner family car',
      createdAt: '2026-01-01T00:00:00Z',
    };

    const publicView = toDealerPublicVehicle(privateVehicle);
    expect((publicView as any).purchasePrice).toBeUndefined();
    expect((publicView as any).expectedProfit).toBeUndefined();
    expect((publicView as any).commissionAmount).toBeUndefined();
    expect((publicView as any).registrationNumber).toBeUndefined();
    expect((publicView as any).internalNotes).toBeUndefined();
    expect(publicView.askingPrice).toBe(8950000);
  });

  it('enforces security isolation across firestore.rules, storage.rules, firebase-blueprint.json, and Cloud Functions', () => {
    const rules = readWorkspaceFile('firestore.rules');
    const storageRules = readWorkspaceFile('storage.rules');
    const blueprint = readWorkspaceFile('firebase-blueprint.json');
    const fnSrc = readWorkspaceFile('functions/src/index.ts');

    // Slug reservation and operational write guards
    expect(rules).toContain("'service'");
    expect(rules).toContain('function isShopOperationalForWrite(sid)');
    expect(rules).toContain('match /vehicle_private_financials/{vehicleId}');
    expect(rules).toContain("hasShopPermission(shopId, 'dealer_private_pricing')");
    expect(rules).toContain('match /wholesale_supplier_costs/{costId}');
    expect(rules).toContain("hasShopPermission(shopId, 'wholesale_private_costs')");
    expect(rules).toContain('match /wholesale_price_lists/{listId}');
    expect(rules).toContain('match /wholesale_quotations/{quoteId}');
    expect(rules).toContain('match /wholesale_orders/{orderId}');
    expect(rules).toContain('match /vendor_quick_entries/{entryId}');
    expect(rules).toContain('match /service_catalog/{serviceId}');
    expect(rules).toContain('match /service_quotations/{quoteId}');
    expect(rules).toContain('match /service_job_cards/{jobId}');
    expect(rules).toContain('match /service_bookings/{bookingId}');

    // Storage isolation for service & private job cards
    expect(storageRules).toContain('match /shops/{shopId}/service/{allPaths=**}');
    expect(storageRules).toContain('match /shops/{shopId}/job_cards/{allPaths=**}');

    // Blueprint completeness
    for (const col of [
      '/shops/{shopId}/vehicle_private_financials/{vehicleId}',
      '/shops/{shopId}/wholesale_price_lists/{listId}',
      '/shops/{shopId}/wholesale_quotations/{quoteId}',
      '/shops/{shopId}/wholesale_orders/{orderId}',
      '/shops/{shopId}/wholesale_supplier_costs/{costId}',
      '/shops/{shopId}/vendor_quick_entries/{entryId}',
      '/shops/{shopId}/service_catalog/{serviceId}',
      '/shops/{shopId}/service_quotations/{quoteId}',
      '/shops/{shopId}/service_job_cards/{jobId}',
      '/shops/{shopId}/service_bookings/{bookingId}',
    ]) {
      expect(blueprint).toContain(col);
    }

    // Cloud Functions alignment across all 19 industries & permissions
    for (const bt of [
      'wholesaler',
      'distributor',
      'micro_vendor',
      'home_seller',
      'service_provider',
      'repair_service',
      'mobile_repair',
    ]) {
      expect(fnSrc).toContain(`'${bt}'`);
    }
    expect(fnSrc).toContain("'wholesale_private_costs'");
    expect(fnSrc).toContain("'service_jobs'");
    expect(fnSrc).toContain("'service'");
  });
});
