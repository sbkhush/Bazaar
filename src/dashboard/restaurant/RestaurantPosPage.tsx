import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  Banknote,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  Utensils,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDashboard } from '../DashboardContext';
import {
  confirmCashPayment,
  createPosRestaurantOrder,
  getRestaurantSettings,
  subscribeRestaurantCategories,
  subscribeRestaurantMenu,
  subscribeRestaurantModifierGroups,
  subscribeRestaurantOrders,
  subscribeRestaurantTables,
  transferRestaurantOrderTable,
  updateRestaurantOrderStatus,
  type PosOrderType,
} from '../../services/restaurantService';
import {
  RESTAURANT_ORDER_STATUS_LABELS,
  RESTAURANT_PAYMENT_STATUS_LABELS,
  RESTAURANT_PROVIDER_LABELS,
  buildCartLineKey,
  calculateRestaurantCartPreview,
  getActiveManualPaymentAccounts,
  isActiveRestaurantOrderStatus,
  resolveItemModifierGroups,
  roundPkr,
} from '../../utils/restaurantDomain';
import type {
  RestaurantCartItem,
  RestaurantCategory,
  RestaurantDiscountType,
  RestaurantManualPaymentProvider,
  RestaurantMenuItem,
  RestaurantModifierGroup,
  RestaurantOrder,
  RestaurantOrderStatus,
  RestaurantSettings,
  RestaurantTable,
  SelectedRestaurantModifier,
} from '../../types/restaurant';

interface HeldPosTicket {
  id: string;
  label: string;
  orderType: PosOrderType;
  tableId: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  discountType: RestaurantDiscountType;
  discountValue: string;
  items: RestaurantCartItem[];
  savedAt: string;
}

const fmtPkr = (value: number) => `Rs. ${Math.round(Number(value) || 0).toLocaleString('en-PK')}`;

