import { FaqSchemaItem, HreflangAlternate } from '../utils/seo';

export type SeoLocaleSlug = 'en' | 'ur' | 'roman-urdu';
export type SeoSubPageKey = 'home' | 'features' | 'pricing' | 'about' | 'contact' | 'faq';

export interface LocalizedSeoPageContent {
  localeSlug: SeoLocaleSlug;
  langAttr: 'en' | 'ur' | 'ur-Latn';
  dir: 'ltr' | 'rtl';
  subPageKey: SeoSubPageKey;
  path: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  heroSummary: string;
  highlightsTitle: string;
  highlights: Array<{ title: string; desc: string }>;
  ctaPrimary: string;
  ctaSecondary: string;
  faqs: FaqSchemaItem[];
}

export const MULTILINGUAL_LOCALE_META: Record<
  SeoLocaleSlug,
  {
    langAttr: 'en' | 'ur' | 'ur-Latn';
    dir: 'ltr' | 'rtl';
    nativeLabel: string;
    homeLabel: string;
    featuresLabel: string;
    pricingLabel: string;
    aboutLabel: string;
    contactLabel: string;
    faqLabel: string;
    startTrialLabel: string;
  }
> = {
  en: {
    langAttr: 'en',
    dir: 'ltr',
    nativeLabel: 'English',
    homeLabel: 'Overview',
    featuresLabel: 'Features',
    pricingLabel: 'Pricing',
    aboutLabel: 'About',
    contactLabel: 'Contact',
    faqLabel: 'FAQ',
    startTrialLabel: 'Start 14-Day Free Trial',
  },
  ur: {
    langAttr: 'ur',
    dir: 'rtl',
    nativeLabel: 'اردو',
    homeLabel: 'تعارف',
    featuresLabel: 'خصوصیات',
    pricingLabel: 'قیمتیں',
    aboutLabel: 'ہمارے بارے میں',
    contactLabel: 'رابطہ',
    faqLabel: 'سوالات',
    startTrialLabel: '14 دن کا مفت ٹرائل شروع کریں',
  },
  'roman-urdu': {
    langAttr: 'ur-Latn',
    dir: 'ltr',
    nativeLabel: 'Roman Urdu',
    homeLabel: 'Jaiza',
    featuresLabel: 'Features',
    pricingLabel: 'Plans & Qeemat',
    aboutLabel: 'Hamare Baray Mein',
    contactLabel: 'Rabta',
    faqLabel: 'Sawaalat',
    startTrialLabel: '14 Din Ka Free Trial Shuru Karein',
  },
};

