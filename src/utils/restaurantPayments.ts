import crypto from 'node:crypto';
import type { RestaurantGatewayStatus, RestaurantPaymentProvider } from '../types/restaurant';

export type OnlinePaymentProvider = Exclude<RestaurantPaymentProvider, 'cash'>;

const SAFEPAY_SANDBOX_BASE = 'https://sandbox.api.getsafepay.com';
const SAFEPAY_PROD_BASE = 'https://api.getsafepay.com';

const JAZZCASH_SANDBOX_URL =
  'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/';
const JAZZCASH_PROD_URL =
  'https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/';

const EASYPAISA_SANDBOX_URL = 'https://easypaystg.easypaisa.com.pk/easypay/Index.jsf';
const EASYPAISA_PROD_URL = 'https://easypay.easypaisa.com.pk/easypay/Index.jsf';

function envStr(name: string): string {
  return String(process.env[name] || '').trim();
}

export function timingSafeHexCompare(expectedHex: string, providedHex: string): boolean {
  const a = String(expectedHex || '').trim().toLowerCase();
  const b = String(providedHex || '').trim().toLowerCase();
  if (!a || !b || a.length !== b.length) return false;
  try {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function isSupportedOnlineProvider(raw: string): raw is OnlinePaymentProvider {
  return raw === 'safepay' || raw === 'jazzcash' || raw === 'easypaisa';
}

export function getPaymentGatewayStatuses(): RestaurantGatewayStatus[] {
  const safepayMissing = ['SAFEPAY_API_KEY', 'SAFEPAY_SECRET_KEY', 'SAFEPAY_WEBHOOK_SECRET'].filter(
    (k) => !envStr(k)
  );
  const safepayEnv = envStr('SAFEPAY_ENV').toLowerCase() === 'production' ? 'production' : 'sandbox';

  const jazzMissing = ['JAZZCASH_MERCHANT_ID', 'JAZZCASH_PASSWORD', 'JAZZCASH_INTEGRITY_SALT'].filter(
    (k) => !envStr(k)
  );
  const jazzEnv = envStr('JAZZCASH_ENV').toLowerCase() === 'production' ? 'production' : 'sandbox';

  const epMissing = ['EASYPAISA_STORE_ID', 'EASYPAISA_HASH_KEY'].filter((k) => !envStr(k));
  const epEnv = envStr('EASYPAISA_ENV').toLowerCase() === 'production' ? 'production' : 'sandbox';

  return [
    {
      provider: 'safepay',
      label: 'Safepay (Cards & Wallets)',
      configured: safepayMissing.length === 0,
      environment: safepayMissing.length === 0 ? safepayEnv : 'unconfigured',
      missingEnvVars: safepayMissing,
      webhookPath: '/api/restaurant/payments/webhook/safepay',
      requiresBlazeOrNodeServer: true,
    },
    {
      provider: 'jazzcash',
      label: 'JazzCash Merchant Gateway',
      configured: jazzMissing.length === 0,
      environment: jazzMissing.length === 0 ? jazzEnv : 'unconfigured',
      missingEnvVars: jazzMissing,
      webhookPath: '/api/restaurant/payments/webhook/jazzcash',
      requiresBlazeOrNodeServer: true,
    },
    {
      provider: 'easypaisa',
      label: 'Easypaisa Online Checkout',
      configured: epMissing.length === 0,
      environment: epMissing.length === 0 ? epEnv : 'unconfigured',
      missingEnvVars: epMissing,
      webhookPath: '/api/restaurant/payments/webhook/easypaisa',
      requiresBlazeOrNodeServer: true,
    },
  ];
}

export function getGatewayStatus(provider: OnlinePaymentProvider): RestaurantGatewayStatus {
  const found = getPaymentGatewayStatuses().find((g) => g.provider === provider);
  if (!found) {
    return {
      provider,
      label: provider,
      configured: false,
      environment: 'unconfigured',
      missingEnvVars: [],
      webhookPath: `/api/restaurant/payments/webhook/${provider}`,
      requiresBlazeOrNodeServer: true,
    };
  }
  return found;
}

/**
 * Computes Safepay webhook HMAC-SHA256 signature over the raw request body (or canonical tracker payload).
 */
export function computeSafepaySignature(payload: string, webhookSecret: string): string {
  return crypto.createHmac('sha256', webhookSecret).update(payload, 'utf8').digest('hex');
}

export function verifySafepayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string;
  webhookSecret?: string;
}): boolean {
  const secret = params.webhookSecret ?? envStr('SAFEPAY_WEBHOOK_SECRET');
  if (!secret || !params.signatureHeader) return false;
  const expected = computeSafepaySignature(params.rawBody, secret);
  return timingSafeHexCompare(expected, params.signatureHeader);
}

