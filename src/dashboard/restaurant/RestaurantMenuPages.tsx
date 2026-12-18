import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  ArrowUp,
  ArrowDown,
  Loader2,
  X,
  ExternalLink,
  Search,
  UtensilsCrossed,
  FolderOpen,
  SlidersHorizontal,
} from 'lucide-react';
import { useDashboard } from '../DashboardContext';
import { useToast } from '../../components/common/Toast';
import { ImageUploader } from '../../components/common/ImageUploader';
import { SafeImage } from '../../components/common/SafeImage';
import { formatPKR } from '../../data/seedData';
import {
  deleteRestaurantCategory,
  deleteRestaurantMenuItem,
  deleteRestaurantModifierGroup,
  generateSecureQrToken,
  getRestaurantAppBasePath,
  getRestaurantAppOrigin,
  reorderRestaurantCategories,
  saveRestaurantCategory,
  saveRestaurantMenuItem,
  saveRestaurantModifierGroup,
  subscribeRestaurantCategories,
  subscribeRestaurantMenu,
  subscribeRestaurantModifierGroups,
  toggleMenuItemAvailability,
} from '../../services/restaurantService';
import {
  buildRestaurantMenuUrl,
  canSafelyDeleteRestaurantCategory,
} from '../../utils/restaurantDomain';
import type {
  RestaurantCategory,
  RestaurantMenuItem,
  RestaurantModifierGroup,
  RestaurantModifierOption,
} from '../../types/restaurant';