export const MULTILINGUAL_SEO_PAGES: LocalizedSeoPageContent[] = [
  // =========================================================================
  // ENGLISH (/en/*)
  // =========================================================================
  {
    localeSlug: 'en',
    langAttr: 'en',
    dir: 'ltr',
    subPageKey: 'home',
    path: '/en',
    metaTitle: 'SB Khush Pakistan – English Business & Ecommerce Hub | SB Khush',
    metaDescription:
      'English guide to SB Khush — Har Karobar Ka Digital Saathi: multi-industry storefronts, counter POS, Khata ledger, and PKR plans for Pakistani merchants.',
    eyebrow: 'Har Karobar Ka Digital Saathi · English Edition',
    h1: 'Pakistan’s Multi-Industry Storefront, POS & Business Operating Platform',
    heroSummary:
      'Launch an online store, manage walk-in POS billing, track multi-unit stock, handle customer Khata, or run service appointments in English, Urdu, and Roman Urdu.',
    highlightsTitle: 'Core Capabilities Across Pakistan',
    highlights: [
      { title: '19+ Industry Blueprints', desc: 'Pre-built workspaces for retail, wholesale, dairy, gyms, clinics, car washes, showrooms, salons & repairs.' },
      { title: 'EasyPaisa, JazzCash & COD', desc: 'Native Pakistani checkout with IBFT slip proof storage and timed OTP Store Self-Pickup.' },
      { title: 'Transparent PKR Pricing', desc: 'Start with a Rs. 0 14-day trial and keep 100% of every customer sale with zero commissions.' },
    ],
    ctaPrimary: 'Launch Your Storefront',
    ctaSecondary: 'Explore All 20 Solutions',
    faqs: [
      {
        q: 'Can merchants switch between English, Urdu, and Roman Urdu?',
        a: 'Yes. Both store staff and shoppers can toggle languages cleanly at any time.',
      },
      {
        q: 'Which Pakistani cities are supported?',
        a: 'SB Khush is cloud-based and serves businesses across Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, and nationwide.',
      },
    ],
  },
  {
    localeSlug: 'en',
    langAttr: 'en',
    dir: 'ltr',
    subPageKey: 'features',
    path: '/en/features',
    metaTitle: 'Platform Features in English – POS, Inventory & Storefronts | SB Khush',
    metaDescription:
      'Detailed breakdown of SB Khush features: unified online store & counter POS stock sync, Piece/KG/Litre units, customer Khata, and staff permissions.',
    eyebrow: 'Platform Architecture · English',
    h1: 'Unified Ecommerce, Counter POS, Stock & Vertical Features',
    heroSummary:
      'Every feature inside SB Khush is built so counter cashiers, managers, and online buyers operate from one accurate real-time ledger.',
    highlightsTitle: 'Featured Operational Modules',
    highlights: [
      { title: 'Real-Time POS + Web Sync', desc: 'Counter barcode sales and online checkouts share the same inventory balance automatically.' },
      { title: 'Customer Khata & Purchases', desc: 'Record supplier invoices, COGS expenses, and party Udhaar recoveries in PKR.' },
      { title: 'Role-Based Staff Permissions', desc: 'Protect owner cost prices and profit sheets while delegating daily billing.' },
    ],
    ctaPrimary: 'Create Free Account',
    ctaSecondary: 'Compare PKR Plans',
    faqs: [
      {
        q: 'Are supplier purchase prices hidden from cashiers?',
        a: 'Yes. Cost price and profit analytics remain restricted to authorized owner/manager roles.',
      },
    ],
  },
  {
    localeSlug: 'en',
    langAttr: 'en',
    dir: 'ltr',
    subPageKey: 'pricing',
    path: '/en/pricing',
    metaTitle: 'PKR Pricing Plans (English) – Start Rs. 0 Trial | SB Khush',
    metaDescription:
      'Compare SB Khush PKR plans: 14-day Free Trial (Rs. 0), Starter (Rs. 799/mo), Business (Rs. 1,499/mo), and Professional (Rs. 2,499/mo) with zero order commissions.',
    eyebrow: 'Transparent PKR Pricing · English',
    h1: 'Predictable PKR Subscription Plans Without Order Commissions',
    heroSummary:
      'Evaluate everything risk-free for 14 days at Rs. 0, then scale on monthly or annual PKR tiers tailored to solo shops, growing counters, or multi-staff enterprises.',
    highlightsTitle: 'Plan Highlights',
    highlights: [
      { title: '14-Day Free Trial (Rs. 0)', desc: 'Test storefronts, catalog units, and billing with zero card requirement.' },
      { title: 'Starter & Business Tiers', desc: 'Starter at Rs. 799/mo; Business at Rs. 1,499/mo adds full POS, Khata, QR attendance & reminders.' },
      { title: 'Professional (Rs. 2,499/mo)', desc: 'Unlimited active records, 15 staff accounts, priority support & full profit analytics.' },
    ],
    ctaPrimary: 'Start 14-Day Free Trial',
    ctaSecondary: 'Open Interactive Pricing',
    faqs: [
      {
        q: 'Do annual plans save money?',
        a: 'Yes. Annual billing charges 10 months for 12 months of access (save 2 months).',
      },
    ],
  },
  {
    localeSlug: 'en',
    langAttr: 'en',
    dir: 'ltr',
    subPageKey: 'about',
    path: '/en/about',
    metaTitle: 'About SB Khush (English) – Har Karobar Ka Digital Saathi',
    metaDescription:
      'Learn how SB Khush equips Pakistani shops, wholesalers, dairies, gyms, clinics, and service centers with isolated cloud workspaces.',
    eyebrow: 'About SB Khush · English',
    h1: 'Built to Give Every Pakistani Karobar Its Own Digital Workspace',
    heroSummary:
      'From neighborhood kiryana shops to multi-bay car washes and clinics, SB Khush delivers strict multi-tenant security and practical workflows in PKR.',
    highlightsTitle: 'Our Platform Commitments',
    highlights: [
      { title: 'Strict Data Isolation', desc: 'Each shop tenant runs under verified Firestore authorization and private storage boundaries.' },
      { title: 'Zero Sales Commission', desc: 'Keep 100% of revenue from COD, EasyPaisa, JazzCash, and walk-in counter sales.' },
      { title: 'Tri-Lingual Accessibility', desc: 'Native support for English, Urdu (RTL), and Roman Urdu teams.' },
    ],
    ctaPrimary: 'Register Your Business',
    ctaSecondary: 'Read Guides',
    faqs: [
      {
        q: 'Can existing shops migrate easily without losing their data?',
        a: 'Yes. Guided onboarding and CSV/inventory workflows help businesses transition cleanly.',
      },
    ],
  },
  {
    localeSlug: 'en',
    langAttr: 'en',
    dir: 'ltr',
    subPageKey: 'contact',
    path: '/en/contact',
    metaTitle: 'Contact SB Khush Support (English) | SB Khush',
    metaDescription:
      'Reach SB Khush merchant onboarding and support at support@sbkhush.com for store setup, catalog migration, and PKR plan guidance.',
    eyebrow: 'Merchant Onboarding & Support · English',
    h1: 'Connect With the SB Khush Onboarding Team',
    heroSummary:
      'Need help selecting your industry blueprint, configuring EasyPaisa/JazzCash instructions, or setting staff permissions? Message support@sbkhush.com.',
    highlightsTitle: 'Support Channels',
    highlights: [
      { title: 'Direct Email Desk', desc: 'Reach support@sbkhush.com with your store slug or onboarding question.' },
      { title: 'Interactive Contact Form', desc: 'Use our main /contact page to launch a pre-formatted support inquiry.' },
      { title: 'Step-by-Step Guides', desc: 'Browse our free Pakistani merchant playbook library under /guides.' },
    ],
    ctaPrimary: 'Open Contact Form',
    ctaSecondary: 'Start Free Trial',
    faqs: [
      {
        q: 'How can I request onboarding guidance?',
        a: 'Email support@sbkhush.com or submit an inquiry via https://sbkhush.com/contact.',
      },
    ],
  },
  {
    localeSlug: 'en',
    langAttr: 'en',
    dir: 'ltr',
    subPageKey: 'faq',
    path: '/en/faq',
    metaTitle: 'SB Khush Frequently Asked Questions (English) | SB Khush',
    metaDescription:
      'Common questions about SB Khush 14-day free trials, POS inventory sync, EasyPaisa/JazzCash/COD payments, Urdu support, and data isolation.',
    eyebrow: 'Frequently Asked Questions · English',
    h1: 'Answers for Merchants Evaluating SB Khush',
    heroSummary:
      'Clear, factual answers on free trials, POS billing, Pakistani wallets, data security, and multi-industry workflows.',
    highlightsTitle: 'Key Questions Covered',
    highlights: [
      { title: 'Trial & Upgrade Policy', desc: 'All products, orders, and Khata entries remain preserved when the 14-day trial ends.' },
      { title: 'Local Payment Verification', desc: 'Supports COD, Store Self-Pickup OTP, EasyPaisa, JazzCash, and IBFT proof upload.' },
      { title: 'Tenant Privacy', desc: 'Strict Firebase tenant isolation keeps business records separate across merchants.' },
    ],
    ctaPrimary: 'View All FAQs',
    ctaSecondary: 'Start Free Trial',
    faqs: [
      {
        q: 'What happens if my 14-day free trial ends before I upgrade?',
        a: 'Your catalog, orders, and Khata records remain preserved; premium edits pause until you choose a paid plan.',
      },
      {
        q: 'Does counter POS share inventory with the online store?',
        a: 'Yes. Both channels deduct from one unified stock balance.',
      },
    ],
  },

  // =========================================================================
  // URDU (/ur/* — RTL)
  // =========================================================================
  {
    localeSlug: 'ur',
    langAttr: 'ur',
    dir: 'rtl',
    subPageKey: 'home',
    path: '/ur',
    metaTitle: 'ایس بی خوش – ہر کاروبار کا ڈیجیٹل ساتھی | آن لائن اسٹور اور پی او ایس',
    metaDescription:
      'پاکستان کے ہر کاروبار کے لیے آن لائن دکان، کاؤنٹر POS بلنگ، اسٹاک مینجمنٹ، ادھار کھاتہ اور ایزی پیسہ/جاز کیش/COD آرڈر سسٹم۔ 14 دن کا مفت ٹرائل۔',
    eyebrow: 'ہر کاروبار کا ڈیجیٹل ساتھی · اردو',
    h1: 'ایس بی خوش – پاکستان کا اسمارٹ بزنس اور آن لائن اسٹور پلیٹ فارم',
    heroSummary:
      'اپنی دکان کا آن لائن اسٹور بنائیں، کاؤنٹر POS بل کاٹیں، پیس/کلو/لیٹر اسٹاک سنبھالیں اور کسٹمر کھاتہ چلائیں — اردو، رومن اردو اور انگریزی میں۔',
    highlightsTitle: 'پاکستانی کاروبار کے لیے مکمل سہولیات',
    highlights: [
      { title: 'آن لائن دکان اور کاؤنٹر بلنگ', desc: 'ویب سائٹ کے آرڈر اور دکان کے کاؤنٹر POS کا اسٹاک ایک ساتھ خودکار طور پر اپ ڈیٹ ہوتا ہے۔' },
      { title: 'ایزی پیسہ، جاز کیش اور کیش آن ڈیلیوری', desc: 'پاکستانی صارفین کے لیے آسان ادائیگی، رسید اپ لوڈ اور اسٹور سیلف پک اپ کی سہولت۔' },
      { title: '19 سے زائد کاروباری اقسام', desc: 'کریانہ، کپڑے، کاسمیٹکس، فارمیسی، ڈیری، جم، کلینک، کار واش، شوروم اور ریپئر ورکشاپ کے لیے۔' },
    ],
    ctaPrimary: '14 دن کا مفت ٹرائل شروع کریں',
    ctaSecondary: 'قیمتیں اور پلان دیکھیں',
    faqs: [
      {
        q: 'کیا ایس بی خوش اردو اور رومن اردو میں استعمال کیا جا سکتا ہے؟',
        a: 'جی ہاں، آپ کسی بھی وقت ڈیش بورڈ اور اسٹور فرنٹ کو اردو (RTL)، رومن اردو یا انگریزی میں تبدیل کر سکتے ہیں۔',
      },
      {
        q: 'کیا آن لائن آرڈرز پر کوئی کمیشن کٹتا ہے؟',
        a: 'نہیں۔ ایس بی خوش میں آپ کی سیلز پر صفر فیصد کمیشن ہے۔ صرف مقررہ ماہانہ یا سالانہ PKR فیس ہے۔',
      },
    ],
  },
  {
    localeSlug: 'ur',
    langAttr: 'ur',
    dir: 'rtl',
    subPageKey: 'features',
    path: '/ur/features',
    metaTitle: 'ایس بی خوش کی خصوصیات – POS، اسٹاک اور کھاتہ | SB Khush',
    metaDescription:
      'ایس بی خوش کی تمام خصوصیات: کاؤنٹر POS، بارکوڈ بلنگ، کلو/گرام/لیٹر اسٹاک کنٹرول، ادھار کھاتہ اور سپلائر بل۔',
    eyebrow: 'پلیٹ فارم کی خصوصیات · اردو',
    h1: 'آن لائن اسٹور، POS بلنگ اور مکمل کاروباری مینجمنٹ',
    heroSummary:
      'کاغذی رجسٹر اور بکھرے ہوئے حساب کتاب سے نجات پائیں اور دکان کا ہر کام ایک محفوظ کلاؤڈ سسٹم سے چلائیں۔',
    highlightsTitle: 'اہم ماڈیولز',
    highlights: [
      { title: 'تیز کاؤنٹر POS بلنگ', desc: 'بارکوڈ اسکین یا نام سے تلاش کر کے سیکنڈوں میں رسید بنائیں۔' },
      { title: 'مکمل اسٹاک اور یونٹ کنٹرول', desc: 'پیس، کلو، گرام، لیٹر، آدھا لیٹر اور کارٹن کے حساب سے اسٹاک ٹریک کریں۔' },
      { title: 'کسٹمر ادھار کھاتہ', desc: 'بقایہ جات کا حساب رکھیں اور واٹس ایپ کے ذریعے یاد دہانی بھیجیں۔' },
    ],
    ctaPrimary: 'اپنی دکان رجسٹر کریں',
    ctaSecondary: 'تمام حل دیکھیں',
    faqs: [
      {
        q: 'کیا اسٹاف کے لیے الگ محدود اکاؤنٹس بنائے جا سکتے ہیں؟',
        a: 'جی ہاں، کیشیئر اور مینیجر کے لیے الگ اجازت نامے موجود ہیں تاکہ مالک کا منافع اور خریداری قیمت محفوظ رہے۔',
      },
    ],
  },
  {
    localeSlug: 'ur',
    langAttr: 'ur',
    dir: 'rtl',
    subPageKey: 'pricing',
    path: '/ur/pricing',
    metaTitle: 'ایس بی خوش پلانز اور PKR قیمتیں | SB Khush',
    metaDescription:
      'ایس بی خوش کے سستے پاکستانی روپے (PKR) پلانز دیکھیں: 14 دن مفت ٹرائل، اسٹارٹر 799 روپے، بزنس 1499 روپے اور پروفیشنل 2499 روپے ماہانہ۔',
    eyebrow: 'شفاف پاکستانی روپے قیمتیں · اردو',
    h1: 'ہر چھوٹے اور بڑے کاروبار کے لیے آسان PKR پلانز',
    heroSummary:
      'بغیر کسی بینک کارڈ کے 14 دن تک مفت آزمائیں، اور ضرورت کے مطابق ماہانہ یا سالانہ پلان منتخب کریں۔',
    highlightsTitle: 'دستیاب سبسکرپشن پلانز',
    highlights: [
      { title: '14 دن مفت ٹرائل (0 روپے)', desc: 'بغیر کسی ابتدائی فیس کے اپنا آن لائن اسٹور اور بلنگ ٹیسٹ کریں۔' },
      { title: 'اسٹارٹر (799 روپے) اور بزنس (1,499 روپے)', desc: 'بزنس پلان میں مکمل POS، کھاتہ، QR حاضری اور سپلائرز شامل ہیں۔' },
      { title: 'پروفیشنل (2,499 روپے ماہانہ)', desc: 'لامحدود مصنوعات، 15 اسٹاف اکاؤنٹس اور مکمل منافع و نقصان رپورٹس۔' },
    ],
    ctaPrimary: 'مفت ٹرائل شروع کریں',
    ctaSecondary: 'مکمل قیمتیں دیکھیں',
    faqs: [
      {
        q: 'ٹرائل ختم ہونے کے بعد کیا میرا ڈیٹا محفوظ رہے گا؟',
        a: 'جی ہاں، آپ کی مصنوعات، آرڈرز اور کھاتہ ریکارڈز مکمل محفوظ رہتے ہیں۔',
      },
    ],
  },
  {
    localeSlug: 'ur',
    langAttr: 'ur',
    dir: 'rtl',
    subPageKey: 'about',
    path: '/ur/about',
    metaTitle: 'ایس بی خوش کے بارے میں – پاکستانی کاروبار کا ڈیجیٹل ساتھی',
    metaDescription:
      'جانیں کہ ایس بی خوش کس طرح پاکستان بھر کے دکانداروں، تھوک فروشوں، ڈیریز، جمز اور کلینکس کو محفوظ ڈیجیٹل سسٹم فراہم کرتا ہے۔',
    eyebrow: 'ہمارے بارے میں · اردو',
    h1: 'پاکستان کے ہر کاروبار کے لیے آسان اور محفوظ ڈیجیٹل نظام',
    heroSummary:
      'ہمارا مقصد چھوٹے دکاندار سے لے کر بڑے ڈسٹری بیوٹر تک ہر کاروبار کو جدید آن لائن اسٹور اور منظم حساب کتاب دینا ہے۔',
    highlightsTitle: 'ہمارے بنیادی اصول',
    highlights: [
      { title: 'مکمل ڈیٹا سیکیورٹی', desc: 'ہر دکان کا ڈیٹا الگ اور محفوظ فائربیس رولز کے تحت محفوظ رہتا ہے۔' },
      { title: 'زیرو سیلز کمیشن', desc: 'آپ کی محنت کا پورا منافع آپ کے پاس رہتا ہے۔' },
      { title: 'مقامی زبان اور ادائیگیاں', desc: 'اردو، رومن اردو، PKR اور مقامی والٹس کی مکمل سپورٹ۔' },
    ],
    ctaPrimary: 'مفت اکاؤنٹ بنائیں',
    ctaSecondary: 'رابطہ کریں',
    faqs: [
      {
        q: 'کیا میں موبائل فون پر بھی پورا نظام چلا سکتا ہوں؟',
        a: 'جی ہاں، موبائل اور کمپیوٹر دونوں پر آسانی سے چلتا ہے۔',
      },
    ],
  },
  {
    localeSlug: 'ur',
    langAttr: 'ur',
    dir: 'rtl',
    subPageKey: 'contact',
    path: '/ur/contact',
    metaTitle: 'ایس بی خوش سے رابطہ کریں – سپورٹ اور رہنمائی',
    metaDescription:
      'اسٹور سیٹ اپ، پروڈکٹ لسٹنگ، ایزی پیسہ/جاز کیش یا سبسکرپشن رہنمائی کے لیے support@sbkhush.com پر رابطہ کریں۔',
    eyebrow: 'کسٹمر سپورٹ اور رہنمائی · اردو',
    h1: 'ایس بی خوش آن بورڈنگ ٹیم سے رابطہ کریں',
    heroSummary:
      'دکان سیٹ اپ، POS یا پلان اپ گریڈ کے حوالے سے مدد کے لیے ہمیں ای میل کریں یا کانٹیکٹ فارم استعمال کریں۔',
    highlightsTitle: 'رابطے کے ذرائع',
    highlights: [
      { title: 'آفیشل سپورٹ ای میل', desc: 'support@sbkhush.com پر اپنا پیغام یا اسٹور کا نام ارسال کریں۔' },
      { title: 'آن لائن رابطہ فارم', desc: 'براہ راست انکوائری کے لیے /contact صفحہ کھولیں۔' },
      { title: 'رہنما گائیڈز', desc: 'مفید تجارتی گائیڈز کے لیے /guides سیکشن ملاحظہ کریں۔' },
    ],
    ctaPrimary: 'رابطہ صفحہ کھولیں',
    ctaSecondary: '14 دن مفت ٹرائل',
    faqs: [
      {
        q: 'مدد کے لیے ای میل کہاں بھیجیں؟',
        a: 'آپ براہ راست support@sbkhush.com پر ای میل کر سکتے ہیں۔',
      },
    ],
  },
  {
    localeSlug: 'ur',
    langAttr: 'ur',
    dir: 'rtl',
    subPageKey: 'faq',
    path: '/ur/faq',
    metaTitle: 'اکثر پوچھے گئے سوالات (اردو) | ایس بی خوش',
    metaDescription:
      'ایس بی خوش کے مفت ٹرائل، POS، ادھار کھاتہ، ایزی پیسہ/جاز کیش، اور ڈیٹا پرائیویسی سے متعلق عام سوالات کے جوابات۔',
    eyebrow: 'سوالات و جوابات · اردو',
    h1: 'ایس بی خوش کے بارے میں عام سوالات',
    heroSummary:
      'اسٹور بنانے، ادائیگیوں، اور اسٹاک سنک کے حوالے سے دکانداروں کے اہم سوالات کے واضح جوابات۔',
    highlightsTitle: 'اہم موضوعات',
    highlights: [
      { title: 'مفت ٹرائل اور ڈیٹا تحفظ', desc: '14 دن کے بعد بھی آپ کا تمام ڈیٹا محفوظ رہتا ہے۔' },
      { title: 'کیس آن ڈیلیوری اور والٹس', desc: 'COD، ایزی پیسہ، جاز کیش اور بینک ٹرانسفر رسید کی سہولت موجود ہے۔' },
      { title: 'کاؤنٹر اور آن لائن اسٹاک', desc: 'ایک ہی اسٹاک دونوں جگہ خودکار طور پر منہا ہوتا ہے۔' },
    ],
    ctaPrimary: 'مکمل سوالات دیکھیں',
    ctaSecondary: 'مفت ٹرائل شروع کریں',
    faqs: [
      {
        q: 'کیا گاہک بغیر اکاؤنٹ بنائے آرڈر کر سکتے ہیں؟',
        a: 'جی ہاں، گیسٹ چیک آؤٹ کی سہولت موجود ہے۔',
      },
    ],
  },

  // =========================================================================
  // ROMAN URDU (/roman-urdu/* — LTR)
  // =========================================================================
  {
    localeSlug: 'roman-urdu',
    langAttr: 'ur-Latn',
    dir: 'ltr',
    subPageKey: 'home',
    path: '/roman-urdu',
    metaTitle: 'SB Khush – Har Karobar Ka Digital Saathi | Roman Urdu',
    metaDescription:
      'Apni online dukaan, counter POS billing, stock inventory, aur customer Udhaar Khata ek mobile-friendly platform par chalayein. 14 din ka free trial.',
    eyebrow: 'Har Karobar Ka Digital Saathi · Roman Urdu',
    h1: 'Har Pakistani Karobar Ke Liye Online Store, POS aur Khata System',
    heroSummary:
      'Chahe aap kiryana, clothing, cosmetics, pharmacy, dairy, gym, clinic, car wash, ya repair workshop chalate hon—har hisab kitab aur online orders ek jagah manage karein.',
    highlightsTitle: 'SB Khush Kyun Behtar Hai?',
    highlights: [
      { title: '60 Seconds Mein Digital Dukaan', desc: 'Apna store link banayein aur WhatsApp/Instagram customers se seedhay orders lein.' },
      { title: 'Counter POS + Web Stock Sync', desc: 'Dukaan par bill kaatein ya online order aaye, stock ek sath update hota hai.' },
      { title: 'EasyPaisa, JazzCash & COD Ready', desc: 'Local wallets, bank transfer slip upload, aur store pickup slots shamil hain.' },
    ],
    ctaPrimary: '14 Din Ka Free Trial Shuru Karein',
    ctaSecondary: 'Plans aur Qeemat Dekhein',
    faqs: [
      {
        q: 'Kya mein phone par apni dukaan manage kar sakta hoon?',
        a: 'Ji haan, mobile browser aur laptop dono par aasani se chalta hai.',
      },
      {
        q: 'Kya har order par koi commission kat-ti hai?',
        a: 'Bilkul nahi. Aapki sales par 0% commission hai, sirf sasta monthly ya annual PKR plan hota hai.',
      },
    ],
  },
  {
    localeSlug: 'roman-urdu',
    langAttr: 'ur-Latn',
    dir: 'ltr',
    subPageKey: 'features',
    path: '/roman-urdu/features',
    metaTitle: 'SB Khush Features Roman Urdu – POS, Khata & Inventory',
    metaDescription:
      'SB Khush ke features Roman Urdu mein jaanein: barcode counter POS, KG/Litre/Piece inventory, customer Udhaar Khata, aur 19+ business modes.',
    eyebrow: 'Platform Features · Roman Urdu',
    h1: 'Counter POS, Stock Control aur Customer Khata Ke Mukammal Tools',
    heroSummary:
      'Kaghazi register aur manual galtiyon ko khatam karein. Har sale, kharcha aur udhaar mobile ya laptop par clear rakhein.',
    highlightsTitle: 'Ahem Modules',
    highlights: [
      { title: 'Fast Counter POS Billing', desc: 'Barcode scan aur search se foran bill banayein aur thermal receipt print karein.' },
      { title: 'Customer Khata & Purchases', desc: 'Udhaar recoveries, supplier bills aur rozana ke kharche ek jagah save karein.' },
      { title: 'Staff Accounts & Security', desc: 'Cashiers ko sirf billing access dein aur owner ka profit bilkul private rakhein.' },
    ],
    ctaPrimary: 'Free Store Banayein',
    ctaSecondary: 'Solutions Explore Karein',
    faqs: [
      {
        q: 'Kya helpers Roman Urdu interface use kar sakte hain?',
        a: 'Ji haan, English, Urdu aur Roman Urdu teeno languages ek click mein switch ho jati hain.',
      },
    ],
  },
  {
    localeSlug: 'roman-urdu',
    langAttr: 'ur-Latn',
    dir: 'ltr',
    subPageKey: 'pricing',
    path: '/roman-urdu/pricing',
    metaTitle: 'SB Khush Qeemat aur PKR Plans (Roman Urdu) | SB Khush',
    metaDescription:
      'Transparent PKR subscription plans: 14-day Free Trial (Rs. 0), Starter Rs. 799/mo, Business Rs. 1,499/mo, Professional Rs. 2,499/mo.',
    eyebrow: 'Sastay PKR Plans · Roman Urdu',
    h1: 'Har Shop aur Karobar Ke Liye Asaan Monthly aur Yearly Plans',
    heroSummary:
      'Pehle 14 din Rs. 0 mein mukammal test karein. Jab kaam barhay tab apni marzi ka PKR plan activate karein.',
    highlightsTitle: 'Plans Ki Tafseel',
    highlights: [
      { title: '14-Day Free Trial (Rs. 0)', desc: 'Bina kisi card ke storefront aur catalog test karein.' },
      { title: 'Starter (Rs. 799) & Business (Rs. 1,499)', desc: 'Business plan mein POS, Khata, QR attendance aur reminders shamil hain.' },
      { title: 'Professional (Rs. 2,499/mo)', desc: 'Unlimited products, 15 staff seats aur complete net profit analytics.' },
    ],
    ctaPrimary: 'Free Trial Shuru Karein',
    ctaSecondary: 'Full Pricing Page',
    faqs: [
      {
        q: 'Kya annual plan par discount milta hai?',
        a: 'Ji haan, yearly billing par 2 mahine ki bachat hoti hai.',
      },
    ],
  },
  {
    localeSlug: 'roman-urdu',
    langAttr: 'ur-Latn',
    dir: 'ltr',
    subPageKey: 'about',
    path: '/roman-urdu/about',
    metaTitle: 'SB Khush Ke Baray Mein (Roman Urdu) | Har Karobar Ka Digital Saathi',
    metaDescription:
      'Jaanein ke SB Khush kis tarah Pakistan bhar ke retail stores, wholesalers, dairies aur service centers ko aage badha raha hai.',
    eyebrow: 'Hamare Baray Mein · Roman Urdu',
    h1: 'Pakistani Karobar Ko Digital aur Munazzam Banane Ka Platform',
    heroSummary:
      'Chhoti dukaan se lekar wholesale mandi aur specialist clinic tak, har business ko apna alag aur mehfooz workspace milta hai.',
    highlightsTitle: 'Hamari Khasiyat',
    highlights: [
      { title: 'Har Shop Ka Alag Safe Data', desc: 'Firestore rules ke zariye har business ka data doosron se bilkul alag rehta hai.' },
      { title: 'Zero Order Commission', desc: 'Koi chhupi fees ya sales par percentage nahi.' },
      { title: 'Sab Zabanon Mein Asaan', desc: 'English, Urdu aur Roman Urdu ki mukammal sahulat.' },
    ],
    ctaPrimary: 'Apni Shop Register Karein',
    ctaSecondary: 'Guides Parhein',
    faqs: [
      {
        q: 'Kya ghar se kaam karne walay home sellers bhi use kar sakte hain?',
        a: 'Ji haan, Home-Based Seller mode WhatsApp aur social media sellers ke liye hi banaya gaya hai.',
      },
    ],
  },
  {
    localeSlug: 'roman-urdu',
    langAttr: 'ur-Latn',
    dir: 'ltr',
    subPageKey: 'contact',
    path: '/roman-urdu/contact',
    metaTitle: 'SB Khush Rabta Page (Roman Urdu) – Onboarding & Help',
    metaDescription:
      'Dukaan setup, product upload, EasyPaisa/JazzCash settings ya subscription madad ke liye support@sbkhush.com par rabta karein.',
    eyebrow: 'Rabta aur Madad · Roman Urdu',
    h1: 'SB Khush Support Team Se Rabta Karein',
    heroSummary:
      'Catalog upload, payment settings ya plan upgrade ke liye koi sawal ho to support@sbkhush.com par email bhejein ya contact form use karein.',
    highlightsTitle: 'Madad Ke Zariye',
    highlights: [
      { title: 'Official Email Support', desc: 'support@sbkhush.com par apna message bhejein.' },
      { title: 'Contact Form', desc: '/contact par jakar seedha support email tayyar karein.' },
      { title: 'Business Guides', desc: '/guides par step-by-step tareeqe dekhein.' },
    ],
    ctaPrimary: 'Contact Form Kholein',
    ctaSecondary: 'Free Trial Shuru Karein',
    faqs: [
      {
        q: 'Support team se kaise rabta karein?',
        a: 'support@sbkhush.com par email karein ya https://sbkhush.com/contact form fill karein.',
      },
    ],
  },
  {
    localeSlug: 'roman-urdu',
    langAttr: 'ur-Latn',
    dir: 'ltr',
    subPageKey: 'faq',
    path: '/roman-urdu/faq',
    metaTitle: 'Aam Sawaalat (Roman Urdu) | SB Khush',
    metaDescription:
      'SB Khush free trial, counter POS, Udhaar Khata, EasyPaisa/JazzCash payments aur tenant security ke baray mein aam sawaalat.',
    eyebrow: 'Sawaalat o Jawaabat · Roman Urdu',
    h1: 'Shopkeepers Ke Aam Sawaalat Aur Unke Jawaabat',
    heroSummary:
      'Trial, billing, stock sync aur local wallets se mutalliq tamam bunyadi sawaalat ke saaf jawaabat.',
    highlightsTitle: 'Bunyadi Maloomat',
    highlights: [
      { title: '14-Day Trial Safety', desc: 'Trial khatam hone par bhi aapka catalog aur Khata data delete nahi hota.' },
      { title: 'Wallets & COD Support', desc: 'Cash on Delivery, EasyPaisa, JazzCash, IBFT aur Self-Pickup sab chalte hain.' },
      { title: 'Shared POS Stock', desc: 'Online order aur dukaan ka bill ek hi inventory se update hota hai.' },
    ],
    ctaPrimary: 'Tamam FAQs Dekhein',
    ctaSecondary: 'Free Trial Start Karein',
    faqs: [
      {
        q: 'Kya internet ke zariye har shehar mein chal sakta hai?',
        a: 'Ji haan, pure Pakistan ke har shehar mein browser se aasani se chalta hai.',
      },
    ],
  },
];

export function getMultilingualSeoPage(
  localeSlug?: string,
  subPageKey: SeoSubPageKey = 'home'
): LocalizedSeoPageContent | undefined {
  const normLocale = (localeSlug || '').trim().toLowerCase() as SeoLocaleSlug;
  const normSub = (subPageKey || 'home').trim().toLowerCase() as SeoSubPageKey;
  return MULTILINGUAL_SEO_PAGES.find(
    (p) => p.localeSlug === normLocale && p.subPageKey === normSub
  );
}

/**
 * Generates bidirectional hreflang alternates for multilingual platform routes
 * and their primary root English/x-default counterparts.
 */
export function getHreflangAlternatesForSubPage(subPageKey: SeoSubPageKey): HreflangAlternate[] {
  const suffix = subPageKey === 'home' ? '' : `/${subPageKey}`;
  const defaultHref = `https://sbkhush.com${suffix || '/'}`;
  return [
    { hrefLang: 'x-default', href: defaultHref },
    { hrefLang: 'en', href: `https://sbkhush.com/en${suffix}` },
    { hrefLang: 'ur', href: `https://sbkhush.com/ur${suffix}` },
    { hrefLang: 'ur-Latn', href: `https://sbkhush.com/roman-urdu${suffix}` },
  ];
}
