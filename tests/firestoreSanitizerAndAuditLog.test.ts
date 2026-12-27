import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  assertFirestorePayloadValid,
  cleanFirestoreData,
  findUndefinedFirestorePaths,
  optionalTrimmedString,
} from '../src/utils/firestoreSanitizer';
import type { DirectoryCategoryConfig, DirectoryReportRecord, UnifiedDirectoryListing } from '../src/types/directory';

const setDocMock = vi.fn().mockResolvedValue(undefined);
const updateDocMock = vi.fn().mockResolvedValue(undefined);
const batchUpdateMock = vi.fn();
const batchSetMock = vi.fn();
const batchCommitMock = vi.fn().mockResolvedValue(undefined);

vi.mock('../src/firebase/config', () => ({
  default: {},
  db: { __mockDb: true },
  auth: { currentUser: { uid: 'admin_uid_1', email: 'admin@sbkhush.com' } },
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, ...segments: string[]) => ({ path: segments.join('/') })),
  doc: vi.fn((_dbOrCol, ...segments: string[]) => ({
    path: segments.join('/'),
    id: segments[segments.length - 1] || 'mock_id',
  })),
  documentId: vi.fn(() => '__name__'),
  getDoc: vi.fn(),
  getDocs: vi.fn().mockResolvedValue({ docs: [], empty: true }),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  runTransaction: vi.fn(),
  setDoc: (...args: unknown[]) => setDocMock(...args),
  startAfter: vi.fn(),
  updateDoc: (...args: unknown[]) => updateDocMock(...args),
  where: vi.fn(),
  deleteDoc: vi.fn().mockResolvedValue(undefined),
  deleteField: vi.fn(() => ({ __sentinel: 'deleteField' })),
  writeBatch: vi.fn(() => ({
    update: batchUpdateMock,
    set: batchSetMock,
    delete: vi.fn(),
    commit: batchCommitMock,
  })),
}));

vi.mock('firebase/functions', () => ({
  httpsCallable: vi.fn(),
}));

import {
  adminMergeDirectoryCategories,
  adminReviewDirectoryReport,
  adminSaveDirectoryCategory,
  adminUpdateListingFeatured,
  adminUpdateListingLifecycle,
  buildDirectoryAuditLogPayload,
  submitDirectoryReport,
} from '../src/services/unifiedDirectoryService';
import { stripUndefined } from '../src/services/platformService';
import { stripUndefinedDeep } from '../src/services/restaurantService';
import { updateSalesLead } from '../src/services/salesService';
import {
  upsertOffpageCampaignAdmin,
  upsertSeoLocationAdmin,
  upsertSeoLocationPageAdmin,
} from '../src/services/seoLocationsService';

function assertNoUndefinedDeep(value: unknown, currentPath = 'root'): void {
  expect(value, `Found undefined at ${currentPath}`).not.toBeUndefined();
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoUndefinedDeep(item, `${currentPath}[${index}]`));
    return;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const proto = Object.getPrototypeOf(value);
    if (proto === Object.prototype || proto === null) {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        expect(v, `Found undefined at ${currentPath}.${k}`).not.toBeUndefined();
        assertNoUndefinedDeep(v, `${currentPath}.${k}`);
      }
    }
  }
}

