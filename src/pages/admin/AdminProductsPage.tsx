import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  uploadImageFile,
  getCachedProducts,
  getCachedCategories,
  getServiceAreas,
  getCachedServiceAreas,
  subscribeToProducts,
  subscribeToCategories
} from '../../firebase/services';
import { Product, ProductCategory, BrandId, CompanyScopeId, ServiceArea } from '../../types';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import { Input, TextArea } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Image as ImageIcon,
  CheckCircle2,
  Eye,
  EyeOff,
  Upload,
  X,
  Building,
  Shield,
  ArrowRight,
  Box,
  AlertTriangle,
  Layers
} from 'lucide-react';

const FMCG_PRESETS = [
  { label: '20L Water Jar', url: '/images/products/am-water-jar-20l.jpg' },
  { label: 'Bottled Water Pack', url: '/images/products/am-water-bottles-retail.jpg' },
  { label: 'Ice Cream Tub', url: '/images/products/am-icecream-tub.jpg' },
  { label: 'Ice Cream Cones', url: '/images/products/am-icecream-cones.jpg' },
  { label: 'Farm-Fresh Milk', url: '/images/products/am-fresh-milk-dairy.jpg' },
  { label: 'Table Butter', url: '/images/products/am-butter-block.jpg' },
  { label: 'Catering Cheese', url: '/images/products/am-cheese-block.jpg' }
];

const TECH_PRESETS = [
  { label: '4K Dome CCTV', url: '/images/products/cp-dome.jpg' },
  { label: 'Bullet CCTV', url: '/images/products/cp-bullet.jpg' },
  { label: 'PTZ Speed Dome', url: '/images/products/cp-ptz.jpg' },
  { label: '32Ch NVR', url: '/images/products/cp-nvr.jpg' },
  { label: 'Wi-Fi 6 Router', url: '/images/products/wifi6-router.jpg' },
  { label: 'Fiber ONT', url: '/images/products/fiber-ont.jpg' },
  { label: 'PoE+ Switch', url: '/images/products/poe-switch.jpg' },
  { label: '42U Server Rack', url: '/images/products/server-rack.jpg' },
  { label: 'Cat6 Cable Drum', url: '/images/products/cat6-cable.jpg' }
];

