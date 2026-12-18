export type RestaurantOrderStatus =
  | 'new'
  | 'accepted'
  | 'rejected'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'cancelled';

export type RestaurantPaymentMethod = 'cash' | 'online' | 'manual';

export type RestaurantManualPaymentProvider =
  | 'jazzcash_manual'
  | 'easypaisa_manual'
  | 'bank_transfer';

export type RestaurantPaymentProvider =
  | 'cash'
  | 'safepay'
  | 'jazzcash'
  | 'easypaisa'
  | RestaurantManualPaymentProvider;

export type RestaurantPaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'pending_verification'
  | 'paid'
  | 'rejected'
  | 'failed'
  | 'refund_pending'
  | 'refunded';

export type RestaurantDiscountType = 'none' | 'percentage' | 'fixed';

export interface RestaurantAdminConfig {
  enabled: boolean;
  maxTables: number;
  onlinePaymentsEnabled: boolean;
  whatsappEnabled: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export type RestaurantThemeId =
  | 'pakistani'
  | 'fast_food'
  | 'bbq'
  | 'chinese'
  | 'cafe'
  | 'fine_dining'
  | 'bakery_desserts'
  | 'custom';

export type RestaurantThemeLayout = 'grid' | 'editorial' | 'compact';

export interface RestaurantSettings {
  id: 'general';
  shopId: string;
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  openingHours?: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
  city?: string;
  currency: 'PKR';
  currencySymbol: 'Rs.';
  taxRatePercent: number;
  serviceChargePercent?: number;
  discountType: RestaurantDiscountType;
  discountValue: number;
  discountLabel?: string;
  isAcceptingOrders: boolean;
  cashEnabled: boolean;
  enabledOnlineProviders: Exclude<RestaurantPaymentProvider, 'cash' | RestaurantManualPaymentProvider>[];
  manualPaymentAccounts?: Partial<Record<RestaurantManualPaymentProvider, RestaurantManualPaymentAccount>>;
  whatsappOrderNumber?: string;
  whatsappFallbackEnabled: boolean;
  requireCustomerPhone?: boolean;
  estimatedPrepMinutes?: number;
  receiptFooterNote?: string;
  primaryColor?: string;
  themeId?: RestaurantThemeId;
  themeAccentColor?: string;
  themeLayout?: RestaurantThemeLayout;
  themeTagline?: string;
  updatedAt: string;
}

export interface RestaurantManualPaymentAccount {
  id: RestaurantManualPaymentProvider;
  provider: RestaurantManualPaymentProvider;
  label: string;
  enabled: boolean;
  accountTitle: string;
  accountNumber: string;
  iban?: string;
  bankName?: string;
  walletProvider?: string;
  instructions?: string;
  updatedAt?: string;
}

export interface RestaurantPaymentAuditEntry {
  id: string;
  action:
    | 'proof_submitted'
    | 'proof_resubmitted'
    | 'approved'
    | 'rejected'
    | 'new_screenshot_requested'
    | 'cash_confirmed'
    | 'refund_requested'
    | 'refunded';
  previousStatus: RestaurantPaymentStatus;
  nextStatus: RestaurantPaymentStatus;
  actorUid: string;
  actorEmail?: string;
  actorRole?: 'customer' | 'staff';
  note?: string;
  rejectionReason?: string;
  at: string;
}

export interface RestaurantPrivateIntegrations {
  id: 'integrations';
  shopId: string;
  whatsappBusinessPhone?: string;
  whatsappPhoneNumberId?: string;
  notifyOnNew: boolean;
  notifyOnAccepted: boolean;
  notifyOnReady: boolean;
  notifyOnCancelled: boolean;
  soundAlertsEnabled: boolean;
  autoPrintKot: boolean;
  safepayEnabled: boolean;
  jazzcashEnabled: boolean;
  easypaisaEnabled: boolean;
  updatedAt: string;
}

export interface RestaurantTable {
  id: string;
  shopId: string;
  name: string;
  slug: string;
  qrToken: string;
  qrTokenHash: string;
  isActive: boolean;
  capacity?: number;
  zone?: string;
  notes?: string;
  sortOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantTablePublicToken {
  id: string;
  shopId: string;
  tableId: string;
  tableName: string;
  tableSlug: string;
  isActive: boolean;
  capacity?: number;
  zone?: string;
  updatedAt: string;
}

export interface RestaurantCategory {
  id: string;
  shopId: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantModifierOption {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
  sortOrder?: number;
}

export interface RestaurantModifierGroup {
  id: string;
  shopId: string;
  name: string;
  type: 'variant' | 'addon';
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: RestaurantModifierOption[];
  sortOrder?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantMenuItem {
  id: string;
  shopId: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  isActive: boolean;
  isFeatured?: boolean;
  prepTimeMinutes?: number;
  spiceLevel?: 'none' | 'mild' | 'medium' | 'hot';
  dietaryTags?: string[];
  modifierGroupIds: string[];
  inlineVariants?: RestaurantModifierOption[];
  inlineAddons?: RestaurantModifierOption[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SelectedRestaurantModifier {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  priceDelta: number;
  type: 'variant' | 'addon';
}

export interface RestaurantCartItem {
  lineKey: string;
  menuItemId: string;
  name: string;
  imageUrl?: string;
  basePrice: number;
  quantity: number;
  selectedModifiers: SelectedRestaurantModifier[];
  specialInstructions?: string;
}

export interface RestaurantOrderItemSnapshot {
  menuItemId: string;
  categoryId: string;
  name: string;
  imageUrl?: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  modifiersTotalPerUnit: number;
  lineTotal: number;
  selectedModifiers: SelectedRestaurantModifier[];
  specialInstructions?: string;
}

export interface RestaurantOrderStatusHistoryEntry {
  status: RestaurantOrderStatus;
  at: string;
  actor?: string;
  note?: string;
}

export interface RestaurantOrder {
  id: string;
  shopId: string;
  shopSlug: string;
  orderNumber: string;
  idempotencyKey?: string;
  trackingId: string;
  trackingTokenHash: string;
  tableId: string;
  tableName: string;
  tableSlug: string;
  customerName: string;
  customerPhone?: string;
  notes?: string;
  items: RestaurantOrderItemSnapshot[];
  subtotal: number;
  discountType: RestaurantDiscountType;
  discountValue: number;
  discountAmount: number;
  discountLabel?: string;
  taxRatePercent: number;
  taxAmount: number;
  serviceChargePercent?: number;
  serviceChargeAmount?: number;
  total: number;
  currency: 'PKR';
  status: RestaurantOrderStatus;
  paymentMethod: RestaurantPaymentMethod;
  paymentProvider: RestaurantPaymentProvider;
  paymentStatus: RestaurantPaymentStatus;
  paymentReference?: string;
  latestPaymentId?: string;
  manualProofSubmittedAt?: string;
  manualPaymentAttemptCount?: number;
  paymentRejectionReason?: string;
  screenshotRequested?: boolean;
  paymentVerifiedByUid?: string;
  paymentVerifiedByEmail?: string;
  paymentVerifiedAt?: string;
  cancellationReason?: string;
  statusHistory: RestaurantOrderStatusHistoryEntry[];
  acceptedAt?: string;
  preparingAt?: string;
  readyAt?: string;
  servedAt?: string;
  cancelledAt?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantOrderTrackingPublic {
  id: string;
  shopId: string;
  orderId: string;
  orderNumber: string;
  tableName: string;
  tableSlug: string;
  customerFirstName: string;
  status: RestaurantOrderStatus;
  paymentMethod: RestaurantPaymentMethod;
  paymentProvider: RestaurantPaymentProvider;
  paymentStatus: RestaurantPaymentStatus;
  paymentReference?: string;
  paymentRejectionReason?: string;
  screenshotRequested?: boolean;
  manualProofSubmittedAt?: string;
  paymentVerifiedAt?: string;
  manualPaymentAttemptCount?: number;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    selectedModifiers: SelectedRestaurantModifier[];
    specialInstructions?: string;
  }>;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  serviceChargeAmount?: number;
  total: number;
  currency: 'PKR';
  estimatedPrepMinutes?: number;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantPayment {
  id: string;
  shopId: string;
  orderId: string;
  orderNumber: string;
  tableName?: string;
  customerName?: string;
  method: RestaurantPaymentMethod;
  provider: RestaurantPaymentProvider;
  amount: number;
  orderExpectedAmount?: number;
  currency: 'PKR';
  status: RestaurantPaymentStatus;
  transactionRef: string;
  gatewaySessionId?: string;
  gatewayTransactionId?: string;
  gatewayRawStatus?: string;
  proofStoragePath?: string;
  proofStorageBackend?: 'firebase_storage' | 'private_firestore';
  proofDocId?: string;
  proofFileName?: string;
  proofMimeType?: 'image/jpeg' | 'image/png' | 'application/pdf';
  proofSizeBytes?: number;
  proofUploadedAt?: string;
  attemptNumber?: number;
  replacesPaymentId?: string;
  trackingTokenHash?: string;
  verifiedByUid?: string;
  verifiedByEmail?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  screenshotRequested?: boolean;
  isPrivateReceipt?: boolean;
  auditHistory?: RestaurantPaymentAuditEntry[];
  recordedByUid?: string;
  recordedByEmail?: string;
  refundedAmount?: number;
  refundReason?: string;
  refundedAt?: string;
  notes?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantNotificationLog {
  id: string;
  shopId: string;
  orderId: string;
  orderNumber: string;
  channel: 'whatsapp_cloud_api' | 'whatsapp_click_to_chat' | 'in_app';
  event: 'new' | 'accepted' | 'ready' | 'cancelled' | 'manual';
  recipientPhone: string;
  messagePreview: string;
  status: 'sent' | 'failed' | 'not_configured' | 'fallback_opened';
  providerMessageId?: string;
  errorMessage?: string;
  createdAt: string;
}

export interface RestaurantGatewayStatus {
  provider: Exclude<RestaurantPaymentProvider, 'cash' | RestaurantManualPaymentProvider>;
  label: string;
  configured: boolean;
  environment: 'sandbox' | 'production' | 'unconfigured';
  missingEnvVars: string[];
  webhookPath: string;
  requiresBlazeOrNodeServer: boolean;
}

export interface RestaurantPublicResolvePayload {
  shop: {
    id: string;
    slug: string;
    name: string;
    logoUrl?: string;
    city?: string;
    status: string;
  };
  settings: RestaurantSettings;
  table: {
    id: string;
    name: string;
    slug: string;
    capacity?: number;
    zone?: string;
  } | null;
  categories: RestaurantCategory[];
  menuItems: RestaurantMenuItem[];
  modifierGroups: RestaurantModifierGroup[];
  paymentOptions: {
    cash: boolean;
    manualMethods?: RestaurantManualPaymentAccount[];
    onlineProviders: Array<{
      provider: Exclude<RestaurantPaymentProvider, 'cash' | RestaurantManualPaymentProvider>;
      label: string;
      enabled: boolean;
    }>;
  };
}