function makeSampleListing(overrides: Partial<UnifiedDirectoryListing> = {}): UnifiedDirectoryListing {
  return {
    id: 'shop_1',
    shopId: 'shop_1',
    slug: 'al-noor-kiryana',
    name: 'Al Noor Kiryana',
    city: 'Lahore',
    businessType: 'general_store',
    mainCategoryId: 'retail_shopping',
    mainCategoryName: 'Retail & Shopping',
    subcategoryName: 'Kiryana & General Store',
    needsAdminReview: false,
    shortDescription: 'Neighborhood grocery store',
    source: 'shops_public',
    directoryStatus: 'pending_review',
    shopStatus: 'active',
    isVerified: false,
    isFeatured: false,
    featuredPriority: 0,
    featuredSections: [],
    sectionKey: 'shops_retailers',
    publicUrl: '/s/al-noor-kiryana',
    actionLabel: 'Visit Store',
    actionUrl: '/s/al-noor-kiryana',
    hasProducts: true,
    hasMenu: false,
    hasServices: false,
    hasProperties: false,
    searchText: 'al noor kiryana lahore',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

class MockFieldValue {
  constructor(public readonly methodName: string) {}
}

describe('firestoreSanitizer utilities', () => {
  it('strips undefined top-level and nested values while preserving null and falsy primitives', () => {
    const cleaned = cleanFirestoreData({
      note: undefined,
      emptyString: '',
      zero: 0,
      flag: false,
      explicitNull: null,
      nested: {
        keep: 'ok',
        drop: undefined,
        deeper: {
          a: 1,
          b: undefined,
        },
      },
    });

    expect('note' in cleaned).toBe(false);
    expect(cleaned.emptyString).toBe('');
    expect(cleaned.zero).toBe(0);
    expect(cleaned.flag).toBe(false);
    expect(cleaned.explicitNull).toBeNull();
    expect(cleaned.nested).toEqual({ keep: 'ok', deeper: { a: 1 } });
    assertNoUndefinedDeep(cleaned);
  });

  it('removes undefined elements from arrays and strips undefined from objects inside arrays', () => {
    const cleaned = cleanFirestoreData({
      tags: ['featured', undefined, 'verified'],
      items: [{ title: 'A', note: undefined }, undefined, { title: 'B', note: 'keep' }],
    });

    expect(cleaned.tags).toEqual(['featured', 'verified']);
    expect(cleaned.items).toEqual([{ title: 'A' }, { title: 'B', note: 'keep' }]);
    assertNoUndefinedDeep(cleaned);
  });

  it('preserves Date and non-plain Firestore-like class instances untouched', () => {
    const nowDate = new Date('2026-12-26T12:00:00.000Z');
    const sentinel = new MockFieldValue('serverTimestamp');

    const cleaned = cleanFirestoreData({
      createdAt: nowDate,
      updatedAt: sentinel,
      optional: undefined,
    });

    expect(cleaned.createdAt).toBe(nowDate);
    expect(cleaned.updatedAt).toBe(sentinel);
    expect('optional' in cleaned).toBe(false);
  });

  it('handles circular references without throwing', () => {
    const obj: Record<string, unknown> = { ok: true, drop: undefined };
    obj.self = obj;
    const cleaned = cleanFirestoreData(obj);
    expect(cleaned.ok).toBe(true);
    expect('drop' in cleaned).toBe(false);
    expect(cleaned.self).toBe(cleaned);
    expect(findUndefinedFirestorePaths(cleaned)).toEqual([]);
  });

  it('cleans shared DAG object references instead of returning the uncleaned original', () => {
    const shared = { label: 'meta', note: undefined, nested: { a: 1, b: undefined } };
    const cleaned = cleanFirestoreData({ first: shared, second: shared });
    expect('note' in cleaned.first).toBe(false);
    expect('note' in cleaned.second).toBe(false);
    expect(cleaned.first).toBe(cleaned.second);
    expect(cleaned.second).not.toBe(shared);
    expect(findUndefinedFirestorePaths(cleaned)).toEqual([]);
    assertNoUndefinedDeep(cleaned);
  });

  it('findUndefinedFirestorePaths and assertFirestorePayloadValid catch nested and array undefineds', () => {
    const badPayload = {
      note: undefined,
      meta: { reason: undefined },
      tags: ['ok', undefined, { extra: undefined }],
    };
    const paths = findUndefinedFirestorePaths(badPayload);
    expect(paths).toEqual(['note', 'meta.reason', 'tags[1]', 'tags[2].extra']);
    expect(() =>
      assertFirestorePayloadValid(badPayload, 'directoryAuditLogs/dal_test')
    ).toThrow(/directoryAuditLogs\/dal_test.*note.*tags\[1\]/);
    expect(() =>
      assertFirestorePayloadValid(cleanFirestoreData(badPayload), 'directoryAuditLogs/dal_test')
    ).not.toThrow();
  });

  it('optionalTrimmedString omits missing/blank strings and trims/truncates valid strings', () => {
    expect(optionalTrimmedString(undefined)).toBeUndefined();
    expect(optionalTrimmedString(null)).toBeUndefined();
    expect(optionalTrimmedString('')).toBeUndefined();
    expect(optionalTrimmedString('   \t\n  ')).toBeUndefined();
    expect(optionalTrimmedString('  Verified KYC  ')).toBe('Verified KYC');
    expect(optionalTrimmedString('  abcdef  ', 4)).toBe('abcd');
  });

  it('upgrades platformService.stripUndefined and restaurantService.stripUndefinedDeep for arrays and Dates', () => {
    const d = new Date('2026-06-01T00:00:00.000Z');
    const input = { arr: ['a', undefined, { x: 1, y: undefined }], d, drop: undefined };
    const p = stripUndefined(input);
    const r = stripUndefinedDeep(input);
    expect(p.arr).toEqual(['a', { x: 1 }]);
    expect(p.d).toBe(d);
    expect('drop' in p).toBe(false);
    expect(r.arr).toEqual(['a', { x: 1 }]);
    expect(r.d).toBe(d);
    expect('drop' in r).toBe(false);
  });
});

describe('directoryAuditLogs & unifiedDirectoryService regression tests', () => {
  const actor = { uid: 'super_admin_1', email: 'hasanaamir815@gmail.com' };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('omits note from directoryAuditLogs when note is missing (undefined)', async () => {
    await adminUpdateListingLifecycle({
      listing: makeSampleListing(),
      nextStatus: 'approved',
      isVerified: true,
      actor,
    });

    const auditCall = setDocMock.mock.calls.find(([ref]) =>
      String(ref?.path || '').startsWith('directoryAuditLogs/')
    );
    expect(auditCall).toBeTruthy();
    const payload = auditCall![1] as Record<string, unknown>;
    expect('note' in payload).toBe(false);
    expect(payload.action).toBe('approve_listing');
    expect(payload.actorUid).toBe(actor.uid);
    assertNoUndefinedDeep(payload);
  });

  it('omits note from directoryAuditLogs when note is empty or whitespace-only', async () => {
    for (const blankNote of ['', '    ']) {
      setDocMock.mockClear();
      await adminUpdateListingLifecycle({
        listing: makeSampleListing(),
        nextStatus: 'published',
        note: blankNote,
        actor,
      });

      const auditCall = setDocMock.mock.calls.find(([ref]) =>
        String(ref?.path || '').startsWith('directoryAuditLogs/')
      );
      expect(auditCall).toBeTruthy();
      const payload = auditCall![1] as Record<string, unknown>;
      expect('note' in payload).toBe(false);
      assertNoUndefinedDeep(payload);
    }
  });

  it('preserves trimmed valid note in directoryAuditLogs', async () => {
    await adminUpdateListingLifecycle({
      listing: makeSampleListing(),
      nextStatus: 'approved',
      note: '  Verified shop frontage and phone number  ',
      actor,
    });

    const auditCall = setDocMock.mock.calls.find(([ref]) =>
      String(ref?.path || '').startsWith('directoryAuditLogs/')
    );
    expect(auditCall).toBeTruthy();
    const payload = auditCall![1] as Record<string, unknown>;
    expect(payload.note).toBe('Verified shop frontage and phone number');
    assertNoUndefinedDeep(payload);
  });

  it('cleans nested undefined values in adminUpdateListingFeatured audit logs and batch updates', async () => {
    await adminUpdateListingFeatured({
      listing: makeSampleListing({
        featuredStartAt: undefined,
        featuredEndAt: undefined,
        featuredSections: ['featured', undefined as unknown as 'popular_near_you'],
      }),
      isFeatured: true,
      featuredSections: ['featured', undefined as unknown as 'recently_added'],
      featuredPriority: 10,
      note: undefined,
      actor,
    });

    expect(batchUpdateMock).toHaveBeenCalledTimes(1);
    const batchPayload = batchUpdateMock.mock.calls[0][1];
    expect(batchPayload.featuredSections).toEqual(['featured']);
    assertNoUndefinedDeep(batchPayload);

    const auditCall = setDocMock.mock.calls.find(([ref]) =>
      String(ref?.path || '').startsWith('directoryAuditLogs/')
    );
    expect(auditCall).toBeTruthy();
    const auditPayload = auditCall![1] as Record<string, unknown>;
    expect('note' in auditPayload).toBe(false);
    expect((auditPayload.previousValue as Record<string, unknown>).featuredSections).toEqual(['featured']);
    expect((auditPayload.newValue as Record<string, unknown>).featuredSections).toEqual(['featured']);
    assertNoUndefinedDeep(auditPayload);
  });

  it('omits note from directoryAuditLogs on adminReviewDirectoryReport when adminNote is missing', async () => {
    const report: DirectoryReportRecord = {
      id: 'dr_1',
      shopId: 'shop_1',
      businessName: 'Al Noor Kiryana',
      businessSlug: 'al-noor-kiryana',
      reason: 'Wrong phone number listed on store',
      status: 'open',
      createdAt: '2026-12-26T00:00:00.000Z',
    };

    await adminReviewDirectoryReport({
      report,
      nextStatus: 'reviewed',
      adminNote: '   ',
      actor,
    });

    expect(updateDocMock).toHaveBeenCalledTimes(1);
    assertNoUndefinedDeep(updateDocMock.mock.calls[0][1]);

    const auditCall = setDocMock.mock.calls.find(([ref]) =>
      String(ref?.path || '').startsWith('directoryAuditLogs/')
    );
    expect(auditCall).toBeTruthy();
    const auditPayload = auditCall![1] as Record<string, unknown>;
    expect('note' in auditPayload).toBe(false);
    assertNoUndefinedDeep(auditPayload);
  });

  it('omits optional reporterName and reporterContact in submitDirectoryReport when absent', async () => {
    await submitDirectoryReport({
      shopId: 'shop_1',
      businessName: 'Test Shop',
      businessSlug: 'test-shop',
      reason: 'Duplicate business listing reported by visitor',
      reporterName: '   ',
      reporterContact: undefined,
    });

    const reportCall = setDocMock.mock.calls.find(([ref]) =>
      String(ref?.path || '').startsWith('directoryReports/')
    );
    expect(reportCall).toBeTruthy();
    const payload = reportCall![1] as Record<string, unknown>;
    expect('reporterName' in payload).toBe(false);
    expect('reporterContact' in payload).toBe(false);
    assertNoUndefinedDeep(payload);
  });

  it('strips nested undefined fields when saving and merging directory categories', async () => {
    const category = {
      id: 'cat_a',
      name: 'Category A',
      description: undefined,
      icon: undefined,
      isActive: true,
      order: 1,
      subcategories: [
        {
          id: 'sub_1',
          parentId: 'cat_a',
          name: 'Sub 1',
          description: undefined,
          order: 1,
          isActive: true,
        },
        undefined,
      ],
    } as unknown as DirectoryCategoryConfig;

    await adminSaveDirectoryCategory(category, actor, true);
    const catCall = setDocMock.mock.calls.find(([ref]) =>
      String(ref?.path || '').startsWith('directoryCategories/')
    );
    expect(catCall).toBeTruthy();
    assertNoUndefinedDeep(catCall![1]);

    await adminMergeDirectoryCategories({
      sourceCategory: { ...category, id: 'cat_b', subcategories: [] },
      targetCategory: { ...category, subcategories: [category.subcategories[0]] },
      actor,
    });
    expect(batchSetMock).toHaveBeenCalledTimes(2);
    assertNoUndefinedDeep(batchSetMock.mock.calls[0][1]);
    assertNoUndefinedDeep(batchSetMock.mock.calls[1][1]);
  });

  it('handles repeated sequential audit-log executions with missing and empty notes cleanly', async () => {
    const listing = makeSampleListing();
    const report: DirectoryReportRecord = {
      id: 'dr_repeat',
      shopId: 'shop_1',
      businessName: 'Al Noor Kiryana',
      businessSlug: 'al-noor-kiryana',
      reason: 'Repeated moderation test report',
      status: 'open',
      createdAt: '2026-12-26T00:00:00.000Z',
    };

    for (let i = 0; i < 3; i += 1) {
      await adminUpdateListingLifecycle({
        listing,
        nextStatus: i % 2 === 0 ? 'published' : 'suspended',
        isVerified: i % 2 === 0,
        actor,
      });
      await adminUpdateListingFeatured({
        listing,
        isFeatured: i % 2 === 0,
        note: i === 1 ? '   ' : undefined,
        actor,
      });
      await adminReviewDirectoryReport({
        report,
        nextStatus: i === 2 ? 'resolved' : 'reviewed',
        actor,
      });
    }

    const auditCalls = setDocMock.mock.calls.filter(([ref]) =>
      String(ref?.path || '').startsWith('directoryAuditLogs/')
    );
    expect(auditCalls).toHaveLength(9);
    const ids = new Set<string>();
    for (const [ref, payload] of auditCalls) {
      const record = payload as Record<string, unknown>;
      ids.add(String(record.id));
      expect(String(ref.path)).toBe(`directoryAuditLogs/${record.id}`);
      expect('note' in record).toBe(false);
      expect(findUndefinedFirestorePaths(record)).toEqual([]);
    }
    expect(ids.size).toBe(9);
  });

  it('buildDirectoryAuditLogPayload strips note when absent/blank and validates strictly', () => {
    const missing = buildDirectoryAuditLogPayload({
      action: 'approve_listing',
      targetType: 'listing',
      targetId: 'shop_99',
      targetName: 'Shop 99',
      actorUid: actor.uid,
      actorEmail: actor.email,
      note: undefined,
      previousValue: { status: 'pending', extra: undefined },
      newValue: { status: 'approved', tags: ['a', undefined] },
    });
    expect('note' in missing).toBe(false);
    expect(findUndefinedFirestorePaths(missing)).toEqual([]);
    expect(missing.newValue).toEqual({ status: 'approved', tags: ['a'] });
  });
});

describe('seoLocationsService undefined sanitization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('strips nested undefined fields before writing SEO documents', async () => {
    await upsertSeoLocationAdmin({ id: 'loc_1', note: undefined, meta: { a: 1, b: undefined } } as any);
    await upsertSeoLocationPageAdmin({ id: 'pg_1', subtitle: undefined, items: ['x', undefined] } as any);
    await upsertOffpageCampaignAdmin({ id: 'cmp_1', notes: undefined } as any);

    expect(setDocMock).toHaveBeenCalledTimes(3);
    for (const [, payload] of setDocMock.mock.calls) {
      expect(findUndefinedFirestorePaths(payload)).toEqual([]);
    }
  });
});

describe('salesService.updateSalesLead undefined regression test', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not write normalizedEmail as undefined when email is cleared', async () => {
    await updateSalesLead('lead_1', { email: '   ' });
    expect(updateDocMock).toHaveBeenCalledTimes(1);
    const payload = updateDocMock.mock.calls[0][1] as Record<string, unknown>;
    expect('normalizedEmail' in payload).toBe(false);
    assertNoUndefinedDeep(payload);
  });

  it('writes trimmed lowercase normalizedEmail when valid email is provided', async () => {
    await updateSalesLead('lead_1', { email: '  Buyer@Example.PK  ' });
    expect(updateDocMock).toHaveBeenCalledTimes(1);
    const payload = updateDocMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.normalizedEmail).toBe('buyer@example.pk');
    assertNoUndefinedDeep(payload);
  });
});
