# SB Khush — Restaurant Digital Ordering Module Guide

This guide covers architecture, setup, security, operations, and deployment for the **Restaurant Digital Ordering Module** integrated into SB Khush.

---

## 1. Overview & Architecture

The module registers `restaurant` as the 20th `BusinessType` and `IndustryGroup` while preserving all existing SB Khush verticals, authentication, subscriptions, POS, Khata, SEO, and referral routes (`/r/:refCode`).

### Routes
- **Public Customer Storefront (No Login Required)**
  - `/r/:restaurantSlug/menu` — Browse-only digital menu
  - `/r/:restaurantSlug/t/:tableSlug?token=<qrToken>` — QR-verified dine-in ordering for a specific table
  - `/r/:restaurantSlug/t/:tableSlug/order/:orderId?token=<qrToken>&track=<trackingToken>` — Token-scoped live order status & receipt
- **Merchant Dashboard (13 Views)**
  - `/dashboard/restaurant` (and `/dashboard` index for restaurant shops) — Overview & onboarding checklist
  - `/dashboard/restaurant/tables` — Table CRUD, enable/disable, 1-click 10-table initialization
  - `/dashboard/restaurant/qr-codes` — QR preview, PNG download, 4-up A4 PDF export, print cards, token regeneration
  - `/dashboard/restaurant/menu` — Digital menu preview & public link
  - `/dashboard/restaurant/categories` — Category CRUD, ordering, safe delete
  - `/dashboard/restaurant/products` — Dish CRUD, image upload/URL, availability, visibility, prep time, spice level, variants & add-ons
  - `/dashboard/restaurant/modifiers` — Reusable variant and add-on groups
  - `/dashboard/restaurant/orders` — Live orders (`onSnapshot`), status transitions, KOT & customer receipt printing, reject/cancel reason modal, Web Audio alerts
  - `/dashboard/restaurant/kitchen` — 4-column fullscreen Kitchen Display System (New, Accepted, Preparing, Ready) with elapsed timers
  - `/dashboard/restaurant/payments` — Cash confirmation, Safepay/JazzCash/Easypaisa readiness, webhook URLs, payment ledger & refund recording
  - `/dashboard/restaurant/whatsapp` — WhatsApp Cloud API settings, event toggles, click-to-chat fallback, delivery logs
  - `/dashboard/restaurant/reports` — Paid-only revenue analytics, daily chart, cash vs online split, best-sellers, category/table sales, CSV export
  - `/dashboard/restaurant/settings` — Profile, logo/banner, tax, service charge, discount, ordering rules, read-only Super Admin limits
- **Super Admin**
  - `/super-admin/restaurants` — Global overview, usage metrics, and per-shop controls (`enabled`, `maxTables`, `onlinePaymentsEnabled`, `whatsappEnabled`)
  - Compact summary card inside `/super-admin/shops/:shopId`

---

## 2. Firestore Data Model

All tenant records live strictly under `/shops/{shopId}/`:

| Subcollection / Doc | Purpose | Public Access |
| --- | --- | --- |
| `restaurantSettings/general` | Public restaurant profile, tax/discount, ordering toggles (no secrets) | `get` only |
| `restaurantSettings/integrations` | Non-secret WhatsApp number, optional Phone Number ID, alert toggles | Staff only |
| `restaurantTables/{tableId}` | Table metadata, raw `qrToken`, `qrTokenHash`, capacity, status | Staff only |
| `restaurantTableTokens/rtk_<sha256>` | Public lookup projection keyed by SHA-256 hash of `qrToken` | `get` only (no `list`) |
| `restaurantCategories/{categoryId}` | Menu categories | `get`, `list` |
| `restaurantMenu/{itemId}` | Food items (`isActive`, `isAvailable`, pricing, modifiers) | `get`, `list` where `isActive == true` |
| `restaurantModifierGroups/{groupId}` | Reusable variant & add-on groups | `get`, `list` |
| `restaurantOrders/{orderId}` | Full order document with immutable item snapshots & totals | No public read (`create` validated) |
| `restaurantOrderTracking/rtr_<sha256>` | PII-free customer tracking projection (first name only) | `get` only (no `list`) |
| `restaurantOrderIdempotency/idem_<sha256>` | Duplicate-submission guard for checkout retries | `get` / `create` by exact ID |
| `restaurantPayments/{paymentId}` | Cash & online payment ledger entries | Staff only (clients cannot forge `paid`) |
| `restaurantNotifications/{logId}` | WhatsApp Cloud API & click-to-chat audit logs | Staff only |
| `restaurantWebhookEvents/{eventId}` | Replay-protection log for signed gateway webhooks | Super Admin / Admin SDK only |

Super Admin limits are stored on `shops/{shopId}.restaurantConfig` and blocked from creation or modification by non-Super-Admin users in `firestore.rules`.

---

## 3. Optional Server-Side Integrations

Cash payments, digital menus, table QR ordering, kitchen display, reports, in-app notifications, and WhatsApp click-to-chat (`wa.me`) work immediately **without** any payment or WhatsApp credentials.

If you later activate automated online payment gateways or Meta WhatsApp Cloud API on a self-hosted Node.js server or Firebase Cloud Functions, configure those credentials **strictly on the server** (never in `VITE_*` variables, `.env.example`, or Firestore).

