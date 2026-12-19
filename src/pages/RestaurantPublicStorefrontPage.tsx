import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  X,
  Clock,
  MapPin,
  Phone,
  Info,
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  RefreshCw,
  MessageCircle,
  Banknote,
  CreditCard,
  ArrowLeft,
  Flame,
  Copy,
  Check,
  UploadCloud,
  FileText,
  Landmark,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { SafeImage } from '../components/common/SafeImage';
import { applySeoTagsToDocument } from '../components/common/DynamicSeoHead';
import { buildRestaurantMenuSeoTags } from '../utils/seo';
import { useToast } from '../components/common/Toast';
import { formatPKR } from '../data/seedData';
import {
  RestaurantMenuError,
  RestaurantMenuErrorCode,
  createOnlineSession,
  generateSecureQrToken,
  getRestaurantAppBasePath,
  getRestaurantAppOrigin,
  resolvePublicRestaurant,
  resubmitManualPaymentProof,
  submitManualRestaurantOrder,
  submitPublicRestaurantOrder,
  trackPublicRestaurantOrder,
} from '../services/restaurantService';
import {
  RESTAURANT_ORDER_STATUS_LABELS,
  RESTAURANT_PAYMENT_STATUS_LABELS,
  RESTAURANT_PROVIDER_LABELS,
  buildCartLineKey,
  calculateRestaurantCartPreview,
  detectReceiptMimeFromBytes,
  formatManualAccountCopyText,
  isActiveRestaurantOrderStatus,
  isManualPaymentProvider,
  resolveItemModifierGroups,
  roundPkr,
  validateManualReceiptFileMeta,
  validateManualTransactionId,
} from '../utils/restaurantDomain';
import { resolveRestaurantTheme } from '../config/restaurantThemes';
import { RESTAURANT_THEME_DEFAULT_BANNERS } from '../config/restaurantThemeBanners';
import type {
  RestaurantCartItem,
  RestaurantManualPaymentProvider,
  RestaurantMenuItem,
  RestaurantOrderStatus,
  RestaurantOrderTrackingPublic,
  RestaurantPaymentMethod,
  RestaurantPaymentProvider,
  RestaurantPaymentStatus,
  RestaurantPublicResolvePayload,
  SelectedRestaurantModifier,
} from '../types/restaurant';

type OnlineProvider = Exclude<RestaurantPaymentProvider, 'cash' | RestaurantManualPaymentProvider>;

const TRACKING_PAYMENT_BADGE_CLASSES: Record<RestaurantPaymentStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  pending_verification: 'bg-amber-50 text-amber-900 border-amber-300',
  unpaid: 'bg-slate-100 text-slate-700 border-slate-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  failed: 'bg-rose-50 text-rose-800 border-rose-200',
  refund_pending: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  refunded: 'bg-slate-100 text-slate-600 border-slate-300',
};

const TRACKING_STEPS: RestaurantOrderStatus[] = ['new', 'accepted', 'preparing', 'ready', 'served'];

function getCartStorageKey(shopSlug: string, tableSlug?: string): string {
  return `sbkhush_rcart_${shopSlug}_${tableSlug || 'menu'}`;
}

