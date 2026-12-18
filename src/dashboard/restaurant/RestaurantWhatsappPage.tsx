import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Loader2,
  Save,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useToast } from '../../components/common/Toast';
import {
  buildDefaultIntegrations,
  getRestaurantIntegrations,
  getRestaurantSettings,
  getWhatsAppStatus,
  saveRestaurantIntegrations,
  saveRestaurantSettings,
  subscribeRestaurantNotifications,
} from '../../services/restaurantService';
import {
  buildDefaultRestaurantSettings,
  buildWhatsAppClickToChatUrl,
  formatRestaurantOrderWhatsAppMessage,
  getEffectiveRestaurantAdminConfig,
  normalizePakistanWhatsAppPhone,
} from '../../utils/restaurantDomain';
import type {
  RestaurantNotificationLog,
  RestaurantPrivateIntegrations,
  RestaurantSettings,
} from '../../types/restaurant';

const LOG_STATUS_STYLES: Record<RestaurantNotificationLog['status'], string> = {
  sent: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  not_configured: 'bg-amber-50 text-amber-800 border-amber-200',
  fallback_opened: 'bg-slate-100 text-slate-700 border-slate-200',
};

const CHANNEL_LABELS: Record<RestaurantNotificationLog['channel'], string> = {
  whatsapp_cloud_api: 'Cloud API',
  whatsapp_click_to_chat: 'Click-to-Chat',
  in_app: 'In-App',
};