- Unconfigured online gateways automatically appear as **Not Configured** and stay disabled at checkout.
- Unconfigured WhatsApp Cloud API automatically appears as **Not Connected** while keeping configuration fields ready for future activation.

---

## 4. Firebase Spark vs Blaze & Hosting Matrix

| Feature | GitHub Pages (Static) + Spark | Node.js Server (`server.ts` on Hostinger/Cloud Run) + Spark Firestore | Firebase Blaze + Cloud Functions |
| --- | --- | --- | --- |
| Table CRUD, QR PNG/PDF, Menu, Modifiers | Supported | Supported | Supported |
| Live Orders, KDS, Cash Payments, Reports | Supported | Supported | Supported |
| WhatsApp Click-to-Chat (`wa.me`) | Supported | Supported | Supported |
| Server-Side Authoritative Order API | Firestore fallback (validated) | Full Express API | Full Express API |
| Automated WhatsApp Cloud API | Not supported (no server) | Supported | Supported |
| Online Payments (Safepay/JazzCash/Easypaisa) | Not supported | Supported (optional server-side settlement credentials required) | Supported (`restaurantPaymentWebhook` HTTPS function) |

> **Important:** Firebase Cloud Functions making outbound HTTPS requests (payment gateways or Meta Graph API) require the **Blaze** pay-as-you-go plan. Running `server.ts` on Node.js hosting (such as Hostinger Node.js, Cloud Run, or a VPS) lets you keep Firestore on **Spark** while still handling webhooks and outbound API calls.

---

## 5. Payment Gateway Webhooks & Security

- **Orders are never marked paid from a browser return URL or screenshot.**
- Every gateway webhook is verified using **HMAC-SHA256** and constant-time comparison (`crypto.timingSafeEqual`).
- Processed webhook IDs are recorded in `restaurantWebhookEvents` to prevent replay attacks.
- Unconfigured gateways are explicitly labeled **Not Configured** and hidden from public checkout.

### Webhook URLs (Express `server.ts`)
- Safepay: `https://<your-domain>/api/restaurant/payments/webhook/safepay?shopId=<shopId>`
- JazzCash: `https://<your-domain>/api/restaurant/payments/webhook/jazzcash?shopId=<shopId>`
- Easypaisa: `https://<your-domain>/api/restaurant/payments/webhook/easypaisa?shopId=<shopId>`

### Cloud Functions Webhook (Blaze)
Exported from `functions/src/index.ts` as `restaurantPaymentWebhook` (plus callable `initializeRestaurantTables` and Firestore trigger `onRestaurantOrderCreated`).

---

## 6. Merchant Operations Quick Guide

1. **Setup Tables**: New restaurant signups automatically create **Table 01 – Table 10** (idempotent, honoring `maxTables`). You can also trigger initialization from **Tables** or **Overview**.
2. **Print QR Codes**: Open **QR Codes** to download individual PNGs, export a **4-up A4 PDF**, or print directly. If a table card is lost or abused, click **Regenerate Token** — the previous QR code is immediately invalidated.
3. **Build Your Menu**: Add categories first, then optional reusable modifier groups (e.g., Size, Extra Cheese), then add dishes with images, pricing, and availability. No sample/demo dishes are auto-inserted into production shops.
4. **Manage Live Orders**: Open **Live Orders** (or **Kitchen Display** on a tablet/monitor). Enable browser notifications for new-order chimes. Print KOT or customer receipts with one click. Rejecting or cancelling an order requires a reason.
5. **Collect Payments**: Cash orders start `unpaid`. Once collected, confirm under **Live Orders** or **Payments** to move them to `paid` and include them in revenue reports.
6. **Review Reports**: Revenue strictly counts `paymentStatus === 'paid'`. Export any date range to CSV.

---

## 7. Staff Roles & Permissions

Three restaurant roles are included alongside existing roles:
- `chef` — Kitchen Display & order prep views
- `waiter` — Tables, QR preview, and order serving
- `cashier` — Payments, cash confirmation, and receipts

Permissions can be customized per staff member (`restaurant_tables`, `restaurant_qr`, `restaurant_menu`, `restaurant_orders`, `restaurant_kitchen`, `restaurant_payments`, `restaurant_whatsapp`, `restaurant_reports`, `restaurant_settings`).

---

## 8. Troubleshooting

- **"Invalid or expired table QR code"**: The table's QR token was regenerated or the table is disabled. Reprint from **QR Codes** or re-enable in **Tables**.
- **Online gateway toggle is disabled**: Verify all three conditions: (1) Super Admin enabled `onlinePaymentsEnabled` for the shop, (2) all required server environment variables are set, and (3) the app is talking to the Express backend (not purely static hosting).
- **WhatsApp Cloud API shows `Not Connected`**: Optional automated Cloud API dispatch stays disabled until real server-side Meta credentials are added later. In-app dashboard notifications and click-to-chat fallback work immediately once your business WhatsApp number is saved.
- **Order not appearing in Collected Revenue**: Check **Payments** — unpaid, pending, failed, cancelled, and refunded orders are intentionally excluded until `paymentStatus === 'paid'`.
