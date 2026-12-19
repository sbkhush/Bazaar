import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACCOUNT_TYPE_IDS,
  ACCOUNT_TYPE_OPTIONS,
  buildRegisterUrl,
  extractCampaignParams,
  isAccountType,
  resolveInitialAccountType,
  sanitizeInternalRedirect,
} from '../src/config/registration';

const ROOT = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf-8');

describe('Centralized Registration System', () => {
  it('exposes exactly the 4 required account types', () => {
    expect(ACCOUNT_TYPE_IDS).toEqual([
      'merchant',
      'restaurant_owner',
      'service_provider',
      'customer',
    ]);
    expect(ACCOUNT_TYPE_OPTIONS.map((o) => o.id)).toEqual(ACCOUNT_TYPE_IDS);
    expect(isAccountType('merchant')).toBe(true);
    expect(isAccountType('service_provider')).toBe(true);
    expect(isAccountType('customer')).toBe(true);
    expect(isAccountType('restaurant_owner')).toBe(true);
    expect(isAccountType('super_admin')).toBe(false);
    expect(isAccountType('')).toBe(false);
  });

  it('resolves account type accurately from URL query parameters and legacy deep links', () => {
    expect(resolveInitialAccountType(new URLSearchParams(''))).toBe('merchant');
    expect(resolveInitialAccountType(new URLSearchParams('accountType=customer'))).toBe('customer');
    expect(resolveInitialAccountType(new URLSearchParams('accountType=service_provider'))).toBe('service_provider');
    expect(resolveInitialAccountType(new URLSearchParams('accountType=restaurant_owner'))).toBe('restaurant_owner');
    expect(resolveInitialAccountType(new URLSearchParams('role=provider'))).toBe('service_provider');
    expect(resolveInitialAccountType(new URLSearchParams('account=buyer'))).toBe('customer');
    expect(resolveInitialAccountType(new URLSearchParams('type=restaurant'))).toBe('restaurant_owner');
    expect(resolveInitialAccountType(new URLSearchParams('type=home_services'))).toBe('service_provider');
    expect(resolveInitialAccountType(new URLSearchParams('type=real_estate'))).toBe('merchant');
    expect(resolveInitialAccountType(new URLSearchParams('type=clothing'))).toBe('merchant');
  });

  it('blocks open redirects and loops in sanitizeInternalRedirect while allowing valid internal paths', () => {
    expect(sanitizeInternalRedirect('/account')).toBe('/account');
    expect(sanitizeInternalRedirect('/s/demo-shop/account?tab=orders')).toBe('/s/demo-shop/account?tab=orders');
    expect(sanitizeInternalRedirect('/services/plumber')).toBe('/services/plumber');
    expect(sanitizeInternalRedirect('https://evil.com')).toBeNull();
    expect(sanitizeInternalRedirect('//evil.com')).toBeNull();
    expect(sanitizeInternalRedirect('javascript:alert(1)')).toBeNull();
    expect(sanitizeInternalRedirect('/\\evil.com')).toBeNull();
    expect(sanitizeInternalRedirect('/register')).toBeNull();
    expect(sanitizeInternalRedirect('/register?accountType=customer')).toBeNull();
    expect(sanitizeInternalRedirect('/services/register')).toBeNull();
    expect(sanitizeInternalRedirect('/login')).toBeNull();
  });

  it('preserves referral codes, leadId, plan, billing cycle, and UTM campaign params', () => {
    const sp = new URLSearchParams(
      'ref=SBK1024&leadId=lead_9&src=qr_scan&utm_source=fb&utm_campaign=launch&plan=starter&cycle=yearly'
    );
    expect(extractCampaignParams(sp)).toEqual({
      ref: 'SBK1024',
      leadId: 'lead_9',
      src: 'qr_scan',
      utm_source: 'fb',
      utm_campaign: 'launch',
    });

    const url = buildRegisterUrl({
      accountType: 'service_provider',
      ref: 'SBK1024',
      plan: 'starter',
      cycle: 'yearly',
      redirect: '/services/plumber',
    });
    expect(url).toContain('/register?');
    expect(url).toContain('accountType=service_provider');
    expect(url).toContain('ref=SBK1024');
    expect(url).toContain('plan=starter');
    expect(url).toContain('cycle=yearly');
    expect(url).toContain('redirect=%2Fservices%2Fplumber');

    const badRedirectUrl = buildRegisterUrl({
      accountType: 'customer',
      redirect: 'https://phishing.example',
    });
    expect(badRedirectUrl).not.toContain('redirect=');
  });

  it('consolidates /services/register, AuthModal signup, and marketplace CTAs onto /register', () => {
    const appSrc = read('src/App.tsx');
    expect(appSrc).toContain('path="/register" element={<RegisterShopPage />}');
    expect(appSrc).toContain('path="/merchant/register" element={<RegisterShopPage />}');
    expect(appSrc).toContain('path="/services/register" element={<ServiceRegisterRedirect />}');
    expect(appSrc).toContain("params.set('accountType', 'service_provider')");

    const homeServicesSrc = read('src/pages/HomeServicesMarketplacePage.tsx');
    expect(homeServicesSrc).not.toContain('to="/services/register"');
    expect(homeServicesSrc).toContain('to="/register?accountType=service_provider"');

    const authModalSrc = read('src/components/common/AuthModal.tsx');
    expect(authModalSrc).toContain('buildRegisterUrl');
    expect(authModalSrc).not.toContain('registerWithEmail');

    const registerPageSrc = read('src/platform/RegisterShopPage.tsx');
    expect(registerPageSrc).toContain('AccountTypeSelector');
    expect(registerPageSrc).toContain('SharedAuthStep');
    expect(registerPageSrc).toContain('CustomerOnboardingForm');
    expect(registerPageSrc).toContain('ServiceProviderRegisterPage');
    expect(registerPageSrc).toContain('embedded');

    const sharedAuthSrc = read('src/components/onboarding/SharedAuthStep.tsx');
    expect(sharedAuthSrc).toContain('loginWithGoogle');
    expect(sharedAuthSrc).toContain('registerWithEmail');
    expect(sharedAuthSrc).toContain('loginWithEmail');
    expect(sharedAuthSrc).toContain('email-already-in-use');

    const serviceProviderSrc = read('src/pages/ServiceProviderRegisterPage.tsx');
    expect(serviceProviderSrc).toContain('embedded = false');
    expect(serviceProviderSrc).toContain('expectedShopId: shop.id');
    expect(serviceProviderSrc).toContain('referralCode');
  });
});