export const RestaurantWhatsappPage: React.FC = () => {
  const { shopId, shop, isReadOnly, hasPermission } = useDashboard();
  const { showToast } = useToast();

  const canManage = hasPermission('restaurant_whatsapp') && !isReadOnly;
  const adminConfig = useMemo(
    () => getEffectiveRestaurantAdminConfig(shop?.restaurantConfig),
    [shop?.restaurantConfig]
  );

  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [integrations, setIntegrations] = useState<RestaurantPrivateIntegrations | null>(null);
  const [logs, setLogs] = useState<RestaurantNotificationLog[]>([]);
  const [apiStatus, setApiStatus] = useState<{
    configured: boolean;
    apiVersion: string;
    missingEnvVars: string[];
    backendUnavailable: boolean;
  }>({
    configured: false,
    apiVersion: 'v21.0',
    missingEnvVars: [],
    backendUnavailable: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [previewEvent, setPreviewEvent] = useState<'new' | 'accepted' | 'ready' | 'cancelled'>('new');

  const refreshStatus = async (phoneNumberId?: string) => {
    setCheckingStatus(true);
    try {
      const res = await getWhatsAppStatus(phoneNumberId);
      setApiStatus(res);
    } catch (err: any) {
      showToast(err?.message || 'Could not check WhatsApp API status.', 'error');
    } finally {
      setCheckingStatus(false);
    }
  };

  useEffect(() => {
    if (!shopId) return;
    let active = true;
    const unsubLogs = subscribeRestaurantNotifications(
      shopId,
      (list) => setLogs(list),
      () => showToast('Unable to load WhatsApp notification logs.', 'error')
    );

    (async () => {
      try {
        const [loadedSettings, loadedIntegrations] = await Promise.all([
          getRestaurantSettings(shopId),
          getRestaurantIntegrations(shopId),
        ]);
        if (!active) return;
        const resolvedSettings =
          loadedSettings ||
          buildDefaultRestaurantSettings({
            shopId,
            name: shop?.name || 'Restaurant',
            contactPhone: shop?.ownerPhone || '',
            contactEmail: shop?.ownerEmail || '',
            city: shop?.city || '',
          });
        const resolvedIntegrations: RestaurantPrivateIntegrations = {
          ...buildDefaultIntegrations(shopId),
          ...loadedIntegrations,
          whatsappBusinessPhone:
            loadedIntegrations.whatsappBusinessPhone || resolvedSettings.whatsappOrderNumber || '',
        };
        setSettings(resolvedSettings);
        setIntegrations(resolvedIntegrations);
        const st = await getWhatsAppStatus(resolvedIntegrations.whatsappPhoneNumberId || undefined);
        if (active) setApiStatus(st);
      } catch (err: any) {
        if (active) showToast(err?.message || 'Failed to load WhatsApp settings.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      unsubLogs();
    };
  }, [shopId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || !settings || !integrations || !canManage) return;
    setSaving(true);
    try {
      const cleanPhone = (integrations.whatsappBusinessPhone || '').trim();
      const [savedInt, savedSet] = await Promise.all([
        saveRestaurantIntegrations(shopId, {
          ...integrations,
          whatsappBusinessPhone: cleanPhone,
          whatsappPhoneNumberId: (integrations.whatsappPhoneNumberId || '').trim(),
        }),
        saveRestaurantSettings(shopId, {
          ...settings,
          whatsappOrderNumber: cleanPhone,
        }),
      ]);
      setIntegrations(savedInt);
      setSettings(savedSet);
      showToast('WhatsApp notification settings saved.', 'success');
      await refreshStatus(savedInt.whatsappPhoneNumberId || undefined);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save WhatsApp settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const samplePreview = useMemo(() => {
    const restaurantName = settings?.name || shop?.name || 'Your Restaurant';
    const previewOrder = {
      orderNumber: 'ORD-PREVIEW-001',
      tableName: 'Table 01',
      customerName: 'Guest Name',
      customerPhone: '03001234567',
      items: [
        {
          name: 'Menu Item Example',
          quantity: 1,
          lineTotal: 1200,
          selectedModifiers: [],
        } as any,
      ],
      subtotal: 1200,
      discountAmount: 0,
      taxAmount: 0,
      serviceChargeAmount: 0,
      total: 1200,
      paymentMethod: 'cash' as const,
      paymentStatus: 'unpaid' as const,
      status: previewEvent,
      cancellationReason: previewEvent === 'cancelled' ? 'Item unavailable' : undefined,
    };
    return formatRestaurantOrderWhatsAppMessage(previewOrder, restaurantName, previewEvent);
  }, [settings?.name, shop?.name, previewEvent]);

  const normalizedPhone = normalizePakistanWhatsAppPhone(integrations?.whatsappBusinessPhone || '');
  const testClickUrl = normalizedPhone
    ? buildWhatsAppClickToChatUrl(normalizedPhone, samplePreview)
    : '';

  if (loading || !settings || !integrations) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#065F46]" />
        Loading WhatsApp settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">WhatsApp Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure order alerts via Meta WhatsApp Cloud API or instant click-to-chat links.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshStatus(integrations.whatsappPhoneNumberId || undefined)}
          disabled={checkingStatus}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${checkingStatus ? 'animate-spin' : ''}`} />
          Check API Status
        </button>
      </div>

      {!adminConfig.whatsappEnabled && (
        <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-700 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
          <span>WhatsApp notifications are currently paused for this restaurant by Super Admin.</span>
        </div>
      )}

      {/* Server API Status Banner */}
      <div
        className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
          apiStatus.configured
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        {apiStatus.configured ? (
          <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-[#065F46]" />
        ) : (
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-amber-600" />
        )}
        <div className="space-y-1">
          <p className="font-semibold">
            {apiStatus.configured
              ? `Meta WhatsApp Cloud API Connected (${apiStatus.apiVersion})`
              : 'WhatsApp Cloud API: Not Connected'}
          </p>
          {apiStatus.configured ? (
            <p className="text-xs">
              Automated messages will be sent through your server and logged below with verified provider message IDs.
            </p>
          ) : (
            <p className="text-xs leading-relaxed">
              {apiStatus.backendUnavailable
                ? 'Automated Cloud API delivery requires a connected Node.js server or Firebase Cloud Functions. '
                : 'Optional automated dispatch is currently disabled until WhatsApp Cloud API credentials are configured on the server. '}
              In-app dashboard notifications, order creation, and click-to-chat (<code className="font-mono">wa.me</code>) links work immediately without any credentials.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Settings Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5"
        >
          <h2 className="text-base font-semibold text-slate-900">Connection &amp; Trigger Rules</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Restaurant WhatsApp Number
              </label>
              <input
                type="tel"
                disabled={!canManage}
                value={integrations.whatsappBusinessPhone || ''}
                onChange={(e) =>
                  setIntegrations({ ...integrations, whatsappBusinessPhone: e.target.value })
                }
                placeholder="03001234567 or 923001234567"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                {normalizedPhone ? `Formatted: +${normalizedPhone}` : 'Pakistani 03XX numbers normalize to 92.'}
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cloud API Phone Number ID (optional)
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={integrations.whatsappPhoneNumberId || ''}
                onChange={(e) =>
                  setIntegrations({ ...integrations, whatsappPhoneNumberId: e.target.value })
                }
                placeholder="Override server default ID"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#065F46]/20 focus:border-[#065F46]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Public Meta ID only. Never paste secret access tokens here.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={settings.whatsappFallbackEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, whatsappFallbackEnabled: e.target.checked })
                }
                className="mt-1 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Show Click-to-Chat Fallback on Order Confirmation
                </p>
                <p className="text-xs text-slate-500">
                  Lets guests open a pre-filled WhatsApp summary to your restaurant number after placing an order.
                </p>
              </div>
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
              Automated Event Alerts
            </p>
            {(
              [
                {
                  key: 'notifyOnNew',
                  label: 'New Order Placed',
                  desc: 'Alert restaurant WhatsApp number when a guest submits a table order.',
                },
                {
                  key: 'notifyOnAccepted',
                  label: 'Order Accepted',
                  desc: 'Enable quick or automatic notification when kitchen accepts an order.',
                },
                {
                  key: 'notifyOnReady',
                  label: 'Order Ready',
                  desc: 'Notify when dishes are ready for serving or pickup.',
                },
                {
                  key: 'notifyOnCancelled',
                  label: 'Order Cancelled / Rejected',
                  desc: 'Send cancellation details and reason when an order is stopped.',
                },
              ] as const
            ).map((item) => (
              <label key={item.key} className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canManage}
                  checked={Boolean(integrations[item.key])}
                  onChange={(e) =>
                    setIntegrations({ ...integrations, [item.key]: e.target.checked })
                  }
                  className="mt-1 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
                />
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
              </label>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={!canManage || saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A] disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save WhatsApp Settings
            </button>
          </div>
        </form>

        {/* Format Preview */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#065F46]" />
              Format Preview
            </h2>
            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              Sample only
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['new', 'accepted', 'ready', 'cancelled'] as const).map((ev) => (
              <button
                key={ev}
                type="button"
                onClick={() => setPreviewEvent(ev)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize border ${
                  previewEvent === ev
                    ? 'bg-[#065F46] text-white border-[#065F46]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {ev}
              </button>
            ))}
          </div>

          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed bg-emerald-50/70 border border-emerald-200 rounded-lg p-3.5 text-slate-800">
            {samplePreview}
          </pre>

          {testClickUrl ? (
            <a
              href={testClickUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Test Click-to-Chat Link
            </a>
          ) : (
            <p className="text-xs text-slate-500 text-center">
              Enter your restaurant WhatsApp number to test the click-to-chat link.
            </p>
          )}
        </div>
      </div>

      {/* Real Delivery Log */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Delivery Log</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every Cloud API attempt and click-to-chat fallback opened by staff is recorded here.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600 tabular-nums">{logs.length} record(s)</span>
        </div>

        {logs.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            No WhatsApp notifications have been sent yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {log.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 capitalize">{log.event}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {CHANNEL_LABELS[log.channel] || log.channel}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{log.recipientPhone}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${
                          LOG_STATUS_STYLES[log.status]
                        }`}
                      >
                        {log.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">
                      {log.errorMessage ? (
                        <span className="text-red-700">{log.errorMessage}</span>
                      ) : log.providerMessageId ? (
                        <span className="font-mono text-[11px]">ID: {log.providerMessageId}</span>
                      ) : (
                        log.messagePreview
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
