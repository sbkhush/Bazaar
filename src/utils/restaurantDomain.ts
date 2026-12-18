import type {
  RestaurantAdminConfig,
  RestaurantCartItem,
  RestaurantCategory,
  RestaurantDiscountType,
  RestaurantMenuItem,
  RestaurantModifierGroup,
  RestaurantModifierOption,
  RestaurantOrder,
  RestaurantOrderItemSnapshot,
  RestaurantOrderStatus,
  RestaurantPayment,
  RestaurantSettings,
  RestaurantTable,
  SelectedRestaurantModifier,
} from '../types/restaurant';

export const DEFAULT_RESTAURANT_MAX_TABLES = 500;
export const MAX_ALLOWED_RESTAURANT_TABLES = 500;
export const DEFAULT_INITIAL_TABLE_COUNT = 10;

export const VALID_RESTAURANT_ORDER_TRANSITIONS: Record<
  RestaurantOrderStatus,
  RestaurantOrderStatus[]
> = {
  new: ['accepted', 'rejected', 'cancelled'],
  accepted: ['preparing', 'ready', 'cancelled'],
  rejected: [],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: [],
  cancelled: [],
};

export const ACTIVE_RESTAURANT_ORDER_STATUSES: RestaurantOrderStatus[] = [
  'new',
  'accepted',
  'preparing',
  'ready',
];

export const TERMINAL_RESTAURANT_ORDER_STATUSES: RestaurantOrderStatus[] = [
  'rejected',
  'served',
  'cancelled',
];

export const RESTAURANT_ORDER_STATUS_LABELS: Record<RestaurantOrderStatus, string> = {
  new: 'New',
  accepted: 'Accepted',
  rejected: 'Rejected',
  preparing: 'Preparing',
  ready: 'Ready',
  served: 'Served',
  cancelled: 'Cancelled',
};

export function canTransitionRestaurantOrderStatus(
  from: RestaurantOrderStatus,
  to: RestaurantOrderStatus
): boolean {
  if (from === to) return false;
  return (VALID_RESTAURANT_ORDER_TRANSITIONS[from] || []).includes(to);
}

export function isActiveRestaurantOrderStatus(status: RestaurantOrderStatus): boolean {
  return ACTIVE_RESTAURANT_ORDER_STATUSES.includes(status);
}

