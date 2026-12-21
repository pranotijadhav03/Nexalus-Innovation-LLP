import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getCategories, createCategory, updateCategory, deleteCategory, getCachedCategories, subscribeToCategories } from '../../firebase/services';
import { ProductCategory, BrandId, CompanyScopeId } from '../../types';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import { Input, TextArea, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { BrandBadge } from '../../components/common/BrandBadge';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { db } from '../../firebase/config';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';

export const AdminCategoriesPage: React.FC = () => {
  const { isSuperAdmin, isAmAdmin, isInnovationsAdmin, canManageBrand } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext>();
  const activeConsole = outletCtx?.activeConsole || 'master';
  const activeBrandFilter = outletCtx?.activeBrandFilter || 'corporate';
  const { success, error } = useToast();

  const effectiveBrand: 'am-distributors' | 'nexalus-innovations' | 'corporate' =
    activeConsole === 'am-distributors' || isAmAdmin
      ? 'am-distributors'
      : activeConsole === 'nexalus-innovations' || isInnovationsAdmin
      ? 'nexalus-innovations'
      : 'corporate';

  const currentCompanyScope: CompanyScopeId = activeConsole === 'am-distributors' || isAmAdmin
    ? 'am-distributors'
    : (activeConsole === 'nexalus-innovations' || isInnovationsAdmin ? 'nexalus-innovations' : 'nexalus-llp');

  // A.M. Distributors Brands Distributed Management
  const [amBrands, setAmBrands] = useState<Array<{ id: string; name: string; logoUrl?: string; createdAt: string }>>([]);
  const [brandNameInput, setBrandNameInput] = useState('');
  const [brandLogoInput, setBrandLogoInput] = useState('');
  const [savingBrand, setSavingBrand] = useState(false);

  useEffect(() => {
    if (effectiveBrand !== 'am-distributors' || !db) return;
    getDocs(collection(db, 'am_brands'))
      .then(snap => {
        setAmBrands(snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      })
      .catch(() => {});
  }, [effectiveBrand]);

  const defaultBrand: BrandId = currentCompanyScope === 'am-distributors'
    ? 'am-distributors'
    : (currentCompanyScope === 'nexalus-innovations' ? 'nexalus-innovations' : 'nexalus');

  const [categories, setCategories] = useState<ProductCategory[]>(() =>
    getCachedCategories(effectiveBrand)
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ProductCategory | null>(null);
  const [name, setName] = useState('');
  const [brandId, setBrandId] = useState<BrandId>(defaultBrand);
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [deleteCandidate, setDeleteCandidate] = useState<ProductCategory | null>(null);

  const loadData = async () => {
    const data = await getCategories(effectiveBrand);
    setCategories(data);
  };

  useEffect(() => {
    loadData();
    const unsub = subscribeToCategories((cats) => {
      if (cats && cats.length > 0) setCategories(cats);
    }, effectiveBrand);
    return () => unsub();
  }, [activeBrandFilter, activeConsole, effectiveBrand]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setName('');
    setBrandId(defaultBrand);
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (cat: ProductCategory) => {
    if (!canManageBrand(cat.brandId)) {
      error('Access Denied', 'Cannot modify category outside your assigned brand.');
      return;
    }
    setEditingCategory(cat);
    setName(cat.name);
    setBrandId(cat.brandId);
    setDescription(cat.description || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      error('Validation Error', 'Category name is required.');
      return;
    }

    const assignedBrand: BrandId = editingCategory ? brandId : defaultBrand;

    if (!canManageBrand(assignedBrand)) {
      error('Access Denied', 'Cannot assign category to unauthorized operating unit.');
      return;
    }

    setIsSaving(true);
    try {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name,
          brandId: assignedBrand,
          slug,
          description
        });
        success('Category Updated', `${name} updated successfully.`);
      } else {
        await createCategory({
          name,
          brandId: assignedBrand,
          companyId: currentCompanyScope,
          slug,
          description
        }, currentCompanyScope);
        success('Category Created', `${name} created successfully.`);
      }
      setIsModalOpen(false);
      setEditingCategory(null);
      setName('');
      setDescription('');
      loadData();
    } catch (err: any) {
      error('Operation Failed', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await deleteCategory(deleteCandidate.id);
      success('Category Deleted', `${deleteCandidate.name} was removed.`);
      setDeleteCandidate(null);
      loadData();
    } catch (err: any) {
      error('Delete Failed', err.message);
    }
  };

  const filteredCategories = categories.filter(c => {
    if (activeConsole === 'am-distributors' || isAmAdmin) {
      return c.id.startsWith('cat-am');
    }
    if (activeConsole === 'nexalus-innovations' || isInnovationsAdmin) {
      return c.id.startsWith('cat-nexalus-') && !c.id.includes('llp');
    }
    return c.id.includes('nexalus-llp');
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {activeConsole === 'nexalus-innovations'
              ? 'Nexalus Innovations Categories'
              : activeConsole === 'am-distributors'
              ? 'A.M. Distributors Categories'
              : 'Product Categories Management'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeConsole === 'nexalus-innovations'
              ? 'Configure CCTV, optical fiber, and network equipment taxonomy classifications.'
              : activeConsole === 'am-distributors'
              ? 'Configure packaged water, commercial dairy, and cold-chain FMCG categories.'
              : 'Configure commercial CCTV surveillance, optical fiber, and enterprise networking hardware categories.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={openCreateModal} icon={<Plus className="w-4 h-4" />}>
            Add Category
          </Button>
        </div>
      </div>

      {/* Corporate Super Admin Workspace Context Link */}
      {isSuperAdmin && activeConsole === 'master' && (
        <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-blue-900 font-medium">
            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            <span>You are viewing <strong>Corporate Parent</strong> categories (matching the Landing Page Commercial Hardware Catalog).</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => outletCtx?.openChildConsole('nexalus-innovations')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 transition-all cursor-pointer shadow-2xs"
            >
              Nexalus Innovations Workspace →
            </button>
            <button
              type="button"
              onClick={() => outletCtx?.openChildConsole('am-distributors')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-teal-100 text-teal-700 font-bold border border-teal-200 transition-all cursor-pointer shadow-2xs"
            >
              A.M. Distributors Workspace →
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">Category Name</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-500">
                    No product categories registered for this workspace.
                  </td>
                </tr>
              ) : (
                filteredCategories.map(cat => (
                  <tr key={cat.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {cat.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {cat.description || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCandidate(cat)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingCategory(null);
        }}
        title={editingCategory ? 'Edit Product Category' : 'Add Product Category'}
        maxWidth="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Category Name *"
            placeholder="e.g. CCTV Surveillance or Optical Fiber"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Operating Company
            </label>
            <div className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
              activeConsole === 'am-distributors' || isAmAdmin
                ? 'bg-teal-50 border-teal-200 text-teal-900'
                : activeConsole === 'nexalus-innovations' || isInnovationsAdmin
                ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}>
              <span>
                {activeConsole === 'am-distributors' || isAmAdmin
                  ? 'A.M. Distributors Chiplun (FMCG Logistics)'
                  : activeConsole === 'nexalus-innovations' || isInnovationsAdmin
                  ? 'Nexalus Innovations (CCTV, Fiber & IT Networking)'
                  : 'Nexalus Innovations LLP (Corporate Parent Infrastructure)'}
              </span>
              <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded ${
                activeConsole === 'am-distributors' || isAmAdmin || activeConsole === 'nexalus-innovations' || isInnovationsAdmin
                  ? 'bg-teal-200 text-teal-800'
                  : 'bg-blue-200 text-blue-800'
              }`}>
                {activeConsole === 'am-distributors' || isAmAdmin || activeConsole === 'nexalus-innovations' || isInnovationsAdmin
                  ? 'Child Division'
                  : 'Parent Company'}
              </span>
            </div>
          </div>

          <TextArea
            label="Description"
            placeholder="Brief scope of products in this category..."
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={3}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsModalOpen(false);
                setEditingCategory(null);
              }}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              {editingCategory ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Delete Product Category"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to delete category <strong>{deleteCandidate?.name}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteCandidate(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {effectiveBrand === 'am-distributors' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Brands Distributed (Landing Page Strip)</h2>
            <p className="text-xs text-slate-500">Add partner/manufacturer brand names and logos shown on the A.M. Distributors landing page.</p>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!brandNameInput.trim()) return;
              setSavingBrand(true);
              try {
                const payload = {
                  name: brandNameInput.trim(),
                  logoUrl: brandLogoInput.trim(),
                  createdAt: new Date().toISOString()
                };
                if (db) {
                  const ref = await addDoc(collection(db, 'am_brands'), payload);
                  setAmBrands(prev => [{ id: ref.id, ...payload }, ...prev]);
                }
                setBrandNameInput('');
                setBrandLogoInput('');
                success('Brand Added', `${payload.name} added to Brands Distributed.`);
              } catch (err: any) {
                error('Error', err.message || 'Could not add brand.');
              } finally {
                setSavingBrand(false);
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <Input
                label="Brand Name *"
                placeholder="e.g. Amul / Crazy Icecream"
                value={brandNameInput}
                onChange={e => setBrandNameInput(e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-5">
              <Input
                label="Brand Logo URL (or Upload)"
                placeholder="https://... or upload file"
                value={brandLogoInput}
                onChange={e => setBrandLogoInput(e.target.value)}
              />
            </div>
            <div className="sm:col-span-3 flex items-center gap-2">
              <label className="cursor-pointer px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700">
                Upload Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') setBrandLogoInput(reader.result);
                    };
                    reader.readAsDataURL(f);
                  }}
                />
              </label>
              <Button type="submit" size="sm" disabled={savingBrand}>
                {savingBrand ? 'Saving...' : 'Add Brand'}
              </Button>
            </div>
          </form>

          {amBrands.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {amBrands.map(b => (
                <div key={b.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {b.logoUrl && <img src={b.logoUrl} alt={b.name} className="w-8 h-8 rounded object-contain bg-white p-0.5 border border-slate-100 shrink-0" />}
                    <span className="text-xs font-bold text-slate-900 truncate">{b.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (db) await deleteDoc(doc(db, 'am_brands', b.id));
                      setAmBrands(prev => prev.filter(item => item.id !== b.id));
                      success('Removed', `${b.name} removed.`);
                    }}
                    className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
