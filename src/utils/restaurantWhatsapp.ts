import { normalizePakistanWhatsAppPhone } from './restaurantDomain';

const META_GRAPH_HOST = 'https://graph.facebook.com';

function envStr(name: string): string {
  return String(process.env[name] || '').trim();
}

export interface WhatsAppApiStatus {
  configured: boolean;
  apiVersion: string;
  hasDefaultPhoneNumberId: boolean;
  missingEnvVars: string[];
  requiresBlazeOrNodeServer: boolean;
}

export function getWhatsAppCloudApiStatus(overridePhoneNumberId?: string): WhatsAppApiStatus {
  const token = envStr('WHATSAPP_CLOUD_API_TOKEN');
  const phoneId = String(overridePhoneNumberId || '').trim() || envStr('WHATSAPP_PHONE_NUMBER_ID');
  const version = envStr('WHATSAPP_API_VERSION') || 'v21.0';
  const missing: string[] = [];
  if (!token) missing.push('WHATSAPP_CLOUD_API_TOKEN');
  if (!phoneId) missing.push('WHATSAPP_PHONE_NUMBER_ID');
  return {
    configured: missing.length === 0,
    apiVersion: /^v\d+\.\d+$/.test(version) ? version : 'v21.0',
    hasDefaultPhoneNumberId: Boolean(envStr('WHATSAPP_PHONE_NUMBER_ID')),
    missingEnvVars: missing,
    requiresBlazeOrNodeServer: true,
  };
}

export type WhatsAppSendResult =
  | { ok: true; providerMessageId: string }
  | { ok: false; status: 'not_configured' | 'failed'; error: string };

/**
 * Dispatches a real text message via Meta's WhatsApp Business Cloud API.
 * Never claims delivery without a verified 2xx response from graph.facebook.com.
 */
export async function sendWhatsAppCloudTextMessage(params: {
  toPhone: string;
  body: string;
  overridePhoneNumberId?: string;
}): Promise<WhatsAppSendResult> {
  const status = getWhatsAppCloudApiStatus(params.overridePhoneNumberId);
  if (!status.configured) {
    return {
      ok: false,
      status: 'not_configured',
      error: `WhatsApp Business Cloud API is not configured. Missing: ${status.missingEnvVars.join(', ')}.`,
    };
  }

  const recipient = normalizePakistanWhatsAppPhone(params.toPhone);
  if (!/^\d{10,15}$/.test(recipient)) {
    return {
      ok: false,
      status: 'failed',
      error: 'Invalid recipient WhatsApp phone number.',
    };
  }

  const phoneNumberId = String(params.overridePhoneNumberId || '').trim() || envStr('WHATSAPP_PHONE_NUMBER_ID');
  if (!/^\d{5,30}$/.test(phoneNumberId)) {
    return {
      ok: false,
      status: 'failed',
      error: 'Invalid WhatsApp Cloud API Phone Number ID.',
    };
  }

  const url = `${META_GRAPH_HOST}/${status.apiVersion}/${encodeURIComponent(phoneNumberId)}/messages`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${envStr('WHATSAPP_CLOUD_API_TOKEN')}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'text',
        text: {
          preview_url: false,
          body: String(params.body || '').slice(0, 4000),
        },
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };
    if (!res.ok || !json?.messages?.[0]?.id) {
      return {
        ok: false,
        status: 'failed',
        error: json?.error?.message || `WhatsApp Cloud API returned HTTP ${res.status}.`,
      };
    }
    return {
      ok: true,
      providerMessageId: String(json.messages[0].id),
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 'failed',
      error: err?.message || 'Network error while contacting WhatsApp Cloud API.',
    };
  }
}
