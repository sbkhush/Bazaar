export type SupportedLanguage = 'en' | 'ur' | 'ur-Latn';

export type TextDirection = 'ltr' | 'rtl';

export interface LanguageMetadata {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  shortLabel: string;
  dir: TextDirection;
}

export const SUPPORTED_LANGUAGES: LanguageMetadata[] = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    shortLabel: 'EN',
    dir: 'ltr',
  },
  {
    code: 'ur',
    label: 'Urdu',
    nativeLabel: 'اردو',
    shortLabel: 'اردو',
    dir: 'rtl',
  },
  {
    code: 'ur-Latn',
    label: 'Roman Urdu',
    nativeLabel: 'Roman Urdu',
    shortLabel: 'Roman',
    dir: 'ltr',
  },
];

export interface TranslationDictionary {
  common: {
    brandName: string;
    tagline: string;
    language: string;
    save: string;
    saving: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    create: string;
    search: string;
    filter: string;
    all: string;
    back: string;
    next: string;
    continueBtn: string;
    submit: string;
    close: string;
    loading: string;
    retry: string;
    signIn: string;
    signOut: string;
    getStarted: string;
    openStore: string;
    viewStorefront: string;
    viewPublicPage: string;
    upgradePlan: string;
    whatsappSupport: string;
    readOnlyMode: string;
    currencyPkr: string;
    noRecords: string;
    markAllRead: string;
    notifications: string;
    home: string;
  };
  nav: {
    features: string;
    pricing: string;
    about: string;
    faq: string;
    contact: string;
    overview: string;
    pos: string;
    products: string;
    categories: string;
    orders: string;
    purchases: string;
    suppliers: string;
    customers: string;
    khata: string;
    inventory: string;
    coupons: string;
    banners: string;
    marketing: string;
    appearance: string;
    settings: string;
    staff: string;
    reports: string;
    subscription: string;
    profile: string;
    members: string;
    attendance: string;
    trainers: string;
    appointments: string;
    patients: string;
    doctors: string;
    queue: string;
    vehicles: string;
    packages: string;
    deals: string;
    payments: string;
    barber_services: string;
    milk_deliveries: string;
    milk_plans: string;
    wholesale: string;
    quotations: string;
    quick_sale: string;
    service_jobs: string;
    superAdminPortal: string;
  };
  auth: {
    merchantLogin: string;
    signInTitle: string;
    signInSubtitle: string;
    emailAddress: string;
    password: string;
    continueGoogle: string;
    createStoreAccount: string;
    noAccountYet: string;
    alreadyHaveStore: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    stepOf: string;
    step1Title: string;
    step2Title: string;
    step3Title: string;
    step4Title: string;
    step5Title: string;
    step6Title: string;
    step7Title: string;
    launchStore: string;
    provisioning: string;
    searchBusinessType: string;
  };
  dashboard: {
    welcomeWorkspace: string;
    todaySales: string;
    totalOrders: string;
    lowStock: string;
    khataDue: string;
    trialRemaining: string;
    trialExpiredNotice: string;
    suspendedNotice: string;
    upgradeRequiredTitle: string;
    upgradeRequiredDesc: string;
  };
  orders: {
    title: string;
    pending: string;
    processing: string;
    shipped: string;
    delivered: string;
    cancelled: string;
    codLabel: string;
    selfPickup: string;
    markPaid: string;
  };
  inventory: {
    title: string;
    addItem: string;
    stockAlert: string;
    inStock: string;
    outOfStock: string;
    costPrice: string;
    sellingPrice: string;
  };
  pos: {
    title: string;
    newSale: string;
    cartEmpty: string;
    discount: string;
    grandTotal: string;
    cashReceived: string;
    changeDue: string;
    completeSale: string;
    printReceipt: string;
  };
  khata: {
    title: string;
    giveCredit: string;
    receivePayment: string;
    totalUdhaar: string;
    balanceDue: string;
    whatsappReminder: string;
  };
  wholesale: {
    title: string;
    priceLists: string;
    bulkOrders: string;
    quotations: string;
    moqLabel: string;
    creditLimit: string;
    convertToOrder: string;
    supplierCostProtected: string;
    addPriceTier: string;
    createQuotation: string;
    createBulkOrder: string;
  };
  microVendor: {
    title: string;
    subtitle: string;
    quickSaleBtn: string;
    cashReceivedBtn: string;
    udhaarBtn: string;
    dailyExpenseBtn: string;
    todaySale: string;
    todayCash: string;
    todayUdhaar: string;
    todayExpense: string;
    netCashBalance: string;
    estimatedProfit: string;
    profitHiddenHint: string;
    optionalCostPrice: string;
    itemLabel: string;
    amountPkr: string;
    customerOptional: string;
  };
  homeSeller: {
    title: string;
    subtitle: string;
    quickCatalogTitle: string;
    whatsappCatalogOrder: string;
    copyCatalogLink: string;
    copiedLink: string;
    addItemSimple: string;
    whatsappOnlyHint: string;
  };
  service: {
    title: string;
    jobCards: string;
    quotations: string;
    catalog: string;
    bookings: string;
    newJobCard: string;
    deviceOrAsset: string;
    faultDescription: string;
    sparePartsCost: string;
    laborCharges: string;
    warrantyDays: string;
    assignTechnician: string;
    statusReceived: string;
    statusDiagnosing: string;
    statusQuoted: string;
    statusInProgress: string;
    statusReady: string;
    statusDelivered: string;
    bookServiceCta: string;
    requestSubmitted: string;
  };
  storefront: {
    browseCatalog: string;
    addToCart: string;
    buyNow: string;
    orderViaWhatsapp: string;
    cart: string;
    checkout: string;
    trackOrder: string;
    cashOnDelivery: string;
    selfPickup: string;
    freeDeliveryAbove: string;
    searchProducts: string;
  };
  superAdmin: {
    controlCenter: string;
    nationalOverview: string;
    allShops: string;
    analytics: string;
    plans: string;
    payments: string;
    settings: string;
    supportTickets: string;
    filterByProvince: string;
    filterByCity: string;
    filterByBusinessType: string;
    filterByPlan: string;
    filterByStatus: string;
    provinceDistribution: string;
    industryDistribution: string;
    freeVsPaid: string;
  };
  sales: {
    dashboard: string;
    leads: string;
    commissions: string;
    payouts: string;
    targets: string;
    referralPortal: string;
    territory: string;
  };
  reports: {
    title: string;
    revenue: string;
    expenses: string;
    profit: string;
    exportCsv: string;
  };
  settings: {
    title: string;
    general: string;
    deliveryCod: string;
    paymentMethods: string;
    whatsappSettings: string;
  };
  support: {
    title: string;
    openTicket: string;
    subject: string;
    message: string;
    resolved: string;
  };
  legal: {
    about: string;
    contact: string;
    privacyPolicy: string;
    termsConditions: string;
  };
  validation: {
    requiredField: string;
    invalidPhone: string;
    invalidCnic: string;
    invalidAmount: string;
  };
  errors: {
    generic: string;
    networkRetry: string;
    permissionDenied: string;
    workspaceUnavailable: string;
  };
  industries: Record<string, string>;
}