function loadStoredCart(key: string): RestaurantCartItem[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredCart(key: string, items: RestaurantCartItem[]): void {
  try {
    if (items.length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore private-mode storage errors
  }
}

function buildAbsoluteAppUrl(pathWithQuery: string): string {
  const origin = getRestaurantAppOrigin().replace(/\/+$/, '');
  const rawBase = getRestaurantAppBasePath().trim();
  const cleanBase =
    rawBase && rawBase !== '/' && rawBase !== './'
      ? `/${rawBase.replace(/^\/+|\/+$/g, '')}`
      : '';
  const cleanPath = pathWithQuery.startsWith('/') ? pathWithQuery : `/${pathWithQuery}`;
  return `${origin}${cleanBase}${cleanPath}`;
}

function submitHiddenPostForm(actionUrl: string, fields: Record<string, string>): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = actionUrl;
  form.className = 'hidden';
  for (const [k, v] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = k;
    input.value = String(v ?? '');
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export const RestaurantPublicStorefrontPage: React.FC = () => {
  const { restaurantSlug = '', tableSlug, orderId } = useParams<{
    restaurantSlug: string;
    tableSlug?: string;
    orderId?: string;
  }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const tableToken = searchParams.get('token') || '';
  const trackParam = searchParams.get('track') || searchParams.get('trackingId') || '';
  const paymentReturn = searchParams.get('paymentReturn') === '1';
  const paymentCancel = searchParams.get('paymentCancel') === '1';

  const navState = (location.state || {}) as {
    tracking?: RestaurantOrderTrackingPublic;
    whatsappClickToChatUrl?: string;
    restaurantName?: string;
  };

  // =========================================================================
  // TRACKING MODE STATE
  // =========================================================================
  const [tracking, setTracking] = useState<RestaurantOrderTrackingPublic | null>(
    navState.tracking || null
  );
  const [trackingLoading, setTrackingLoading] = useState(Boolean(orderId) && !navState.tracking);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [refreshingTrack, setRefreshingTrack] = useState(false);

  const fetchTracking = useCallback(
    async (silent = false) => {
      if (!orderId || !restaurantSlug) return;
      if (!trackParam) {
        if (!navState.tracking) {
          setTrackingError('Missing order tracking token. Open the link from your order confirmation.');
          setTrackingLoading(false);
        }
        return;
      }
      if (!silent) setRefreshingTrack(true);
      try {
        const res = await trackPublicRestaurantOrder(restaurantSlug, orderId, trackParam);
        setTracking(res);
        setTrackingError(null);
      } catch (err: any) {
        setTrackingError(err?.message || 'Unable to load order status.');
      } finally {
        setTrackingLoading(false);
        setRefreshingTrack(false);
      }
    },
    [orderId, restaurantSlug, trackParam, navState.tracking]
  );

  useEffect(() => {
    if (!orderId) return;
    fetchTracking(true);
  }, [orderId, fetchTracking]);

  useEffect(() => {
    if (!orderId || !tracking || !trackParam) return;
    const shouldPoll =
      isActiveRestaurantOrderStatus(tracking.status) ||
      tracking.paymentStatus === 'pending' ||
      tracking.paymentStatus === 'pending_verification' ||
      tracking.paymentStatus === 'refund_pending';
    if (!shouldPoll) return;
    const timer = window.setInterval(() => {
      fetchTracking(true);
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [orderId, tracking, trackParam, fetchTracking]);

  const savedWhatsappUrl = useMemo(() => {
    if (navState.whatsappClickToChatUrl) return navState.whatsappClickToChatUrl;
    if (!orderId) return '';
    try {
      return window.sessionStorage.getItem(`sbkhush_rwa_${orderId}`) || '';
    } catch {
      return '';
    }
  }, [orderId, navState.whatsappClickToChatUrl]);

  // =========================================================================
  // MENU / ORDERING MODE STATE
  // =========================================================================
  const [payload, setPayload] = useState<RestaurantPublicResolvePayload | null>(null);
  const [loadingMenu, setLoadingMenu] = useState(!orderId);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuErrorCode, setMenuErrorCode] = useState<RestaurantMenuErrorCode | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const cartStorageKey = useMemo(
    () => getCartStorageKey(restaurantSlug, tableSlug),
    [restaurantSlug, tableSlug]
  );
  const [cart, setCart] = useState<RestaurantCartItem[]>(() => loadStoredCart(cartStorageKey));
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(false);

  // Customization modal state
  const [customItem, setCustomItem] = useState<RestaurantMenuItem | null>(null);
  const [customSelections, setCustomSelections] = useState<Record<string, string[]>>({});
  const [customQty, setCustomQty] = useState(1);
  const [customNote, setCustomNote] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  // Checkout form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentChoice, setPaymentChoice] = useState<'cash' | OnlineProvider | RestaurantManualPaymentProvider>('cash');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSubmitError, setOrderSubmitError] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>(generateSecureQrToken(16));

  // Manual payment checkout state
  const [manualTxId, setManualTxId] = useState('');
  const [manualReceiptFile, setManualReceiptFile] = useState<File | null>(null);
  const [manualReceiptPreviewUrl, setManualReceiptPreviewUrl] = useState<string | null>(null);
  const [manualReceiptError, setManualReceiptError] = useState<string | null>(null);
  const [manualUploadProgress, setManualUploadProgress] = useState<number>(0);
  const [copiedManualAccount, setCopiedManualAccount] = useState<string | null>(null);

  // Tracking page resubmission state (when payment is rejected)
  const [resubTxId, setResubTxId] = useState('');
  const [resubFile, setResubFile] = useState<File | null>(null);
  const [resubPreviewUrl, setResubPreviewUrl] = useState<string | null>(null);
  const [resubError, setResubError] = useState<string | null>(null);
  const [resubProgress, setResubProgress] = useState<number>(0);
  const [submittingResub, setSubmittingResub] = useState(false);

  useEffect(() => {
    return () => {
      if (manualReceiptPreviewUrl) URL.revokeObjectURL(manualReceiptPreviewUrl);
    };
  }, [manualReceiptPreviewUrl]);

  useEffect(() => {
    return () => {
      if (resubPreviewUrl) URL.revokeObjectURL(resubPreviewUrl);
    };
  }, [resubPreviewUrl]);

  useEffect(() => {
    setCart(loadStoredCart(cartStorageKey));
  }, [cartStorageKey]);

  useEffect(() => {
    saveStoredCart(cartStorageKey, cart);
    idempotencyKeyRef.current = generateSecureQrToken(16);
    if (cart.length === 0) setCheckoutStep(false);
  }, [cart, cartStorageKey]);

  const menuRequestSeqRef = useRef(0);

  const loadMenu = useCallback(async () => {
    if (orderId || !restaurantSlug) return;
    const seq = ++menuRequestSeqRef.current;
    setLoadingMenu(true);
    setMenuError(null);
    setMenuErrorCode(null);
    try {
      const res = await resolvePublicRestaurant(
        restaurantSlug,
        tableSlug,
        tableToken || undefined
      );
      if (seq !== menuRequestSeqRef.current) return;
      setPayload(res);
      if (res.paymentOptions?.cash) {
        setPaymentChoice('cash');
      } else if (res.paymentOptions?.manualMethods && res.paymentOptions.manualMethods.length > 0) {
        setPaymentChoice(res.paymentOptions.manualMethods[0].provider);
      } else {
        const firstOnline = res.paymentOptions?.onlineProviders?.find((p) => p.enabled);
        if (firstOnline) setPaymentChoice(firstOnline.provider);
      }
    } catch (err: any) {
      if (seq !== menuRequestSeqRef.current) return;
      console.error('[RestaurantMenu] Failed to open menu:', {
        restaurantSlug,
        tableSlug,
        code: err?.code,
        message: err?.message,
        error: err,
      });
      setMenuErrorCode(
        err instanceof RestaurantMenuError ? err.code : 'TEMP_UNAVAILABLE'
      );
      setMenuError(err?.message || 'Unable to load this restaurant menu. Please try again.');
    } finally {
      if (seq === menuRequestSeqRef.current) setLoadingMenu(false);
    }
  }, [orderId, restaurantSlug, tableSlug, tableToken]);

  useEffect(() => {
    loadMenu();
    return () => {
      menuRequestSeqRef.current += 1;
    };
  }, [loadMenu]);

  useEffect(() => {
    const isPrivateTableOrOrder = Boolean(orderId || tableSlug);
    if (isPrivateTableOrOrder) {
      applySeoTagsToDocument(
        {
          title: orderId
            ? `Order Tracking | ${navState.restaurantName || 'SB Khush Restaurant'}`
            : `Table Menu | ${payload?.settings.name || payload?.shop.name || 'SB Khush Restaurant'}`,
          description: 'Private dine-in table ordering and order tracking powered by SB Khush.',
          canonicalUrl: `https://sbkhush.com/r/${encodeURIComponent(restaurantSlug)}/menu`,
          siteName: payload?.settings.name || payload?.shop.name || 'SB Khush',
          ogType: 'website',
          noindex: true,
          jsonLd: {},
        },
        false
      );
      return;
    }
    if (!payload) return;
    const tags = buildRestaurantMenuSeoTags({
      restaurantName: payload.settings.name || payload.shop.name,
      restaurantSlug: payload.shop.slug,
      description: payload.settings.description,
      city: payload.settings.city || payload.shop.city,
      address: payload.settings.address,
      phone: payload.settings.contactPhone,
      imageUrl: payload.settings.bannerUrl || payload.settings.logoUrl || payload.shop.logoUrl,
      menuItemCount: payload.menuItems.length,
    });
    applySeoTagsToDocument(tags, false);
  }, [orderId, tableSlug, payload, restaurantSlug, navState.restaurantName]);

  const canOrder = Boolean(payload?.table && payload?.settings?.isAcceptingOrders !== false);

  const availableManualMethods = useMemo(
    () => (payload?.paymentOptions.manualMethods || []).filter((m) => m.enabled),
    [payload]
  );

  const selectedManualAccount = useMemo(
    () => availableManualMethods.find((m) => m.provider === paymentChoice) || null,
    [availableManualMethods, paymentChoice]
  );

  const availableOnlineProviders = useMemo(
    () => (payload?.paymentOptions.onlineProviders || []).filter((p) => p.enabled),
    [payload]
  );

  const hasAnyPaymentOption = Boolean(
    payload &&
      (payload.paymentOptions.cash ||
        availableManualMethods.length > 0 ||
        availableOnlineProviders.length > 0)
  );

  const cartPreview = useMemo(
    () => calculateRestaurantCartPreview(cart, payload?.settings),
    [cart, payload?.settings]
  );

  const simpleQtyByItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of cart) {
      if (line.selectedModifiers.length === 0 && !line.specialInstructions) {
        map.set(line.menuItemId, (map.get(line.menuItemId) || 0) + line.quantity);
      }
    }
    return map;
  }, [cart]);

  const filteredMenuItems = useMemo(() => {
    if (!payload) return [];
    const q = searchQuery.trim().toLowerCase();
    return payload.menuItems.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [payload, searchQuery, selectedCategory]);

  const openCustomizer = (item: RestaurantMenuItem) => {
    if (!payload) return;
    const groups = resolveItemModifierGroups(item, payload.modifierGroups);
    if (groups.length === 0) {
      // Quick add directly when there are no modifiers
      const lineKey = buildCartLineKey(item.id, [], '');
      setCart((prev) => {
        const idx = prev.findIndex((c) => c.lineKey === lineKey);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: Math.min(99, next[idx].quantity + 1) };
          return next;
        }
        return [
          ...prev,
          {
            lineKey,
            menuItemId: item.id,
            name: item.name,
            imageUrl: item.imageUrl,
            basePrice: item.price,
            quantity: 1,
            selectedModifiers: [],
          },
        ];
      });
      return;
    }

    const defaults: Record<string, string[]> = {};
    for (const g of groups) {
      if (g.required && (g.type === 'variant' || g.maxSelect === 1)) {
        const firstAvail = g.options.find((o) => o.isAvailable !== false);
        defaults[g.id] = firstAvail ? [firstAvail.id] : [];
      } else {
        defaults[g.id] = [];
      }
    }
    setCustomSelections(defaults);
    setCustomQty(1);
    setCustomNote('');
    setCustomError(null);
    setCustomItem(item);
  };

  const adjustSimpleItem = (item: RestaurantMenuItem, delta: number) => {
    const lineKey = buildCartLineKey(item.id, [], '');
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.lineKey === lineKey);
      if (idx < 0) return prev;
      const nextQty = prev[idx].quantity + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== idx);
      const next = [...prev];
      next[idx] = { ...next[idx], quantity: Math.min(99, nextQty) };
      return next;
    });
  };

  const updateCartLineQty = (lineKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) =>
          line.lineKey === lineKey
            ? { ...line, quantity: Math.min(99, line.quantity + delta) }
            : line
        )
        .filter((line) => line.quantity > 0)
    );
  };

  const customGroups = useMemo(() => {
    if (!customItem || !payload) return [];
    return resolveItemModifierGroups(customItem, payload.modifierGroups);
  }, [customItem, payload]);

  const customUnitPrice = useMemo(() => {
    if (!customItem) return 0;
    let delta = 0;
    for (const g of customGroups) {
      const chosen = new Set(customSelections[g.id] || []);
      for (const opt of g.options) {
        if (chosen.has(opt.id)) delta = roundPkr(delta + Math.max(0, Number(opt.priceDelta || 0)));
      }
    }
    return roundPkr(Math.max(0, Number(customItem.price || 0)) + delta);
  }, [customItem, customGroups, customSelections]);

  const handleConfirmCustomItem = () => {
    if (!customItem) return;
    const selected: SelectedRestaurantModifier[] = [];
    for (const g of customGroups) {
      const chosenIds = customSelections[g.id] || [];
      const availCount = g.options.filter((o) => o.isAvailable !== false).length;
      const minReq = g.required ? Math.min(Math.max(1, g.minSelect || 1), availCount) : 0;
      const maxAllowed = g.maxSelect > 0 ? g.maxSelect : g.type === 'variant' ? 1 : availCount;
      if (chosenIds.length < minReq) {
        setCustomError(`Please select at least ${minReq} option for "${g.name}".`);
        return;
      }
      if (chosenIds.length > maxAllowed) {
        setCustomError(`You can choose at most ${maxAllowed} option(s) for "${g.name}".`);
        return;
      }
      for (const oid of chosenIds) {
        const opt = g.options.find((o) => o.id === oid && o.isAvailable !== false);
        if (opt) {
          selected.push({
            groupId: g.id,
            groupName: g.name,
            optionId: opt.id,
            optionName: opt.name,
            priceDelta: Math.max(0, roundPkr(Number(opt.priceDelta || 0))),
            type: g.type,
          });
        }
      }
    }

    const cleanNote = customNote.trim().slice(0, 240);
    const lineKey = buildCartLineKey(customItem.id, selected, cleanNote);
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.lineKey === lineKey);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(99, next[idx].quantity + customQty) };
        return next;
      }
      return [
        ...prev,
        {
          lineKey,
          menuItemId: customItem.id,
          name: customItem.name,
          imageUrl: customItem.imageUrl,
          basePrice: customItem.price,
          quantity: customQty,
          selectedModifiers: selected,
          specialInstructions: cleanNote || undefined,
        },
      ];
    });
    setCustomItem(null);
  };

  const validateAndPreviewReceipt = async (
    file: File | undefined,
    setFile: (f: File | null) => void,
    currentPreview: string | null,
    setPreview: (u: string | null) => void,
    setError: (msg: string | null) => void
  ) => {
    if (currentPreview) {
      URL.revokeObjectURL(currentPreview);
      setPreview(null);
    }
    setError(null);
    if (!file) {
      setFile(null);
      return;
    }
    const metaCheck = validateManualReceiptFileMeta({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!metaCheck.ok) {
      setFile(null);
      setError(metaCheck.error);
      return;
    }
    try {
      const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      const magicMime = detectReceiptMimeFromBytes(header);
      if (!magicMime) {
        setFile(null);
        setError('Invalid file content. Upload a genuine JPG, JPEG, PNG, or PDF receipt only.');
        return;
      }
      if (metaCheck.ext === 'pdf' && magicMime !== 'application/pdf') {
        setFile(null);
        setError('File content does not match PDF format.');
        return;
      }
      if (
        (metaCheck.ext === 'jpg' || metaCheck.ext === 'jpeg' || metaCheck.ext === 'png') &&
        magicMime === 'application/pdf'
      ) {
        setFile(null);
        setError('File content is a PDF, not an image.');
        return;
      }
      setFile(file);
      if (magicMime !== 'application/pdf') {
        setPreview(URL.createObjectURL(file));
      }
    } catch {
      setFile(null);
      setError('Could not read the selected file. Please try another screenshot or PDF.');
    }
  };

  const handleCopyManualDetails = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedManualAccount(key);
      showToast('Account details copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedManualAccount((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      showToast('Could not copy automatically. Please copy the account number manually.', 'info');
    }
  };

  const handleResubmitReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !restaurantSlug || !tracking || submittingResub) return;
    setResubError(null);
    if (!trackParam || /^rtr_/.test(trackParam)) {
      setResubError('Please open the full private order link sent when you placed the order to upload a replacement receipt.');
      return;
    }
    const txCheck = validateManualTransactionId(resubTxId);
    if (!txCheck.ok) {
      setResubError(txCheck.error);
      return;
    }
    if (!resubFile) {
      setResubError('Please select your replacement receipt screenshot or PDF.');
      return;
    }
    setSubmittingResub(true);
    setResubProgress(5);
    try {
      const res = await resubmitManualPaymentProof({
        shopSlug: restaurantSlug,
        orderId,
        trackingToken: trackParam,
        transactionId: txCheck.value,
        receiptFile: resubFile,
        onUploadProgress: setResubProgress,
      });
      setTracking(res.tracking);
      setResubTxId('');
      setResubFile(null);
      if (resubPreviewUrl) {
        URL.revokeObjectURL(resubPreviewUrl);
        setResubPreviewUrl(null);
      }
      setResubProgress(0);
      showToast('Replacement receipt uploaded. Status is now Pending Verification.', 'success');
    } catch (err: any) {
      setResubError(err?.message || 'Failed to upload replacement receipt.');
      showToast(err?.message || 'Failed to upload replacement receipt.', 'error');
    } finally {
      setSubmittingResub(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload || !payload.table || cart.length === 0 || submittingOrder) return;
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    if (!cleanName) {
      showToast('Please enter your name.', 'error');
      return;
    }
    if (payload.settings.requireCustomerPhone && !cleanPhone) {
      showToast('Please enter your phone number.', 'error');
      return;
    }
    if (!hasAnyPaymentOption) {
      showToast('No payment method is currently available.', 'error');
      return;
    }

    const isManual = isManualPaymentProvider(paymentChoice);
    if (isManual) {
      if (!selectedManualAccount) {
        showToast('Selected manual payment method is no longer active.', 'error');
        return;
      }
      const txCheck = validateManualTransactionId(manualTxId);
      if (!txCheck.ok) {
        setOrderSubmitError(txCheck.error);
        showToast(txCheck.error, 'error');
        return;
      }
      if (!manualReceiptFile) {
        const msg = 'Please upload your payment receipt screenshot (JPG, JPEG, PNG, or PDF).';
        setManualReceiptError(msg);
        setOrderSubmitError(msg);
        showToast(msg, 'error');
        return;
      }
    }

    setOrderSubmitError(null);
    setSubmittingOrder(true);
    setManualUploadProgress(0);
    try {
      const res = isManual
        ? await submitManualRestaurantOrder({
            shopSlug: payload.shop.slug,
            tableSlug: payload.table.slug,
            tableToken,
            customerName: cleanName,
            customerPhone: cleanPhone || undefined,
            notes: orderNotes.trim() || undefined,
            paymentProvider: paymentChoice as RestaurantManualPaymentProvider,
            transactionId: manualTxId.trim(),
            receiptFile: manualReceiptFile!,
            items: cart.map((line) => ({
              menuItemId: line.menuItemId,
              quantity: line.quantity,
              selectedModifiers: line.selectedModifiers.map((m) => ({
                groupId: m.groupId,
                optionId: m.optionId,
              })),
              specialInstructions: line.specialInstructions,
            })),
            idempotencyKey: idempotencyKeyRef.current,
            onUploadProgress: setManualUploadProgress,
          })
        : await submitPublicRestaurantOrder({
            shopSlug: payload.shop.slug,
            tableSlug: payload.table.slug,
            tableToken,
            customerName: cleanName,
            customerPhone: cleanPhone || undefined,
            notes: orderNotes.trim() || undefined,
            paymentMethod: (paymentChoice === 'cash' ? 'cash' : 'online') as RestaurantPaymentMethod,
            paymentProvider: paymentChoice,
            items: cart.map((line) => ({
              menuItemId: line.menuItemId,
              quantity: line.quantity,
              selectedModifiers: line.selectedModifiers.map((m) => ({
                groupId: m.groupId,
                optionId: m.optionId,
              })),
              specialInstructions: line.specialInstructions,
            })),
            idempotencyKey: idempotencyKeyRef.current,
          });

      if (res.whatsappClickToChatUrl) {
        try {
          window.sessionStorage.setItem(`sbkhush_rwa_${res.orderId}`, res.whatsappClickToChatUrl);
        } catch {
          // Ignore storage errors
        }
      }

      setCart([]);
      saveStoredCart(cartStorageKey, []);
      idempotencyKeyRef.current = generateSecureQrToken(16);
      setManualTxId('');
      setManualReceiptFile(null);
      setManualUploadProgress(0);
      if (manualReceiptPreviewUrl) {
        URL.revokeObjectURL(manualReceiptPreviewUrl);
        setManualReceiptPreviewUrl(null);
      }
      setMobileCartOpen(false);
      setCheckoutStep(false);

      const qs = new URLSearchParams();
      if (tableToken) qs.set('token', tableToken);
      if (res.trackingToken) qs.set('track', res.trackingToken);
      else if (res.trackingId) qs.set('trackingId', res.trackingId);

      const trackingPath = `/r/${encodeURIComponent(payload.shop.slug)}/t/${encodeURIComponent(
        payload.table.slug
      )}/order/${encodeURIComponent(res.orderId)}?${qs.toString()}`;

      if (!isManual && paymentChoice !== 'cash' && res.trackingToken) {
        try {
          const returnUrl = buildAbsoluteAppUrl(`${trackingPath}&paymentReturn=1`);
          const cancelUrl = buildAbsoluteAppUrl(`${trackingPath}&paymentCancel=1`);
          const session = await createOnlineSession({
            shopSlug: payload.shop.slug,
            trackingToken: res.trackingToken,
            provider: paymentChoice as OnlineProvider,
            returnUrl,
            cancelUrl,
          });
          if (session.mode === 'form_post' && session.formFields) {
            submitHiddenPostForm(session.checkoutUrl, session.formFields);
            return;
          }
          window.location.assign(session.checkoutUrl);
          return;
        } catch (gwErr: any) {
          showToast(
            gwErr?.message ||
              'Order placed with pending payment. Online gateway could not start — please pay Cash at your table.',
            'error'
          );
        }
      }

      navigate(trackingPath, {
        replace: true,
        state: {
          tracking: res.tracking,
          whatsappClickToChatUrl: res.whatsappClickToChatUrl,
          restaurantName: payload.settings.name || payload.shop.name,
        },
      });
    } catch (err: any) {
      const msg = err?.message || 'Could not place your order. Please try again.';
      setOrderSubmitError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  // =========================================================================
  // RENDER: ORDER TRACKING VIEW
  // =========================================================================
  if (orderId) {
    const orderAgainUrl =
      tableSlug && tableToken
        ? `/r/${encodeURIComponent(restaurantSlug)}/t/${encodeURIComponent(
            tableSlug
          )}?token=${encodeURIComponent(tableToken)}`
        : `/r/${encodeURIComponent(restaurantSlug)}/menu`;

    const isStopped = tracking?.status === 'cancelled' || tracking?.status === 'rejected';
    const currentStepIdx = tracking ? TRACKING_STEPS.indexOf(tracking.status) : -1;

    return (
      <div className="min-h-screen bg-slate-50 py-6 px-4">
        <div className="max-w-xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <Link
              to={orderAgainUrl}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Menu
            </Link>
            <button
              type="button"
              onClick={() => fetchTracking(false)}
              disabled={refreshingTrack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingTrack ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
          </div>

          {trackingLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#065F46]" />
              Loading your order...
            </div>
          ) : trackingError && !tracking ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
              <h1 className="text-lg font-bold text-slate-900">Order Not Found</h1>
              <p className="text-sm text-slate-600">{trackingError}</p>
              <Link
                to={orderAgainUrl}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold"
              >
                Open Menu
              </Link>
            </div>
          ) : tracking ? (
            <>
              {(paymentReturn || paymentCancel) && tracking.paymentStatus !== 'paid' && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <Info className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>
                    {paymentCancel
                      ? 'Online payment was cancelled or not completed. Your order remains recorded — you may pay by Cash at your table.'
                      : 'Returned from payment gateway. Payment status updates automatically once verified by our server webhook.'}
                  </span>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {navState.restaurantName || 'Order Confirmation'} · {tracking.tableName}
                    </p>
                    <h1 className="text-xl font-bold text-slate-900 mt-0.5">
                      {tracking.orderNumber}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Guest: {tracking.customerFirstName}
                      {tracking.estimatedPrepMinutes && isActiveRestaurantOrderStatus(tracking.status)
                        ? ` · Est. ${tracking.estimatedPrepMinutes} min`
                        : ''}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap ${
                      TRACKING_PAYMENT_BADGE_CLASSES[tracking.paymentStatus] ||
                      'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {RESTAURANT_PAYMENT_STATUS_LABELS[tracking.paymentStatus] || tracking.paymentStatus}
                  </span>
                </div>

                {/* Explicit Payment Confirmation Details */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Order Reference</p>
                    <p className="font-semibold text-slate-900 font-mono mt-0.5">{tracking.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Table</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{tracking.tableName}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Payment Method</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {RESTAURANT_PROVIDER_LABELS[tracking.paymentProvider] || tracking.paymentMethod}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Amount</p>
                    <p className="font-bold text-[#065F46] tabular-nums mt-0.5">
                      {formatPKR(tracking.total)}
                    </p>
                  </div>
                  {tracking.paymentReference && (
                    <div className="col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                      <span className="text-slate-500">Transaction Reference</span>
                      <span className="font-mono font-semibold text-slate-900 break-all">
                        {tracking.paymentReference}
                      </span>
                    </div>
                  )}
                </div>

                {tracking.paymentMethod === 'manual' && tracking.paymentStatus === 'pending_verification' && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <div className="space-y-1">
                      <p className="font-semibold">Payment Proof Received — Pending Verification</p>
                      <p className="text-amber-800 leading-relaxed">
                        Your receipt has been securely submitted to the restaurant. Your order stays unpaid until authorized staff verifies the transfer.
                      </p>
                    </div>
                  </div>
                )}

                {tracking.paymentMethod === 'manual' && tracking.paymentStatus === 'paid' && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#065F46]" />
                    <div className="space-y-0.5">
                      <p className="font-semibold">Payment Verified &amp; Approved</p>
                      <p className="text-emerald-800">
                        Your manual transfer has been confirmed by the restaurant
                        {tracking.paymentVerifiedAt
                          ? ` on ${new Date(tracking.paymentVerifiedAt).toLocaleString()}.`
                          : '.'}
                      </p>
                    </div>
                  </div>
                )}

                {tracking.paymentMethod === 'manual' && tracking.paymentStatus === 'rejected' && (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
                    <div className="flex items-start gap-2.5 text-xs text-rose-900">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <div className="space-y-1">
                        <p className="font-bold text-sm">
                          {tracking.screenshotRequested
                            ? 'New Payment Screenshot Requested'
                            : 'Payment Verification Rejected (Still Unpaid)'}
                        </p>
                        {tracking.paymentRejectionReason && (
                          <p className="text-rose-800">
                            <strong>Reason:</strong> {tracking.paymentRejectionReason}
                          </p>
                        )}
                        <p className="text-rose-700">
                          Upload a clearer or corrected receipt below for this same order — no need to reorder.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleResubmitReceipt} className="space-y-3 pt-2 border-t border-rose-200">
                      <div>
                        <label className="block text-xs font-semibold text-rose-900 mb-1">
                          Transaction ID / Reference Number <span className="text-red-600">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={resubTxId}
                          onChange={(e) => setResubTxId(e.target.value)}
                          placeholder="e.g., TID1234567890"
                          className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-200"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-rose-900 mb-1">
                          Replacement Receipt (JPG, JPEG, PNG, PDF — max 5 MB) <span className="text-red-600">*</span>
                        </label>
                        <label className="flex flex-col items-center justify-center gap-1.5 px-3 py-4 rounded-lg border-2 border-dashed border-rose-300 bg-white hover:bg-rose-50/40 cursor-pointer text-center">
                          <UploadCloud className="w-5 h-5 text-rose-600" />
                          <span className="text-xs font-medium text-slate-700">
                            {resubFile ? resubFile.name : 'Tap to choose screenshot or PDF'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf"
                            className="sr-only"
                            onChange={(e) =>
                              validateAndPreviewReceipt(
                                e.target.files?.[0],
                                setResubFile,
                                resubPreviewUrl,
                                setResubPreviewUrl,
                                setResubError
                              )
                            }
                          />
                        </label>
                        {resubFile && (
                          <div className="mt-2 flex items-center gap-3 p-2 rounded-lg bg-white border border-rose-200">
                            {resubPreviewUrl ? (
                              <img
                                src={resubPreviewUrl}
                                alt="Replacement receipt preview"
                                className="w-14 h-14 object-cover rounded border border-slate-200"
                              />
                            ) : (
                              <div className="w-14 h-14 rounded bg-slate-100 flex items-center justify-center border border-slate-200">
                                <FileText className="w-6 h-6 text-slate-500" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1 text-xs">
                              <p className="font-semibold text-slate-900 truncate">{resubFile.name}</p>
                              <p className="text-slate-500 tabular-nums">
                                {(resubFile.size / 1024).toFixed(0)} KB
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setResubFile(null);
                                if (resubPreviewUrl) {
                                  URL.revokeObjectURL(resubPreviewUrl);
                                  setResubPreviewUrl(null);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-700"
                              aria-label="Remove replacement receipt"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {resubProgress > 0 && submittingResub && (
                        <div className="space-y-1">
                          <div className="h-2 bg-rose-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#065F46] transition-all duration-150"
                              style={{ width: `${resubProgress}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-slate-600 tabular-nums">
                            Uploading receipt… {resubProgress}%
                          </p>
                        </div>
                      )}

                      {resubError && (
                        <p className="text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-lg px-2.5 py-2">
                          {resubError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submittingResub}
                        className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-xs font-semibold hover:bg-[#054E3A] disabled:opacity-60"
                      >
                        {submittingResub && <Loader2 className="w-4 h-4 animate-spin" />}
                        Submit Replacement Receipt
                      </button>
                    </form>
                  </div>
                )}

                {isStopped ? (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-2.5">
                    <XCircle className="w-5 h-5 mt-0.5 shrink-0 text-red-600" />
                    <div className="text-sm">
                      <p className="font-semibold capitalize">Order {tracking.status}</p>
                      {tracking.cancellationReason && (
                        <p className="text-xs mt-1 text-red-800">{tracking.cancellationReason}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <ol className="grid grid-cols-5 gap-1.5 pt-1">
                    {TRACKING_STEPS.map((step, idx) => {
                      const reached = idx <= currentStepIdx;
                      const isCurrent = idx === currentStepIdx;
                      return (
                        <li key={step} className="text-center space-y-1.5">
                          <div
                            className={`h-2 rounded-full ${
                              reached ? 'bg-[#065F46]' : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`text-[11px] leading-tight ${
                              isCurrent
                                ? 'font-bold text-[#065F46]'
                                : reached
                                ? 'font-medium text-slate-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {RESTAURANT_ORDER_STATUS_LABELS[step]}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {tracking.status === 'served' && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0" />
                    Your order has been served. Enjoy your meal!
                  </div>
                )}

                <div className="border-t border-slate-200 pt-4 space-y-2.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Order Summary
                  </h2>
                  {tracking.items.map((item, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="text-slate-900 font-medium">
                          {item.quantity}× {item.name}
                        </p>
                        {item.selectedModifiers.length > 0 && (
                          <p className="text-xs text-slate-500">
                            {item.selectedModifiers.map((m) => m.optionName).join(', ')}
                          </p>
                        )}
                        {item.specialInstructions && (
                          <p className="text-xs text-slate-500 italic">Note: {item.specialInstructions}</p>
                        )}
                      </div>
                      <span className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatPKR(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatPKR(tracking.subtotal)}</span>
                  </div>
                  {tracking.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span className="tabular-nums">−{formatPKR(tracking.discountAmount)}</span>
                    </div>
                  )}
                  {tracking.taxAmount > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Tax</span>
                      <span className="tabular-nums">{formatPKR(tracking.taxAmount)}</span>
                    </div>
                  )}
                  {(tracking.serviceChargeAmount || 0) > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Service Charge</span>
                      <span className="tabular-nums">
                        {formatPKR(tracking.serviceChargeAmount || 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-slate-900 text-base pt-2 border-t border-slate-100">
                    <span>Total</span>
                    <span className="tabular-nums text-[#065F46]">{formatPKR(tracking.total)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                {savedWhatsappUrl && (
                  <a
                    href={savedWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-sm font-semibold hover:bg-emerald-100"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send Copy on WhatsApp
                  </a>
                )}
                <Link
                  to={orderAgainUrl}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A]"
                >
                  Order Again
                </Link>
              </div>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: LOADING / ERROR STATES FOR MENU
  // =========================================================================
  if (loadingMenu) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2 text-[#065F46]" />
        Loading menu...
      </div>
    );
  }

  if (menuError || !payload) {
    const errorTitle =
      menuErrorCode === 'RESTAURANT_NOT_FOUND'
        ? 'Restaurant Not Found'
        : menuErrorCode === 'INVALID_QR_TOKEN'
        ? 'Invalid Table QR Code'
        : menuErrorCode === 'TABLE_INACTIVE'
        ? 'Table Currently Inactive'
        : menuErrorCode === 'RESTAURANT_UNAVAILABLE'
        ? 'Restaurant Unavailable'
        : 'Unable to Load Menu';

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-7 text-center space-y-4">
          <AlertTriangle className="w-9 h-9 text-amber-600 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">{errorTitle}</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {menuError || 'We could not find a restaurant matching this link.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            {menuErrorCode !== 'RESTAURANT_NOT_FOUND' && (
              <button
                type="button"
                onClick={() => loadMenu()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50"
              >
                <RefreshCw className="w-4 h-4" />
                Retry
              </button>
            )}
            {tableSlug && restaurantSlug && (
              <Link
                to={`/r/${encodeURIComponent(restaurantSlug)}/menu`}
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054E3A]"
              >
                Browse Digital Menu Only
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const { settings, table, categories, shop } = payload;
  const displayName = settings.name || shop.name;
  const logoSrc = settings.logoUrl || shop.logoUrl || '';
  const activeTheme = resolveRestaurantTheme(settings);
  const bannerSrc =
    settings.bannerUrl || RESTAURANT_THEME_DEFAULT_BANNERS[activeTheme.id] || '';
  const menuGridClass =
    activeTheme.layout === 'editorial'
      ? 'grid grid-cols-1 gap-3.5 max-w-4xl'
      : activeTheme.layout === 'compact'
      ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3'
      : 'grid grid-cols-1 md:grid-cols-2 gap-3.5';

  const renderCartPanel = () => (
    <div
      className="flex flex-col h-full"
      style={{
        backgroundColor: activeTheme.surfaceBg,
        color: activeTheme.textPrimary,
      }}
    >
      <div
        className="px-4 py-3.5 border-b flex items-center justify-between"
        style={{ borderColor: activeTheme.borderColor }}
      >
        <div>
          <h2 className="text-base font-bold" style={{ color: activeTheme.textPrimary }}>
            {checkoutStep ? 'Confirm Your Order' : 'Your Order'}
          </h2>
          {table && (
            <p className="text-xs" style={{ color: activeTheme.textMuted }}>
              {table.name}
            </p>
          )}
        </div>
        {checkoutStep && (
          <button
            type="button"
            onClick={() => {
              setOrderSubmitError(null);
              setCheckoutStep(false);
            }}
            className="text-xs font-semibold hover:underline"
            style={{ color: activeTheme.priceColor }}
          >
            Edit Cart
          </button>
        )}
      </div>

      {!table ? (
        <div
          className="p-6 text-center text-sm space-y-2"
          style={{ color: activeTheme.textMuted }}
        >
          <UtensilsCrossed className="w-7 h-7 mx-auto opacity-60" />
          <p className="font-medium" style={{ color: activeTheme.textSecondary }}>
            Browse-Only Menu
          </p>
          <p className="text-xs">Scan the QR code printed on your table to place a dine-in order.</p>
        </div>
      ) : cart.length === 0 ? (
        <div
          className="p-6 text-center text-sm space-y-2"
          style={{ color: activeTheme.textMuted }}
        >
          <ShoppingBag className="w-7 h-7 mx-auto opacity-60" />
          <p style={{ color: activeTheme.textSecondary }}>Your cart is empty.</p>
          <p className="text-xs">Tap any dish from the menu to start ordering.</p>
        </div>
      ) : checkoutStep ? (
        <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div
              className="p-3 rounded-lg border text-xs font-medium"
              style={{
                backgroundColor: activeTheme.accentSoftBg,
                borderColor: activeTheme.borderColor,
                color: activeTheme.accentTextColor,
              }}
            >
              Ordering for <strong>{table.name}</strong> ({cartPreview.itemCount} item
              {cartPreview.itemCount === 1 ? '' : 's'})
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: activeTheme.textSecondary }}
              >
                Your Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none"
                style={{
                  backgroundColor: activeTheme.surfaceMutedBg,
                  borderColor: activeTheme.borderColor,
                  color: activeTheme.textPrimary,
                }}
              />
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: activeTheme.textSecondary }}
              >
                Phone Number {settings.requireCustomerPhone && <span className="text-red-500">*</span>}
              </label>
              <input
                type="tel"
                required={Boolean(settings.requireCustomerPhone)}
                maxLength={30}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none"
                style={{
                  backgroundColor: activeTheme.surfaceMutedBg,
                  borderColor: activeTheme.borderColor,
                  color: activeTheme.textPrimary,
                }}
              />
            </div>

            <div>
              <label
                className="block text-xs font-medium mb-1"
                style={{ color: activeTheme.textSecondary }}
              >
                Kitchen / Table Notes (optional)
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Allergies, cutlery request, spice preference..."
                className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none"
                style={{
                  backgroundColor: activeTheme.surfaceMutedBg,
                  borderColor: activeTheme.borderColor,
                  color: activeTheme.textPrimary,
                }}
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold" style={{ color: activeTheme.textSecondary }}>
                Payment Method
              </p>
              {payload.paymentOptions.cash && (
                <label
                  className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer"
                  style={{
                    borderColor: activeTheme.borderColor,
                    backgroundColor: activeTheme.surfaceMutedBg,
                  }}
                >
                  <input
                    type="radio"
                    name="paymentChoice"
                    checked={paymentChoice === 'cash'}
                    onChange={() => setPaymentChoice('cash')}
                    style={{ accentColor: activeTheme.primaryColor }}
                  />
                  <Banknote className="w-4 h-4 shrink-0" style={{ color: activeTheme.priceColor }} />
                  <div className="text-xs">
                    <p className="font-semibold" style={{ color: activeTheme.textPrimary }}>
                      Cash — Pay at Table
                    </p>
                    <p style={{ color: activeTheme.textMuted }}>Settle directly with your server</p>
                  </div>
                </label>
              )}
              {availableManualMethods.map((acc) => {
                const isSelected = paymentChoice === acc.provider;
                return (
                  <label
                    key={acc.provider}
                    className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer"
                    style={{
                      borderColor: isSelected ? activeTheme.primaryColor : activeTheme.borderColor,
                      backgroundColor: isSelected ? activeTheme.accentSoftBg : activeTheme.surfaceMutedBg,
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentChoice"
                      className="mt-0.5"
                      checked={isSelected}
                      onChange={() => {
                        setPaymentChoice(acc.provider);
                        setOrderSubmitError(null);
                      }}
                      style={{ accentColor: activeTheme.primaryColor }}
                    />
                    {acc.provider === 'bank_transfer' ? (
                      <Landmark className="w-4 h-4 shrink-0 mt-0.5" style={{ color: activeTheme.priceColor }} />
                    ) : (
                      <Smartphone className="w-4 h-4 shrink-0 mt-0.5" style={{ color: activeTheme.priceColor }} />
                    )}
                    <div className="text-xs min-w-0">
                      <p className="font-semibold" style={{ color: activeTheme.textPrimary }}>
                        {acc.label}
                      </p>
                      <p style={{ color: activeTheme.textMuted }}>
                        Transfer &amp; upload payment screenshot for verification
                      </p>
                    </div>
                  </label>
                );
              })}

              {selectedManualAccount && (
                <div
                  className="p-3.5 rounded-xl border space-y-3 text-xs"
                  style={{
                    borderColor: activeTheme.borderColor,
                    backgroundColor: activeTheme.surfaceMutedBg,
                    color: activeTheme.textPrimary,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm">{selectedManualAccount.label}</p>
                      {selectedManualAccount.bankName && (
                        <p className="text-[11px]" style={{ color: activeTheme.textMuted }}>
                          Bank: {selectedManualAccount.bankName}
                        </p>
                      )}
                      {!selectedManualAccount.bankName && selectedManualAccount.walletProvider && (
                        <p className="text-[11px]" style={{ color: activeTheme.textMuted }}>
                          Provider: {selectedManualAccount.walletProvider}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyManualDetails(
                          formatManualAccountCopyText(selectedManualAccount, cartPreview.total),
                          selectedManualAccount.provider
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shrink-0"
                      style={{
                        borderColor: activeTheme.borderColor,
                        backgroundColor: activeTheme.surfaceBg,
                        color: activeTheme.textPrimary,
                      }}
                    >
                      {copiedManualAccount === selectedManualAccount.provider ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Account Details
                        </>
                      )}
                    </button>
                  </div>

                  <div
                    className="p-2.5 rounded-lg border space-y-1"
                    style={{
                      borderColor: activeTheme.borderColor,
                      backgroundColor: activeTheme.surfaceBg,
                    }}
                  >
                    <div className="flex justify-between gap-2">
                      <span style={{ color: activeTheme.textMuted }}>Account Title</span>
                      <span className="font-semibold text-right">{selectedManualAccount.accountTitle}</span>
                    </div>
                    {selectedManualAccount.accountNumber && (
                      <div className="flex justify-between gap-2">
                        <span style={{ color: activeTheme.textMuted }}>Account Number</span>
                        <span className="font-mono font-semibold text-right select-all">
                          {selectedManualAccount.accountNumber}
                        </span>
                      </div>
                    )}
                    {selectedManualAccount.iban && (
                      <div className="flex justify-between gap-2">
                        <span style={{ color: activeTheme.textMuted }}>IBAN</span>
                        <span className="font-mono font-semibold text-right break-all select-all">
                          {selectedManualAccount.iban}
                        </span>
                      </div>
                    )}
                    <div
                      className="flex justify-between gap-2 pt-1.5 mt-1 border-t font-bold"
                      style={{ borderColor: activeTheme.borderColor }}
                    >
                      <span>Exact Amount to Send</span>
                      <span className="tabular-nums" style={{ color: activeTheme.priceColor }}>
                        {formatPKR(cartPreview.total)}
                      </span>
                    </div>
                  </div>

                  {selectedManualAccount.instructions && (
                    <p className="text-[11px] leading-relaxed" style={{ color: activeTheme.textSecondary }}>
                      {selectedManualAccount.instructions}
                    </p>
                  )}

                  <div>
                    <label
                      className="block text-xs font-semibold mb-1"
                      style={{ color: activeTheme.textSecondary }}
                    >
                      Transaction ID (TID) / Reference <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={manualTxId}
                      onChange={(e) => {
                        setManualTxId(e.target.value);
                        setOrderSubmitError(null);
                      }}
                      placeholder="Enter TID from your transfer SMS/app"
                      className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none"
                      style={{
                        backgroundColor: activeTheme.surfaceBg,
                        borderColor: activeTheme.borderColor,
                        color: activeTheme.textPrimary,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-semibold mb-1"
                      style={{ color: activeTheme.textSecondary }}
                    >
                      Payment Receipt Screenshot (JPG, PNG, PDF — max 5 MB){' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <label
                      className="flex flex-col items-center justify-center gap-1.5 px-3 py-4 rounded-lg border-2 border-dashed cursor-pointer text-center"
                      style={{
                        borderColor: manualReceiptError ? '#EF4444' : activeTheme.borderColor,
                        backgroundColor: activeTheme.surfaceBg,
                      }}
                    >
                      <UploadCloud className="w-5 h-5" style={{ color: activeTheme.priceColor }} />
                      <span className="text-xs font-medium" style={{ color: activeTheme.textPrimary }}>
                        {manualReceiptFile ? manualReceiptFile.name : 'Tap to upload screenshot or PDF'}
                      </span>
                      <span className="text-[11px]" style={{ color: activeTheme.textMuted }}>
                        Stored privately — visible only to restaurant staff
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf"
                        className="sr-only"
                        onChange={(e) =>
                          validateAndPreviewReceipt(
                            e.target.files?.[0],
                            setManualReceiptFile,
                            manualReceiptPreviewUrl,
                            setManualReceiptPreviewUrl,
                            setManualReceiptError
                          )
                        }
                      />
                    </label>

                    {manualReceiptError && (
                      <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                        {manualReceiptError}
                      </p>
                    )}

                    {manualReceiptFile && (
                      <div
                        className="mt-2 flex items-center gap-2.5 p-2 rounded-lg border"
                        style={{
                          borderColor: activeTheme.borderColor,
                          backgroundColor: activeTheme.surfaceBg,
                        }}
                      >
                        {manualReceiptPreviewUrl ? (
                          <img
                            src={manualReceiptPreviewUrl}
                            alt="Receipt preview"
                            className="w-12 h-12 rounded object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded bg-slate-100 flex items-center justify-center border border-slate-200 shrink-0">
                            <FileText className="w-5 h-5 text-slate-500" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 text-[11px]">
                          <p className="font-semibold truncate" style={{ color: activeTheme.textPrimary }}>
                            {manualReceiptFile.name}
                          </p>
                          <p className="tabular-nums" style={{ color: activeTheme.textMuted }}>
                            {(manualReceiptFile.size / 1024).toFixed(0)} KB · Ready to upload
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setManualReceiptFile(null);
                            if (manualReceiptPreviewUrl) {
                              URL.revokeObjectURL(manualReceiptPreviewUrl);
                              setManualReceiptPreviewUrl(null);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          aria-label="Remove receipt"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] flex items-start gap-1.5" style={{ color: activeTheme.textMuted }}>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                    <span>
                      Uploading a receipt sets status to <strong>Pending Verification</strong>. Payment is marked Paid only after staff verifies the transfer.
                    </span>
                  </p>
                </div>
              )}

              {availableOnlineProviders.map((prov) => (
                <label
                  key={prov.provider}
                  className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer"
                  style={{
                    borderColor: activeTheme.borderColor,
                    backgroundColor: activeTheme.surfaceMutedBg,
                  }}
                >
                  <input
                    type="radio"
                    name="paymentChoice"
                    checked={paymentChoice === prov.provider}
                    onChange={() => setPaymentChoice(prov.provider)}
                    style={{ accentColor: activeTheme.primaryColor }}
                  />
                  <CreditCard className="w-4 h-4 shrink-0" style={{ color: activeTheme.priceColor }} />
                  <div className="text-xs">
                    <p className="font-semibold" style={{ color: activeTheme.textPrimary }}>
                      {prov.label}
                    </p>
                    <p style={{ color: activeTheme.textMuted }}>Secure online redirect</p>
                  </div>
                </label>
              ))}
              {!hasAnyPaymentOption && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  No payment method is currently enabled by this restaurant.
                </p>
              )}
            </div>
          </div>

          <div
            className="p-4 border-t space-y-3"
            style={{
              backgroundColor: activeTheme.surfaceMutedBg,
              borderColor: activeTheme.borderColor,
            }}
          >
            {manualUploadProgress > 0 && submittingOrder && isManualPaymentProvider(paymentChoice) && (
              <div className="space-y-1">
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#065F46] transition-all duration-150"
                    style={{ width: `${manualUploadProgress}%` }}
                  />
                </div>
                <p className="text-[11px] tabular-nums" style={{ color: activeTheme.textMuted }}>
                  Uploading payment proof securely… {manualUploadProgress}%
                </p>
              </div>
            )}
            {orderSubmitError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{orderSubmitError}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold" style={{ color: activeTheme.textPrimary }}>
              <span>Total Payable</span>
              <span className="tabular-nums" style={{ color: activeTheme.priceColor }}>
                {formatPKR(cartPreview.total)}
              </span>
            </div>
            <button
              type="submit"
              disabled={submittingOrder || !hasAnyPaymentOption || !canOrder}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:opacity-50 transition-opacity hover:opacity-95"
              style={{
                backgroundColor: activeTheme.primaryColor,
                color: activeTheme.primaryTextColor,
                borderRadius: activeTheme.buttonRadius,
              }}
            >
              {submittingOrder && <Loader2 className="w-4 h-4 animate-spin" />}
              {orderSubmitError
                ? 'Retry Placing Order'
                : paymentChoice === 'cash'
                ? 'Place Order'
                : isManualPaymentProvider(paymentChoice)
                ? 'Submit Order & Payment Proof'
                : 'Place Order & Pay Online'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div
            className="flex-1 overflow-y-auto divide-y px-4"
            style={{ borderColor: activeTheme.borderColor }}
          >
            {cart.map((line) => {
              const modSum = line.selectedModifiers.reduce((s, m) => s + m.priceDelta, 0);
              const lineTotal = roundPkr((line.basePrice + modSum) * line.quantity);
              return (
                <div
                  key={line.lineKey}
                  className="py-3 space-y-2"
                  style={{ borderColor: activeTheme.borderColor }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold" style={{ color: activeTheme.textPrimary }}>
                        {line.name}
                      </p>
                      {line.selectedModifiers.length > 0 && (
                        <p className="text-xs" style={{ color: activeTheme.textMuted }}>
                          {line.selectedModifiers.map((m) => m.optionName).join(', ')}
                        </p>
                      )}
                      {line.specialInstructions && (
                        <p className="text-xs italic" style={{ color: activeTheme.textMuted }}>
                          Note: {line.specialInstructions}
                        </p>
                      )}
                    </div>
                    <span
                      className="text-sm font-semibold tabular-nums whitespace-nowrap"
                      style={{ color: activeTheme.textPrimary }}
                    >
                      {formatPKR(lineTotal)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${line.name}`}
                      onClick={() => updateCartLineQty(line.lineKey, -1)}
                      className="w-8 h-8 rounded-md border flex items-center justify-center"
                      style={{
                        borderColor: activeTheme.borderColor,
                        color: activeTheme.textPrimary,
                        backgroundColor: activeTheme.surfaceMutedBg,
                      }}
                    >
                      {line.quantity === 1 ? (
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span
                      className="text-sm font-semibold tabular-nums w-6 text-center"
                      style={{ color: activeTheme.textPrimary }}
                    >
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${line.name}`}
                      onClick={() => updateCartLineQty(line.lineKey, 1)}
                      className="w-8 h-8 rounded-md border flex items-center justify-center"
                      style={{
                        borderColor: activeTheme.borderColor,
                        color: activeTheme.textPrimary,
                        backgroundColor: activeTheme.surfaceMutedBg,
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="p-4 border-t space-y-2 text-xs"
            style={{
              backgroundColor: activeTheme.surfaceMutedBg,
              borderColor: activeTheme.borderColor,
              color: activeTheme.textSecondary,
            }}
          >
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPKR(cartPreview.subtotal)}</span>
            </div>
            {cartPreview.discountAmount > 0 && (
              <div className="flex justify-between" style={{ color: activeTheme.accentTextColor }}>
                <span>{settings.discountLabel || 'Discount'}</span>
                <span className="tabular-nums">−{formatPKR(cartPreview.discountAmount)}</span>
              </div>
            )}
            {cartPreview.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>Tax ({settings.taxRatePercent}%)</span>
                <span className="tabular-nums">{formatPKR(cartPreview.taxAmount)}</span>
              </div>
            )}
            {cartPreview.serviceChargeAmount > 0 && (
              <div className="flex justify-between">
                <span>Service ({settings.serviceChargePercent}%)</span>
                <span className="tabular-nums">{formatPKR(cartPreview.serviceChargeAmount)}</span>
              </div>
            )}
            <div
              className="flex justify-between text-sm font-bold pt-2 border-t"
              style={{
                color: activeTheme.textPrimary,
                borderColor: activeTheme.borderColor,
              }}
            >
              <span>Estimated Total</span>
              <span className="tabular-nums" style={{ color: activeTheme.priceColor }}>
                {formatPKR(cartPreview.total)}
              </span>
            </div>
            <button
              type="button"
              disabled={!canOrder}
              onClick={() => {
                setOrderSubmitError(null);
                setCheckoutStep(true);
              }}
              className="w-full min-h-[44px] mt-2 px-4 py-3 text-sm font-semibold disabled:opacity-50 transition-opacity hover:opacity-95"
              style={{
                backgroundColor: activeTheme.primaryColor,
                color: activeTheme.primaryTextColor,
                borderRadius: activeTheme.buttonRadius,
              }}
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const renderDishCard = (item: RestaurantMenuItem) => {
    const groups = resolveItemModifierGroups(item, payload.modifierGroups);
    const hasMods = groups.length > 0;
    const simpleQty = !hasMods ? simpleQtyByItemId.get(item.id) || 0 : 0;
    const disabled = !item.isAvailable || !canOrder;
    const isCompact = activeTheme.layout === 'compact';

    return (
      <article
        key={item.id}
        className={`border p-3.5 flex gap-3.5 justify-between transition-shadow hover:shadow-sm ${
          !item.isAvailable ? 'opacity-65' : ''
        }`}
        style={{
          backgroundColor: activeTheme.surfaceBg,
          borderColor: activeTheme.borderColor,
          borderRadius: activeTheme.cardRadius,
        }}
      >
        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
          <div>
            <h3
              className={`${
                isCompact ? 'text-sm' : 'text-sm sm:text-base'
              } font-semibold leading-snug`}
              style={{ color: activeTheme.textPrimary }}
            >
              {item.name}
            </h3>
            {item.description && (
              <p
                className="text-xs mt-1 line-clamp-2"
                style={{ color: activeTheme.textSecondary }}
              >
                {item.description}
              </p>
            )}
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px]"
              style={{ color: activeTheme.textMuted }}
            >
              {item.prepTimeMinutes && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {item.prepTimeMinutes} min
                </span>
              )}
              {item.spiceLevel && item.spiceLevel !== 'none' && (
                <span
                  className="inline-flex items-center gap-0.5 capitalize"
                  style={{ color: activeTheme.isDark ? '#FDBA74' : '#B45309' }}
                >
                  <Flame className="w-3 h-3" />
                  {item.spiceLevel}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span
              className="text-sm sm:text-base font-bold tabular-nums"
              style={{ color: activeTheme.priceColor }}
            >
              {formatPKR(item.price)}
            </span>

            {!item.isAvailable ? (
              <span
                className="px-2.5 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: activeTheme.surfaceMutedBg,
                  color: activeTheme.textMuted,
                  borderRadius: activeTheme.buttonRadius,
                }}
              >
                Sold Out
              </span>
            ) : !table ? null : simpleQty > 0 ? (
              <div
                className="inline-flex items-center border overflow-hidden"
                style={{
                  borderColor: activeTheme.primaryColor,
                  borderRadius: activeTheme.buttonRadius,
                }}
              >
                <button
                  type="button"
                  aria-label={`Remove one ${item.name}`}
                  onClick={() => adjustSimpleItem(item, -1)}
                  className="w-9 h-9 flex items-center justify-center"
                  style={{ color: activeTheme.priceColor }}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span
                  className="w-7 text-center text-xs font-bold tabular-nums"
                  style={{ color: activeTheme.textPrimary }}
                >
                  {simpleQty}
                </span>
                <button
                  type="button"
                  aria-label={`Add one ${item.name}`}
                  onClick={() => adjustSimpleItem(item, 1)}
                  className="w-9 h-9 flex items-center justify-center"
                  style={{ color: activeTheme.priceColor }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => openCustomizer(item)}
                className="min-h-[38px] inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold disabled:opacity-50 transition-opacity hover:opacity-95 whitespace-nowrap"
                style={{
                  backgroundColor: activeTheme.primaryColor,
                  color: activeTheme.primaryTextColor,
                  borderRadius: activeTheme.buttonRadius,
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                {hasMods ? 'Customize' : 'Add'}
              </button>
            )}
          </div>
        </div>

        {item.imageUrl && (
          <SafeImage
            src={item.imageUrl}
            alt={item.name}
            className={`${
              isCompact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28'
            } object-cover shrink-0`}
            style={{
              borderRadius: activeTheme.cardRadius,
              backgroundColor: activeTheme.surfaceMutedBg,
            }}
          />
        )}
      </article>
    );
  };

  return (
    <div
      className="min-h-screen pb-24 lg:pb-10 overflow-x-hidden"
      style={{
        backgroundColor: activeTheme.pageBg,
        color: activeTheme.textPrimary,
        fontFamily: activeTheme.bodyFont,
      }}
    >
      {/* Header / Banner */}
      <header
        className={`relative overflow-hidden ${bannerSrc ? 'h-52 sm:h-64' : 'py-8 sm:py-10'}`}
        style={{ backgroundColor: activeTheme.headerBg }}
      >
        {bannerSrc && (
          <SafeImage
            src={bannerSrc}
            alt={`${displayName} banner`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0"
          style={{ background: activeTheme.headerOverlayGradient }}
        />
        <div
          className={`relative max-w-7xl mx-auto px-4 sm:px-6 ${
            bannerSrc ? 'h-full flex flex-col justify-end pb-6' : ''
          }`}
        >
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {logoSrc && (
                <SafeImage
                  src={logoSrc}
                  alt={displayName}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover bg-white border border-white/30 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div
                  className="text-xs font-semibold mb-0.5"
                  style={{ color: activeTheme.headerSubtextColor }}
                >
                  {table ? `Dining at ${table.name}` : 'Browse-Only Digital Menu'}
                </div>
                <h1
                  className="text-2xl sm:text-4xl font-bold tracking-tight truncate leading-tight"
                  style={{
                    color: activeTheme.headerTextColor,
                    fontFamily: activeTheme.displayFont,
                  }}
                >
                  {displayName}
                </h1>
                <p className="text-xs sm:text-sm text-white/85 line-clamp-1 mt-0.5">
                  {settings.description || activeTheme.tagline}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowInfo((v) => !v)}
              aria-label="Restaurant information"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold border border-white/25 whitespace-nowrap"
            >
              <Info className="w-4 h-4" />
              <span className="hidden sm:inline">Info</span>
            </button>
          </div>
        </div>
      </header>

      {/* Optional Active Discount Promo Banner */}
      {settings.discountType !== 'none' && settings.discountValue > 0 && (
        <div
          className="text-xs font-semibold"
          style={{
            backgroundColor: activeTheme.promoBannerBg,
            color: activeTheme.promoBannerText,
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-center sm:justify-start gap-2">
            <span>
              {settings.discountLabel || 'Special Offer'}:{' '}
              {settings.discountType === 'percentage'
                ? `${settings.discountValue}% off dine-in orders`
                : `Rs. ${settings.discountValue} off dine-in orders`}
            </span>
          </div>
        </div>
      )}

      {showInfo && (
        <div
          className="border-b"
          style={{
            backgroundColor: activeTheme.surfaceBg,
            borderColor: activeTheme.borderColor,
          }}
        >
          <div
            className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap gap-x-6 gap-y-2 text-xs"
            style={{ color: activeTheme.textSecondary }}
          >
            {settings.openingHours && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" style={{ color: activeTheme.priceColor }} />
                {settings.openingHours}
              </span>
            )}
            {settings.contactPhone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" style={{ color: activeTheme.priceColor }} />
                {settings.contactPhone}
              </span>
            )}
            {(settings.address || settings.city) && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" style={{ color: activeTheme.priceColor }} />
                {[settings.address, settings.city].filter(Boolean).join(', ')}
              </span>
            )}
          </div>
        </div>
      )}

      {!settings.isAcceptingOrders && (
        <div className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 text-xs font-medium text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            This restaurant is temporarily not accepting new table orders. You can still browse the menu.
          </div>
        </div>
      )}

      {/* Compact Sticky Search & Category Bar */}
      <div
        className="sticky top-0 z-20 border-b backdrop-blur"
        style={{
          backgroundColor: activeTheme.isDark ? 'rgba(26,26,31,0.95)' : 'rgba(255,255,255,0.95)',
          borderColor: activeTheme.borderColor,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-3">
          <div className="relative w-36 sm:w-60 shrink-0">
            <Search
              className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: activeTheme.textMuted }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes..."
              aria-label="Search menu"
              className="w-full pl-8 pr-2.5 py-1.5 border text-xs sm:text-sm focus:outline-none"
              style={{
                backgroundColor: activeTheme.surfaceMutedBg,
                borderColor: activeTheme.borderColor,
                color: activeTheme.textPrimary,
                borderRadius: activeTheme.buttonRadius,
              }}
            />
          </div>
          <nav
            aria-label="Menu categories"
            className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="px-3 py-1.5 text-xs font-semibold whitespace-nowrap border transition-colors"
              style={
                selectedCategory === 'all'
                  ? {
                      backgroundColor: activeTheme.primaryColor,
                      color: activeTheme.primaryTextColor,
                      borderColor: activeTheme.primaryColor,
                      borderRadius: activeTheme.buttonRadius,
                    }
                  : {
                      backgroundColor: activeTheme.surfaceBg,
                      color: activeTheme.textSecondary,
                      borderColor: activeTheme.borderColor,
                      borderRadius: activeTheme.buttonRadius,
                    }
              }
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className="px-3 py-1.5 text-xs font-semibold whitespace-nowrap border transition-colors"
                style={
                  selectedCategory === cat.id
                    ? {
                        backgroundColor: activeTheme.primaryColor,
                        color: activeTheme.primaryTextColor,
                        borderColor: activeTheme.primaryColor,
                        borderRadius: activeTheme.buttonRadius,
                      }
                    : {
                        backgroundColor: activeTheme.surfaceBg,
                        color: activeTheme.textSecondary,
                        borderColor: activeTheme.borderColor,
                        borderRadius: activeTheme.buttonRadius,
                      }
                }
              >
                {cat.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content + Desktop Sticky Cart */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:grid lg:grid-cols-[1fr_360px] lg:gap-8 items-start">
        <div className="space-y-8 min-w-0">
          {filteredMenuItems.length === 0 ? (
            <div
              className="border p-12 text-center space-y-2"
              style={{
                backgroundColor: activeTheme.surfaceBg,
                borderColor: activeTheme.borderColor,
                borderRadius: activeTheme.cardRadius,
                color: activeTheme.textMuted,
              }}
            >
              <UtensilsCrossed className="w-8 h-8 mx-auto opacity-50" />
              <p className="text-sm font-medium" style={{ color: activeTheme.textSecondary }}>
                {payload.menuItems.length === 0
                  ? 'Menu items have not been added yet.'
                  : 'No dishes match your search.'}
              </p>
            </div>
          ) : selectedCategory === 'all' && !searchQuery.trim() && categories.length > 0 ? (
            <>
              {categories.map((cat) => {
                const items = filteredMenuItems.filter((it) => it.categoryId === cat.id);
                if (items.length === 0) return null;
                return (
                  <section key={cat.id} className="space-y-3">
                    <div
                      className="pb-1.5 border-b"
                      style={{ borderColor: activeTheme.borderColor }}
                    >
                      <h2
                        className="text-xl font-bold"
                        style={{
                          color: activeTheme.textPrimary,
                          fontFamily: activeTheme.displayFont,
                        }}
                      >
                        {cat.name}
                      </h2>
                      {cat.description && (
                        <p className="text-xs mt-0.5" style={{ color: activeTheme.textMuted }}>
                          {cat.description}
                        </p>
                      )}
                    </div>
                    <div className={menuGridClass}>{items.map(renderDishCard)}</div>
                  </section>
                );
              })}
              {(() => {
                const catIds = new Set(categories.map((c) => c.id));
                const uncategorized = filteredMenuItems.filter((it) => !catIds.has(it.categoryId));
                if (uncategorized.length === 0) return null;
                return (
                  <section className="space-y-3">
                    <h2
                      className="text-xl font-bold"
                      style={{
                        color: activeTheme.textPrimary,
                        fontFamily: activeTheme.displayFont,
                      }}
                    >
                      More Items
                    </h2>
                    <div className={menuGridClass}>{uncategorized.map(renderDishCard)}</div>
                  </section>
                );
              })()}
            </>
          ) : (
            <div className={menuGridClass}>{filteredMenuItems.map(renderDishCard)}</div>
          )}
        </div>

        {/* Desktop Sticky Cart Sidebar */}
        <aside
          className="hidden lg:flex flex-col sticky top-20 max-h-[calc(100vh-6rem)] border overflow-hidden"
          style={{
            backgroundColor: activeTheme.surfaceBg,
            borderColor: activeTheme.borderColor,
            borderRadius: activeTheme.cardRadius,
          }}
        >
          {renderCartPanel()}
        </aside>
      </main>

      {/* Mobile Sticky Bottom Cart Bar */}
      {table && cartPreview.itemCount > 0 && (
        <div
          className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t px-4 py-2.5 shadow-lg"
          style={{
            backgroundColor: activeTheme.surfaceBg,
            borderColor: activeTheme.borderColor,
          }}
        >
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold flex items-center justify-between"
            style={{
              backgroundColor: activeTheme.primaryColor,
              color: activeTheme.primaryTextColor,
              borderRadius: activeTheme.buttonRadius,
            }}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              View Cart · {cartPreview.itemCount} item{cartPreview.itemCount === 1 ? '' : 's'}
            </span>
            <span className="tabular-nums">{formatPKR(cartPreview.total)}</span>
          </button>
        </div>
      )}

      {/* Mobile Cart Sheet Modal */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/55 flex items-end">
          <div
            className="w-full max-h-[90vh] rounded-t-2xl overflow-hidden flex flex-col relative"
            style={{ backgroundColor: activeTheme.surfaceBg }}
          >
            <button
              type="button"
              aria-label="Close cart"
              onClick={() => setMobileCartOpen(false)}
              className="absolute right-3 top-3 z-10 p-2 rounded-lg"
              style={{ color: activeTheme.textMuted }}
            >
              <X className="w-5 h-5" />
            </button>
            {renderCartPanel()}
          </div>
        </div>
      )}

      {/* Dish Customization Modal */}
      {customItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="w-full sm:max-w-lg max-h-[90vh] rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            style={{
              backgroundColor: activeTheme.surfaceBg,
              color: activeTheme.textPrimary,
            }}
          >
            <div className="relative">
              {customItem.imageUrl && (
                <SafeImage
                  src={customItem.imageUrl}
                  alt={customItem.name}
                  className="w-full h-44 object-cover"
                  style={{ backgroundColor: activeTheme.surfaceMutedBg }}
                />
              )}
              <button
                type="button"
                aria-label="Close"
                onClick={() => setCustomItem(null)}
                className="absolute right-3 top-3 w-9 h-9 rounded-full bg-white/95 border border-slate-200 flex items-center justify-center text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <h2
                  className="text-lg font-bold"
                  style={{
                    color: activeTheme.textPrimary,
                    fontFamily: activeTheme.displayFont,
                  }}
                >
                  {customItem.name}
                </h2>
                {customItem.description && (
                  <p className="text-xs mt-1" style={{ color: activeTheme.textSecondary }}>
                    {customItem.description}
                  </p>
                )}
                <p
                  className="text-sm font-bold mt-1.5 tabular-nums"
                  style={{ color: activeTheme.priceColor }}
                >
                  {formatPKR(customItem.price)}
                </p>
              </div>

              {customError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {customError}
                </div>
              )}

              {customGroups.map((group) => {
                const isSingle = group.type === 'variant' || group.maxSelect === 1;
                const chosen = customSelections[group.id] || [];
                return (
                  <div
                    key={group.id}
                    className="space-y-2 border-t pt-4"
                    style={{ borderColor: activeTheme.borderColor }}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold" style={{ color: activeTheme.textPrimary }}>
                        {group.name}
                      </h3>
                      <span className="text-[11px] font-medium" style={{ color: activeTheme.textMuted }}>
                        {group.required ? 'Required' : 'Optional'}
                        {!isSingle && group.maxSelect > 0 ? ` · Max ${group.maxSelect}` : ''}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {group.options
                        .filter((o) => o.isAvailable !== false)
                        .map((opt) => {
                          const checked = chosen.includes(opt.id);
                          return (
                            <label
                              key={opt.id}
                              className="flex items-center justify-between gap-3 p-2.5 rounded-lg border cursor-pointer"
                              style={{
                                borderColor: checked
                                  ? activeTheme.primaryColor
                                  : activeTheme.borderColor,
                                backgroundColor: activeTheme.surfaceMutedBg,
                              }}
                            >
                              <span
                                className="flex items-center gap-2.5 text-sm"
                                style={{ color: activeTheme.textPrimary }}
                              >
                                <input
                                  type={isSingle ? 'radio' : 'checkbox'}
                                  name={`mod_${group.id}`}
                                  checked={checked}
                                  onChange={() => {
                                    setCustomError(null);
                                    setCustomSelections((prev) => {
                                      const cur = prev[group.id] || [];
                                      if (isSingle) return { ...prev, [group.id]: [opt.id] };
                                      if (cur.includes(opt.id)) {
                                        return { ...prev, [group.id]: cur.filter((id) => id !== opt.id) };
                                      }
                                      if (group.maxSelect > 0 && cur.length >= group.maxSelect) {
                                        return prev;
                                      }
                                      return { ...prev, [group.id]: [...cur, opt.id] };
                                    });
                                  }}
                                  style={{ accentColor: activeTheme.primaryColor }}
                                />
                                {opt.name}
                              </span>
                              {opt.priceDelta > 0 && (
                                <span
                                  className="text-xs font-semibold tabular-nums"
                                  style={{ color: activeTheme.textSecondary }}
                                >
                                  +{formatPKR(opt.priceDelta)}
                                </span>
                              )}
                            </label>
                          );
                        })}
                    </div>
                  </div>
                );
              })}

              <div className="border-t pt-4" style={{ borderColor: activeTheme.borderColor }}>
                <label
                  className="block text-xs font-medium mb-1"
                  style={{ color: activeTheme.textSecondary }}
                >
                  Special Instructions (optional)
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="e.g., Less spicy, no onions"
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none"
                  style={{
                    backgroundColor: activeTheme.surfaceMutedBg,
                    borderColor: activeTheme.borderColor,
                    color: activeTheme.textPrimary,
                  }}
                />
              </div>
            </div>

            <div
              className="p-4 border-t flex items-center gap-3"
              style={{
                backgroundColor: activeTheme.surfaceMutedBg,
                borderColor: activeTheme.borderColor,
              }}
            >
              <div
                className="inline-flex items-center border overflow-hidden"
                style={{
                  backgroundColor: activeTheme.surfaceBg,
                  borderColor: activeTheme.borderColor,
                  borderRadius: activeTheme.buttonRadius,
                }}
              >
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setCustomQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-11 flex items-center justify-center"
                  style={{ color: activeTheme.textPrimary }}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span
                  className="w-8 text-center text-sm font-bold tabular-nums"
                  style={{ color: activeTheme.textPrimary }}
                >
                  {customQty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setCustomQty((q) => Math.min(99, q + 1))}
                  className="w-10 h-11 flex items-center justify-center"
                  style={{ color: activeTheme.textPrimary }}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleConfirmCustomItem}
                className="flex-1 min-h-[44px] px-4 py-3 text-sm font-semibold flex items-center justify-between transition-opacity hover:opacity-95"
                style={{
                  backgroundColor: activeTheme.primaryColor,
                  color: activeTheme.primaryTextColor,
                  borderRadius: activeTheme.buttonRadius,
                }}
              >
                <span>Add to Cart</span>
                <span className="tabular-nums">{formatPKR(roundPkr(customUnitPrice * customQty))}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
