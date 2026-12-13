import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  DEFAULT_CATEGORY_IMAGE_BY_BUSINESS_TYPE,
  DEFAULT_CATEGORY_IMAGE_BY_SLUG,
  getDefaultCategoryImage,
  isCustomCategoryImage,
  resolveCategoryImage,
} from '../src/config/categoryImages';
import { FALLBACK_PRODUCT_IMAGE } from '../src/data/seedData';
import { validateContactInquiryInput } from '../src/services/tenantService';

const ROOT = path.resolve(__dirname, '..');

describe('Improvement 1: Order Details Modal Text Wrapping, Scroll & Receipt Lightbox', () => {
  const ordersPageSrc = fs.readFileSync(path.join(ROOT, 'src/dashboard/ShopOrdersPage.tsx'), 'utf-8');
  const receiptImgSrc = fs.readFileSync(
    path.join(ROOT, 'src/components/common/PrivateReceiptImage.tsx'),
    'utf-8'
  );
  const indexCssSrc = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf-8');

  it('bounds Order Details modal height to viewport with pinned header and internal vertical scroll', () => {
    expect(ordersPageSrc).toContain('max-h-[92dvh]');
    expect(ordersPageSrc).toContain('flex-1 min-h-0 overflow-y-auto overflow-x-hidden');
    expect(ordersPageSrc).toContain('shrink-0');
    expect(ordersPageSrc).toContain('role="dialog"');
    expect(ordersPageSrc).toContain('aria-modal="true"');
    expect(ordersPageSrc).toContain('[overflow-wrap:anywhere]');
    expect(ordersPageSrc).toContain('break-words');
    expect(ordersPageSrc).toContain('enablePreview');
    expect(indexCssSrc).toContain('overflow: visible !important;');
  });

  it('adds interactive click-to-preview lightbox for payment receipt screenshots', () => {
    expect(receiptImgSrc).toContain('enablePreview');
    expect(receiptImgSrc).toContain('setPreviewOpen(true)');
    expect(receiptImgSrc).toContain('Payment receipt full preview');
    expect(receiptImgSrc).toContain('role="dialog"');
    expect(receiptImgSrc).toContain("e.key === 'Escape'");
  });
});

describe('Improvement 2: Storefront Contact -> Real-Time Merchant Notification System', () => {
  const contactPageSrc = fs.readFileSync(path.join(ROOT, 'src/pages/ContactPage.tsx'), 'utf-8');
  const dashboardLayoutSrc = fs.readFileSync(
    path.join(ROOT, 'src/dashboard/ShopDashboardLayout.tsx'),
    'utf-8'
  );
  const profilePageSrc = fs.readFileSync(
    path.join(ROOT, 'src/dashboard/ShopProfilePage.tsx'),
    'utf-8'
  );
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf-8');
  const functionsSrc = fs.readFileSync(path.join(ROOT, 'functions/src/index.ts'), 'utf-8');
  const firestoreRulesSrc = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf-8');
  const blueprintSrc = fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf-8');

  it('validates customer inquiries cleanly and rejects invalid emails, short names/messages, and bad phones', () => {
    const clean = validateContactInquiryInput({
      name: '  Ayesha Tariq  ',
      email: 'AYESHA@Example.PK ',
      phone: '0300-1234567',
      subject: 'Order Inquiry',
      message: 'Please confirm delivery slot for Saddar Karachi.',
    });
    expect(clean.name).toBe('Ayesha Tariq');
    expect(clean.email).toBe('ayesha@example.pk');
    expect(clean.phone).toBe('0300-1234567');

    expect(() =>
      validateContactInquiryInput({
        name: 'A',
        email: 'ayesha@example.pk',
        message: 'Valid message here',
      })
    ).toThrow(/name/i);

    expect(() =>
      validateContactInquiryInput({
        name: 'Ayesha',
        email: 'not-an-email',
        message: 'Valid message here',
      })
    ).toThrow(/email/i);

    expect(() =>
      validateContactInquiryInput({
        name: 'Ayesha',
        email: 'ayesha@example.pk',
        phone: '123',
        message: 'Valid message here',
      })
    ).toThrow(/phone/i);

    expect(() =>
      validateContactInquiryInput({
        name: 'Ayesha',
        email: 'ayesha@example.pk',
        message: 'Hi',
      })
    ).toThrow(/between 5 and 2000/i);
  });

  it('wires real-time Firestore notification listeners, bell actions, and inquiry inbox CRUD across dashboard and backend', () => {
    expect(contactPageSrc).toContain('submittingLockRef');
    expect(contactPageSrc).toContain('validateContactInquiryInput');
    expect(contactPageSrc).toContain('role="alert"');

    expect(dashboardLayoutSrc).toContain('subscribeShopNotifications');
    expect(dashboardLayoutSrc).toContain('markAllShopNotificationsRead');
    expect(dashboardLayoutSrc).toContain('Mark all read');

    expect(profilePageSrc).toContain('subscribeShopContactMessages');
    expect(profilePageSrc).toContain('updateShopContactMessageStatus');
    expect(profilePageSrc).toContain('deleteShopContactMessage');
    expect(profilePageSrc).toContain('Mark Resolved');
    expect(profilePageSrc).toContain('confirmDeleteMsg');

    expect(serverSrc).toContain("app.post('/api/storefront/contact'");
    expect(serverSrc).toContain('contactIdempotencyCache');
    expect(functionsSrc).toContain('onContactMessageWritten');
  });

  it('enforces tenant-isolated contact_messages and atomic ntf_msg_ notifications in firestore.rules and blueprint', () => {
    expect(firestoreRulesSrc).toContain('function isValidContactMessage(data)');
    expect(firestoreRulesSrc).toContain("data.status in ['new', 'unread']");
    expect(firestoreRulesSrc).toContain("affectedKeys().hasOnly(['status', 'isRead', 'readAt', 'updatedAt'])");
    expect(firestoreRulesSrc).toContain("incoming().type == 'message'");
    expect(firestoreRulesSrc).toContain("notifId == 'ntf_msg_' + incoming().relatedId");
    expect(firestoreRulesSrc).toContain('existsAfter(/databases/$(database)/documents/shops/$(shopId)/contact_messages/$(incoming().relatedId))');

    expect(blueprintSrc).toContain('"ContactMessage"');
    expect(blueprintSrc).toContain('"NotificationItem"');
  });
});