export function roundPkr(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function sanitizeRestaurantSlug(raw: string, fallback = 'item'): string {
  const cleaned = String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

export function sanitizeRestaurantText(raw: unknown, maxLen = 200): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function formatTableNumberName(index1Based: number): string {
  const num = Math.max(1, Math.floor(index1Based));
  return `Table ${String(num).padStart(2, '0')}`;
}

export function formatTableSlug(index1Based: number): string {
  const num = Math.max(1, Math.floor(index1Based));
  return `table-${String(num).padStart(2, '0')}`;
}

export function getEffectiveRestaurantAdminConfig(
  config?: Partial<RestaurantAdminConfig> | null
): RestaurantAdminConfig {
  const maxTablesRaw = Number(config?.maxTables);
  const maxTables =
    Number.isFinite(maxTablesRaw) && maxTablesRaw >= 1
      ? Math.min(MAX_ALLOWED_RESTAURANT_TABLES, Math.floor(maxTablesRaw))
      : DEFAULT_RESTAURANT_MAX_TABLES;

  return {
    enabled: config?.enabled !== false,
    maxTables,
    onlinePaymentsEnabled: Boolean(config?.onlinePaymentsEnabled),
    whatsappEnabled: config?.whatsappEnabled !== false,
    updatedAt: config?.updatedAt,
    updatedBy: config?.updatedBy,
  };
}

export function buildDefaultRestaurantSettings(params: {
  shopId: string;
  name: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
  city?: string;
  logoUrl?: string;
  nowIso?: string;
}): RestaurantSettings {
  const nowIso = params.nowIso || new Date().toISOString();
  return {
    id: 'general',
    shopId: params.shopId,
    name: sanitizeRestaurantText(params.name || 'Restaurant', 120),
    description: '',
    logoUrl: params.logoUrl || '',
    bannerUrl: '',
    openingHours: 'Mon – Sun: 12:00 PM – 12:00 AM',
    contactPhone: sanitizeRestaurantText(params.contactPhone || '', 30),
    contactEmail: sanitizeRestaurantText(params.contactEmail || '', 120),
    address: sanitizeRestaurantText(params.address || '', 240),
    city: sanitizeRestaurantText(params.city || '', 80),
    currency: 'PKR',
    currencySymbol: 'Rs.',
    taxRatePercent: 0,
    serviceChargePercent: 0,
    discountType: 'none',
    discountValue: 0,
    discountLabel: '',
    isAcceptingOrders: true,
    cashEnabled: true,
    enabledOnlineProviders: [],
    whatsappOrderNumber: sanitizeRestaurantText(params.contactPhone || '', 30),
    whatsappFallbackEnabled: true,
    requireCustomerPhone: false,
    estimatedPrepMinutes: 20,
    receiptFooterNote: 'Thank you for dining with us!',
    primaryColor: '#065F46',
    updatedAt: nowIso,
  };
}

export interface InitialTableDraft {
  id: string;
  shopId: string;
  name: string;
  slug: string;
  qrToken: string;
  qrTokenHash: string;
  isActive: boolean;
  capacity: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export function buildInitialRestaurantTables(params: {
  shopId: string;
  count?: number;
  generateToken: (index: number) => string;
  hashToken: (token: string) => string;
  nowIso?: string;
  existingSlugs?: Set<string>;
}): InitialTableDraft[] {
  const count = Math.max(
    1,
    Math.min(MAX_ALLOWED_RESTAURANT_TABLES, Math.floor(params.count ?? DEFAULT_INITIAL_TABLE_COUNT))
  );
  const nowIso = params.nowIso || new Date().toISOString();
  const existing = params.existingSlugs || new Set<string>();
  const tables: InitialTableDraft[] = [];

  for (let i = 1; i <= count; i++) {
    const slug = formatTableSlug(i);
    if (existing.has(slug)) continue;
    const qrToken = params.generateToken(i);
    const qrTokenHash = params.hashToken(qrToken);
    tables.push({
      id: `tbl_${slug}`,
      shopId: params.shopId,
      name: formatTableNumberName(i),
      slug,
      qrToken,
      qrTokenHash,
      isActive: true,
      capacity: 4,
      sortOrder: i,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return tables;
}

export function formatRestaurantTokenDocId(qrTokenHash: string): string {
  const clean = String(qrTokenHash || '').trim().toLowerCase().replace(/^rtk_/, '');
  return `rtk_${clean}`;
}

export function formatRestaurantTrackingDocId(trackingTokenHash: string): string {
  const clean = String(trackingTokenHash || '').trim().toLowerCase().replace(/^rtr_/, '');
  return `rtr_${clean}`;
}

export function buildRestaurantTableQrUrl(params: {
  origin: string;
  basePath?: string;
  shopSlug: string;
  tableSlug: string;
  qrToken: string;
}): string {
  const cleanOrigin = String(params.origin || 'https://sbkhush.com').replace(/\/+$/, '');
  const rawBase = String(params.basePath || '').trim();
  const cleanBase =
    rawBase && rawBase !== '/' && rawBase !== './'
      ? `/${rawBase.replace(/^\/+|\/+$/g, '')}`
      : '';
  const shop = encodeURIComponent(sanitizeRestaurantSlug(params.shopSlug, 'restaurant'));
  const table = encodeURIComponent(sanitizeRestaurantSlug(params.tableSlug, 'table-01'));
  const token = encodeURIComponent(String(params.qrToken || '').trim());
  return `${cleanOrigin}${cleanBase}/r/${shop}/t/${table}?token=${token}`;
}

export function buildRestaurantMenuUrl(params: {
  origin: string;
  basePath?: string;
  shopSlug: string;
}): string {
  const cleanOrigin = String(params.origin || 'https://sbkhush.com').replace(/\/+$/, '');
  const rawBase = String(params.basePath || '').trim();
  const cleanBase =
    rawBase && rawBase !== '/' && rawBase !== './'
      ? `/${rawBase.replace(/^\/+|\/+$/g, '')}`
      : '';
  const shop = encodeURIComponent(sanitizeRestaurantSlug(params.shopSlug, 'restaurant'));
  return `${cleanOrigin}${cleanBase}/r/${shop}/menu`;
}

export function buildCartLineKey(
  menuItemId: string,
  selectedModifiers: SelectedRestaurantModifier[],
  specialInstructions?: string
): string {
  const modKey = [...selectedModifiers]
    .sort((a, b) => `${a.groupId}:${a.optionId}`.localeCompare(`${b.groupId}:${b.optionId}`))
    .map((m) => `${m.groupId}:${m.optionId}`)
    .join('|');
  const noteKey = sanitizeRestaurantText(specialInstructions || '', 200).toLowerCase();
  return `${menuItemId}__${modKey}__${noteKey}`;
}

export interface RequestedOrderLineInput {
  menuItemId: string;
  quantity: number;
  selectedModifiers?: Array<{
    groupId: string;
    optionId: string;
  }>;
  specialInstructions?: string;
}

export interface AuthoritativeTotalsResult {
  items: RestaurantOrderItemSnapshot[];
  subtotal: number;
  discountType: RestaurantDiscountType;
  discountValue: number;
  discountAmount: number;
  discountLabel?: string;
  taxRatePercent: number;
  taxAmount: number;
  serviceChargePercent: number;
  serviceChargeAmount: number;
  total: number;
}

function getAllModifierGroupsForItem(
  item: RestaurantMenuItem,
  groupsById: Map<string, RestaurantModifierGroup>
): RestaurantModifierGroup[] {
  const groups: RestaurantModifierGroup[] = [];
  for (const gid of item.modifierGroupIds || []) {
    const g = groupsById.get(gid);
    if (g && g.isActive !== false) {
      groups.push(g);
    }
  }
  if (item.inlineVariants && item.inlineVariants.length > 0) {
    groups.push({
      id: `inline_variant_${item.id}`,
      shopId: item.shopId,
      name: 'Size / Variant',
      type: 'variant',
      required: true,
      minSelect: 1,
      maxSelect: 1,
      options: item.inlineVariants,
      isActive: true,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  }
  if (item.inlineAddons && item.inlineAddons.length > 0) {
    groups.push({
      id: `inline_addon_${item.id}`,
      shopId: item.shopId,
      name: 'Add-ons',
      type: 'addon',
      required: false,
      minSelect: 0,
      maxSelect: item.inlineAddons.length,
      options: item.inlineAddons,
      isActive: true,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  }
  return groups;
}

export function resolveItemModifierGroups(
  item: RestaurantMenuItem,
  allGroups: RestaurantModifierGroup[]
): RestaurantModifierGroup[] {
  const map = new Map<string, RestaurantModifierGroup>();
  for (const g of allGroups) map.set(g.id, g);
  return getAllModifierGroupsForItem(item, map);
}

/**
 * Authoritative server-side order pricing engine.
 * Ignores any client-submitted prices, calculates exact totals from Firestore catalog records,
 * enforces availability and required variant/modifier constraints, and produces immutable snapshots.
 */
export function calculateAuthoritativeRestaurantOrder(params: {
  requestedLines: RequestedOrderLineInput[];
  menuItemsById: Map<string, RestaurantMenuItem>;
  modifierGroupsById: Map<string, RestaurantModifierGroup>;
  settings: Pick<
    RestaurantSettings,
    'taxRatePercent' | 'serviceChargePercent' | 'discountType' | 'discountValue' | 'discountLabel'
  >;
}): AuthoritativeTotalsResult {
  const { requestedLines, menuItemsById, modifierGroupsById, settings } = params;

  if (!Array.isArray(requestedLines) || requestedLines.length === 0) {
    throw new Error('Your order must contain at least one menu item.');
  }
  if (requestedLines.length > 100) {
    throw new Error('Maximum 100 line items per order.');
  }

  const snapshots: RestaurantOrderItemSnapshot[] = [];
  let subtotal = 0;

  for (const line of requestedLines) {
    const menuItemId = String(line?.menuItemId || '').trim();
    const quantity = Math.floor(Number(line?.quantity));
    if (!menuItemId || !Number.isFinite(quantity) || quantity < 1 || quantity > 99) {
      throw new Error('Each item must have a valid quantity between 1 and 99.');
    }

    const menuItem = menuItemsById.get(menuItemId);
    if (!menuItem || menuItem.isActive === false) {
      throw new Error(`A selected menu item (${menuItemId}) is no longer available.`);
    }
    if (!menuItem.isAvailable) {
      throw new Error(`"${menuItem.name}" is currently out of stock.`);
    }

    const basePrice = Math.max(0, roundPkr(Number(menuItem.price || 0)));
    const allowedGroups = getAllModifierGroupsForItem(menuItem, modifierGroupsById);
    const allowedGroupsMap = new Map<string, RestaurantModifierGroup>();
    for (const g of allowedGroups) allowedGroupsMap.set(g.id, g);

    const requestedMods = Array.isArray(line.selectedModifiers) ? line.selectedModifiers : [];
    const selectedByGroup = new Map<string, Set<string>>();
    const resolvedModifiers: SelectedRestaurantModifier[] = [];
    let modifiersTotalPerUnit = 0;

    for (const reqMod of requestedMods) {
      const groupId = String(reqMod?.groupId || '').trim();
      const optionId = String(reqMod?.optionId || '').trim();
      const group = allowedGroupsMap.get(groupId);
      if (!group) {
        throw new Error(`Invalid option group selected for "${menuItem.name}".`);
      }
      const option = (group.options || []).find((o: RestaurantModifierOption) => o.id === optionId);
      if (!option || option.isAvailable === false) {
        throw new Error(`An option for "${menuItem.name}" is unavailable.`);
      }
      const chosen = selectedByGroup.get(groupId) || new Set<string>();
      if (chosen.has(optionId)) continue;
      chosen.add(optionId);
      selectedByGroup.set(groupId, chosen);

      const priceDelta = roundPkr(Math.max(0, Number(option.priceDelta || 0)));
      modifiersTotalPerUnit = roundPkr(modifiersTotalPerUnit + priceDelta);
      resolvedModifiers.push({
        groupId: group.id,
        groupName: group.name,
        optionId: option.id,
        optionName: option.name,
        priceDelta,
        type: group.type,
      });
    }

    for (const group of allowedGroups) {
      const count = selectedByGroup.get(group.id)?.size || 0;
      const availableOptionsCount = (group.options || []).filter((o) => o.isAvailable !== false).length;
      const minRequired = group.required
        ? Math.min(Math.max(1, Number(group.minSelect || 1)), availableOptionsCount)
        : Math.max(0, Number(group.minSelect || 0));
      const maxAllowed =
        Number(group.maxSelect) > 0
          ? Number(group.maxSelect)
          : group.type === 'variant'
          ? 1
          : Math.max(1, availableOptionsCount);

      if (count < minRequired) {
        throw new Error(`Please choose ${minRequired} option for "${group.name}" on "${menuItem.name}".`);
      }
      if (count > maxAllowed) {
        throw new Error(`You can select at most ${maxAllowed} option(s) for "${group.name}".`);
      }
    }

    const unitPrice = roundPkr(basePrice + modifiersTotalPerUnit);
    const lineTotal = roundPkr(unitPrice * quantity);
    subtotal = roundPkr(subtotal + lineTotal);

    const specialInstructions = sanitizeRestaurantText(line.specialInstructions || '', 240);
    snapshots.push({
      menuItemId: menuItem.id,
      categoryId: menuItem.categoryId,
      name: menuItem.name,
      ...(menuItem.imageUrl ? { imageUrl: menuItem.imageUrl } : {}),
      basePrice,
      unitPrice,
      quantity,
      modifiersTotalPerUnit,
      lineTotal,
      selectedModifiers: resolvedModifiers,
      ...(specialInstructions ? { specialInstructions } : {}),
    });
  }

  return computeRestaurantSummaryTotals({
    items: snapshots,
    subtotal,
    discountType: settings.discountType || 'none',
    discountValue: Number(settings.discountValue || 0),
    discountLabel: settings.discountLabel,
    taxRatePercent: Number(settings.taxRatePercent || 0),
    serviceChargePercent: Number(settings.serviceChargePercent || 0),
  });
}

export function computeRestaurantSummaryTotals(params: {
  items: RestaurantOrderItemSnapshot[];
  subtotal: number;
  discountType?: RestaurantDiscountType;
  discountValue?: number;
  discountLabel?: string;
  taxRatePercent?: number;
  serviceChargePercent?: number;
}): AuthoritativeTotalsResult {
  const subtotal = Math.max(0, roundPkr(params.subtotal));
  const discountType: RestaurantDiscountType =
    params.discountType === 'percentage' || params.discountType === 'fixed'
      ? params.discountType
      : 'none';
  const rawDiscountValue = Math.max(0, Number(params.discountValue || 0));
  const discountValue =
    discountType === 'percentage' ? Math.min(100, roundPkr(rawDiscountValue)) : roundPkr(rawDiscountValue);

  let discountAmount = 0;
  if (discountType === 'percentage' && discountValue > 0) {
    discountAmount = roundPkr((subtotal * discountValue) / 100);
  } else if (discountType === 'fixed' && discountValue > 0) {
    discountAmount = roundPkr(Math.min(subtotal, discountValue));
  }
  discountAmount = Math.min(subtotal, Math.max(0, discountAmount));

  const taxableBase = Math.max(0, roundPkr(subtotal - discountAmount));
  const taxRatePercent = Math.min(50, Math.max(0, roundPkr(Number(params.taxRatePercent || 0))));
  const serviceChargePercent = Math.min(
    30,
    Math.max(0, roundPkr(Number(params.serviceChargePercent || 0)))
  );

  const taxAmount = roundPkr((taxableBase * taxRatePercent) / 100);
  const serviceChargeAmount = roundPkr((taxableBase * serviceChargePercent) / 100);
  const total = roundPkr(taxableBase + taxAmount + serviceChargeAmount);

  return {
    items: params.items,
    subtotal,
    discountType,
    discountValue,
    discountAmount,
    ...(params.discountLabel ? { discountLabel: sanitizeRestaurantText(params.discountLabel, 80) } : {}),
    taxRatePercent,
    taxAmount,
    serviceChargePercent,
    serviceChargeAmount,
    total,
  };
}

export function calculateRestaurantCartPreview(
  cartItems: RestaurantCartItem[],
  settings?: Pick<
    RestaurantSettings,
    'taxRatePercent' | 'serviceChargePercent' | 'discountType' | 'discountValue' | 'discountLabel'
  > | null
): {
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  serviceChargeAmount: number;
  total: number;
} {
  let itemCount = 0;
  let subtotal = 0;
  for (const line of cartItems) {
    const qty = Math.max(0, Math.floor(Number(line.quantity || 0)));
    if (qty === 0) continue;
    const modSum = (line.selectedModifiers || []).reduce(
      (sum, m) => sum + Math.max(0, Number(m.priceDelta || 0)),
      0
    );
    const unit = roundPkr(Math.max(0, Number(line.basePrice || 0)) + modSum);
    subtotal = roundPkr(subtotal + unit * qty);
    itemCount += qty;
  }
  const summary = computeRestaurantSummaryTotals({
    items: [],
    subtotal,
    discountType: settings?.discountType || 'none',
    discountValue: settings?.discountValue || 0,
    discountLabel: settings?.discountLabel,
    taxRatePercent: settings?.taxRatePercent || 0,
    serviceChargePercent: settings?.serviceChargePercent || 0,
  });
  return {
    itemCount,
    subtotal: summary.subtotal,
    discountAmount: summary.discountAmount,
    taxAmount: summary.taxAmount,
    serviceChargeAmount: summary.serviceChargeAmount,
    total: summary.total,
  };
}

export function normalizePakistanWhatsAppPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0') && digits.length >= 10) return `92${digits.slice(1)}`;
  if (digits.startsWith('3') && digits.length === 10) return `92${digits}`;
  return digits;
}

export function formatRestaurantOrderWhatsAppMessage(
  order: Pick<
    RestaurantOrder,
    | 'orderNumber'
    | 'tableName'
    | 'customerName'
    | 'customerPhone'
    | 'items'
    | 'subtotal'
    | 'discountAmount'
    | 'taxAmount'
    | 'serviceChargeAmount'
    | 'total'
    | 'paymentMethod'
    | 'paymentStatus'
    | 'status'
    | 'notes'
    | 'cancellationReason'
  >,
  restaurantName: string,
  event: 'new' | 'accepted' | 'ready' | 'cancelled' | 'manual' = 'new'
): string {
  const headerByEvent: Record<typeof event, string> = {
    new: `New Dine-In Order - ${restaurantName}`,
    accepted: `Order Accepted - ${restaurantName}`,
    ready: `Order Ready - ${restaurantName}`,
    cancelled: `Order Cancelled - ${restaurantName}`,
    manual: `Order Update - ${restaurantName}`,
  };

  const lines: string[] = [
    `*${headerByEvent[event]}*`,
    `Order: *${order.orderNumber}*`,
    `Table: *${order.tableName}*`,
    `Customer: ${order.customerName}${order.customerPhone ? ` (${order.customerPhone})` : ''}`,
    `Status: ${RESTAURANT_ORDER_STATUS_LABELS[order.status] || order.status}`,
    '',
    '*Items:*',
  ];

  for (const item of order.items || []) {
    const mods =
      item.selectedModifiers && item.selectedModifiers.length > 0
        ? ` [${item.selectedModifiers.map((m) => m.optionName).join(', ')}]`
        : '';
    lines.push(`- ${item.quantity}x ${item.name}${mods} — Rs. ${Math.round(item.lineTotal).toLocaleString('en-PK')}`);
    if (item.specialInstructions) {
      lines.push(`  Note: ${item.specialInstructions}`);
    }
  }

  lines.push('');
  lines.push(`Subtotal: Rs. ${Math.round(order.subtotal).toLocaleString('en-PK')}`);
  if (order.discountAmount > 0) {
    lines.push(`Discount: -Rs. ${Math.round(order.discountAmount).toLocaleString('en-PK')}`);
  }
  if (order.taxAmount > 0) {
    lines.push(`Tax: Rs. ${Math.round(order.taxAmount).toLocaleString('en-PK')}`);
  }
  if ((order.serviceChargeAmount || 0) > 0) {
    lines.push(`Service Charge: Rs. ${Math.round(order.serviceChargeAmount || 0).toLocaleString('en-PK')}`);
  }
  lines.push(`*Total: Rs. ${Math.round(order.total).toLocaleString('en-PK')}*`);
  lines.push(
    `Payment: ${order.paymentMethod === 'cash' ? 'Cash' : 'Online'} (${order.paymentStatus.toUpperCase()})`
  );

  if (order.notes) {
    lines.push(`Order Note: ${order.notes}`);
  }
  if (event === 'cancelled' && order.cancellationReason) {
    lines.push(`Reason: ${order.cancellationReason}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppClickToChatUrl(phone: string, message: string): string {
  const normalized = normalizePakistanWhatsAppPhone(phone);
  const encoded = encodeURIComponent(message);
  if (!normalized) return `https://wa.me/?text=${encoded}`;
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function canSafelyDeleteRestaurantTable(
  tableId: string,
  orders: Pick<RestaurantOrder, 'tableId' | 'status'>[]
): { allowed: boolean; activeOrderCount: number; reason?: string } {
  const activeCount = orders.filter(
    (o) => o.tableId === tableId && isActiveRestaurantOrderStatus(o.status)
  ).length;
  if (activeCount > 0) {
    return {
      allowed: false,
      activeOrderCount: activeCount,
      reason: `Cannot delete table while ${activeCount} active order${activeCount === 1 ? '' : 's'} remain open.`,
    };
  }
  return { allowed: true, activeOrderCount: 0 };
}

export function canSafelyDeleteRestaurantCategory(
  categoryId: string,
  menuItems: Pick<RestaurantMenuItem, 'categoryId'>[]
): { allowed: boolean; itemCount: number; reason?: string } {
  const count = menuItems.filter((m) => m.categoryId === categoryId).length;
  if (count > 0) {
    return {
      allowed: false,
      itemCount: count,
      reason: `Move or delete ${count} menu item${count === 1 ? '' : 's'} in this category first.`,
    };
  }
  return { allowed: true, itemCount: 0 };
}

export function formatKarachiDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export interface RestaurantReportMetrics {
  totalOrders: number;
  paidOrdersCount: number;
  pendingOrdersCount: number;
  cancelledOrdersCount: number;
  rejectedOrdersCount: number;
  todayOrdersCount: number;
  todayPaidRevenue: number;
  monthPaidRevenue: number;
  collectedRevenue: number;
  pendingPaymentAmount: number;
  refundedAmount: number;
  cashPaidRevenue: number;
  onlinePaidRevenue: number;
  averageOrderValue: number;
  bestSellingProducts: Array<{ menuItemId: string; name: string; quantity: number; revenue: number }>;
  categorySales: Array<{ categoryId: string; categoryName: string; quantity: number; revenue: number }>;
  tableSales: Array<{ tableId: string; tableName: string; orderCount: number; revenue: number }>;
  dailySeries: Array<{ date: string; orders: number; revenue: number }>;
}

/**
 * Computes restaurant analytics strictly from real order & payment records.
 * Collected revenue ONLY counts orders where `paymentStatus === 'paid'`.
 */
export function computeRestaurantReportMetrics(params: {
  orders: RestaurantOrder[];
  payments?: RestaurantPayment[];
  categories?: Pick<RestaurantCategory, 'id' | 'name'>[];
  tables?: Pick<RestaurantTable, 'id' | 'name'>[];
  now?: Date;
}): RestaurantReportMetrics {
  const now = params.now || new Date();
  const todayKey = formatKarachiDateKey(now);
  const monthPrefix = todayKey.slice(0, 7);

  const categoryNameMap = new Map<string, string>();
  for (const c of params.categories || []) categoryNameMap.set(c.id, c.name);
  const tableNameMap = new Map<string, string>();
  for (const t of params.tables || []) tableNameMap.set(t.id, t.name);

  let paidOrdersCount = 0;
  let pendingOrdersCount = 0;
  let cancelledOrdersCount = 0;
  let rejectedOrdersCount = 0;
  let todayOrdersCount = 0;
  let todayPaidRevenue = 0;
  let monthPaidRevenue = 0;
  let collectedRevenue = 0;
  let pendingPaymentAmount = 0;
  let cashPaidRevenue = 0;
  let onlinePaidRevenue = 0;

  const productMap = new Map<string, { menuItemId: string; name: string; quantity: number; revenue: number }>();
  const categoryMap = new Map<string, { categoryId: string; categoryName: string; quantity: number; revenue: number }>();
  const tableMap = new Map<string, { tableId: string; tableName: string; orderCount: number; revenue: number }>();
  const dailyMap = new Map<string, { date: string; orders: number; revenue: number }>();

  for (const order of params.orders || []) {
    const dateKey = formatKarachiDateKey(order.createdAt);
    const amount = Math.max(0, Number(order.total || 0));
    const isPaid = order.paymentStatus === 'paid';
    const isCancelledOrRejected = order.status === 'cancelled' || order.status === 'rejected';

    if (dateKey === todayKey) todayOrdersCount += 1;
    if (order.status === 'cancelled') cancelledOrdersCount += 1;
    if (order.status === 'rejected') rejectedOrdersCount += 1;
    if (isActiveRestaurantOrderStatus(order.status)) pendingOrdersCount += 1;

    const daily = dailyMap.get(dateKey) || { date: dateKey, orders: 0, revenue: 0 };
    if (dateKey) {
      daily.orders += 1;
    }

    if (isPaid) {
      paidOrdersCount += 1;
      collectedRevenue = roundPkr(collectedRevenue + amount);
      if (dateKey === todayKey) todayPaidRevenue = roundPkr(todayPaidRevenue + amount);
      if (dateKey.startsWith(monthPrefix)) monthPaidRevenue = roundPkr(monthPaidRevenue + amount);
      if (order.paymentMethod === 'cash') {
        cashPaidRevenue = roundPkr(cashPaidRevenue + amount);
      } else {
        onlinePaidRevenue = roundPkr(onlinePaidRevenue + amount);
      }
      if (dateKey) daily.revenue = roundPkr(daily.revenue + amount);

      const tEntry = tableMap.get(order.tableId) || {
        tableId: order.tableId,
        tableName: tableNameMap.get(order.tableId) || order.tableName || 'Table',
        orderCount: 0,
        revenue: 0,
      };
      tEntry.orderCount += 1;
      tEntry.revenue = roundPkr(tEntry.revenue + amount);
      tableMap.set(order.tableId, tEntry);

      for (const item of order.items || []) {
        const qty = Math.max(0, Number(item.quantity || 0));
        const rev = Math.max(0, Number(item.lineTotal || 0));
        const pEntry = productMap.get(item.menuItemId) || {
          menuItemId: item.menuItemId,
          name: item.name,
          quantity: 0,
          revenue: 0,
        };
        pEntry.quantity += qty;
        pEntry.revenue = roundPkr(pEntry.revenue + rev);
        productMap.set(item.menuItemId, pEntry);

        const cId = item.categoryId || 'uncategorized';
        const cEntry = categoryMap.get(cId) || {
          categoryId: cId,
          categoryName: categoryNameMap.get(cId) || 'Other',
          quantity: 0,
          revenue: 0,
        };
        cEntry.quantity += qty;
        cEntry.revenue = roundPkr(cEntry.revenue + rev);
        categoryMap.set(cId, cEntry);
      }
    } else if (!isCancelledOrRejected && (order.paymentStatus === 'unpaid' || order.paymentStatus === 'pending')) {
      pendingPaymentAmount = roundPkr(pendingPaymentAmount + amount);
    }

    if (dateKey) dailyMap.set(dateKey, daily);
  }

  let refundedAmount = 0;
  for (const pay of params.payments || []) {
    if (pay.status === 'refunded') {
      refundedAmount = roundPkr(refundedAmount + Math.max(0, Number(pay.refundedAmount ?? pay.amount ?? 0)));
    }
  }

  const averageOrderValue = paidOrdersCount > 0 ? roundPkr(collectedRevenue / paidOrdersCount) : 0;

  return {
    totalOrders: (params.orders || []).length,
    paidOrdersCount,
    pendingOrdersCount,
    cancelledOrdersCount,
    rejectedOrdersCount,
    todayOrdersCount,
    todayPaidRevenue,
    monthPaidRevenue,
    collectedRevenue,
    pendingPaymentAmount,
    refundedAmount,
    cashPaidRevenue,
    onlinePaidRevenue,
    averageOrderValue,
    bestSellingProducts: Array.from(productMap.values()).sort((a, b) => b.revenue - a.revenue),
    categorySales: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue),
    tableSales: Array.from(tableMap.values()).sort((a, b) => b.revenue - a.revenue),
    dailySeries: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export function generateOrderNumber(prefix = 'ORD'): string {
  const now = new Date();
  const yymmdd = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getUTCDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${yymmdd}-${rand}`;
}

export function getElapsedMinutes(isoTimestamp: string, nowMs = Date.now()): number {
  const parsed = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.floor((nowMs - parsed) / 60_000));
}

export function formatElapsedTime(isoTimestamp: string, nowMs = Date.now()): string {
  const mins = getElapsedMinutes(isoTimestamp, nowMs);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m ago` : `${hrs}h ago`;
}

export const ALL_RESTAURANT_PERMISSIONS = [
  'restaurant_tables',
  'restaurant_qr',
  'restaurant_menu',
  'restaurant_orders',
  'restaurant_kitchen',
  'restaurant_payments',
  'restaurant_whatsapp',
  'restaurant_reports',
  'restaurant_settings',
] as const;