export const AdminProductsPage: React.FC = () => {
  const { isSuperAdmin, isInnovationsAdmin, isAmAdmin, canManageBrand } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext>();
  const activeConsole = outletCtx?.activeConsole || 'master';
  const activeBrandFilter = outletCtx?.activeBrandFilter || 'corporate';
  const { success, error } = useToast();

  const currentCompanyScope: CompanyScopeId =
    activeConsole === 'am-distributors' || isAmAdmin
      ? 'am-distributors'
      : activeConsole === 'nexalus-innovations' || isInnovationsAdmin
      ? 'nexalus-innovations'
      : 'nexalus-llp';

  const currentBrand: BrandId =
    currentCompanyScope === 'am-distributors'
      ? 'am-distributors'
      : currentCompanyScope === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : 'nexalus';

  const effectiveBrand: 'am-distributors' | 'nexalus-innovations' | 'corporate' =
    currentCompanyScope === 'am-distributors'
      ? 'am-distributors'
      : currentCompanyScope === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : 'corporate';

  const [products, setProducts] = useState<Product[]>(() =>
    getCachedProducts(effectiveBrand)
  );
  const [categories, setCategories] = useState<ProductCategory[]>(() =>
    getCachedCategories(effectiveBrand)
  );
  const [search, setSearch] = useState('');
  const [selectedCatFilter, setSelectedCatFilter] = useState('all');
  const [selectedStockFilter, setSelectedStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [isLoading, setIsLoading] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [brandId, setBrandId] = useState<BrandId>(currentBrand);
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<string>('');
  const [mrp, setMrp] = useState<string>('');
  const [hsnCode, setHsnCode] = useState<string>('');
  const [gstPercent, setGstPercent] = useState<string>('');
  const [batchNo, setBatchNo] = useState<string>('');
  const [mfgExpDate, setMfgExpDate] = useState<string>('');
  const [stockQuantity, setStockQuantity] = useState<string>('50');
  const [lowStockThreshold, setLowStockThreshold] = useState<string>('10');
  const [availability, setAvailability] = useState<'in_stock' | 'out_of_stock' | 'pre_order' | 'contact_for_price'>('in_stock');
  const [featured, setFeatured] = useState(false);
  const [published, setPublished] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [specs, setSpecs] = useState<{ key: string; value: string }[]>([
    { key: 'Resolution', value: '4 Megapixel 2K QHD' }
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>(() =>
    getCachedServiceAreas().filter(s => s.brandId === 'am-distributors')
  );
  const [locCity, setLocCity] = useState('');
  const [locArea, setLocArea] = useState('');
  const [locGodown, setLocGodown] = useState('');
  const [locFridge, setLocFridge] = useState('');

  useEffect(() => {
    getServiceAreas()
      .then(list => {
        const amList = list.filter(s => s.brandId === 'am-distributors');
        if (amList.length > 0) setServiceAreas(amList);
      })
      .catch(() => {});
  }, []);

  // Delete Confirmation
  const [deleteCandidate, setDeleteCandidate] = useState<Product | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prods, cats] = await Promise.all([
        getProducts(effectiveBrand),
        getCategories(effectiveBrand)
      ]);
      setProducts(prods);
      setCategories(cats);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsubProds = subscribeToProducts((prods) => {
      if (prods && prods.length > 0) setProducts(prods);
    }, effectiveBrand);
    const unsubCats = subscribeToCategories((cats) => {
      if (cats && cats.length > 0) setCategories(cats);
    }, effectiveBrand);
    return () => {
      unsubProds();
      unsubCats();
    };
  }, [activeConsole, activeBrandFilter, effectiveBrand]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setName('');
    setSlug('');
    setModelNumber('');
    setBrandId(currentBrand);
    const availableCats = categories.filter(c => {
      if (currentCompanyScope === 'am-distributors') return c.brandId === 'am-distributors' || c.id.startsWith('cat-am');
      if (currentCompanyScope === 'nexalus-innovations') return c.brandId === 'nexalus-innovations' || (c.id.startsWith('cat-nexalus-') && !c.id.includes('llp'));
      return c.brandId === 'nexalus' || c.id.includes('nexalus-llp');
    });
    setCategoryId(availableCats[0]?.id || categories[0]?.id || '');
    setDescription('');
    setPrice('');
    setMrp('');
    setHsnCode('');
    setGstPercent('');
    setBatchNo('');
    setMfgExpDate('');
    setStockQuantity('50');
    setLowStockThreshold('10');
    setAvailability('in_stock');
    setFeatured(false);
    setPublished(true);
    setCustomImageUrl('');
    const defaultImg = currentCompanyScope === 'am-distributors'
      ? '/images/products/am-water-jar-20l.jpg'
      : '/images/products/cp-dome.jpg';
    setImages([]);
    setLocCity('');
    setLocArea('');
    setLocGodown('');
    setLocFridge('');
    setSpecs(
      currentCompanyScope === 'am-distributors'
        ? [
            { key: 'Packaging', value: 'Food-Grade 20L Sealed Container' },
            { key: 'Dispatch Slot', value: 'Direct Depot Dispatch Within 4 Hours' }
          ]
        : [
            { key: 'Resolution', value: '4MP Ultra HD' },
            { key: 'Lens', value: '2.8mm Wide Angle' }
          ]
    );
    setIsModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    if (!canManageBrand(prod.brandId)) {
      error('Access Denied', 'You do not have permission to modify records belonging to other brands.');
      return;
    }

    setEditingProduct(prod);
    setName(prod.name);
    setSlug(prod.slug);
    setModelNumber(prod.modelNumber || '');
    setBrandId(prod.brandId);
    setCategoryId(prod.categoryId);
    const isAutoProdDesc = prod.description?.startsWith('Added via Purchase Bill');
    setDescription(isAutoProdDesc ? '' : (prod.description || ''));
    setPrice(prod.price ? String(prod.price) : '');
    setMrp(prod.mrp ? String(prod.mrp) : '');
    setHsnCode(prod.hsnCode || '');
    setGstPercent(prod.gstPercent !== undefined ? String(prod.gstPercent) : '');
    setBatchNo(prod.batchNo || '');
    setMfgExpDate(prod.mfgExpDate || '');
    setStockQuantity(prod.stockQuantity !== undefined ? String(prod.stockQuantity) : '25');
    setLowStockThreshold(prod.lowStockThreshold !== undefined ? String(prod.lowStockThreshold) : '10');
    setAvailability(prod.availability);
    setFeatured(Boolean(prod.featured));
    setPublished(prod.published !== false);
    setCustomImageUrl('');
    setImages(prod.images && prod.images.length > 0 ? prod.images : []);
    setLocCity(prod.storageLocation?.city || '');
    setLocArea(prod.storageLocation?.area || '');
    setLocGodown(prod.storageLocation?.godown || '');
    setLocFridge(prod.storageLocation?.fridge || '');
    setSpecs(
      Object.entries(prod.specifications || {}).map(([key, value]) => ({ key, value }))
    );
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      try {
        const url = await uploadImageFile(e.target.files[0]);
        setImages(prev => [url, ...prev]);
        success('Image Uploaded', 'Attached product image successfully.');
      } catch (err: any) {
        error('Upload Failed', err.message);
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      error('Validation Error', 'Product title is required.');
      return;
    }

    const targetBrand = editingProduct ? brandId : currentBrand;

    // Role safety check
    if (!canManageBrand(targetBrand)) {
      error('Permission Denied', 'You cannot create or update products for this brand.');
      return;
    }

    setIsSaving(true);
    try {
      const selectedCat = categories.find(c => c.id === categoryId);
      const generatedSlug = slug.trim()
        ? slug.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      const specObj: Record<string, string> = {};
      specs.forEach(s => {
        if (s.key.trim() && s.value.trim()) {
          specObj[s.key.trim()] = s.value.trim();
        }
      });

      const parsedStock = stockQuantity !== '' ? Math.max(0, parseInt(stockQuantity, 10) || 0) : 0;
      const parsedThreshold = lowStockThreshold !== '' ? Math.max(0, parseInt(lowStockThreshold, 10) || 0) : 10;
      const computedAvailability: 'in_stock' | 'out_of_stock' | 'pre_order' | 'contact_for_price' =
        parsedStock === 0 ? 'out_of_stock' : availability;

      const productPayload = {
        name: name.trim(),
        slug: generatedSlug,
        modelNumber: modelNumber.trim() || undefined,
        brandId: targetBrand,
        companyId: currentCompanyScope,
        categoryId: categoryId || (categories[0]?.id || 'cat-general'),
        categoryName: selectedCat ? selectedCat.name : editingProduct?.categoryName || 'General Equipment',
        description: description.trim(),
        price: price ? parseFloat(price) : undefined,
        mrp: mrp ? parseFloat(mrp) : undefined,
        hsnCode: hsnCode.trim() || undefined,
        gstPercent: gstPercent !== '' ? parseFloat(gstPercent) : undefined,
        batchNo: batchNo.trim() || undefined,
        mfgExpDate: mfgExpDate.trim() || undefined,
        currency: 'INR',
        stockQuantity: parsedStock,
        lowStockThreshold: parsedThreshold,
        availability: computedAvailability,
        featured,
        published: published !== false,
        images,
        specifications: specObj,
        ...(locCity && locArea && locGodown && locFridge
          ? { storageLocation: { city: locCity, area: locArea, godown: locGodown, fridge: locFridge } }
          : {})
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, productPayload);
        success('Product Updated', `${name} has been updated in Firestore.`);
      } else {
        await createProduct({ ...productPayload, companyId: currentCompanyScope }, currentCompanyScope);
        success('Product Created', `${name} has been published.`);
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      error('Failed to save product', err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStockAdjust = async (productId: string, delta: number) => {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;
    const current = prod.stockQuantity !== undefined ? prod.stockQuantity : 25;
    const newQty = Math.max(0, current + delta);
    const newAvailability = newQty === 0 ? 'out_of_stock' : (prod.availability === 'pre_order' ? 'pre_order' : 'in_stock');

    // Optimistic UI update
    setProducts(prev => prev.map(p => p.id === productId ? {
      ...p,
      stockQuantity: newQty,
      availability: newAvailability
    } : p));

    try {
      await updateProduct(productId, {
        stockQuantity: newQty,
        availability: newAvailability
      });
      success('Stock Updated', `${prod.name}: ${newQty} units in inventory.`);
    } catch (err: any) {
      error('Failed to update stock', err.message);
      loadData();
    }
  };

  const handleDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await deleteProduct(deleteCandidate.id);
      success('Product Removed', `${deleteCandidate.name} was deleted.`);
      setDeleteCandidate(null);
      loadData();
    } catch (err: any) {
      error('Delete Failed', err.message);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    const isCurrentlyPublished = product.published !== false;
    const newPublished = !isCurrentlyPublished;
    try {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, published: newPublished } : p));
      await updateProduct(product.id, { published: newPublished });
      if (newPublished) {
        success('Product Published', `"${product.name}" is now live on the public website.`);
      } else {
        success('Product Hidden', `"${product.name}" has been hidden from the public website.`);
      }
    } catch (err: any) {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, published: product.published } : p));
      error('Failed to change visibility', err?.message);
    }
  };

  const filtered = products.filter(p => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || (() => {
      // For short 2-3 letter terms like "lan", match word boundaries so "lan" does not falsely match "surveil-LAN-ce"
      if (q.length <= 3) {
        const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|[^a-z0-9])${escaped}`, 'i');
        return regex.test(p.name) || regex.test(p.modelNumber || '') || regex.test(p.categoryName || '');
      }
      return (
        p.name.toLowerCase().includes(q) ||
        (p.modelNumber || '').toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q)
      );
    })();
    
    const matchesCat = selectedCatFilter === 'all' || p.categoryId === selectedCatFilter || (
      selectedCatFilter.includes('cctv') && (p.categoryName?.toLowerCase().includes('cctv') || p.categoryId?.includes('cctv'))
    ) || (
      selectedCatFilter.includes('fiber') && (p.categoryName?.toLowerCase().includes('fiber') || p.categoryId?.includes('fiber'))
    ) || (
      selectedCatFilter.includes('network') && (p.categoryName?.toLowerCase().includes('network') || p.categoryId?.includes('network'))
    );

    let matchesCompany = false;
    if (activeConsole === 'am-distributors' || isAmAdmin) {
      matchesCompany = p.id.startsWith('prod-am') || p.brandId === 'am-distributors' || p.companyId === 'am' || p.companyId === 'am-distributors';
    } else if (activeConsole === 'nexalus-innovations' || isInnovationsAdmin) {
      matchesCompany = (p.id.startsWith('prod-nexalus-') && !p.id.includes('llp')) || p.brandId === 'nexalus-innovations' || p.companyId === 'nexalus-innovations';
    } else {
      matchesCompany = p.id.includes('nexalus-llp') || p.companyId === 'nexalus-llp';
    }

    let matchesStock = true;
    const qty = p.stockQuantity !== undefined ? p.stockQuantity : 25;
    const thresh = p.lowStockThreshold !== undefined ? p.lowStockThreshold : 10;
    if (selectedStockFilter === 'in_stock') {
      matchesStock = qty > thresh && p.availability !== 'out_of_stock';
    } else if (selectedStockFilter === 'low_stock') {
      matchesStock = qty > 0 && qty <= thresh && p.availability !== 'out_of_stock';
    } else if (selectedStockFilter === 'out_of_stock') {
      matchesStock = qty === 0 || p.availability === 'out_of_stock';
    }

    return matchesSearch && matchesCat && matchesCompany && matchesStock;
  });

  const companyScopedProducts = products.filter(p => {
    if (activeConsole === 'am-distributors' || isAmAdmin) {
      return p.id.startsWith('prod-am') || p.brandId === 'am-distributors' || p.companyId === 'am' || p.companyId === 'am-distributors';
    }
    if (activeConsole === 'nexalus-innovations' || isInnovationsAdmin) {
      return (p.id.startsWith('prod-nexalus-') && !p.id.includes('llp')) || p.brandId === 'nexalus-innovations' || p.companyId === 'nexalus-innovations';
    }
    return p.id.includes('nexalus-llp') || p.companyId === 'nexalus-llp';
  });

  const highStockCount = companyScopedProducts.filter(p => {
    const qty = p.stockQuantity !== undefined ? p.stockQuantity : 25;
    const thresh = p.lowStockThreshold !== undefined ? p.lowStockThreshold : 10;
    return qty > thresh && p.availability !== 'out_of_stock';
  }).length;

  const lowStockCount = companyScopedProducts.filter(p => {
    const qty = p.stockQuantity !== undefined ? p.stockQuantity : 25;
    const thresh = p.lowStockThreshold !== undefined ? p.lowStockThreshold : 10;
    return qty > 0 && qty <= thresh && p.availability !== 'out_of_stock';
  }).length;

  const noStockCount = companyScopedProducts.filter(p => {
    const qty = p.stockQuantity !== undefined ? p.stockQuantity : 25;
    return qty === 0 || p.availability === 'out_of_stock';
  }).length;

  const parentCount = products.filter(p => p.id.includes('nexalus-llp')).length;
  const childCount = products.filter(p => p.id.startsWith('prod-nexalus-') && !p.id.includes('llp')).length;
  const amCount = products.filter(p => p.id.startsWith('prod-am')).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {activeConsole === 'nexalus-innovations'
              ? 'Nexalus Innovations Products'
              : activeConsole === 'am-distributors'
              ? 'A.M. Distributors Products'
              : 'Corporate Parent Products Catalog'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeConsole === 'nexalus-innovations'
              ? 'Manage CCTV surveillance cameras, optical fiber equipment, and networking hardware.'
              : activeConsole === 'am-distributors'
              ? 'Manage packaged mineral water, commercial ice creams, and cold-chain FMCG inventories.'
              : 'Turnkey enterprise optical fiber backbones, command server fabrics, and corporate IT products.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href={
              activeConsole === 'am-distributors'
                ? '/brands/am-distributors/products'
                : activeConsole === 'nexalus-innovations'
                ? '/brands/nexalus-innovations/products'
                : '/products'
            }
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-blue-600 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-all cursor-pointer"
            title="Open customer-facing products landing page in a new tab"
          >
            <span>View Live Store ↗</span>
          </a>

          <Button
            variant="primary"
            onClick={openCreateModal}
            icon={<Plus className="w-4 h-4" />}
          >
            Add New Product
          </Button>
        </div>
      </div>

      {/* Corporate Super Admin Workspace Context Link */}
      {isSuperAdmin && activeConsole === 'master' && (
        <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-blue-900 font-medium">
            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            <span>You are viewing <strong>Corporate Parent</strong> products only. Child company catalogs are strictly separated in their own workspaces.</span>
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

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="w-full md:w-80">
          <Input
            placeholder="Search by model or product name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Category Filter */}
          <select
            className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 font-semibold cursor-pointer"
            value={selectedCatFilter}
            onChange={e => setSelectedCatFilter(e.target.value)}
          >
            <option value="all">📁 All Categories</option>
            {categories
              .filter(c => {
                if (currentCompanyScope === 'am-distributors') return c.brandId === 'am-distributors' || c.id.startsWith('cat-am');
                if (currentCompanyScope === 'nexalus-innovations') return c.brandId === 'nexalus-innovations' || (c.id.startsWith('cat-nexalus-') && !c.id.includes('llp'));
                return c.brandId === 'nexalus' || c.id.includes('nexalus-llp');
              })
              .map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>

          {/* Stock Level Filter */}
          <select
            className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 font-semibold cursor-pointer"
            value={selectedStockFilter}
            onChange={e => setSelectedStockFilter(e.target.value as any)}
          >
            <option value="all">📦 All Stock Levels ({companyScopedProducts.length})</option>
            <option value="in_stock">🟢 High Stock ({highStockCount})</option>
            <option value="low_stock">🟡 Low Stock ({lowStockCount})</option>
            <option value="out_of_stock">🔴 No Stock ({noStockCount})</option>
          </select>
        </div>
      </div>

      {/* Inventory Health Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setSelectedStockFilter('all')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedStockFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-wider ${selectedStockFilter === 'all' ? 'text-slate-300' : 'text-slate-400'}`}>
            Total Catalog
          </div>
          <div className="text-xl font-black mt-0.5">{companyScopedProducts.length}</div>
        </button>
        <button
          type="button"
          onClick={() => setSelectedStockFilter('in_stock')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedStockFilter === 'in_stock'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-emerald-50/70 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-wider ${selectedStockFilter === 'in_stock' ? 'text-emerald-100' : 'text-emerald-700'}`}>
            🟢 High Stock
          </div>
          <div className="text-xl font-black mt-0.5">{highStockCount}</div>
        </button>
        <button
          type="button"
          onClick={() => setSelectedStockFilter('low_stock')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedStockFilter === 'low_stock'
              ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
              : 'bg-amber-50/70 text-amber-900 border-amber-200 hover:bg-amber-100/70'
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-wider ${selectedStockFilter === 'low_stock' ? 'text-amber-100' : 'text-amber-700'}`}>
            🟡 Low Stock
          </div>
          <div className="text-xl font-black mt-0.5">{lowStockCount}</div>
        </button>
        <button
          type="button"
          onClick={() => setSelectedStockFilter('out_of_stock')}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedStockFilter === 'out_of_stock'
              ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
              : 'bg-rose-50/70 text-rose-900 border-rose-200 hover:bg-rose-100/70'
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-wider ${selectedStockFilter === 'out_of_stock' ? 'text-rose-100' : 'text-rose-700'}`}>
            🔴 No Stock
          </div>
          <div className="text-xl font-black mt-0.5">{noStockCount}</div>
        </button>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">Product / Model</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Est. Price</th>
                <th className="py-3.5 px-4">Stock &amp; Inventory</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(product => (
                <tr
                  key={product.id}
                  onClick={() => openEditModal(product)}
                  className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      {product.images && product.images.length > 0 ? (
                        <img
                          src={product.images[0]}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate max-w-xs">
                          {product.name}
                        </div>
                        {(product.sourceNote || product.description?.startsWith('Added via Purchase Bill')) && (
                          <div className="text-[10px] font-medium text-teal-700">
                            {product.sourceNote || product.description}
                          </div>
                        )}
                        {product.modelNumber && (
                          <div className="text-[11px] font-mono text-slate-500">
                            {product.modelNumber}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-slate-600">
                    {product.categoryName}
                  </td>

                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    {product.price ? `₹${product.price.toLocaleString('en-IN')}` : 'Inquiry'}
                  </td>

                  <td className="py-3.5 px-4">
                    {(() => {
                      const qty = product.stockQuantity !== undefined ? product.stockQuantity : 25;
                      const threshold = product.lowStockThreshold !== undefined ? product.lowStockThreshold : 10;
                      const isOut = qty === 0 || product.availability === 'out_of_stock';
                      const isLow = !isOut && qty <= threshold;

                      return (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide ${
                                isOut
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : isLow
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200 animate-pulse'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                                }`}
                              />
                              {isOut
                                ? 'No Stock (0)'
                                : isLow
                                ? `Low Stock (${qty})`
                                : `High Stock (${qty})`}
                            </span>
                          </div>

                          {/* Quick 1-Click Inline Stock Adjuster */}
                          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(product.id, -1)}
                              disabled={qty === 0}
                              className="w-5 h-5 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-700 text-xs font-bold flex items-center justify-center cursor-pointer transition-colors"
                              title="Deduct 1 unit"
                            >
                              −
                            </button>
                            <span className="text-[11px] font-mono font-bold text-slate-800 px-1 min-w-[24px] text-center">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(product.id, 1)}
                              className="w-5 h-5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center cursor-pointer transition-colors"
                              title="Add 1 unit"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        product.published !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {product.published !== false ? 'Published' : 'Hidden'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(product)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          product.published !== false
                            ? 'text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50'
                            : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                        }`}
                        title={
                          product.published !== false
                            ? 'Visible on public site — Click to Hide'
                            : 'Hidden from public site — Click to Unhide & Publish'
                        }
                      >
                        {product.published !== false ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit Product"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCandidate(product)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Product"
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

      {/* Create / Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProduct ? 'Edit Product Record' : 'Create New Product Record'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Product Title *"
              placeholder="e.g. CP-UNC-TA41ZL4-MDS 4MP IR Bullet Camera"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
            <Input
              label="Model Number / SKU (Optional)"
              placeholder="e.g. CP-UNC-TA41ZL4-MDS (or leave blank)"
              value={modelNumber}
              onChange={e => setModelNumber(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Operating Company
              </label>
              <div className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                currentCompanyScope === 'am-distributors'
                  ? 'bg-teal-50 border-teal-200 text-teal-900'
                  : currentCompanyScope === 'nexalus-innovations'
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                  : 'bg-blue-50 border-blue-200 text-blue-900'
              }`}>
                <span className="truncate">
                  {currentCompanyScope === 'am-distributors'
                    ? 'A.M. Distributors Chiplun'
                    : currentCompanyScope === 'nexalus-innovations'
                    ? 'Nexalus Innovations'
                    : 'Nexalus Innovations LLP'}
                </span>
                <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded shrink-0 ${
                  currentCompanyScope === 'am-distributors'
                    ? 'bg-teal-200 text-teal-800'
                    : currentCompanyScope === 'nexalus-innovations'
                    ? 'bg-indigo-200 text-indigo-800'
                    : 'bg-blue-200 text-blue-800'
                }`}>
                  {currentCompanyScope === 'nexalus-llp' ? 'Parent Company' : 'Child Division'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Category
              </label>
              <select
                className="block w-full rounded-lg border border-slate-300 text-sm px-3.5 py-2.5 bg-white"
                value={categoryId}
                onChange={e => setCategoryId(e.target.value)}
              >
                {(() => {
                  const matchingCats = categories.filter(c => {
                    if (currentCompanyScope === 'am-distributors') return c.brandId === 'am-distributors' || c.id.startsWith('cat-am');
                    if (currentCompanyScope === 'nexalus-innovations') return c.brandId === 'nexalus-innovations' || (c.id.startsWith('cat-nexalus-') && !c.id.includes('llp'));
                    return c.brandId === 'nexalus' || c.id.includes('nexalus-llp');
                  });
                  const hasCurrentCat = matchingCats.some(c => c.id === categoryId);
                  return (
                    <>
                      {!hasCurrentCat && categoryId && editingProduct?.categoryName && (
                        <option value={categoryId}>{editingProduct.categoryName}</option>
                      )}
                      {matchingCats.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </>
                  );
                })()}
              </select>
            </div>

            <Input
              label="Rate / Price (INR)"
              type="number"
              step="any"
              placeholder="e.g. 6850"
              value={price}
              onChange={e => setPrice(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Input
              label="HSN / SAC"
              placeholder="e.g. 21050000"
              value={hsnCode}
              onChange={e => setHsnCode(e.target.value)}
            />
            <Input
              label="GST %"
              type="number"
              step="any"
              placeholder="e.g. 5"
              value={gstPercent}
              onChange={e => setGstPercent(e.target.value)}
            />
            <Input
              label="MRP (₹)"
              type="number"
              step="any"
              placeholder="e.g. 40"
              value={mrp}
              onChange={e => setMrp(e.target.value)}
            />
            <Input
              label="Batch No"
              placeholder="e.g. B-204"
              value={batchNo}
              onChange={e => setBatchNo(e.target.value.toUpperCase())}
            />
            <Input
              label="Mfg / Exp.dt"
              placeholder="e.g. 12/26 - 06/27"
              value={mfgExpDate}
              onChange={e => setMfgExpDate(e.target.value)}
            />
          </div>

          <TextArea
            label="Product Description"
            placeholder="Detailed description of features, lens, weatherproof casing, and connectivity..."
            rows={3}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />

          {/* Dedicated Inventory & Stock Management Section */}
          <div className="p-4 bg-slate-50 border border-slate-200/90 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Box className="w-4 h-4 text-indigo-600" />
                <span>Inventory &amp; Stock Levels</span>
              </label>
              <span
                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                  parseInt(stockQuantity || '0', 10) === 0
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : parseInt(stockQuantity || '0', 10) <= parseInt(lowStockThreshold || '10', 10)
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {parseInt(stockQuantity || '0', 10) === 0
                  ? 'Out of Stock'
                  : parseInt(stockQuantity || '0', 10) <= parseInt(lowStockThreshold || '10', 10)
                  ? 'Low Stock Warning'
                  : 'In Stock (Healthy)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Stock Quantity (Units / Jars)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 50"
                  value={stockQuantity}
                  onChange={e => {
                    const val = e.target.value;
                    setStockQuantity(val);
                    const num = parseInt(val, 10);
                    if (num === 0) {
                      setAvailability('out_of_stock');
                    } else if (num > 0 && availability === 'out_of_stock') {
                      setAvailability('in_stock');
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white text-xs px-3 py-2 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                />
                <p className="text-[10px] text-slate-400 mt-1">Available physical units</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Low Stock Alert Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 10"
                  value={lowStockThreshold}
                  onChange={e => setLowStockThreshold(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white text-xs px-3 py-2 text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                />
                <p className="text-[10px] text-slate-400 mt-1">Warn when stock falls ≤ this</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Public Status
                </label>
                <select
                  value={availability}
                  onChange={e => setAvailability(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 bg-white text-xs px-3 py-2 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                >
                  <option value="in_stock">In Stock (Available)</option>
                  <option value="out_of_stock">Out of Stock</option>
                  <option value="pre_order">Available on Pre-Order</option>
                  <option value="contact_for_price">Contact for Stock &amp; Quote</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">Customer-facing badge</p>
              </div>
            </div>

            {(currentCompanyScope === 'am-distributors' || editingProduct?.storageLocation) && (() => {
              const uniqueCities = Array.from(new Set(serviceAreas.map(s => s.city).filter(Boolean)));
              const areasInCity = serviceAreas.filter(s => s.city === locCity);
              const areaOptions = Array.from(
                new Set(
                  areasInCity.flatMap(a =>
                    a.locality.split(',').map(s => s.trim()).filter(Boolean)
                  )
                )
              );
              const selectedAreaObj = areasInCity.find(
                a => a.locality === locArea || a.locality.split(',').map(s => s.trim()).includes(locArea)
              );
              const selectedGodownObj = (selectedAreaObj?.godowns || []).find(g => g.name === locGodown);

              return (
                <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 space-y-2.5 text-xs">
                  <span className="font-bold text-teal-900 uppercase text-[10px] block">
                    Cold-Chain Storage Location (City → Area → Godown → Fridge)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <select
                      value={locCity}
                      onChange={e => {
                        setLocCity(e.target.value);
                        setLocArea('');
                        setLocGodown('');
                        setLocFridge('');
                      }}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <option value="">Select City</option>
                      {uniqueCities.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      {locCity && !uniqueCities.includes(locCity) && (
                        <option value={locCity}>{locCity}</option>
                      )}
                    </select>
                    <select
                      value={locArea}
                      onChange={e => {
                        setLocArea(e.target.value);
                        setLocGodown('');
                        setLocFridge('');
                      }}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <option value="">Select Area</option>
                      {areaOptions.map(a => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                      {locArea && !areaOptions.includes(locArea) && (
                        <option value={locArea}>{locArea}</option>
                      )}
                    </select>
                    <select
                      value={locGodown}
                      onChange={e => {
                        setLocGodown(e.target.value);
                        setLocFridge('');
                      }}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <option value="">Select Godown</option>
                      {(selectedAreaObj?.godowns || []).map(g => (
                        <option key={g.id} value={g.name}>{g.name}</option>
                      ))}
                      {locGodown && !(selectedAreaObj?.godowns || []).some(g => g.name === locGodown) && (
                        <option value={locGodown}>{locGodown}</option>
                      )}
                    </select>
                    <select
                      value={locFridge}
                      onChange={e => setLocFridge(e.target.value)}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <option value="">Select Fridge</option>
                      {(selectedGodownObj?.fridges || []).map(f => (
                        <option key={f.id} value={f.name}>{f.name} ({f.temperature || '-18°C'})</option>
                      ))}
                      {locFridge && !(selectedGodownObj?.fridges || []).some(f => f.name === locFridge) && (
                        <option value={locFridge}>{locFridge}</option>
                      )}
                    </select>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Enhanced Image Management Box */}
          <div className="space-y-3 p-3.5 bg-slate-50 border border-slate-200/90 rounded-2xl">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Product Images
              </label>
            </div>

            {/* Upload File + Direct Path/URL Input */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-300 shadow-2xs transition-colors shrink-0">
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span>Choose Image File</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>

                <div className="flex-1 flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Or paste image path / URL (e.g. /images/products/... or http)"
                    value={customImageUrl}
                    onChange={e => setCustomImageUrl(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (customImageUrl.trim()) {
                          setImages(prev => [customImageUrl.trim(), ...prev]);
                          setCustomImageUrl('');
                        }
                      }
                    }}
                    className="flex-1 rounded-xl border border-slate-300 bg-white text-xs px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customImageUrl.trim()) {
                        setImages(prev => [customImageUrl.trim(), ...prev]);
                        setCustomImageUrl('');
                      }
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-colors shrink-0"
                  >
                    + Add URL
                  </button>
                </div>
              </div>

              {isUploading && (
                <div className="text-xs text-blue-600 font-medium animate-pulse flex items-center gap-1.5 pt-1">
                  <span>Processing &amp; attaching image instantly...</span>
                </div>
              )}
            </div>

            {/* Quick Sample Presets */}
            <div className="pt-1">
              <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                Quick Sample Presets for Testing:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(brandId === 'am-distributors' ? FMCG_PRESETS : TECH_PRESETS).map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (!images.includes(p.url)) {
                        setImages(prev => [p.url, ...prev]);
                      }
                    }}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 transition-colors flex items-center gap-1"
                  >
                    <span>+</span>
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Previews */}
            <div className="flex gap-2 overflow-x-auto pt-2 pb-1">
              {images.map((img, idx) => (
                <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-300 group shrink-0 bg-slate-100">
                  <img src={img} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 p-0.5 bg-rose-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove Image"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Technical Specifications */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Technical Specifications
              </label>
              <button
                type="button"
                onClick={() => setSpecs([...specs, { key: '', value: '' }])}
                className="text-xs font-bold text-blue-600 hover:text-blue-800"
              >
                + Add Spec Row
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {specs.map((item, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    placeholder="Parameter (e.g. Resolution)"
                    value={item.key}
                    onChange={e => {
                      const updated = [...specs];
                      updated[idx].key = e.target.value;
                      setSpecs(updated);
                    }}
                    className="w-1/3 rounded-lg border border-slate-300 text-xs px-2.5 py-1.5"
                  />
                  <input
                    placeholder="Value (e.g. 4MP 2560x1440)"
                    value={item.value}
                    onChange={e => {
                      const updated = [...specs];
                      updated[idx].value = e.target.value;
                      setSpecs(updated);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 text-xs px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs(specs.filter((_, i) => i !== idx))}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Visibility Controls */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-6 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={e => setPublished(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                Published to Public Site
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={e => setFeatured(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                Featured on Homepage
              </label>
            </div>

            <Button type="submit" variant="primary" isLoading={isSaving}>
              Save Product Record
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <Modal
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Confirm Deletion"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to delete <strong className="text-slate-900">{deleteCandidate?.name}</strong>? This action will permanently remove the item from the catalog.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteCandidate(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