// ============================================================================
// 1. DIGITAL MENU PREVIEW
// ============================================================================
export const RestaurantDigitalMenuPage: React.FC = () => {
  const { shopId, shop } = useDashboard();
  const [categories, setCategories] = useState<RestaurantCategory[]>([]);
  const [items, setItems] = useState<RestaurantMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState('all');

  useEffect(() => {
    if (!shopId) return;
    let c = 0;
    const done = () => { c += 1; if (c >= 2) setLoading(false); };
    const u1 = subscribeRestaurantCategories(shopId, (d) => { setCategories(d); done(); }, () => done());
    const u2 = subscribeRestaurantMenu(shopId, (d) => { setItems(d); done(); }, () => done());
    return () => { u1(); u2(); };
  }, [shopId]);

  const menuUrl = buildRestaurantMenuUrl({
    origin: getRestaurantAppOrigin(),
    basePath: getRestaurantAppBasePath(),
    shopSlug: shop?.slug || shopId,
  });

  const visibleItems = useMemo(
    () => items.filter((m) => m.isActive && (selectedCat === 'all' || m.categoryId === selectedCat)),
    [items, selectedCat]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm">Loading digital menu…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Digital Menu Preview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live view of active categories and dishes visible to your dine-in guests.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/dashboard/restaurant/categories"
            className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Categories ({categories.length})
          </Link>
          <Link
            to="/dashboard/restaurant/products"
            className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Food Items ({items.length})
          </Link>
          <a
            href={menuUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39]"
          >
            <ExternalLink className="w-4 h-4" />
            Open Public Menu
          </a>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCat('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border ${
            selectedCat === 'all'
              ? 'bg-[#065F46] text-white border-[#065F46]'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Active ({items.filter((i) => i.isActive).length})
        </button>
        {categories.filter((c) => c.isActive).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCat(c.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border ${
              selectedCat === c.id
                ? 'bg-[#065F46] text-white border-[#065F46]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {c.name} ({items.filter((i) => i.isActive && i.categoryId === c.id).length})
          </button>
        ))}
      </div>

      {visibleItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <UtensilsCrossed className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No active menu items to display</p>
          <Link
            to="/dashboard/restaurant/products"
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Food Items
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                <SafeImage src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-base">{item.name}</h3>
                  <span className="font-bold text-[#065F46] text-sm tabular-nums shrink-0">
                    {formatPKR(item.price)}
                  </span>
                </div>
                {item.description && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                )}
                <div className="mt-auto pt-3 flex items-center justify-between text-xs">
                  <span className={item.isAvailable ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                    {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                  </span>
                  {item.prepTimeMinutes && <span className="text-slate-400">{item.prepTimeMinutes} min</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. MENU CATEGORIES
// ============================================================================
export const RestaurantCategoriesPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<RestaurantCategory[]>([]);
  const [items, setItems] = useState<RestaurantMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RestaurantCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RestaurantCategory | null>(null);

  useEffect(() => {
    if (!shopId) return;
    let c = 0;
    const done = () => { c += 1; if (c >= 2) setLoading(false); };
    const u1 = subscribeRestaurantCategories(shopId, (d) => { setCategories(d); done(); }, () => done());
    const u2 = subscribeRestaurantMenu(shopId, (d) => { setItems(d); done(); }, () => done());
    return () => { u1(); u2(); };
  }, [shopId]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (c: RestaurantCategory) => {
    setEditing(c);
    setName(c.name);
    setDescription(c.description || '');
    setImageUrl(c.imageUrl || '');
    setIsActive(c.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      await saveRestaurantCategory(
        shopId,
        {
          id: editing?.id,
          createdAt: editing?.createdAt,
          sortOrder: editing?.sortOrder,
          name,
          description,
          imageUrl,
          isActive,
        },
        categories.length
      );
      showToast(editing ? 'Category updated.' : 'Category created.', 'success');
      setModalOpen(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (!shopId || isReadOnly || target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    try {
      await reorderRestaurantCategories(shopId, copy);
    } catch (err: any) {
      showToast(err?.message || 'Failed to reorder.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!shopId || !deleteTarget) return;
    try {
      await deleteRestaurantCategory(shopId, deleteTarget.id, items);
      showToast('Category deleted.', 'success');
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err?.message || 'Could not delete category.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm">Loading categories…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Menu Categories</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organize dishes into sections such as BBQ, Karahi, Burgers, Fast Food, and Beverages.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={isReadOnly}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <FolderOpen className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No categories yet</p>
          <p className="text-xs text-slate-500 mt-1">Create your first category before adding food items.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {categories.map((cat, idx) => {
            const check = canSafelyDeleteRestaurantCategory(cat.id, items);
            return (
              <div key={cat.id} className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    <SafeImage src={cat.imageUrl} alt={cat.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{cat.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {check.itemCount} item(s) · {cat.isActive ? 'Visible' : 'Hidden'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || isReadOnly}
                    onClick={() => handleMove(idx, -1)}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categories.length - 1 || isReadOnly}
                    onClick={() => handleMove(idx, 1)}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => openEdit(cat)}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isReadOnly || !check.allowed}
                    title={check.allowed ? 'Delete category' : check.reason}
                    onClick={() => setDeleteTarget(cat)}
                    className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{editing ? 'Edit Category' : 'Add Category'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category Name</label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Karahi & Handi"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
              />
            </div>
            <ImageUploader
              shopId={shopId}
              folder="categories"
              label="Category Image (optional)"
              images={imageUrl ? [imageUrl] : []}
              onChange={(imgs) => setImageUrl(imgs[0] || '')}
              multiple={false}
              maxImages={1}
            />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Visible on public menu
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold disabled:opacity-50">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Delete {deleteTarget.name}?</h2>
            <p className="text-sm text-slate-600">This category has no menu items and can be safely removed.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold">Cancel</button>
              <button type="button" onClick={handleDelete} className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. FOOD PRODUCTS
// ============================================================================
export const RestaurantFoodProductsPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<RestaurantCategory[]>([]);
  const [items, setItems] = useState<RestaurantMenuItem[]>([]);
  const [groups, setGroups] = useState<RestaurantModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RestaurantMenuItem | null>(null);
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [spiceLevel, setSpiceLevel] = useState<RestaurantMenuItem['spiceLevel']>('none');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [inlineVariants, setInlineVariants] = useState<RestaurantModifierOption[]>([]);
  const [inlineAddons, setInlineAddons] = useState<RestaurantModifierOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RestaurantMenuItem | null>(null);

  useEffect(() => {
    if (!shopId) return;
    let c = 0;
    const done = () => { c += 1; if (c >= 3) setLoading(false); };
    const u1 = subscribeRestaurantCategories(shopId, (d) => { setCategories(d); done(); }, () => done());
    const u2 = subscribeRestaurantMenu(shopId, (d) => { setItems(d); done(); }, () => done());
    const u3 = subscribeRestaurantModifierGroups(shopId, (d) => { setGroups(d); done(); }, () => done());
    return () => { u1(); u2(); u3(); };
  }, [shopId]);

  const catNameMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (catFilter !== 'all' && m.categoryId !== catFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !(m.description || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, search, catFilter]);

  const openCreate = () => {
    if (categories.length === 0) {
      showToast('Create at least one menu category first.', 'info');
      return;
    }
    setEditing(null);
    setName('');
    setCategoryId(categories[0].id);
    setPrice('');
    setDescription('');
    setImageUrl('');
    setPrepTime('15');
    setSpiceLevel('none');
    setIsAvailable(true);
    setIsActive(true);
    setSelectedGroupIds([]);
    setInlineVariants([]);
    setInlineAddons([]);
    setModalOpen(true);
  };

  const openEdit = (m: RestaurantMenuItem) => {
    setEditing(m);
    setName(m.name);
    setCategoryId(m.categoryId);
    setPrice(String(m.price));
    setDescription(m.description || '');
    setImageUrl(m.imageUrl || '');
    setPrepTime(m.prepTimeMinutes ? String(m.prepTimeMinutes) : '');
    setSpiceLevel(m.spiceLevel || 'none');
    setIsAvailable(m.isAvailable);
    setIsActive(m.isActive);
    setSelectedGroupIds(m.modifierGroupIds || []);
    setInlineVariants(m.inlineVariants || []);
    setInlineAddons(m.inlineAddons || []);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      await saveRestaurantMenuItem(
        shopId,
        {
          id: editing?.id,
          createdAt: editing?.createdAt,
          sortOrder: editing?.sortOrder,
          name,
          categoryId,
          price: Number(price) || 0,
          description,
          imageUrl,
          prepTimeMinutes: prepTime ? Number(prepTime) : undefined,
          spiceLevel,
          isAvailable,
          isActive,
          modifierGroupIds: selectedGroupIds,
          inlineVariants: inlineVariants.filter((v) => v.name.trim()),
          inlineAddons: inlineAddons.filter((a) => a.name.trim()),
        },
        items.length
      );
      showToast(editing ? 'Dish updated.' : 'Dish added to menu.', 'success');
      setModalOpen(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save dish.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleGroup = (gid: string) => {
    setSelectedGroupIds((prev) => (prev.includes(gid) ? prev.filter((x) => x !== gid) : [...prev, gid]));
  };

  const addInlineOpt = (setter: React.Dispatch<React.SetStateAction<RestaurantModifierOption[]>>) => {
    setter((prev) => [
      ...prev,
      { id: `opt_${generateSecureQrToken(4)}`, name: '', priceDelta: 0, isAvailable: true },
    ]);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm">Loading food items…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Food Products</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage dishes, PKR base prices, stock availability, and linked variants or add-ons.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={isReadOnly}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Add Food Item
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes…"
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#065F46]"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <UtensilsCrossed className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No food items found</p>
          <p className="text-xs text-slate-500 mt-1">
            {categories.length === 0 ? 'Add a menu category first, then create your dishes.' : 'Add your first dish to populate the digital menu.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Dish</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Base Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <SafeImage src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate max-w-xs">{item.name}</p>
                          <p className="text-xs text-slate-500 truncate max-w-xs">{item.description || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{catNameMap.get(item.categoryId) || 'Uncategorized'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900 tabular-nums">{formatPKR(item.price)}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => toggleMenuItemAvailability(shopId, item.id, { isAvailable: !item.isAvailable })}
                        className={`px-2.5 py-1 rounded text-xs font-semibold ${
                          item.isAvailable ? 'bg-emerald-50 text-[#065F46]' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {item.isAvailable ? 'Available' : 'Sold Out'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => toggleMenuItemAvailability(shopId, item.id, { isActive: !item.isActive })}
                        className={`px-2.5 py-1 rounded text-xs font-semibold ${
                          item.isActive ? 'bg-slate-100 text-slate-800' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => openEdit(item)}
                          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => setDeleteTarget(item)}
                          className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{editing ? 'Edit Food Item' : 'Add Food Item'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dish Name</label>
                <input type="text" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base Price (PKR)</label>
                <input type="number" required min={0} step="1" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm tabular-nums" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Prep Time (min)</label>
                  <input type="number" min={1} max={240} value={prepTime} onChange={(e) => setPrepTime(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Spice Level</label>
                  <select value={spiceLevel} onChange={(e) => setSpiceLevel(e.target.value as any)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm">
                    <option value="none">None</option>
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="hot">Hot</option>
                  </select>
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
            </div>
            <ImageUploader
              shopId={shopId}
              folder="products"
              label="Dish Photo"
              images={imageUrl ? [imageUrl] : []}
              onChange={(imgs) => setImageUrl(imgs[0] || '')}
              multiple={false}
              maxImages={1}
            />

            {groups.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Reusable Modifier Groups</label>
                <div className="flex flex-wrap gap-2">
                  {groups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGroup(g.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                        selectedGroupIds.includes(g.id)
                          ? 'bg-emerald-50 border-[#065F46] text-[#065F46]'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {g.name} ({g.type === 'variant' ? 'Variant' : 'Add-on'})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Inline Variants */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Quick Inline Sizes / Variants (optional, required pick 1)</label>
                <button type="button" onClick={() => addInlineOpt(setInlineVariants)} className="text-xs font-semibold text-[#065F46] hover:underline">+ Add Variant</button>
              </div>
              {inlineVariants.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Half / Full / Large"
                    value={opt.name}
                    onChange={(e) => setInlineVariants((prev) => prev.map((o, i) => i === idx ? { ...o, name: e.target.value } : o))}
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="+Rs."
                    value={opt.priceDelta}
                    onChange={(e) => setInlineVariants((prev) => prev.map((o, i) => i === idx ? { ...o, priceDelta: Number(e.target.value) || 0 } : o))}
                    className="w-24 px-2.5 py-1.5 rounded border border-slate-200 text-sm tabular-nums"
                  />
                  <button type="button" onClick={() => setInlineVariants((prev) => prev.filter((_, i) => i !== idx))} className="p-1.5 text-rose-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Inline Add-ons */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Quick Inline Add-ons (optional multi-select)</label>
                <button type="button" onClick={() => addInlineOpt(setInlineAddons)} className="text-xs font-semibold text-[#065F46] hover:underline">+ Add Add-on</button>
              </div>
              {inlineAddons.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Extra Cheese, Raita"
                    value={opt.name}
                    onChange={(e) => setInlineAddons((prev) => prev.map((o, i) => i === idx ? { ...o, name: e.target.value } : o))}
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="+Rs."
                    value={opt.priceDelta}
                    onChange={(e) => setInlineAddons((prev) => prev.map((o, i) => i === idx ? { ...o, priceDelta: Number(e.target.value) || 0 } : o))}
                    className="w-24 px-2.5 py-1.5 rounded border border-slate-200 text-sm tabular-nums"
                  />
                  <button type="button" onClick={() => setInlineAddons((prev) => prev.filter((_, i) => i !== idx))} className="p-1.5 text-rose-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
                In stock / available
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                Published on menu
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold disabled:opacity-50">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Delete {deleteTarget.name}?</h2>
            <p className="text-sm text-slate-600">Past order snapshots stay preserved.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold">Cancel</button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteRestaurantMenuItem(shopId, deleteTarget.id);
                    showToast('Dish deleted.', 'success');
                    setDeleteTarget(null);
                  } catch (err: any) {
                    showToast(err?.message || 'Delete failed.', 'error');
                  }
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. ADD-ONS & VARIANTS LIBRARY
// ============================================================================
export const RestaurantModifiersPage: React.FC = () => {
  const { shopId, isReadOnly } = useDashboard();
  const { showToast } = useToast();

  const [groups, setGroups] = useState<RestaurantModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RestaurantModifierGroup | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<'variant' | 'addon'>('addon');
  const [required, setRequired] = useState(false);
  const [minSelect, setMinSelect] = useState('0');
  const [maxSelect, setMaxSelect] = useState('3');
  const [options, setOptions] = useState<RestaurantModifierOption[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!shopId) return;
    return subscribeRestaurantModifierGroups(shopId, (d) => { setGroups(d); setLoading(false); }, () => setLoading(false));
  }, [shopId]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType('addon');
    setRequired(false);
    setMinSelect('0');
    setMaxSelect('3');
    setOptions([{ id: `opt_${generateSecureQrToken(3)}`, name: '', priceDelta: 0, isAvailable: true }]);
    setModalOpen(true);
  };

  const openEdit = (g: RestaurantModifierGroup) => {
    setEditing(g);
    setName(g.name);
    setType(g.type);
    setRequired(g.required);
    setMinSelect(String(g.minSelect));
    setMaxSelect(String(g.maxSelect));
    setOptions(g.options);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId || isReadOnly) return;
    setSaving(true);
    try {
      await saveRestaurantModifierGroup(
        shopId,
        {
          id: editing?.id,
          createdAt: editing?.createdAt,
          sortOrder: editing?.sortOrder,
          name,
          type,
          required,
          minSelect: Number(minSelect) || 0,
          maxSelect: Number(maxSelect) || 1,
          options,
        },
        groups.length
      );
      showToast(editing ? 'Modifier group updated.' : 'Modifier group created.', 'success');
      setModalOpen(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save group.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" />
        <span className="text-sm">Loading modifier groups…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Add-ons & Variants</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create reusable option groups (e.g. Pizza Size, Drink Choice, Extra Sauces) and attach them to multiple dishes.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={isReadOnly}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#065F46] text-white text-sm font-semibold hover:bg-[#054d39] disabled:opacity-50 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          New Group
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <SlidersHorizontal className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No modifier groups yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((g) => (
            <div key={g.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900">{g.name}</h3>
                  <p className="text-xs text-slate-500">
                    {g.type === 'variant' ? 'Single-select Variant' : 'Multi-select Add-on'} ·{' '}
                    {g.required ? `Required (${g.minSelect}–${g.maxSelect})` : `Optional (max ${g.maxSelect})`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" disabled={isReadOnly} onClick={() => openEdit(g)} className="p-1.5 rounded border border-slate-200 text-slate-600">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={async () => {
                      await deleteRestaurantModifierGroup(shopId, g.id);
                      showToast('Modifier group deleted.', 'success');
                    }}
                    className="p-1.5 rounded border border-slate-200 text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <ul className="divide-y divide-slate-100 text-xs">
                {g.options.map((o) => (
                  <li key={o.id} className="py-1.5 flex items-center justify-between">
                    <span className={o.isAvailable ? 'text-slate-700' : 'text-slate-400 line-through'}>{o.name}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {o.priceDelta > 0 ? `+${formatPKR(o.priceDelta)}` : 'Included'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{editing ? 'Edit Modifier Group' : 'New Modifier Group'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Group Name</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Crust Type or Extra Toppings" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                <select
                  value={type}
                  onChange={(e) => {
                    const next = e.target.value as 'variant' | 'addon';
                    setType(next);
                    if (next === 'variant') { setRequired(true); setMinSelect('1'); setMaxSelect('1'); }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                >
                  <option value="variant">Variant (Single Choice)</option>
                  <option value="addon">Add-on (Multi Choice)</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
                  Required selection
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Min Select</label>
                <input type="number" min={0} max={20} value={minSelect} onChange={(e) => setMinSelect(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Max Select</label>
                <input type="number" min={1} max={20} value={maxSelect} onChange={(e) => setMaxSelect(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Options</label>
                <button
                  type="button"
                  onClick={() => setOptions((prev) => [...prev, { id: `opt_${generateSecureQrToken(3)}`, name: '', priceDelta: 0, isAvailable: true }])}
                  className="text-xs font-semibold text-[#065F46] hover:underline"
                >
                  + Add Option
                </button>
              </div>
              {options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Option name"
                    value={opt.name}
                    onChange={(e) => setOptions((prev) => prev.map((o, i) => i === idx ? { ...o, name: e.target.value } : o))}
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-200 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="+Rs."
                    value={opt.priceDelta}
                    onChange={(e) => setOptions((prev) => prev.map((o, i) => i === idx ? { ...o, priceDelta: Number(e.target.value) || 0 } : o))}
                    className="w-24 px-2.5 py-1.5 rounded border border-slate-200 text-sm tabular-nums"
                  />
                  <button type="button" onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))} className="p-1.5 text-rose-600">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#065F46] text-white text-sm font-semibold disabled:opacity-50">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Group
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