describe('Improvement 3: Category Default Demo Images & Merchant Customization', () => {
  const categoriesPageSrc = fs.readFileSync(
    path.join(ROOT, 'src/dashboard/ShopCategoriesPage.tsx'),
    'utf-8'
  );
  const homePageSrc = fs.readFileSync(path.join(ROOT, 'src/pages/HomePage.tsx'), 'utf-8');
  const milkHomeSrc = fs.readFileSync(path.join(ROOT, 'src/pages/MilkPublicHomePage.tsx'), 'utf-8');

  it('maps every business type and key seed slugs to curated .webp category demo images', () => {
    for (const [bizType, imgUrl] of Object.entries(DEFAULT_CATEGORY_IMAGE_BY_BUSINESS_TYPE)) {
      expect(imgUrl, `Business type ${bizType} should have .webp image`).toContain('.webp');
    }
    expect(Object.keys(DEFAULT_CATEGORY_IMAGE_BY_SLUG).length).toBeGreaterThanOrEqual(25);
    expect(isCustomCategoryImage('')).toBe(false);
    expect(isCustomCategoryImage(FALLBACK_PRODUCT_IMAGE)).toBe(false);
    expect(isCustomCategoryImage(DEFAULT_CATEGORY_IMAGE_BY_SLUG.skincare)).toBe(false);
    expect(isCustomCategoryImage('https://firebasestorage.googleapis.com/v0/b/x/o/custom.webp')).toBe(
      true
    );

    const autoMilk = resolveCategoryImage({ slug: 'fresh-milk', name: 'Fresh Milk', imageUrl: '' }, 'milk_shop');
    expect(autoMilk).toBe(DEFAULT_CATEGORY_IMAGE_BY_SLUG['fresh-milk']);

    const keywordMatch = getDefaultCategoryImage({ slug: 'summer-drinks', name: 'Cold Juices & Chai' }, 'general_store');
    expect(keywordMatch).toBe(DEFAULT_CATEGORY_IMAGE_BY_SLUG['oils-beverages']);

    const customUrl = 'https://firebasestorage.googleapis.com/v0/b/bucket/o/shops%2Fs1%2Fcategories%2Fmy.webp?alt=media';
    expect(resolveCategoryImage({ slug: 'skincare', name: 'Skincare', imageUrl: customUrl }, 'cosmetics')).toBe(
      customUrl
    );
  });

  it('implements preview-before-saving, upload progress, replace, and reset-to-default on ShopCategoriesPage and storefronts', () => {
    expect(categoriesPageSrc).toContain('validateImageFileWithMagicBytes');
    expect(categoriesPageSrc).toContain('pendingPreviewUrl');
    expect(categoriesPageSrc).toContain('uploadProgress');
    expect(categoriesPageSrc).toContain('Replace Custom Image');
    expect(categoriesPageSrc).toContain('Reset to Default Image');
    expect(categoriesPageSrc).toContain('deleteStorageImageByUrl');
    expect(categoriesPageSrc).toContain('resolveCategoryImage');
    expect(categoriesPageSrc).not.toContain('allowDataUrlFallback');

    expect(homePageSrc).toContain('resolveCategoryImage');
    expect(homePageSrc).toContain('getDefaultCategoryImage');
    expect(milkHomeSrc).toContain('resolveCategoryImage');
  });
});
