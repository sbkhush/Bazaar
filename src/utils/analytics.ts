/**
 * Google Analytics 4 (GA4) helper for SB Khush.
 * - Uses VITE_GA_MEASUREMENT_ID env var when set, defaulting to G-GQQ2HEMF7C (set to "disabled" to turn off).
 * - Respects browser Do-Not-Track settings.
 * - Never sends personal customer PII (no names, emails, phones, addresses, or CNICs).
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: any[]) => void;
    google_tag_manager?: Record<string, unknown>;
  }
}

export const DEFAULT_GA_MEASUREMENT_ID = 'G-GQQ2HEMF7C';
export const DEFAULT_GTM_CONTAINER_ID = 'GTM-NDBR6WDF';
const VALID_GA4_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/i;
const VALID_GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/i;
let gaInitialized = false;
let gtmInitialized = false;

export function getMeasurementId(): string {
  const raw =
    typeof import.meta !== 'undefined' && (import.meta as any).env
      ? String((import.meta as any).env.VITE_GA_MEASUREMENT_ID || '').trim()
      : '';
  if (raw) {
    if (/^(disabled|off|none|false)$/i.test(raw)) return '';
    return VALID_GA4_ID_PATTERN.test(raw) ? raw : '';
  }
  return DEFAULT_GA_MEASUREMENT_ID;
}

export function getGtmContainerId(): string {
  const raw =
    typeof import.meta !== 'undefined' && (import.meta as any).env
      ? String((import.meta as any).env.VITE_GTM_ID || '').trim()
      : '';
  if (raw) {
    if (/^(disabled|off|none|false)$/i.test(raw)) return '';
    return VALID_GTM_ID_PATTERN.test(raw) ? raw : '';
  }
  return DEFAULT_GTM_CONTAINER_ID;
}

function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const dnt =
    navigator.doNotTrack ||
    (typeof window !== 'undefined' ? (window as any).doNotTrack : undefined) ||
    (navigator as any).msDoNotTrack;
  return dnt === '1' || dnt === 'yes';
}

function hasExistingGtmInstallation(containerId: string): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  if (document.getElementById('sbkhush-gtm-script')) return true;

  const scripts = document.querySelectorAll('script[src*="googletagmanager.com/gtm.js"]');
  for (let i = 0; i < scripts.length; i += 1) {
    const src = scripts[i].getAttribute('src') || '';
    if (src.includes(`id=${containerId}`) || src.includes(`id=${encodeURIComponent(containerId)}`)) {
      return true;
    }
  }

  if (window.google_tag_manager && window.google_tag_manager[containerId]) {
    return true;
  }

  return false;
}

function hasGtmStartEvent(): boolean {
  if (typeof window === 'undefined' || !Array.isArray(window.dataLayer)) return false;
  return window.dataLayer.some(
    (entry) =>
      entry !== null &&
      typeof entry === 'object' &&
      !Array.isArray(entry) &&
      ('gtm.start' in (entry as Record<string, unknown>))
  );
}

export function initGtm(overrideContainerId?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (gtmInitialized) return true;

  const candidate = (overrideContainerId || getGtmContainerId()).trim();
  if (!candidate || !VALID_GTM_ID_PATTERN.test(candidate)) return false;

  // If the official static HTML snippet in index.html already loaded GTM,
  // mark initialized and never inject a duplicate script or gtm.start push.
  if (hasExistingGtmInstallation(candidate)) {
    gtmInitialized = true;
    return true;
  }

  if (isDoNotTrackEnabled()) return false;

  window.dataLayer = window.dataLayer || [];
  if (!hasGtmStartEvent()) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  }

  const script = document.createElement('script');
  script.id = 'sbkhush-gtm-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(candidate)}`;
  document.head.appendChild(script);

  gtmInitialized = true;
  return true;
}

export function initAnalytics(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  // Detect/guard the global GTM container without duplicating index.html installation
  initGtm();

  if (isDoNotTrackEnabled()) return false;
  if (gaInitialized) return true;

  const measurementId = getMeasurementId();
  if (!measurementId) return false;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // Push official Arguments object expected by gtag.js and GTM
      window.dataLayer!.push(arguments);
    };
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    anonymize_ip: true,
    send_page_view: false,
  });

  const existingGaScript =
    document.getElementById('sbkhush-ga4-script') ||
    document.querySelector(
      `script[src*="googletagmanager.com/gtag/js"][src*="${measurementId}"]`
    );

  if (!existingGaScript) {
    const script = document.createElement('script');
    script.id = 'sbkhush-ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }

  gaInitialized = true;
  return true;
}

function emitEvent(eventName: string, params: Record<string, string | number | boolean | undefined>): void {
  if (typeof window === 'undefined' || isDoNotTrackEnabled()) return;
  const measurementId = getMeasurementId();
  if (!measurementId) return;
  if (!gaInitialized) {
    initAnalytics();
  }
  if (typeof window.gtag === 'function') {
    const cleanParams: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') {
        cleanParams[k] = v;
      }
    }
    window.gtag('event', eventName, cleanParams);
  }
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  emitEvent('page_view', {
    page_path: pagePath,
    page_title: pageTitle,
  });
}

export function trackSignUp(params: {
  method: 'email' | 'google';
  businessType?: string;
  planId?: string;
}): void {
  emitEvent('sign_up', {
    method: params.method,
    business_type: params.businessType,
    plan_id: params.planId,
  });
}

export function trackLogin(params: {
  method: 'email' | 'google';
  portal?: 'merchant' | 'super_admin' | 'salesman' | 'sales_manager' | 'referral' | 'customer';
}): void {
  emitEvent('login', {
    method: params.method,
    portal: params.portal,
  });
}

export function trackSubscriptionSelection(params: {
  planId: string;
  planName: string;
  billingCycle: 'monthly' | 'yearly';
  pricePkr: number;
  source?: string;
}): void {
  emitEvent('select_item', {
    item_list_name: 'subscription_plans',
    item_id: params.planId,
    item_name: params.planName,
    billing_cycle: params.billingCycle,
    currency: 'PKR',
    value: Math.max(0, Number(params.pricePkr) || 0),
    source: params.source,
  });
}

export function trackBeginCheckout(params: {
  valuePkr: number;
  itemCount: number;
  fulfillmentMethod: 'delivery' | 'self_pickup';
}): void {
  emitEvent('begin_checkout', {
    currency: 'PKR',
    value: Math.max(0, Number(params.valuePkr) || 0),
    item_count: Math.max(0, Math.floor(params.itemCount || 0)),
    fulfillment_method: params.fulfillmentMethod,
  });
}

export function trackPurchase(params: {
  transactionId: string;
  valuePkr: number;
  paymentMethod: string;
  fulfillmentMethod: 'delivery' | 'self_pickup';
  itemCount: number;
}): void {
  emitEvent('purchase', {
    transaction_id: params.transactionId,
    currency: 'PKR',
    value: Math.max(0, Number(params.valuePkr) || 0),
    payment_method: params.paymentMethod,
    fulfillment_method: params.fulfillmentMethod,
    item_count: Math.max(0, Math.floor(params.itemCount || 0)),
  });
}

export function trackContactSubmission(params: {
  scope: 'platform' | 'storefront';
}): void {
  emitEvent('generate_lead', {
    lead_scope: params.scope,
  });
}

export function trackSeoLandingCta(params: {
  sourceType: 'solution' | 'city' | 'guide' | 'multilingual' | 'platform';
  sourceSlug: string;
  ctaLabel: string;
  targetPath: string;
  businessType?: string;
}): void {
  emitEvent('seo_cta_click', {
    source_type: params.sourceType,
    source_slug: params.sourceSlug,
    cta_label: params.ctaLabel,
    target_path: params.targetPath,
    business_type: params.businessType,
  });
}