/**
 * Computes JazzCash pp_SecureHash (HMAC-SHA256 over integritySalt + sorted non-empty pp_* values excluding pp_SecureHash).
 */
export function computeJazzCashSecureHash(
  fields: Record<string, string | number | undefined>,
  integritySalt: string
): string {
  const sortedKeys = Object.keys(fields)
    .filter((k) => k.startsWith('pp_') && k !== 'pp_SecureHash')
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const values: string[] = [];
  for (const key of sortedKeys) {
    const val = String(fields[key] ?? '').trim();
    if (val !== '') values.push(val);
  }
  const message = `${integritySalt}&${values.join('&')}`;
  return crypto.createHmac('sha256', integritySalt).update(message, 'utf8').digest('hex').toUpperCase();
}

export function verifyJazzCashWebhookSignature(params: {
  fields: Record<string, string | number | undefined>;
  integritySalt?: string;
}): boolean {
  const salt = params.integritySalt ?? envStr('JAZZCASH_INTEGRITY_SALT');
  const provided = String(params.fields?.pp_SecureHash || '').trim();
  if (!salt || !provided) return false;
  const expected = computeJazzCashSecureHash(params.fields, salt);
  return timingSafeHexCompare(expected, provided);
}

/**
 * Computes Easypaisa HMAC-SHA256 over sorted key=value pairs joined by `&` (excluding `merchantHashedReq`/`signature`).
 */
export function computeEasypaisaSignature(
  fields: Record<string, string | number | undefined>,
  hashKey: string
): string {
  const sortedKeys = Object.keys(fields)
    .filter((k) => k !== 'merchantHashedReq' && k !== 'signature')
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const canonical = sortedKeys
    .map((k) => `${k}=${String(fields[k] ?? '').trim()}`)
    .filter((pair) => !pair.endsWith('='))
    .join('&');
  return crypto.createHmac('sha256', hashKey).update(canonical, 'utf8').digest('hex');
}

export function verifyEasypaisaWebhookSignature(params: {
  fields: Record<string, string | number | undefined>;
  signatureHeader?: string;
  hashKey?: string;
}): boolean {
  const key = params.hashKey ?? envStr('EASYPAISA_HASH_KEY');
  const provided = String(
    params.signatureHeader || params.fields?.signature || params.fields?.merchantHashedReq || ''
  ).trim();
  if (!key || !provided) return false;
  const expected = computeEasypaisaSignature(params.fields, key);
  return timingSafeHexCompare(expected, provided);
}

function formatJazzCashDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds())
  );
}

export interface CreateOnlinePaymentSessionInput {
  provider: OnlinePaymentProvider;
  amountPkr: number;
  orderNumber: string;
  transactionRef: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
}

export interface CreateOnlinePaymentSessionResult {
  ok: true;
  provider: OnlinePaymentProvider;
  mode: 'redirect' | 'form_post';
  checkoutUrl: string;
  formFields?: Record<string, string>;
  gatewaySessionId: string;
}

export interface CreateOnlinePaymentSessionError {
  ok: false;
  code: 'gateway_not_configured' | 'gateway_request_failed';
  message: string;
  missingEnvVars?: string[];
}

