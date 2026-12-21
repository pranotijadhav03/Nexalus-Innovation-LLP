import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import {
  createPurchase,
  createProduct,
  deletePurchase,
  getCachedProducts,
  getCachedPurchases,
  getProducts,
  subscribeToPurchases
} from '../../firebase/services';
import type { CompanyScopeId, Product, PurchaseItem, PurchaseRecord } from '../../types';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { Input, Select, TextArea } from '../../components/common/Input';
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  PackagePlus,
  Plus,
  Receipt,
  Search,
  Trash2,
  Upload
} from 'lucide-react';

export const AdminPurchasesPage: React.FC = () => {
  const { isAmAdmin, isInnovationsAdmin } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext>();
  const [searchParams] = useSearchParams();
  const { success, error } = useToast();

  const consoleParam = searchParams.get('console');
  const activeCompany: CompanyScopeId =
    isAmAdmin || consoleParam === 'am-distributors' || outletCtx?.activeConsole === 'am-distributors'
      ? 'am-distributors'
      : isInnovationsAdmin || consoleParam === 'nexalus-innovations' || outletCtx?.activeConsole === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : 'nexalus-llp';

  const departmentTitle =
    activeCompany === 'am-distributors'
      ? 'A.M. Distributors — Purchase & Stock-In'
      : activeCompany === 'nexalus-innovations'
      ? 'Nexalus Innovations — Purchase & Stock-In'
      : 'Nexalus Innovations LLP — Purchase & Stock-In';

  const [purchases, setPurchases] = useState<PurchaseRecord[]>(() => getCachedPurchases(activeCompany));
  const [products, setProducts] = useState<Product[]>(() => getCachedProducts());
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | 'manual' | 'excel' | 'pdf'>('all');

  // Create Purchase Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sourceFormat, setSourceFormat] = useState<'manual' | 'excel' | 'pdf'>('manual');
  const [billNumber, setBillNumber] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [supplierGstin, setSupplierGstin] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending' | 'partial'>('paid');
  const [paymentMode, setPaymentMode] = useState<'cash' | 'bank_transfer' | 'upi' | 'credit'>('bank_transfer');
  const [notes, setNotes] = useState('');
  const [itemImages, setItemImages] = useState<Record<number, string>>({});
  const [items, setItems] = useState<PurchaseItem[]>([
    { itemName: '', sku: '', quantity: 1, unitCost: 0, taxPercent: 18, totalCost: 0 }
  ]);
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // View / Delete Modal State
  const [viewPurchase, setViewPurchase] = useState<PurchaseRecord | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<PurchaseRecord | null>(null);

  useEffect(() => {
    const unsub = subscribeToPurchases(setPurchases, activeCompany);
    getProducts(undefined, false).then(setProducts).catch(() => {});
    return () => unsub();
  }, [activeCompany]);

  const departmentProducts = useMemo(() => {
    return products.filter(p => {
      if (activeCompany === 'am-distributors') {
        return p.id.startsWith('prod-am') || p.brandId === 'am-distributors' || p.companyId === 'am' || p.companyId === 'am-distributors';
      }
      if (activeCompany === 'nexalus-innovations') {
        return (p.id.startsWith('prod-nexalus-') && !p.id.includes('llp')) || p.brandId === 'nexalus-innovations' || p.companyId === 'nexalus-innovations';
      }
      return p.id.includes('nexalus-llp') || p.companyId === 'nexalus-llp';
    });
  }, [products, activeCompany]);

  const resetForm = (mode: 'manual' | 'excel' | 'pdf') => {
    setSourceFormat(mode);
    setBillNumber('BILL-' + Math.floor(1000 + Math.random() * 9000));
    setSupplierName('');
    setSupplierPhone('');
    setSupplierGstin('');
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setPaymentStatus('paid');
    setPaymentMode('bank_transfer');
    setNotes('');
    setAttachmentName('');
    setAttachmentDataUrl('');
    setItems([{ itemName: '', sku: '', quantity: 1, unitCost: 0, taxPercent: 18, totalCost: 0 }]);
    setIsModalOpen(true);
  };

  const recalcRow = (row: PurchaseItem): PurchaseItem => {
    const qty = Math.max(0, Number(row.quantity) || 0);
    const cost = Math.max(0, Number(row.unitCost) || 0);
    const tax = Math.max(0, Number(row.taxPercent) || 0);
    const base = qty * cost;
    const total = Number((base + (base * tax) / 100).toFixed(2));
    return { ...row, quantity: qty, unitCost: cost, taxPercent: tax, totalCost: total };
  };

  const handleDownloadTemplate = () => {
    const sampleRows = (departmentProducts.slice(0, 3).length > 0
      ? departmentProducts.slice(0, 3).map(p => ({
          'Item Name': p.name,
          'SKU / Model': p.modelNumber || p.id,
          Quantity: 10,
          'Unit Cost': p.price ? Math.round(p.price * 0.75) : 500,
          'Tax %': 18
        }))
      : [
          { 'Item Name': 'Sample Product 1', 'SKU / Model': 'SKU-001', Quantity: 10, 'Unit Cost': 500, 'Tax %': 18 },
          { 'Item Name': 'Sample Product 2', 'SKU / Model': 'SKU-002', Quantity: 5, 'Unit Cost': 1200, 'Tax %': 18 }
        ]);
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Purchase_Items');
    XLSX.writeFile(wb, `Vyapar_Purchase_Template_${activeCompany}.xlsx`);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(workbook.Sheets[firstSheet]);

      if (!rows || rows.length === 0) {
        error('Empty Sheet', 'The uploaded Excel/CSV file contains no rows.');
        return;
      }

      const parsed: PurchaseItem[] = rows
        .map(r => {
          const itemName = String(r['Item Name'] || r['itemName'] || r['Product'] || r['Name'] || '').trim();
          const sku = String(r['SKU / Model'] || r['SKU'] || r['Model'] || r['sku'] || '').trim();
          const quantity = Number(r['Quantity'] || r['Qty'] || r['quantity'] || 0);
          const unitCost = Number(r['Unit Cost'] || r['Rate'] || r['Price'] || r['unitCost'] || 0);
          const taxPercent = Number(r['Tax %'] || r['GST %'] || r['taxPercent'] || 0);

          const matched =
            departmentProducts.find(p => sku && (p.modelNumber || '').toLowerCase() === sku.toLowerCase()) ||
            departmentProducts.find(p => itemName && p.name.toLowerCase() === itemName.toLowerCase());

          return recalcRow({
            productId: matched?.id,
            itemName: matched?.name || itemName,
            sku: matched?.modelNumber || sku,
            quantity,
            unitCost,
            taxPercent,
            totalCost: 0
          });
        })
        .filter(item => item.itemName && item.quantity > 0);

      if (parsed.length === 0) {
        error('No Valid Items', 'Ensure columns are named: Item Name, SKU / Model, Quantity, Unit Cost, Tax %.');
        return;
      }

      setItems(parsed);
      setAttachmentName(file.name);
      success('Excel Imported', `Loaded ${parsed.length} line item(s) from ${file.name}.`);
    } catch (err: any) {
      error('Excel Parse Error', err.message || 'Could not read Excel/CSV file.');
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      error('Invalid Format', 'Please upload a valid .pdf purchase bill.');
      return;
    }
    setAttachmentName(file.name);
    if (file.size <= 750 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAttachmentDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setAttachmentDataUrl('');
    }

    try {
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
      const extractedLines: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const rowsByY = new Map<number, string[]>();
        for (const it of content.items as any[]) {
          if (!it.str || !it.str.trim()) continue;
          const y = Math.round((it.transform?.[5] || 0) / 4) * 4;
          if (!rowsByY.has(y)) rowsByY.set(y, []);
          rowsByY.get(y)!.push(it.str.trim());
        }
        const sortedYs = Array.from(rowsByY.keys()).sort((a, b) => b - a);
        for (const y of sortedYs) {
          extractedLines.push(rowsByY.get(y)!.join(' '));
        }
      }

      const parsedItems: PurchaseItem[] = [];
      for (const rawLine of extractedLines) {
        const line = rawLine.trim();
        // Match lines like: "1. Belgian Chocolate 5L Tub 10 450" or "Butterscotch 5L Tub 10 450 4500"
        const match = line.match(/^(?:\d+[.)]\s*)?([A-Za-z][A-Za-z0-9\s\-\/()&.]{2,55}?)\s+(\d+(?:\.\d+)?)\s+(?:pcs|box|nos|tub|carton|ltr|kg)?\s*(\d+(?:\.\d+)?)/i);
        if (match) {
          const itemName = match[1].trim();
          const qty = Number(match[2]) || 1;
          const rate = Number(match[3]) || 0;
          if (itemName && qty > 0 && rate > 0 && !/total|gst|tax|amount|date|invoice|bill/i.test(itemName)) {
            parsedItems.push({
              itemName,
              quantity: qty,
              unitCost: rate,
              taxPercent: 0,
              totalCost: qty * rate
            });
          }
        }
      }

      if (parsedItems.length > 0) {
        setItems(parsedItems);
        success('PDF Parsed & Attached', `Extracted ${parsedItems.length} item(s) from ${file.name}.`);
      } else {
        success('PDF Attached', `${file.name} attached. Enter or verify line items below.`);
      }
    } catch (pdfErr) {
      console.error('PDF parse error:', pdfErr);
      success('PDF Attached', `${file.name} attached to this purchase bill.`);
    }
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitCost) || 0), 0);
    const totalAmount = items.reduce((sum, it) => sum + (Number(it.totalCost) || 0), 0);
    const taxAmount = Math.max(0, totalAmount - subtotal);
    return {
      subtotal: Number(subtotal.toFixed(2)),
      taxAmount: Number(taxAmount.toFixed(2)),
      totalAmount: Number(totalAmount.toFixed(2))
    };
  }, [items]);

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim() || !billNumber.trim()) {
      error('Missing Details', 'Supplier Name and Bill Number are required.');
      return;
    }
    const validItems = items.filter(it => it.itemName.trim() && it.quantity > 0);
    if (validItems.length === 0) {
      error('No Items', 'Please add at least one item with quantity > 0.');
      return;
    }

    setIsSaving(true);
    try {
      const { purchase, updatedProductsCount } = await createPurchase({
        companyId: activeCompany,
        billNumber: billNumber.trim(),
        supplierName: supplierName.trim(),
        supplierPhone: supplierPhone.trim(),
        supplierGstin: supplierGstin.trim(),
        purchaseDate,
        items: validItems,
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        paymentStatus,
        paymentMode,
        sourceFormat,
        attachmentName: attachmentName || undefined,
        attachmentDataUrl: attachmentDataUrl || undefined,
        notes: notes.trim()
      });

      // Auto-create any new products in the Product Catalog so they appear in Catalog & Landing Page
      let createdCatalogCount = 0;
      const targetBrand =
        activeCompany === 'am-distributors'
          ? 'am-distributors'
          : activeCompany === 'nexalus-innovations'
          ? 'nexalus-innovations'
          : 'nexalus';
      for (let idx = 0; idx < validItems.length; idx++) {
        const it = validItems[idx];
        const cleanName = it.itemName.trim();
        const exists = products.some(
          p => p.id === it.productId || p.name.trim().toLowerCase() === cleanName.toLowerCase()
        );
        if (!exists) {
          const uploadedImg = itemImages[idx];
          await createProduct({
            brandId: targetBrand,
            companyId: activeCompany,
            name: cleanName,
            slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
            categoryId: 'wholesale-stock',
            categoryName: 'Wholesale Stock',
            description: `Added via Purchase Bill #${billNumber.trim()}`,
            specifications: {},
            images: uploadedImg ? [uploadedImg] : [],
            price: Number(it.unitCost) || 0,
            currency: 'INR',
            availability: 'in_stock',
            stockQuantity: Number(it.quantity) || 0,
            featured: true,
            published: true
          });
          createdCatalogCount++;
        }
      }

      success(
        'Purchase Recorded & Stock Updated',
        `Bill #${purchase.billNumber} saved (₹${purchase.totalAmount.toLocaleString('en-IN')}). ${updatedProductsCount} stock(s) updated${createdCatalogCount > 0 ? `, ${createdCatalogCount} new product(s) added to Catalog & Landing Page` : ''}.`
      );
      setIsModalOpen(false);
    } catch (err: any) {
      error('Save Failed', err.message || 'Could not record purchase.');
    } finally {
      setIsSaving(false);
    }
  };

  const filtered = purchases.filter(p => {
    if (formatFilter !== 'all' && p.sourceFormat !== formatFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.billNumber.toLowerCase().includes(q) ||
      p.supplierName.toLowerCase().includes(q) ||
      p.items.some(i => i.itemName.toLowerCase().includes(q))
    );
  });

  const totalSpend = purchases.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
  const pendingSpend = purchases
    .filter(p => p.paymentStatus !== 'paid')
    .reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
  const totalUnitsIn = purchases.reduce(
    (sum, p) => sum + p.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 mb-1.5">
            Vyapar-Style Department Purchase &amp; Stock-In
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {departmentTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Record supplier purchase bills manually, import Excel/CSV sheets, or attach PDF bills to automatically update department stock.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadTemplate}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Excel Template
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => resetForm('excel')}
            icon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
          >
            Upload Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => resetForm('pdf')}
            icon={<Upload className="w-3.5 h-3.5 text-rose-600" />}
          >
            Upload PDF Bill
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => resetForm('manual')}
            icon={<Plus className="w-4 h-4" />}
          >
            New Purchase Bill
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Purchases</div>
          <div className="text-2xl font-black text-slate-900 mt-1">₹{totalSpend.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{purchases.length} bills recorded</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Stock-In Units</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">+{totalUnitsIn}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Added to inventory</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Payable / Pending</div>
          <div className="text-2xl font-black text-amber-700 mt-1">₹{pendingSpend.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Unpaid supplier bills</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Department Scope</div>
          <div className="text-sm font-black text-blue-700 mt-2 uppercase">{activeCompany}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{departmentProducts.length} catalog SKUs</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search bill no., supplier, or item..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>
        <select
          value={formatFilter}
          onChange={e => setFormatFilter(e.target.value as any)}
          className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 text-slate-700"
        >
          <option value="all">All Entry Formats</option>
          <option value="manual">Manual Entry</option>
          <option value="excel">Excel / CSV Import</option>
          <option value="pdf">PDF Bill Upload</option>
        </select>
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <PackagePlus className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-800">No Purchase Bills Recorded Yet</div>
            <p className="text-xs text-slate-500">
              Click &ldquo;New Purchase Bill&rdquo;, &ldquo;Upload Excel&rdquo;, or &ldquo;Upload PDF Bill&rdquo; to record stock-in for this department.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Date &amp; Bill No.</th>
                  <th className="py-3.5 px-4">Supplier</th>
                  <th className="py-3.5 px-4">Items &amp; Qty</th>
                  <th className="py-3.5 px-4">Format</th>
                  <th className="py-3.5 px-4">Total (Incl. Tax)</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{p.billNumber}</div>
                      <div className="text-[10px] text-slate-500">{p.purchaseDate}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{p.supplierName}</div>
                      {p.supplierGstin && (
                        <div className="text-[10px] font-mono text-slate-500">GSTIN: {p.supplierGstin}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">
                        {p.items.length} item(s) • {p.items.reduce((s, i) => s + i.quantity, 0)} units
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-xs">
                        {p.items.map(i => `${i.itemName} (×${i.quantity})`).join(', ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.sourceFormat === 'excel'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : p.sourceFormat === 'pdf'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {p.sourceFormat}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">
                      ₹{p.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.paymentStatus === 'partial'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {p.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => setViewPurchase(p)}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                        title="View Purchase Bill / Attachment"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCandidate(p)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete Purchase"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Purchase Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`New Purchase Bill (${sourceFormat.toUpperCase()})`}
        maxWidth="2xl"
      >
        <form onSubmit={handleSavePurchase} className="space-y-4">
          {sourceFormat === 'excel' && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-emerald-900">Import Purchase Items from Excel / CSV</div>
                  <p className="text-[11px] text-emerald-700">
                    Columns: Item Name, SKU / Model, Quantity, Unit Cost, Tax %. Matching products auto-increment stock.
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={handleDownloadTemplate}>
                  Download Template
                </Button>
              </div>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelUpload}
                className="block w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-bold cursor-pointer"
              />
            </div>
          )}

          {sourceFormat === 'pdf' && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
              <div className="text-xs font-bold text-rose-900">Attach Supplier PDF Purchase Bill</div>
              <p className="text-[11px] text-rose-700">
                Attach the PDF invoice and enter the line items below to auto-update department stock.
              </p>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handlePdfUpload}
                className="block w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-rose-600 file:text-white file:font-bold cursor-pointer"
              />
              {attachmentName && (
                <div className="text-[11px] font-bold text-rose-800 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Attached: {attachmentName}</span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Supplier / Vendor Name *"
              placeholder="e.g. CP PLUS India Pvt Ltd"
              value={supplierName}
              onChange={e => setSupplierName(e.target.value)}
              required
            />
            <Input
              label="Purchase Bill No. *"
              placeholder="e.g. INV-2026-019"
              value={billNumber}
              onChange={e => setBillNumber(e.target.value)}
              required
            />
            <Input
              label="Purchase Date *"
              type="date"
              value={purchaseDate}
              onChange={e => setPurchaseDate(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Input
              label="Supplier Phone"
              value={supplierPhone}
              onChange={e => setSupplierPhone(e.target.value)}
              placeholder="Optional"
            />
            <Input
              label="Supplier GSTIN"
              value={supplierGstin}
              onChange={e => setSupplierGstin(e.target.value)}
              placeholder="Optional"
            />
            <Select
              label="Payment Status"
              value={paymentStatus}
              onChange={e => setPaymentStatus(e.target.value as any)}
              options={[
                { value: 'paid', label: 'Paid' },
                { value: 'pending', label: 'Pending / Credit' },
                { value: 'partial', label: 'Partial Paid' }
              ]}
            />
            <Select
              label="Payment Mode"
              value={paymentMode}
              onChange={e => setPaymentMode(e.target.value as any)}
              options={[
                { value: 'bank_transfer', label: 'Bank Transfer / NEFT' },
                { value: 'upi', label: 'UPI' },
                { value: 'cash', label: 'Cash' },
                { value: 'credit', label: 'Supplier Credit' }
              ]}
            />
          </div>

          {/* Line Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Purchased Items ({items.length})
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() =>
                  setItems(prev => [
                    ...prev,
                    { itemName: '', sku: '', quantity: 1, unitCost: 0, taxPercent: 18, totalCost: 0 }
                  ])
                }
              >
                Add Row
              </Button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {items.map((row, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Catalog Product / Item Name
                    </label>
                    <input
                      list={`dept-prods-${idx}`}
                      value={row.itemName}
                      onChange={e => {
                        const val = e.target.value;
                        const matched = departmentProducts.find(p => p.name.toLowerCase() === val.toLowerCase());
                        setItems(prev =>
                          prev.map((it, i) =>
                            i === idx
                              ? recalcRow({
                                  ...it,
                                  productId: matched?.id,
                                  itemName: val,
                                  sku: matched?.modelNumber || it.sku,
                                  unitCost: it.unitCost || (matched?.price ? Math.round(matched.price * 0.75) : 0)
                                })
                              : it
                          )
                        );
                      }}
                      placeholder="Select or type item..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <datalist id={`dept-prods-${idx}`}>
                      {departmentProducts.map(p => (
                        <option key={p.id} value={p.name} />
                      ))}
                    </datalist>
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Qty"
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={e =>
                        setItems(prev =>
                          prev.map((it, i) => (i === idx ? recalcRow({ ...it, quantity: Number(e.target.value) }) : it))
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Unit Cost (₹)"
                      type="number"
                      min={0}
                      value={row.unitCost}
                      onChange={e =>
                        setItems(prev =>
                          prev.map((it, i) => (i === idx ? recalcRow({ ...it, unitCost: Number(e.target.value) }) : it))
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="GST %"
                      type="number"
                      min={0}
                      value={row.taxPercent || 0}
                      onChange={e =>
                        setItems(prev =>
                          prev.map((it, i) => (i === idx ? recalcRow({ ...it, taxPercent: Number(e.target.value) }) : it))
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-between gap-1 pb-1">
                    <label className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[10px] font-bold text-slate-700">
                      {itemImages[idx] ? (
                        <img src={itemImages[idx]} alt="thumb" className="w-4 h-4 rounded object-cover" />
                      ) : (
                        <span>+ Img</span>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setItemImages(prev => ({ ...prev, [idx]: reader.result as string }));
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    <span className="text-xs font-black text-slate-900">₹{row.totalCost.toLocaleString('en-IN')}</span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setItems(prev => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <TextArea
            label="Purchase Notes (Optional)"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            placeholder="Transport details, batch/expiry info, or supplier remarks..."
          />

          <div className="p-3 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              Subtotal: <strong className="text-white">₹{totals.subtotal.toLocaleString('en-IN')}</strong> • GST:{' '}
              <strong className="text-white">₹{totals.taxAmount.toLocaleString('en-IN')}</strong>
            </div>
            <div className="text-sm font-black">
              Grand Total: ₹{totals.totalAmount.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving} icon={<Receipt className="w-4 h-4" />}>
              Save Purchase &amp; Update Stock
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Purchase Modal */}
      <Modal
        isOpen={Boolean(viewPurchase)}
        onClose={() => setViewPurchase(null)}
        title={viewPurchase ? `Purchase Bill #${viewPurchase.billNumber}` : 'Purchase Details'}
        maxWidth="lg"
      >
        {viewPurchase && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Supplier</div>
                <div className="font-bold text-slate-900">{viewPurchase.supplierName}</div>
              </div>
              <div>
                <div className="text-slate-400 font-bold uppercase text-[10px]">Purchase Date</div>
                <div className="font-bold text-slate-900">{viewPurchase.purchaseDate}</div>
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="p-2.5">Item</th>
                    <th className="p-2.5">Qty</th>
                    <th className="p-2.5">Rate</th>
                    <th className="p-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewPurchase.items.map((it, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-semibold text-slate-900">{it.itemName}</td>
                      <td className="p-2.5">{it.quantity}</td>
                      <td className="p-2.5">₹{it.unitCost}</td>
                      <td className="p-2.5 text-right font-bold">₹{it.totalCost.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {viewPurchase.attachmentDataUrl && (
              <div className="space-y-1.5">
                <div className="font-bold text-slate-700">Attached PDF Bill ({viewPurchase.attachmentName}):</div>
                <iframe
                  src={viewPurchase.attachmentDataUrl}
                  title="Purchase PDF"
                  className="w-full h-72 rounded-xl border border-slate-200"
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={Boolean(deleteCandidate)}
        onClose={() => setDeleteCandidate(null)}
        title="Delete Purchase Record"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Are you sure you want to delete Bill <strong>#{deleteCandidate?.billNumber}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteCandidate(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={async () => {
                if (!deleteCandidate) return;
                await deletePurchase(deleteCandidate.id);
                success('Purchase Deleted', `Bill #${deleteCandidate.billNumber} removed.`);
                setDeleteCandidate(null);
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