const readHeldTickets = (shopId: string): HeldPosTicket[] => {
  try {
    const raw = window.localStorage.getItem(`sbk_rpos_held_${shopId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeHeldTickets = (shopId: string, tickets: HeldPosTicket[]) => {
  try {
    window.localStorage.setItem(`sbk_rpos_held_${shopId}`, JSON.stringify(tickets.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
};

export const RestaurantPosPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { shopId, shop, isReadOnly, hasPermission } = useDashboard();
  const canTakeOrders = hasPermission('restaurant_orders') && !isReadOnly;
  const canConfirmPayments = hasPermission('restaurant_payments') && !isReadOnly;

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [categories, setCategories] = useState<RestaurantCategory[]>([]);
  const [menuItems, setMenuItems] = useState<RestaurantMenuItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<RestaurantModifierGroup[]>([]);
  const [orders, setOrders] = useState<RestaurantOrder[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'register' | 'open_tickets' | 'held'>('register');

  // Ticket builder state
  const [orderType, setOrderType] = useState<PosOrderType>('dine_in');
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [discountType, setDiscountType] = useState<RestaurantDiscountType>('none');
  const [discountValue, setDiscountValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'manual'>('cash');
  const [manualProvider, setManualProvider] = useState<RestaurantManualPaymentProvider>('jazzcash_manual');
  const [paymentReference, setPaymentReference] = useState('');
  const [collectCashNow, setCollectCashNow] = useState(true);
  const [cart, setCart] = useState<RestaurantCartItem[]>([]);
  const [heldTickets, setHeldTickets] = useState<HeldPosTicket[]>([]);

  // Modifier picker modal
  const [modModalItem, setModModalItem] = useState<RestaurantMenuItem | null>(null);
  const [modSelections, setModSelections] = useState<SelectedRestaurantModifier[]>([]);
  const [modNote, setModNote] = useState('');

  // Receipt & feedback state
  const [receiptOrder, setReceiptOrder] = useState<RestaurantOrder | null>(null);
  const [transferOrder, setTransferOrder] = useState<RestaurantOrder | null>(null);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    setHeldTickets(readHeldTickets(shopId));

    const unsubs = [
      subscribeRestaurantTables(shopId, (rows) => setTables(rows.filter((t) => t.isActive !== false))),
      subscribeRestaurantCategories(shopId, (rows) => setCategories(rows.filter((c) => c.isActive !== false))),
      subscribeRestaurantMenu(shopId, (rows) => {
        setMenuItems(rows.filter((m) => m.isActive !== false));
        setLoading(false);
      }),
      subscribeRestaurantModifierGroups(shopId, (rows) => setModifierGroups(rows.filter((g) => g.isActive !== false))),
      subscribeRestaurantOrders(shopId, setOrders),
    ];

    getRestaurantSettings(shopId)
      .then((s) => {
        if (s) {
          setSettings(s);
          const activeManual = getActiveManualPaymentAccounts(s);
          if (activeManual[0]) {
            setManualProvider(activeManual[0].provider);
          }
        }
      })
      .catch(() => {});

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [shopId]);

  const activeOrders = useMemo(
    () => orders.filter((o) => isActiveRestaurantOrderStatus(o.status)),
    [orders]
  );

  const occupiedTableIds = useMemo(() => {
    const set = new Set<string>();
    for (const o of activeOrders) {
      if (o.tableId && !o.tableId.startsWith('pos_')) {
        set.add(o.tableId);
      }
    }
    return set;
  }, [activeOrders]);

  const activeManualAccounts = useMemo(
    () => getActiveManualPaymentAccounts(settings),
    [settings]
  );

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategoryId !== 'all' && item.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategoryId, search]);

  const numericDiscountValue = Math.max(0, Number(discountValue) || 0);
  const totalsPreview = useMemo(
    () =>
      calculateRestaurantCartPreview(cart, {
        taxRatePercent: settings?.taxRatePercent || 0,
        serviceChargePercent: settings?.serviceChargePercent || 0,
        discountType,
        discountValue: discountType === 'none' ? 0 : numericDiscountValue,
      }),
    [cart, settings?.taxRatePercent, settings?.serviceChargePercent, discountType, numericDiscountValue]
  );

  const addLineToCart = (
    item: RestaurantMenuItem,
    selectedModifiers: SelectedRestaurantModifier[],
    specialInstructions?: string
  ) => {
    const cleanNote = (specialInstructions || '').trim();
    const lineKey = buildCartLineKey(item.id, selectedModifiers, cleanNote);
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.lineKey === lineKey);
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
          basePrice: roundPkr(item.price),
          quantity: 1,
          selectedModifiers,
          ...(cleanNote ? { specialInstructions: cleanNote } : {}),
        },
      ];
    });
    setError(null);
  };

  const handleMenuTileClick = (item: RestaurantMenuItem) => {
    if (!item.isAvailable || !canTakeOrders) return;
    const itemGroups = resolveItemModifierGroups(item, modifierGroups);
    if (itemGroups.length === 0) {
      addLineToCart(item, []);
      return;
    }
    const defaults: SelectedRestaurantModifier[] = [];
    for (const grp of itemGroups) {
      if (grp.required && grp.type === 'variant') {
        const firstOpt = grp.options.find((o) => o.isAvailable !== false);
        if (firstOpt) {
          defaults.push({
            groupId: grp.id,
            groupName: grp.name,
            optionId: firstOpt.id,
            optionName: firstOpt.name,
            priceDelta: firstOpt.priceDelta,
            type: grp.type,
          });
        }
      }
    }
    setModModalItem(item);
    setModSelections(defaults);
    setModNote('');
  };

  const toggleModifierOption = (
    grp: RestaurantModifierGroup,
    opt: { id: string; name: string; priceDelta: number }
  ) => {
    setModSelections((prev) => {
      const exists = prev.some((m) => m.groupId === grp.id && m.optionId === opt.id);
      if (grp.type === 'variant' || grp.maxSelect === 1) {
        const filtered = prev.filter((m) => m.groupId !== grp.id);
        return exists && !grp.required
          ? filtered
          : [
              ...filtered,
              {
                groupId: grp.id,
                groupName: grp.name,
                optionId: opt.id,
                optionName: opt.name,
                priceDelta: opt.priceDelta,
                type: grp.type,
              },
            ];
      }
      if (exists) {
        return prev.filter((m) => !(m.groupId === grp.id && m.optionId === opt.id));
      }
      return [
        ...prev,
        {
          groupId: grp.id,
          groupName: grp.name,
          optionId: opt.id,
          optionName: opt.name,
          priceDelta: opt.priceDelta,
          type: grp.type,
        },
      ];
    });
  };

  const updateCartQty = (lineKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.lineKey === lineKey ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0 && l.quantity <= 99)
    );
  };

  const updateCartNote = (lineKey: string, note: string) => {
    setCart((prev) =>
      prev.map((l) => (l.lineKey === lineKey ? { ...l, specialInstructions: note } : l))
    );
  };

  const clearTicket = () => {
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setOrderNotes('');
    setDiscountType('none');
    setDiscountValue('');
    setPaymentReference('');
    setError(null);
  };

  const handleHoldTicket = () => {
    if (cart.length === 0) return;
    const tableName =
      orderType === 'dine_in'
        ? tables.find((t) => t.id === selectedTableId)?.name || 'Dine-In'
        : orderType === 'takeaway'
        ? 'Takeaway'
        : 'Pickup';
    const nextTicket: HeldPosTicket = {
      id: `hold_${Date.now()}`,
      label: `${tableName} · ${customerName.trim() || `${cart.length} items`}`,
      orderType,
      tableId: selectedTableId,
      customerName,
      customerPhone,
      notes: orderNotes,
      discountType,
      discountValue,
      items: cart,
      savedAt: new Date().toISOString(),
    };
    const nextList = [nextTicket, ...heldTickets];
    setHeldTickets(nextList);
    writeHeldTickets(shopId, nextList);
    clearTicket();
    setNotice('Ticket saved on hold. Resume it anytime from the Held tab.');
  };

  const handleResumeTicket = (ticket: HeldPosTicket) => {
    setOrderType(ticket.orderType);
    setSelectedTableId(ticket.tableId);
    setCustomerName(ticket.customerName);
    setCustomerPhone(ticket.customerPhone);
    setOrderNotes(ticket.notes);
    setDiscountType(ticket.discountType);
    setDiscountValue(ticket.discountValue);
    setCart(ticket.items);
    const remaining = heldTickets.filter((t) => t.id !== ticket.id);
    setHeldTickets(remaining);
    writeHeldTickets(shopId, remaining);
    setActiveTab('register');
    setNotice(`Resumed ticket "${ticket.label}".`);
  };

  const handleDeleteHeld = (ticketId: string) => {
    const remaining = heldTickets.filter((t) => t.id !== ticketId);
    setHeldTickets(remaining);
    writeHeldTickets(shopId, remaining);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canTakeOrders || !shop || !currentUser || submitting) return;
    if (cart.length === 0) {
      setError('Add at least one menu item before submitting.');
      return;
    }
    const chosenTable =
      orderType === 'dine_in' ? tables.find((t) => t.id === selectedTableId) || null : null;
    if (orderType === 'dine_in' && !chosenTable) {
      setError('Please select a dining table for Dine-In orders.');
      return;
    }
    if (paymentMethod === 'manual' && paymentReference.trim().length < 4) {
      setError('Enter the transfer Transaction ID (at least 4 characters).');
      return;
    }

    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const result = await createPosRestaurantOrder({
        shopId,
        shopSlug: shop.slug,
        orderType,
        table: chosenTable,
        customerName: customerName.trim() || (chosenTable ? `${chosenTable.name} Guest` : 'Walk-in Guest'),
        customerPhone: customerPhone.trim(),
        notes: orderNotes.trim(),
        requestedLines: cart.map((line) => ({
          menuItemId: line.menuItemId,
          quantity: line.quantity,
          selectedModifiers: line.selectedModifiers.map((m) => ({
            groupId: m.groupId,
            optionId: m.optionId,
          })),
          specialInstructions: line.specialInstructions,
        })),
        menuItems,
        modifierGroups,
        settings: settings || {
          taxRatePercent: 0,
          serviceChargePercent: 0,
          discountType: 'none',
          discountValue: 0,
        },
        discountOverride: {
          type: discountType,
          value: discountType === 'none' ? 0 : numericDiscountValue,
          label: discountType !== 'none' ? 'POS Discount' : undefined,
        },
        paymentMethod,
        manualProvider: paymentMethod === 'manual' ? manualProvider : undefined,
        paymentReference: paymentMethod === 'manual' ? paymentReference.trim() : undefined,
        collectCashNow: paymentMethod === 'cash' && collectCashNow && canConfirmPayments,
        canConfirmCash: canConfirmPayments,
        actorUid: currentUser.uid,
        actorEmail: currentUser.email || 'POS Cashier',
      });

      setReceiptOrder(result.order);
      clearTicket();
      setNotice(
        result.order.paymentStatus === 'pending_verification'
          ? `Order ${result.order.orderNumber} sent to kitchen. Manual payment is pending verification.`
          : `Order ${result.order.orderNumber} created (${RESTAURANT_PAYMENT_STATUS_LABELS[result.order.paymentStatus]}).`
      );
    } catch (err: any) {
      setError(err?.message || 'Could not place POS order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderStatus = async (order: RestaurantOrder, nextStatus: RestaurantOrderStatus) => {
    if (!canTakeOrders) return;
    setBusyOrderId(order.id);
    setError(null);
    try {
      await updateRestaurantOrderStatus(shopId, order, nextStatus, currentUser?.email || 'POS Staff');
      setNotice(`Order ${order.orderNumber} updated to ${RESTAURANT_ORDER_STATUS_LABELS[nextStatus]}.`);
    } catch (err: any) {
      setError(err?.message || 'Could not update order status.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCollectCash = async (order: RestaurantOrder) => {
    if (!canConfirmPayments || !currentUser) return;
    setBusyOrderId(order.id);
    setError(null);
    try {
      const res = await confirmCashPayment(
        shopId,
        order,
        currentUser.uid,
        currentUser.email || 'POS Cashier',
        'Cash settled from POS Open Tickets'
      );
      setReceiptOrder(res.order);
      setNotice(`Cash payment confirmed for ${order.orderNumber}.`);
    } catch (err: any) {
      setError(err?.message || 'Could not confirm cash payment.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!transferOrder || !transferTargetId) return;
    const target = tables.find((t) => t.id === transferTargetId);
    if (!target) return;
    setBusyOrderId(transferOrder.id);
    setError(null);
    try {
      await transferRestaurantOrderTable({
        shopId,
        order: transferOrder,
        targetTable: target,
        actorLabel: currentUser?.email || 'POS Staff',
      });
      setNotice(`Moved ${transferOrder.orderNumber} to ${target.name}.`);
      setTransferOrder(null);
      setTransferTargetId('');
    } catch (err: any) {
      setError(err?.message || 'Could not transfer table.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const todayOrdersCount = activeOrders.length;
  const occupiedCount = occupiedTableIds.size;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Utensils className="w-6 h-6 text-[#065F46]" />
            Restaurant Counter POS
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Fast Dine-In, Takeaway &amp; Pickup billing connected to live tables, kitchen display, and reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            to="/dashboard/restaurant/orders"
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Receipt className="w-3.5 h-3.5" /> Live Orders ({todayOrdersCount})
          </Link>
          <Link
            to="/dashboard/restaurant/kitchen"
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <ChefHat className="w-3.5 h-3.5" /> KDS
          </Link>
          <Link
            to="/dashboard/restaurant/tables"
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5" /> Tables ({occupiedCount}/{tables.length} busy)
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}><X className="w-4 h-4" /></button>
        </div>
      )}
      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`px-4 py-2 rounded-xl font-bold transition ${
            activeTab === 'register'
              ? 'bg-[#065F46] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          New Order Register
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('open_tickets')}
          className={`px-4 py-2 rounded-xl font-bold transition ${
            activeTab === 'open_tickets'
              ? 'bg-[#065F46] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Open Tickets ({activeOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('held')}
          className={`px-4 py-2 rounded-xl font-bold transition ${
            activeTab === 'held'
              ? 'bg-[#065F46] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Held Drafts ({heldTickets.length})
        </button>
      </div>

      {activeTab === 'register' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Menu Catalog Panel */}
          <div className="xl:col-span-7 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    selectedCategoryId === 'all'
                      ? 'bg-[#065F46] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All Items ({menuItems.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#065F46] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center bg-white border border-slate-200 rounded-2xl text-xs text-slate-500">
                Loading menu catalog...
              </div>
            ) : filteredMenu.length === 0 ? (
              <div className="p-10 text-center bg-white border border-dashed border-slate-300 rounded-2xl space-y-2">
                <Utensils className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-800">No menu items found</p>
                <p className="text-xs text-slate-500">
                  Add dishes inside{' '}
                  <Link to="/dashboard/restaurant/products" className="text-[#065F46] font-semibold underline">
                    Food Products
                  </Link>{' '}
                  to start billing at the counter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredMenu.map((item) => {
                  const hasMods = resolveItemModifierGroups(item, modifierGroups).length > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.isAvailable || !canTakeOrders}
                      onClick={() => handleMenuTileClick(item)}
                      className={`text-left bg-white border rounded-2xl p-3 flex flex-col justify-between transition ${
                        item.isAvailable && canTakeOrders
                          ? 'border-slate-200 hover:border-[#065F46] hover:bg-emerald-50/20'
                          : 'border-slate-100 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="space-y-1.5">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-24 object-cover rounded-xl bg-slate-100"
                          />
                        ) : (
                          <div className="w-full h-24 rounded-xl bg-slate-100 flex items-center justify-center text-slate-300">
                            <Utensils className="w-7 h-7" />
                          </div>
                        )}
                        <p className="text-xs font-extrabold text-slate-900 line-clamp-2">{item.name}</p>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#065F46] tabular-nums">
                          {fmtPkr(item.price)}
                        </span>
                        {!item.isAvailable ? (
                          <span className="text-[10px] font-bold text-rose-600">Out</span>
                        ) : hasMods ? (
                          <span className="text-[10px] font-semibold text-slate-500">Options</span>
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-[#065F46]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Current Order Ticket Panel */}
          <form
            onSubmit={handleSubmitOrder}
            className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 space-y-4 sticky top-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#065F46]" />
                Current Ticket ({totalsPreview.itemCount})
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={handleHoldTicket}
                  className="px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-bold disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <PauseCircle className="w-3.5 h-3.5" /> Hold
                </button>
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={clearTicket}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Order Type */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
              {([
                { id: 'dine_in', label: 'Dine-In' },
                { id: 'takeaway', label: 'Takeaway' },
                { id: 'pickup', label: 'Pickup' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setOrderType(t.id)}
                  className={`py-2 rounded-lg transition ${
                    orderType === t.id ? 'bg-white text-[#065F46] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Table Selector */}
            {orderType === 'dine_in' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Select Table *
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  required
                >
                  <option value="">Choose a table...</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {occupiedTableIds.has(t.id) ? '(Occupied)' : '(Available)'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Customer fields */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Guest name (optional)"
                className="px-3 py-2 border border-slate-200 rounded-xl"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            {/* Cart Items */}
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
              {cart.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Tap menu items on the left to build a ticket.
                </div>
              ) : (
                cart.map((line) => {
                  const modExtra = line.selectedModifiers.reduce((s, m) => s + m.priceDelta, 0);
                  const unit = line.basePrice + modExtra;
                  return (
                    <div key={line.lineKey} className="p-2.5 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{line.name}</p>
                          {line.selectedModifiers.length > 0 && (
                            <p className="text-[10px] text-slate-500">
                              {line.selectedModifiers.map((m) => m.optionName).join(', ')}
                            </p>
                          )}
                          <p className="text-[11px] font-semibold text-[#065F46] tabular-nums">
                            {fmtPkr(unit * line.quantity)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.lineKey, -1)}
                            className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums">{line.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(line.lineKey, 1)}
                            className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={line.specialInstructions || ''}
                        onChange={(e) => updateCartNote(line.lineKey, e.target.value)}
                        placeholder="Kitchen note (e.g. less spicy)"
                        className="w-full px-2 py-1 text-[10px] border border-slate-100 rounded-lg bg-slate-50"
                      />
                    </div>
                  );
                })
              )}
            </div>

            {/* Discount */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as RestaurantDiscountType)}
                className="px-2.5 py-2 border border-slate-200 rounded-xl bg-white"
              >
                <option value="none">No Discount</option>
                <option value="fixed">Fixed PKR</option>
                <option value="percentage">Percent %</option>
              </select>
              <input
                type="number"
                min="0"
                disabled={discountType === 'none'}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === 'percentage' ? '%' : 'PKR'}
                className="col-span-2 px-3 py-2 border border-slate-200 rounded-xl tabular-nums disabled:bg-slate-50"
              />
            </div>

            <input
              type="text"
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="Order note for kitchen or counter (optional)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
            />

            {/* Totals Breakdown */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold">{fmtPkr(totalsPreview.subtotal)}</span>
              </div>
              {totalsPreview.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums font-semibold">-{fmtPkr(totalsPreview.discountAmount)}</span>
                </div>
              )}
              {totalsPreview.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({settings?.taxRatePercent || 0}%)</span>
                  <span className="tabular-nums font-semibold">{fmtPkr(totalsPreview.taxAmount)}</span>
                </div>
              )}
              {totalsPreview.serviceChargeAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Service Charge ({settings?.serviceChargePercent || 0}%)</span>
                  <span className="tabular-nums font-semibold">{fmtPkr(totalsPreview.serviceChargeAmount)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold text-slate-900">
                <span>Total Payable</span>
                <span className="tabular-nums text-[#065F46]">{fmtPkr(totalsPreview.total)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`py-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 ${
                    paymentMethod === 'cash'
                      ? 'bg-emerald-50 border-[#065F46] text-[#065F46]'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <Banknote className="w-4 h-4" /> Cash
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('manual')}
                  className={`py-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 ${
                    paymentMethod === 'manual'
                      ? 'bg-emerald-50 border-[#065F46] text-[#065F46]'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <CreditCard className="w-4 h-4" /> Transfer
                </button>
              </div>

              {paymentMethod === 'cash' ? (
                canConfirmPayments ? (
                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={collectCashNow}
                      onChange={(e) => setCollectCashNow(e.target.checked)}
                    />
                    Cash received now (mark order Paid with ledger entry)
                  </label>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Ticket will be created as Unpaid until confirmed by a cashier with payment access.
                  </p>
                )
              ) : (
                <div className="space-y-2 bg-amber-50/60 border border-amber-200 rounded-xl p-2.5">
                  <select
                    value={manualProvider}
                    onChange={(e) => setManualProvider(e.target.value as RestaurantManualPaymentProvider)}
                    className="w-full px-2.5 py-2 border border-amber-200 rounded-lg bg-white"
                  >
                    {(activeManualAccounts.length > 0
                      ? activeManualAccounts.map((a) => ({ id: a.provider, label: a.label }))
                      : [
                          { id: 'jazzcash_manual', label: RESTAURANT_PROVIDER_LABELS.jazzcash_manual },
                          { id: 'easypaisa_manual', label: RESTAURANT_PROVIDER_LABELS.easypaisa_manual },
                          { id: 'bank_transfer', label: RESTAURANT_PROVIDER_LABELS.bank_transfer },
                        ]
                    ).map((opt) => (
                      <option key={opt.id} value={opt.id}>{opt.label}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Transaction ID / Ref #"
                    className="w-full px-2.5 py-2 border border-amber-200 rounded-lg bg-white"
                    required
                  />
                  <p className="text-[10px] text-amber-800">
                    Manual transfers remain <strong>Pending Verification</strong> until approved in Restaurant Payments.
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!canTakeOrders || submitting || cart.length === 0}
              className="w-full py-3 bg-[#065F46] hover:bg-emerald-900 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Placing Order...' : `Submit Order · ${fmtPkr(totalsPreview.total)}`}
            </button>
          </form>
        </div>
      )}

      {/* Open Tickets Tab */}
      {activeTab === 'open_tickets' && (
        <div className="space-y-3">
          {activeOrders.length === 0 ? (
            <div className="p-12 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-xs text-slate-500">
              No active open tickets right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {activeOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{order.orderNumber}</p>
                        <p className="text-xs font-semibold text-[#065F46]">{order.tableName}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {RESTAURANT_ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {order.customerName} · {RESTAURANT_PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </p>
                    <ul className="text-xs text-slate-700 space-y-0.5 border-t border-slate-100 pt-2">
                      {order.items.slice(0, 4).map((it, idx) => (
                        <li key={idx} className="flex justify-between gap-2">
                          <span className="truncate">{it.quantity}× {it.name}</span>
                          <span className="tabular-nums text-slate-500 shrink-0">{fmtPkr(it.lineTotal)}</span>
                        </li>
                      ))}
                      {order.items.length > 4 && (
                        <li className="text-[10px] text-slate-400">+{order.items.length - 4} more item(s)</li>
                      )}
                    </ul>
                    <p className="text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-100 tabular-nums">
                      Total: {fmtPkr(order.total)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setReceiptOrder(order)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" /> Receipt
                    </button>
                    {!order.tableId.startsWith('pos_') && tables.length > 1 && canTakeOrders && (
                      <button
                        type="button"
                        onClick={() => {
                          setTransferOrder(order);
                          setTransferTargetId('');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" /> Move Table
                      </button>
                    )}
                    {order.paymentStatus !== 'paid' && order.paymentMethod === 'cash' && canConfirmPayments && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleCollectCash(order)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold disabled:opacity-50"
                      >
                        Mark Cash Paid
                      </button>
                    )}
                    {order.status === 'ready' && canTakeOrders && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleOrderStatus(order, 'served')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#065F46] text-white font-bold disabled:opacity-50"
                      >
                        Mark Served
                      </button>
                    )}
                    {canTakeOrders && order.status === 'new' && (
                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleOrderStatus(order, 'cancelled')}
                        className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50 disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Held Drafts Tab */}
      {activeTab === 'held' && (
        <div className="space-y-3">
          {heldTickets.length === 0 ? (
            <div className="p-12 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-xs text-slate-500">
              No held drafts. Use "Hold" inside the register to park a ticket and resume it later.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {heldTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="bg-white border border-amber-200 rounded-2xl p-4 space-y-3"
                >
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">{ticket.label}</p>
                    <p className="text-[11px] text-slate-500">
                      {ticket.items.reduce((s, i) => s + i.quantity, 0)} item(s) · Saved{' '}
                      {new Date(ticket.savedAt).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleResumeTicket(ticket)}
                      className="flex-1 py-2 bg-[#065F46] text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <PlayCircle className="w-3.5 h-3.5" /> Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHeld(ticket.id)}
                      className="px-3 py-2 border border-red-200 text-red-600 rounded-xl hover:bg-red-50"
                      aria-label="Delete held draft"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modifier Picker Modal */}
      {modModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md max-h-[85vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{modModalItem.name}</h3>
                <p className="text-xs font-semibold text-[#065F46]">{fmtPkr(modModalItem.price)}</p>
              </div>
              <button type="button" onClick={() => setModModalItem(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {resolveItemModifierGroups(modModalItem, modifierGroups).map((grp) => (
              <div key={grp.id} className="space-y-2">
                <p className="text-xs font-bold text-slate-800">
                  {grp.name} {grp.required ? <span className="text-rose-600">*</span> : null}
                </p>
                <div className="space-y-1.5">
                  {grp.options
                    .filter((o) => o.isAvailable !== false)
                    .map((opt) => {
                      const active = modSelections.some(
                        (m) => m.groupId === grp.id && m.optionId === opt.id
                      );
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleModifierOption(grp, opt)}
                          className={`w-full px-3 py-2 rounded-xl border text-xs flex items-center justify-between ${
                            active
                              ? 'border-[#065F46] bg-emerald-50 text-[#065F46] font-bold'
                              : 'border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>{opt.name}</span>
                          <span className="tabular-nums">
                            {opt.priceDelta > 0 ? `+${fmtPkr(opt.priceDelta)}` : 'Included'}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}

            <input
              type="text"
              value={modNote}
              onChange={(e) => setModNote(e.target.value)}
              placeholder="Special kitchen instructions (optional)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
            />

            <button
              type="button"
              onClick={() => {
                addLineToCart(modModalItem, modSelections, modNote);
                setModModalItem(null);
              }}
              className="w-full py-2.5 bg-[#065F46] text-white rounded-xl text-xs font-bold"
            >
              Add to Ticket
            </button>
          </div>
        </div>
      )}

      {/* Table Transfer Modal */}
      {transferOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Move {transferOrder.orderNumber}</h3>
              <button type="button" onClick={() => setTransferOrder(null)}><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-slate-600">Current table: <strong>{transferOrder.tableName}</strong></p>
            <select
              value={transferTargetId}
              onChange={(e) => setTransferTargetId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
            >
              <option value="">Select destination table...</option>
              {tables
                .filter((t) => t.id !== transferOrder.tableId)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {occupiedTableIds.has(t.id) ? '(Occupied)' : '(Available)'}
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferOrder(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!transferTargetId || busyOrderId === transferOrder.id}
                onClick={handleConfirmTransfer}
                className="px-4 py-2 bg-[#065F46] text-white rounded-xl text-xs font-bold disabled:opacity-50"
              >
                Move Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-sm p-5 space-y-4">
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                {settings?.name || shop?.name || 'Restaurant'}
              </h3>
              {settings?.address && <p className="text-[11px] text-slate-500">{settings.address}</p>}
              <p className="text-[11px] text-slate-600 mt-1 font-mono">{receiptOrder.orderNumber}</p>
              <p className="text-[11px] text-slate-500">
                {receiptOrder.tableName} · {new Date(receiptOrder.createdAt).toLocaleString('en-PK')}
              </p>
            </div>

            <div className="space-y-1.5 text-xs border-b border-dashed border-slate-300 pb-3">
              {receiptOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {it.quantity}× {it.name}
                    </p>
                    {it.selectedModifiers.length > 0 && (
                      <p className="text-[10px] text-slate-500">
                        {it.selectedModifiers.map((m) => m.optionName).join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="tabular-nums font-semibold shrink-0">{fmtPkr(it.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{fmtPkr(receiptOrder.subtotal)}</span>
              </div>
              {receiptOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums">-{fmtPkr(receiptOrder.discountAmount)}</span>
                </div>
              )}
              {receiptOrder.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax</span>
                  <span className="tabular-nums">{fmtPkr(receiptOrder.taxAmount)}</span>
                </div>
              )}
              {(receiptOrder.serviceChargeAmount || 0) > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Service Charge</span>
                  <span className="tabular-nums">{fmtPkr(receiptOrder.serviceChargeAmount || 0)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                <span>Total</span>
                <span className="tabular-nums">{fmtPkr(receiptOrder.total)}</span>
              </div>
              <p className="text-[11px] text-slate-500 pt-1">
                Payment: {RESTAURANT_PROVIDER_LABELS[receiptOrder.paymentProvider] || receiptOrder.paymentMethod} ·{' '}
                <strong>{RESTAURANT_PAYMENT_STATUS_LABELS[receiptOrder.paymentStatus]}</strong>
              </p>
            </div>

            {settings?.receiptFooterNote && (
              <p className="text-center text-[11px] text-slate-500 italic">{settings.receiptFooterNote}</p>
            )}

            <div className="flex gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-[#065F46] text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
