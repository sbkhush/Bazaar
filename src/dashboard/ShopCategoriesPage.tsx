import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit2, Loader2, AlertCircle, Download, Upload, X } from 'lucide-react';
import { useDashboard } from './DashboardContext';
import {
  getShopCategories,
  normalizeCategorySlug,
  saveShopCategory,
  deleteShopCategory,
} from '../services/tenantService';
import { Category } from '../types';
import { FALLBACK_PRODUCT_IMAGE } from '../data/seedData';
import { ImageUploader } from '../components/common/ImageUploader';
import { CsvImportModal } from '../components/common/CsvImportModal';
import { downloadCsvFile } from '../utils/csvUtils';
import { useToast } from '../components/common/Toast';

export const ShopCategoriesPage: React.FC = () => {
  const { shopId, shop, isReadOnly, isExpired, isSuspended, trialInfo } = useDashboard();
  const canEdit = !isReadOnly && !isExpired && !isSuspended && trialInfo.allowCategoryFeatures;
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteCat, setConfirmDeleteCat] = useState<Category | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);

  const loadCats = async () => {
    if (!shopId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      setCategories(await getShopCategories(shopId));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCats();
  }, [shopId]);

  const openCreateModal = () => {
    setModalError(null);
    setSlugTouched(false);
    setEditing({
      name: '',
      slug: '',
      description: '',
      imageUrl: '',
      order: categories.length + 1,
    });
  };

  const openEditModal = (cat: Category) => {
    setModalError(null);
    setSlugTouched(true);
    setEditing({ ...cat });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !canEdit) return;
    setSaving(true);
    setModalError(null);
    setErrorMsg(null);
    try {
      const wasEditing = Boolean(editing.id);
      await saveShopCategory(shopId, editing);
      setEditing(null);
      await loadCats();
      showToast(
        wasEditing
          ? `Category "${editing.name}" updated.`
          : `Category "${editing.name}" added to storefront.`,
        'success'
      );
    } catch (err: any) {
      const msg = err?.message || 'Failed to save category.';
      setModalError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteCat || !canEdit) return;
    setDeletingId(confirmDeleteCat.id);
    setErrorMsg(null);
    try {
      await deleteShopCategory(shopId, confirmDeleteCat.id);
      const removedName = confirmDeleteCat.name;
      setConfirmDeleteCat(null);
      await loadCats();
      showToast(`Category "${removedName}" deleted.`, 'success');
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete category.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const exportCsv = () => {
    downloadCsvFile(
      `${shop?.slug || shopId}-categories-${new Date().toISOString().slice(0, 10)}.csv`,
      ['name', 'slug', 'description', 'order'],
      categories.map((c) => [c.name, c.slug, c.description || '', c.order ?? 1])
    );
  };

  const handleImportCsv = async (rows: Record<string, string>[]) => {
    if (!canEdit) throw new Error('Category editing is unavailable in read-only or expired trial mode.');
    const existingNames = new Set(categories.map((c) => c.name.trim().toLowerCase()));
    const existingSlugs = new Set(categories.map((c) => c.slug.trim().toLowerCase()));
    let imported = 0;
    let skipped = 0;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const name = (r.name || r.categoryname || '').trim();
      if (!name) {
        skipped++;
        continue;
      }
      const slug = normalizeCategorySlug(r.slug || name) || `cat-${Date.now()}-${i}`;
      if (existingNames.has(name.toLowerCase()) || existingSlugs.has(slug.toLowerCase())) {
        skipped++;
        continue;
      }
      await saveShopCategory(shopId, {
        name,
        slug,
        description: r.description || '',
        order: Number.isFinite(Number(r.order)) ? Number(r.order) : categories.length + imported + 1,
      });
      existingNames.add(name.toLowerCase());
      existingSlugs.add(slug.toLowerCase());
      imported++;
    }
    await loadCats();
    showToast(`Imported ${imported} categories (${skipped} skipped).`, 'success');
    return { imported, skipped };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Categories Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Organize storefront navigation, collections, and category display order.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start">
          <button
            type="button"
            onClick={exportCsv}
            className="px-3.5 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => setCsvModalOpen(true)}
                className="px-3.5 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Upload className="w-4 h-4" /> Import CSV
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2.5 bg-[#065F46] text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Category
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center text-xs text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-slate-900">No Store Categories Yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create categories so shoppers can filter products cleanly on your public storefront.
          </p>
          {canEdit && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2.5 bg-[#065F46] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create First Category
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={cat.imageUrl || FALLBACK_PRODUCT_IMAGE}
                  alt={cat.name}
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{cat.name}</p>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    /{cat.slug} · Order #{cat.order ?? 1}
                  </p>
                </div>
              </div>
              {canEdit && (
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(cat)}
                    title={`Edit ${cat.name}`}
                    className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteCat(cat)}
                    title={`Delete ${cat.name}`}
                    className="p-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editing.id ? 'Edit Category' : 'Add Category'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {modalError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name || ''}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setEditing((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: slugTouched ? prev?.slug || '' : normalizeCategorySlug(nextName),
                    }));
                  }}
                  placeholder="e.g. Beverages & Tea"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={editing.slug || ''}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setEditing({ ...editing, slug: normalizeCategorySlug(e.target.value) });
                    }}
                    placeholder="beverages-tea"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.order ?? 1}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        order: e.target.value === '' ? 1 : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Short Description</label>
                <input
                  type="text"
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Short description shown on storefront"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <ImageUploader
                shopId={shopId}
                folder="categories"
                images={editing.imageUrl ? [editing.imageUrl] : []}
                onChange={(imgs) => setEditing({ ...editing, imageUrl: imgs[0] || '' })}
                label="Category Thumbnail"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#065F46] text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {saving ? 'Saving...' : editing.id ? 'Update Category' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDeleteCat && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Delete Category?</h3>
            <p className="text-xs text-slate-600">
              Remove <strong>{confirmDeleteCat.name}</strong> (/{confirmDeleteCat.slug}) from storefront
              navigation? Existing products keep their data and can be reassigned anytime.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingId === confirmDeleteCat.id}
                onClick={() => setConfirmDeleteCat(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId === confirmDeleteCat.id}
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
              >
                {deletingId === confirmDeleteCat.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}

      <CsvImportModal
        isOpen={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        title="Import Storefront Categories CSV"
        subtitle="Duplicate category names or slugs are skipped automatically."
        expectedHeaders={['name', 'slug', 'description', 'order']}
        requiredHeaders={['name']}
        sampleFilename={`${shop?.slug || shopId}-categories-sample.csv`}
        sampleRows={[['Beverages', 'beverages', 'Teas, coffees and juices', 1]]}
        onImport={handleImportCsv}
      />
    </div>
  );
};