export async function createOnlinePaymentSession(
  input: CreateOnlinePaymentSessionInput
): Promise<CreateOnlinePaymentSessionResult | CreateOnlinePaymentSessionError> {
  const status = getGatewayStatus(input.provider);
  if (!status.configured) {
    return {
      ok: false,
      code: 'gateway_not_configured',
      message: `${status.label} is not yet activated. Configure server environment variables: ${status.missingEnvVars.join(', ')}.`,
      missingEnvVars: status.missingEnvVars,
    };
  }

  const amountPaisa = Math.round(Math.max(0, input.amountPkr) * 100);
  if (amountPaisa <= 0) {
    return {
      ok: false,
      code: 'gateway_request_failed',
      message: 'Payment amount must be greater than zero.',
    };
  }

  if (input.provider === 'safepay') {
    const apiBase = status.environment === 'production' ? SAFEPAY_PROD_BASE : SAFEPAY_SANDBOX_BASE;
    const apiKey = envStr('SAFEPAY_API_KEY');
    try {
      const initRes = await fetch(`${apiBase}/order/v1/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: apiKey,
          amount: Math.round(input.amountPkr),
          currency: 'PKR',
          environment: status.environment,
        }),
      });
      const initJson = (await initRes.json().catch(() => ({}))) as {
        data?: { token?: string };
        status?: { errors?: string[] };
      };
      const tracker = String(initJson?.data?.token || '').trim();
      if (!initRes.ok || !tracker) {
        return {
          ok: false,
          code: 'gateway_request_failed',
          message:
            initJson?.status?.errors?.join(', ') ||
            `Safepay session initialization failed (${initRes.status}).`,
        };
      }
      const qs = new URLSearchParams({
        env: status.environment,
        beacon: tracker,
        order_id: input.transactionRef,
        redirect_url: input.returnUrl,
        cancel_url: input.cancelUrl,
      });
      return {
        ok: true,
        provider: 'safepay',
        mode: 'redirect',
        checkoutUrl: `${apiBase}/checkout/pay?${qs.toString()}`,
        gatewaySessionId: tracker,
      };
    } catch (err: any) {
      return {
        ok: false,
        code: 'gateway_request_failed',
        message: err?.message || 'Unable to reach Safepay API.',
      };
    }
  }

  if (input.provider === 'jazzcash') {
    const now = new Date();
    const expiry = new Date(now.getTime() + 60 * 60 * 1000);
    const fields: Record<string, string> = {
      pp_Version: '1.1',
      pp_TxnType: 'MPAY',
      pp_Language: 'EN',
      pp_MerchantID: envStr('JAZZCASH_MERCHANT_ID'),
      pp_Password: envStr('JAZZCASH_PASSWORD'),
      pp_TxnRefNo: input.transactionRef.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20),
      pp_Amount: String(amountPaisa),
      pp_TxnCurrency: 'PKR',
      pp_TxnDateTime: formatJazzCashDateTime(now),
      pp_BillReference: input.orderNumber.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20),
      pp_Description: input.description.slice(0, 100),
      pp_TxnExpiryDateTime: formatJazzCashDateTime(expiry),
      pp_ReturnURL: input.returnUrl,
    };
    fields.pp_SecureHash = computeJazzCashSecureHash(fields, envStr('JAZZCASH_INTEGRITY_SALT'));
    return {
      ok: true,
      provider: 'jazzcash',
      mode: 'form_post',
      checkoutUrl: status.environment === 'production' ? JAZZCASH_PROD_URL : JAZZCASH_SANDBOX_URL,
      formFields: fields,
      gatewaySessionId: fields.pp_TxnRefNo,
    };
  }

  // Easypaisa
  const epFields: Record<string, string> = {
    storeId: envStr('EASYPAISA_STORE_ID'),
    amount: input.amountPkr.toFixed(2),
    postBackURL: input.returnUrl,
    orderRefNum: input.transactionRef.slice(0, 40),
    autoRedirect: '1',
    paymentMethod: 'MA_PAYMENT_METHOD',
  };
  epFields.merchantHashedReq = computeEasypaisaSignature(epFields, envStr('EASYPAISA_HASH_KEY'));
  return {
    ok: true,
    provider: 'easypaisa',
    mode: 'form_post',
    checkoutUrl: status.environment === 'production' ? EASYPAISA_PROD_URL : EASYPAISA_SANDBOX_URL,
    formFields: epFields,
    gatewaySessionId: epFields.orderRefNum,
  };
}
