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
  createCategory,
  getCachedCategories,
  deletePurchase,
  getCachedProducts,
  getCachedPurchases,
  getProducts,
  getServiceAreas,
  getCachedServiceAreas,
  updateServiceArea,
  subscribeToPurchases
} from '../../firebase/services';
import type { CompanyScopeId, Product, PurchaseItem, PurchaseRecord, ServiceArea } from '../../types';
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

type DynamicColRole = 'srno' | 'name' | 'hsn' | 'qty' | 'rate' | 'mrp' | 'gst' | 'cgst' | 'sgst' | 'taxamt' | 'disc' | 'batch' | 'mfgexp' | 'amount';

function detectHeaderColumnRole(text: string): DynamicColRole | null {
  const t = text.replace(/[:.]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (/^(sr\s*no|sl\s*no|s\s*no|#)$/.test(t)) return 'srno';
  if (/^(particulars|description|description of goods|item name|item description|item|product|goods|material|particulars\/item description)$/.test(t)) return 'name';
  if (/^(hsn|sac|hsn\/sac|hsn code|hsn \/ sac)$/.test(t)) return 'hsn';
  if (/^(qty|quantity|billed qty|actual qty|qnty)$/.test(t)) return 'qty';
  if (/^(rate|unit price|price|basic rate|rate \(incl of tax\)|unit cost)$/.test(t)) return 'rate';
  if (/^(mrp|m r p)$/.test(t)) return 'mrp';
  if (/^(cgst|cgst %|cgst%|central tax|c gst)$/.test(t)) return 'cgst';
  if (/^(sgst|sgst %|sgst%|state tax|utgst|s gst)$/.test(t)) return 'sgst';
  if (/^(gst|gst %|gst%|tax|tax %|igst|igst %|gst rate|tax rate|gst \(%\))$/.test(t)) return 'gst';
  if (/^(tax amt|tax amount|gst amt|gst amount|igst amt|cgst amt|sgst amt)$/.test(t)) return 'taxamt';
  if (/^(disc|disc %|disc%|discount)$/.test(t)) return 'disc';
  if (/^(batch|batch no|lot no)$/.test(t)) return 'batch';
  if (/^(mfg|exp|expiry|mfg\/exp|mfg\/exp dt|exp dt)$/.test(t)) return 'mfgexp';
  if (/^(amount|total|net amount|taxable value|value|amt)$/.test(t)) return 'amount';
  return null;
}

function parseDynamicColumnTable(
  pageRows: Array<Array<{ x: number; str: string }>>,
  docGstPercent: number
): PurchaseItem[] {
  const parseNum = (s?: string) => {
    if (!s) return 0;
    const m = s.match(/[\d,]+(?:\.\d+)?/);
    return m ? Number(m[0].replace(/,/g, '')) || 0 : 0;
  };

  let columns: Array<{ role: DynamicColRole; x: number }> = [];
  let inTable = false;
  const items: PurchaseItem[] = [];

  for (const row of pageRows) {
    const rowText = row.map(c => c.str).join(' ').trim();
    if (!rowText) continue;

    // Detect header row (handles single-cell headers or adjacent split header cells)
    const detected: Array<{ role: DynamicColRole; x: number }> = [];
    for (const cell of row) {
      const role = detectHeaderColumnRole(cell.str);
      if (role && !detected.some(d => d.role === role)) {
        detected.push({ role, x: cell.x });
      }
    }
    const hasNameCol = detected.some(d => d.role === 'name');
    const metricCols = detected.filter(d => ['hsn', 'qty', 'rate', 'mrp', 'gst', 'cgst', 'sgst', 'taxamt', 'amount'].includes(d.role)).length;
    if (hasNameCol && metricCols >= 2) {
      columns = detected.sort((a, b) => a.x - b.x);
      inTable = true;
      continue;
    }

    if (!inTable || columns.length === 0) continue;

    // Stop or skip summary/footer rows
    if (/^(total|sub\s*total|grand\s*total|output\s*(?:cgst|sgst|igst)|cgst|sgst|igst|round\s*off|taxable\s*value|amount\s*chargeable|previous\s*balance|current\s*balance|e\.?\s*&\s*o\.?e)/i.test(rowText)) {
      inTable = false;
      continue;
    }

    // Attach Batch / Mfg-Expiry metadata lines to the most recent item
    const lastItem = items[items.length - 1];
    if (lastItem) {
      const batchMatch = rowText.match(/\bBatch\s*:\s*([A-Z0-9\-\/]+)/i);
      const mfgExpMatch = rowText.match(/Mfg\s*Dt\.?\s*:\s*([A-Za-z0-9\-\/]+).*?Expiry\s*:\s*([A-Za-z0-9\-\/]+)/i);
      if (batchMatch || mfgExpMatch) {
        if (batchMatch && !lastItem.batchNo) lastItem.batchNo = batchMatch[1].trim();
        if (mfgExpMatch && !lastItem.mfgExpDate) {
          lastItem.mfgExpDate = `${mfgExpMatch[1].trim()} - ${mfgExpMatch[2].trim()}`;
        }
        continue;
      }
    }

    // Map each cell to its nearest header column by X-coordinate
    const rowBuckets: Partial<Record<DynamicColRole, string[]>> = {};
    for (const cell of row) {
      let bestCol = columns[0];
      let bestDist = Math.abs(cell.x - bestCol.x);
      for (let c = 1; c < columns.length; c++) {
        const dist = Math.abs(cell.x - columns[c].x);
        if (dist < bestDist) {
          bestDist = dist;
          bestCol = columns[c];
        }
      }
      if (!rowBuckets[bestCol.role]) rowBuckets[bestCol.role] = [];
      rowBuckets[bestCol.role]!.push(cell.str);
    }

    const colVal = (role: DynamicColRole) => (rowBuckets[role] || []).join(' ').trim();
    const nameText = colVal('name');
    const qtyVal = parseNum(colVal('qty'));
    const rateVal = parseNum(colVal('rate'));
    const amountVal = parseNum(colVal('amount'));
    const mrpVal = parseNum(colVal('mrp'));
    const gstCellText = colVal('gst');
    const gstPctMatch = gstCellText.match(/(\d+(?:\.\d+)?)\s*%/);
    const cgstCellText = colVal('cgst');
    const sgstCellText = colVal('sgst');
    const cgstMatch = cgstCellText.match(/(\d+(?:\.\d+)?)\s*%/);
    const sgstMatch = sgstCellText.match(/(\d+(?:\.\d+)?)\s*%/);
    const cgstVal = cgstMatch ? Number(cgstMatch[1]) || 0 : parseNum(cgstCellText);
    const sgstVal = sgstMatch ? Number(sgstMatch[1]) || 0 : parseNum(sgstCellText);
    const taxAmtVal = parseNum(colVal('taxamt'));
    const gstRawFromCol = gstPctMatch ? Number(gstPctMatch[1]) || 0 : parseNum(gstCellText);
    const gstRaw =
      gstRawFromCol > 0 && gstRawFromCol <= 40
        ? gstRawFromCol
        : cgstVal > 0 || sgstVal > 0
        ? (cgstMatch || sgstMatch || (cgstVal <= 20 && sgstVal <= 20) ? Number((cgstVal + sgstVal).toFixed(2)) : 0)
        : 0;
    const discVal = parseNum(colVal('disc'));
    const hsnVal = (colVal('hsn').match(/\d{4,8}/) || [])[0] || '';
    const batchVal = colVal('batch');
    const mfgExpVal = colVal('mfgexp');

    const isItemLine = (qtyVal > 0 || rateVal > 0 || amountVal > 0) && Boolean(nameText);
    if (isItemLine) {
      const qty = qtyVal || 1;
      const taxable = amountVal || qty * rateVal;
      const isAmountTaxInclusive = rateVal > 0 && amountVal > qty * rateVal * 1.005;
      const unitCost = isAmountTaxInclusive
        ? rateVal
        : (discVal > 0 && taxable > 0 ? Number((taxable / qty).toFixed(2)) : (rateVal || Number((taxable / qty).toFixed(2))));
      let gstPct = gstRaw || docGstPercent;
      if (!gstPct && taxAmtVal > 0 && taxable > 0) {
        gstPct = Number(((taxAmtVal / taxable) * 100).toFixed(1));
      }
      if (!gstPct && !cgstMatch && !sgstMatch && (cgstVal > 20 || sgstVal > 20) && taxable > 0) {
        gstPct = Number((((cgstVal + sgstVal) / taxable) * 100).toFixed(1));
      }
      if (!gstPct && isAmountTaxInclusive && rateVal > 0) {
        gstPct = Number((((amountVal / (qty * rateVal)) - 1) * 100).toFixed(1));
      }
      const totalCost = isAmountTaxInclusive
        ? amountVal
        : (gstPct > 0 && amountVal > 0 ? Number((taxable * (1 + gstPct / 100)).toFixed(2)) : taxable);
      items.push({
        itemName: nameText,
        ...(hsnVal ? { hsnCode: hsnVal } : {}),
        ...(mrpVal > 0 ? { mrp: mrpVal } : {}),
        ...(batchVal ? { batchNo: batchVal } : {}),
        ...(mfgExpVal ? { mfgExpDate: mfgExpVal } : {}),
        taxPercent: gstPct,
        quantity: qty,
        unitCost,
        totalCost
      });
    } else if (lastItem && nameText && !qtyVal && !rateVal && !amountVal && !/^\d+$/.test(nameText)) {
      // Multi-line wrapped item description continuation
      lastItem.itemName = `${lastItem.itemName} ${nameText}`.replace(/\s+/g, ' ').trim();
    }
  }

  return items;
}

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
  const isSavingRef = React.useRef(false);

  // Large Location Assignment Modal State
  const [isLocationAssignOpen, setIsLocationAssignOpen] = useState(false);
  const [selectedItemIndices, setSelectedItemIndices] = useState<number[]>([]);
  const [isAssignFormVisible, setIsAssignFormVisible] = useState(false);
  const [storageAreas, setStorageAreas] = useState<ServiceArea[]>(() =>
    getCachedServiceAreas().filter(s => s.brandId === 'am-distributors')
  );
  const [locCity, setLocCity] = useState('');
  const [locArea, setLocArea] = useState('');
  const [locGodown, setLocGodown] = useState('');
  const [locFridge, setLocFridge] = useState('');
  const [newGodownInline, setNewGodownInline] = useState('');
  const [newFridgeInline, setNewFridgeInline] = useState('');
  const [inlineDefaultAreaId, setInlineDefaultAreaId] = useState('');
  const [isDefaultPickerOpen, setIsDefaultPickerOpen] = useState(false);

  useEffect(() => {
    getServiceAreas()
      .then(list => {
        const amList = list.filter(s => s.brandId === 'am-distributors');
        if (amList.length > 0) setStorageAreas(amList);
      })
      .catch(() => {});
  }, []);

  // View / Delete Modal State
  const [viewPurchase, setViewPurchase] = useState<PurchaseRecord | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<PurchaseRecord | null>(null);

  useEffect(() => {
    const unsub = subscribeToPurchases(setPurchases, activeCompany);
    getProducts(undefined, false).then(setProducts).catch(() => {});
    const onUpdate = (e: any) => {
      if (!e.detail?.key || e.detail.key.includes('products')) {
        getProducts(undefined, false).then(setProducts).catch(() => {});
      }
    };
    window.addEventListener('nexalus_data_update', onUpdate);
    return () => {
      unsub();
      window.removeEventListener('nexalus_data_update', onUpdate);
    };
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
      ? departmentProducts.slice(0, 3).map((p, idx) => {
          const rate = p.price ? Math.round(p.price * 0.75) : 500;
          const qty = 10;
          return {
            'Sr.No.': idx + 1,
            'Particulars/item description': p.name,
            'HSN/SAC': p.hsnCode || '21050000',
            'GST %': p.gstPercent ?? 5,
            MRP: p.mrp ?? p.price ?? rate,
            'Batch No': p.batchNo || '',
            'Mfg/Exp.dt': p.mfgExpDate || '',
            Qty: qty,
            Rate: rate,
            Amount: qty * rate,
            Category: p.categoryName || 'Wholesale Stock'
          };
        })
      : [
          {
            'Sr.No.': 1,
            'Particulars/item description': 'Sample Product 1',
            'HSN/SAC': '21050000',
            'GST %': 5,
            MRP: 40,
            'Batch No': 'B-101',
            'Mfg/Exp.dt': '12/26 - 06/27',
            Qty: 10,
            Rate: 154.23,
            Amount: 1542.3,
            Category: 'Wholesale Stock'
          },
          {
            'Sr.No.': 2,
            'Particulars/item description': 'Sample Product 2',
            'HSN/SAC': '21050000',
            'GST %': 5,
            MRP: 30,
            'Batch No': 'B-102',
            'Mfg/Exp.dt': '12/26 - 06/27',
            Qty: 5,
            Rate: 231.34,
            Amount: 1156.7,
            Category: 'Wholesale Stock'
          }
        ]);
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Purchase_Items');
    XLSX.writeFile(wb, `Purchase_Product_Template_${activeCompany}.xlsx`);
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

      const toNum = (v: any) => Number(String(v ?? '').replace(/,/g, '').trim()) || 0;

      const parsed: PurchaseItem[] = rows
        .map(r => {
          const itemName = String(
            r['Particulars/item description'] ||
              r['Particulars'] ||
              r['Item Description'] ||
              r['Item Name'] ||
              r['itemName'] ||
              r['Product'] ||
              r['Name'] ||
              ''
          ).trim();
          const sku = String(r['SKU / Model'] || r['SKU'] || r['Model'] || r['sku'] || '').trim();
          const hsnCode = String(r['HSN/SAC'] || r['HSN'] || r['SAC'] || r['hsnCode'] || '').trim();
          const mrpVal = toNum(r['MRP'] || r['mrp']);
          const batchNo = String(r['Batch No'] || r['Batch'] || r['batchNo'] || '').trim();
          const mfgExpDate = String(r['Mfg/Exp.dt'] || r['Mfg/Exp'] || r['Exp Date'] || r['mfgExpDate'] || '').trim();
          const quantity = toNum(r['Qty'] || r['Quantity'] || r['quantity']);
          const unitCost = toNum(r['Rate'] || r['Unit Cost'] || r['Price'] || r['unitCost']);
          const taxPercent = toNum(r['GST %'] || r['Tax %'] || r['taxPercent']);
          const amount = toNum(r['Amount'] || r['Total'] || r['totalCost']);
          const catName = String(r['Category'] || r['category'] || '').trim();

          const matched =
            departmentProducts.find(p => sku && (p.modelNumber || '').toLowerCase() === sku.toLowerCase()) ||
            departmentProducts.find(p => itemName && p.name.toLowerCase() === itemName.toLowerCase());

          const rowItem = recalcRow({
            productId: matched?.id,
            itemName: matched?.name || itemName,
            sku: matched?.modelNumber || sku,
            ...(hsnCode ? { hsnCode } : {}),
            ...(mrpVal > 0 ? { mrp: mrpVal } : {}),
            ...(batchNo ? { batchNo } : {}),
            ...(mfgExpDate ? { mfgExpDate } : {}),
            quantity,
            unitCost,
            taxPercent,
            totalCost: amount > 0 ? amount : 0,
            ...(catName ? { categoryName: catName } : {})
          });
          if (amount > 0) rowItem.totalCost = amount;
          return rowItem;
        })
        .filter(item => item.itemName && item.quantity > 0);

      if (parsed.length === 0) {
        error('No Valid Items', 'Ensure columns are named: Item Name, SKU / Model, Quantity, Unit Cost, Tax %.');
        return;
      }

      setItems(parsed);
      setAttachmentName(file.name);
      success('Excel Imported', `Loaded ${parsed.length} line item(s) from ${file.name}. Review details & click Save to assign locations.`);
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
      const allPageRows: Array<Array<{ x: number; str: string }>> = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const rawItems = (content.items as any[])
          .filter(it => it.str && it.str.trim())
          .map(it => ({
            x: Number(it.transform?.[4] || 0),
            y: Number(it.transform?.[5] || 0),
            str: it.str.trim()
          }))
          .sort((a, b) => b.y - a.y);

        // Cluster items within 5px Y-tolerance into the same visual row (avoids bucket-boundary splits)
        const rowGroups: Array<{ y: number; cells: Array<{ x: number; str: string }> }> = [];
        for (const item of rawItems) {
          const existing = rowGroups.find(g => Math.abs(g.y - item.y) <= 5);
          if (existing) {
            existing.cells.push({ x: item.x, str: item.str });
          } else {
            rowGroups.push({ y: item.y, cells: [{ x: item.x, str: item.str }] });
          }
        }
        rowGroups.sort((a, b) => b.y - a.y);
        for (const group of rowGroups) {
          group.cells.sort((a, b) => a.x - b.x);
          allPageRows.push(group.cells);
          extractedLines.push(group.cells.map(c => c.str).join(' '));
        }
      }

      // Auto-extract Invoice No, Supplier Name & GSTIN from header lines
      const fullText = extractedLines.join('\n');
      const invLineMatch = fullText.match(/Invoice\s*No\.?[^\n]*\n\s*([A-Z0-9][A-Z0-9\/\-]{2,25})/i);
      const invInlineMatch = fullText.match(/Invoice\s*No\.?\s*[:\-]*\s*([A-Z0-9][A-Z0-9\/\-]{2,25})/i);
      const rawInv = (invInlineMatch?.[1] || invLineMatch?.[1] || '').trim();
      if (rawInv && !/^(dated|date|ref|reference)$/i.test(rawInv)) {
        setBillNumber(rawInv);
      }
      const gstMatch = fullText.match(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}\b/);
      if (gstMatch && !supplierGstin.trim()) {
        setSupplierGstin(gstMatch[0]);
      }
      if (!supplierName.trim()) {
        const labeledSupplier = fullText.match(/(?:supplier|vendor|from|billed\s*by|m\/s)\s*[:\-]?\s*([A-Za-z0-9\s&.,'()-]{3,60})/i);
        if (labeledSupplier?.[1] && !/jurisdiction|invoice|dated/i.test(labeledSupplier[1])) {
          setSupplierName(labeledSupplier[1].trim());
        } else {
          const headerLine = extractedLines
            .slice(0, 12)
            .map(l => l.replace(/\s*[-–—]\s*(tax\s*invoice|invoice|bill|challan).*$/i, '').trim())
            .find(
              l =>
                l.length >= 3 &&
                !/^(tax\s*invoice|invoice|bill|date|dated|gstin|sr\.?\s*no|\(original|subject\s*to\b|e-way|ack\s*no|irn\b)/i.test(l) &&
                !/jurisdiction/i.test(l) &&
                !/^\d+[.)]/.test(l)
            );
          if (headerLine) {
            setSupplierName(headerLine);
          }
        }
      }

      // Detect document-level CGST/SGST/IGST % for Tally/Vyapar invoices without per-row GST %
      const cgstMatch =
        fullText.match(/(?:output\s*)?cgst\s*(?:@|:|-|\s)*(\d+(?:\.\d+)?)\s*%/i) ||
        fullText.match(/(\d+(?:\.\d+)?)\s*%\s*(?:output\s*)?cgst\b/i);
      const sgstMatch =
        fullText.match(/(?:output\s*)?(?:sgst|utgst)\s*(?:@|:|-|\s)*(\d+(?:\.\d+)?)\s*%/i) ||
        fullText.match(/(\d+(?:\.\d+)?)\s*%\s*(?:output\s*)?(?:sgst|utgst)\b/i);
      const igstMatch =
        fullText.match(/(?:output\s*)?igst\s*(?:@|:|-|\s)*(\d+(?:\.\d+)?)\s*%/i) ||
        fullText.match(/(\d+(?:\.\d+)?)\s*%\s*(?:output\s*)?igst\b/i);
      const gstAtMatch =
        fullText.match(/\bgst\s*(?:@|:|-|\s)*(\d+(?:\.\d+)?)\s*%/i) ||
        fullText.match(/(\d+(?:\.\d+)?)\s*%\s*gst\b/i);
      const hsnSplitTaxMatch = fullText.match(/\b\d{4,8}\s+(?:₹|rs\.?)?\s*[\d,]+\.\d{2}\s+(\d+(?:\.\d+)?)\s*%\s+(?:₹|rs\.?)?\s*[\d,]+\.\d{2}\s+(\d+(?:\.\d+)?)\s*%/i);
      const docTaxableMatch = fullText.match(/taxable\s*(?:value|amt|amount)?\s*[:\-]?\s*(?:₹|rs\.?)?\s*([\d,]+\.\d{2})/i);
      const docTotalTaxMatch = fullText.match(/(?:total\s*)?(?:tax|gst)\s*(?:amt|amount)\s*[:\-]?\s*(?:₹|rs\.?)?\s*([\d,]+\.\d{2})/i);
      const inferredDocGst =
        docTaxableMatch && docTotalTaxMatch
          ? (() => {
              const tVal = Number(docTaxableMatch[1].replace(/,/g, '')) || 0;
              const taxVal = Number(docTotalTaxMatch[1].replace(/,/g, '')) || 0;
              return tVal > 0 && taxVal > 0 ? Number(((taxVal / tVal) * 100).toFixed(1)) : 0;
            })()
          : 0;
      const docGstPercent = igstMatch
        ? Number(igstMatch[1]) || 0
        : cgstMatch || sgstMatch
        ? (cgstMatch ? Number(cgstMatch[1]) || 0 : 0) + (sgstMatch ? Number(sgstMatch[1]) || 0 : 0)
        : hsnSplitTaxMatch
        ? (Number(hsnSplitTaxMatch[1]) || 0) + (Number(hsnSplitTaxMatch[2]) || 0)
        : gstAtMatch
        ? Number(gstAtMatch[1]) || 0
        : inferredDocGst;

      // Join wrapped Tally continuation lines (e.g. "1 Packaging Drinking" + "Water - 1ltr 22011010 600 BOX 77.00 BOX 4.76 % 44,000.88")
      const mergedLines: string[] = [];
      for (let i = 0; i < extractedLines.length; i++) {
        const cur = extractedLines[i].trim();
        const next = (extractedLines[i + 1] || '').trim();
        if (/^\d+\s+[A-Za-z]/.test(cur) && !/\d[\d,]*\.\d{2}$/.test(cur) && /\b\d{4,8}\s+\d+(?:\.\d+)?/.test(next)) {
          mergedLines.push(`${cur} ${next}`);
          i++;
        } else {
          mergedLines.push(cur);
        }
      }

      const parseNum = (s?: string) => (s ? Number(s.replace(/,/g, '')) || 0 : 0);
      const parsedItems: PurchaseItem[] = [];
      const attachBatchAndDates = (startIdx: number, target: PurchaseItem) => {
        for (let k = startIdx + 1; k < Math.min(startIdx + 4, mergedLines.length); k++) {
          const sub = mergedLines[k];
          if (/^\d+\s+[A-Za-z]/.test(sub) || /^(total|output\s*(cgst|sgst|igst)|cgst|sgst|igst|round\s*off)/i.test(sub)) {
            break;
          }
          const batchMatch = sub.match(/\bBatch\s*:\s*([A-Z0-9\-\/]+)/i);
          if (batchMatch && !target.batchNo) {
            target.batchNo = batchMatch[1].trim();
          }
          const mfgExpMatch = sub.match(/Mfg\s*Dt\.?\s*:\s*([A-Za-z0-9\-\/]+).*?Expiry\s*:\s*([A-Za-z0-9\-\/]+)/i);
          if (mfgExpMatch && !target.mfgExpDate) {
            target.mfgExpDate = `${mfgExpMatch[1].trim()} - ${mfgExpMatch[2].trim()}`;
          }
        }
      };

      for (let idx = 0; idx < mergedLines.length; idx++) {
        const line = mergedLines[idx];
        if (/^(sr\.?\s*no|sl\.?\s*no|total|output\s*(cgst|sgst|igst)|cgst|sgst|igst|round\s*off|taxable|amount\s*chargeable|previous\s*balance|current\s*balance|batch\s*:|mfg\s*dt)/i.test(line)) {
          continue;
        }
        // 1. Tally Invoice row (with inline GST %): SrNo Particulars HSN(4-8 digits) GST% [MRP] Qty [Unit] Rate Amount
        const tallyMatch = line.match(
          /^(\d+)\s+(.+?)\s+(\d{4,8})\s+(\d+(?:\.\d+)?)\s*%\s+(?:([\d,]+\.\d{2})\s+)?(\d+(?:\.\d+)?)\s*(?:Box|BAG|Nos|Pcs|Tub|Carton|Ltr|Kg|Unit|Units|Pack|Jar)?\s+([\d,]+(?:\.\d+)?)\s+([\d,]+(?:\.\d+)?)$/i
        );
        if (tallyMatch) {
          const itemName = tallyMatch[2].trim();
          const hsnCode = tallyMatch[3].trim();
          const gstPct = parseNum(tallyMatch[4]);
          const mrpVal = parseNum(tallyMatch[5]);
          const qty = parseNum(tallyMatch[6]) || 1;
          const rate = parseNum(tallyMatch[7]);
          const amount = parseNum(tallyMatch[8]) || qty * rate;
          if (itemName && qty > 0) {
            const entry: PurchaseItem = {
              itemName,
              hsnCode,
              taxPercent: gstPct,
              ...(mrpVal > 0 ? { mrp: mrpVal } : {}),
              quantity: qty,
              unitCost: rate,
              totalCost: amount
            };
            attachBatchAndDates(idx, entry);
            parsedItems.push(entry);
            continue;
          }
        }

        // 2. Tally Invoice row (with Unit & optional Disc %, bottom CGST/SGST): SrNo Particulars HSN Qty [Unit] Rate [Unit] [Disc%] Amount
        const tallyDiscMatch = line.match(
          /^(\d+)\s+(.+?)\s+(\d{4,8})\s+(\d+(?:\.\d+)?)\s*(?:Box|BAG|Nos|Pcs|Tub|Carton|Ltr|Kg|Unit|Units|Pack|Jar)?\s+([\d,]+\.\d{2})\s*(?:Box|BAG|Nos|Pcs|Tub|Carton|Ltr|Kg|Unit|Units|Pack|Jar)?\s+(?:(\d+(?:\.\d+)?)\s*%\s+)?([\d,]+\.\d{2})$/i
        );
        if (tallyDiscMatch) {
          const itemName = tallyDiscMatch[2].trim();
          const hsnCode = tallyDiscMatch[3].trim();
          const qty = parseNum(tallyDiscMatch[4]) || 1;
          const rate = parseNum(tallyDiscMatch[5]);
          const discPct = parseNum(tallyDiscMatch[6]);
          const taxableAmount = parseNum(tallyDiscMatch[7]) || qty * rate;
          const effectiveUnitCost = discPct > 0 ? Number((taxableAmount / qty).toFixed(2)) : rate;
          const gstPct = docGstPercent;
          const totalWithTax = gstPct > 0 ? Number((taxableAmount * (1 + gstPct / 100)).toFixed(2)) : taxableAmount;
          if (itemName && qty > 0) {
            const entry: PurchaseItem = {
              itemName,
              hsnCode,
              taxPercent: gstPct,
              quantity: qty,
              unitCost: effectiveUnitCost,
              totalCost: totalWithTax
            };
            attachBatchAndDates(idx, entry);
            parsedItems.push(entry);
            continue;
          }
        }
      }

      // 2. Dynamic Column-Header Parser fallback (handles any digital PDF column order & multi-line wraps)
      let finalItems = parsedItems;
      if (finalItems.length === 0) {
        finalItems = parseDynamicColumnTable(allPageRows, docGstPercent);
      }

      // 3. Generic single-line PDF row fallback
      if (finalItems.length === 0) {
        for (const line of mergedLines) {
          if (/^(sr\.?\s*no|sl\.?\s*no|total|output\s*(cgst|sgst|igst)|cgst|sgst|igst|round\s*off|taxable|amount\s*chargeable|previous\s*balance|current\s*balance|batch\s*:|mfg\s*dt)/i.test(line)) {
            continue;
          }
          const match = line.match(/^(?:\d+[.)]?\s*)?([A-Za-z][A-Za-z0-9\s\-\/()&.]{2,55}?)\s+(\d+(?:\.\d+)?)\s+(?:pcs|box|nos|bag|tub|carton|ltr|kg)?\s*([\d,]+(?:\.\d+)?)(?:\s+([\d,]+(?:\.\d+)?))?$/i);
          if (match) {
            const itemName = match[1].trim();
            const qty = parseNum(match[2]) || 1;
            const rate = parseNum(match[3]);
            const amount = parseNum(match[4]) || qty * rate;
            if (itemName && qty > 0 && rate > 0 && !/total|gst|tax|amount|date|invoice|bill|balance|cgst|sgst/i.test(itemName)) {
              finalItems.push({
                itemName,
                quantity: qty,
                unitCost: rate,
                taxPercent: 0,
                totalCost: amount
              });
            }
          }
        }
      }

      if (finalItems.length > 0) {
        setItems(finalItems);
        success('PDF Parsed & Attached', `Extracted ${finalItems.length} item(s) from ${file.name}. Review details & click Save to assign locations.`);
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

  const executeSavePurchase = async (itemsToSave: PurchaseItem[]) => {
    if (isSavingRef.current || isSaving) return;
    const validItems = itemsToSave.filter(it => it.itemName.trim() && it.quantity > 0);
    if (validItems.length === 0) return;

    isSavingRef.current = true;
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

      // Auto-create any missing categories + new products in Catalog
      const existingCats = getCachedCategories(activeCompany);
      const createdCatMap = new Map<string, string>();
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
        const defaultCat = activeCompany === 'am-distributors' ? 'Wholesale Stock' : 'Commercial Hardware';
        const catName = (it.categoryName || defaultCat).trim();
        const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        let catId = createdCatMap.get(catName.toLowerCase());
        if (!catId) {
          const foundCat = existingCats.find(c => c.name.trim().toLowerCase() === catName.toLowerCase());
          if (foundCat) {
            catId = foundCat.id;
          } else {
            const newCat = await createCategory(
              {
                brandId: targetBrand,
                companyId: activeCompany,
                name: catName,
                slug: catSlug,
                description: '',
                sourceNote: `Auto-added from Purchase Bill #${billNumber.trim()}`
              },
              activeCompany
            );
            catId = newCat.id;
            createdCatMap.set(catName.toLowerCase(), catId);
          }
        }
        const exists = departmentProducts.some(
          p => p.id === it.productId || p.name.trim().toLowerCase() === cleanName.toLowerCase()
        );
        if (!exists) {
          const uploadedImg = itemImages[idx];
          await createProduct({
            brandId: targetBrand,
            companyId: activeCompany,
            name: cleanName,
            slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
            categoryId: catId || 'wholesale-stock',
            categoryName: catName,
            description: '',
            sourceNote: `Added via Purchase Bill #${billNumber.trim()}`,
            specifications: {},
            images: uploadedImg ? [uploadedImg] : [],
            price: Number(it.unitCost) || 0,
            ...(it.mrp ? { mrp: Number(it.mrp) } : {}),
            ...(it.hsnCode ? { hsnCode: it.hsnCode } : {}),
            ...(it.taxPercent !== undefined ? { gstPercent: Number(it.taxPercent) } : {}),
            ...(it.batchNo ? { batchNo: it.batchNo } : {}),
            ...(it.mfgExpDate ? { mfgExpDate: it.mfgExpDate } : {}),
            currency: 'INR',
            availability: 'in_stock',
            stockQuantity: Number(it.quantity) || 0,
            featured: true,
            published: true,
            ...(it.storageLocation ? { storageLocation: it.storageLocation } : {})
          });
          createdCatalogCount++;
        }
      }

      success(
        'Purchase Recorded & Stock Updated',
        `Bill #${purchase.billNumber} saved (₹${purchase.totalAmount.toLocaleString('en-IN')}). ${updatedProductsCount} stock(s) updated${createdCatalogCount > 0 ? `, ${createdCatalogCount} new product(s) added to Catalog & Landing Page` : ''}.`
      );
      setIsLocationAssignOpen(false);
      setIsModalOpen(false);
    } catch (err: any) {
      error('Save Failed', err.message || 'Could not record purchase.');
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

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

    const hasUnassigned = activeCompany === 'am-distributors' && validItems.some(it => !it.storageLocation);
    if (hasUnassigned) {
      setSelectedItemIndices([]);
      setIsAssignFormVisible(false);
      setIsLocationAssignOpen(true);
      return;
    }

    await executeSavePurchase(validItems);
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
                  <tr
                    key={p.id}
                    onClick={() => setViewPurchase(p)}
                    className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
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
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1" onClick={e => e.stopPropagation()}>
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

            <div className="space-y-2.5 max-h-64 overflow-y-auto overflow-x-hidden pr-1">
              {items.map((row, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-6">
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
                      step="any"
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
                      step="any"
                      min={0}
                      value={row.taxPercent || 0}
                      onChange={e =>
                        setItems(prev =>
                          prev.map((it, i) => (i === idx ? recalcRow({ ...it, taxPercent: Number(e.target.value) }) : it))
                        )
                      }
                    />
                  </div>
                  <div className="sm:col-span-12 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/70">
                    <Input
                      label="HSN/SAC"
                      placeholder="21050000"
                      value={row.hsnCode || ''}
                      onChange={e =>
                        setItems(prev => prev.map((it, i) => (i === idx ? { ...it, hsnCode: e.target.value } : it)))
                      }
                    />
                    <Input
                      label="MRP (₹)"
                      type="number"
                      step="any"
                      placeholder="MRP"
                      value={row.mrp ?? ''}
                      onChange={e =>
                        setItems(prev =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, mrp: e.target.value ? Number(e.target.value) : undefined } : it
                          )
                        )
                      }
                    />
                    <Input
                      label="Batch No"
                      placeholder="Batch No"
                      value={row.batchNo || ''}
                      onChange={e =>
                        setItems(prev =>
                          prev.map((it, i) => (i === idx ? { ...it, batchNo: e.target.value.toUpperCase() } : it))
                        )
                      }
                    />
                    <Input
                      label="Mfg/Exp.dt"
                      placeholder="e.g. 12/26 - 06/27"
                      value={row.mfgExpDate || ''}
                      onChange={e =>
                        setItems(prev => prev.map((it, i) => (i === idx ? { ...it, mfgExpDate: e.target.value } : it)))
                      }
                    />
                  </div>
                  <div className="sm:col-span-12 flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700">
                      {itemImages[idx] ? (
                        <img src={itemImages[idx]} alt="thumb" className="w-4 h-4 rounded object-cover" />
                      ) : (
                        <span>+ Add Item Image</span>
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
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-500">Line Total:</span>
                      <span className="text-xs font-black text-slate-900 whitespace-nowrap">
                        ₹{row.totalCost.toLocaleString('en-IN')}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems(prev => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          title="Remove Row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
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
                    <th className="p-2.5">Storage Location (City → Area → Godown → Fridge)</th>
                    <th className="p-2.5">Qty</th>
                    <th className="p-2.5">Rate</th>
                    <th className="p-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewPurchase.items.map((it, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-semibold text-slate-900">{it.itemName}</td>
                      <td className="p-2.5 text-[11px] text-slate-600">
                        {it.storageLocation ? (
                          <span className="inline-flex flex-wrap items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200 text-teal-800 font-semibold">
                            {it.storageLocation.city} → {it.storageLocation.area} → {it.storageLocation.godown} → {it.storageLocation.fridge}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Default / Unassigned</span>
                        )}
                      </td>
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

      {/* LARGE BILL PRODUCT LOCATION ASSIGNMENT MODAL */}
      <Modal
        isOpen={isLocationAssignOpen}
        onClose={() => setIsLocationAssignOpen(false)}
        title="Assign Fetched Bill Products to Storage Location"
        subtitle="Select products to assign to a City → Area → Godown → Fridge, or assign remaining products to the Default Branch."
        maxWidth="4xl"
      >
        {(() => {
          const unassigned = items
            .map((it, idx) => ({ it, idx }))
            .filter(({ it }) => !it.storageLocation);
          const uniqueCities = Array.from(new Set(storageAreas.map(s => s.city).filter(Boolean)));
          const areasInCity = storageAreas.filter(s => s.city === locCity);
          const areaOptions = Array.from(
            new Set(
              areasInCity.flatMap(a =>
                a.locality
                  .split(',')
                  .map(s => s.trim())
                  .filter(Boolean)
              )
            )
          );
          const selectedAreaObj = areasInCity.find(
            a =>
              a.locality === locArea ||
              a.locality
                .split(',')
                .map(s => s.trim())
                .includes(locArea)
          );
          const selectedGodownObj = (selectedAreaObj?.godowns || []).find(g => g.name === locGodown);
          const defaultArea = storageAreas.find(a => a.isDefaultBranch);
          const assignAndSaveWithArea = async (areaObj: ServiceArea) => {
            const defaultCity = areaObj.city;
            const defaultLocName = areaObj.locality?.split(',')[0]?.trim() || areaObj.city;
            const defaultGodown = areaObj.godowns?.[0]?.name || 'General Storage';
            const defaultFridge = areaObj.godowns?.[0]?.fridges?.[0]?.name || 'Main Unit';
            const nextItems = items.map(it =>
              it.storageLocation
                ? it
                : {
                    ...it,
                    storageLocation: {
                      city: defaultCity,
                      area: defaultLocName,
                      godown: defaultGodown,
                      fridge: defaultFridge
                    }
                  }
            );
            setItems(nextItems);
            setSelectedItemIndices([]);
            setIsAssignFormVisible(false);
            setIsDefaultPickerOpen(false);
            await executeSavePurchase(nextItems);
          };

          return (
            <div className="space-y-4">
              {(!defaultArea || isDefaultPickerOpen) && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-amber-900 font-semibold">
                      {!defaultArea
                        ? 'No Default Branch is set yet. Pick a branch below to set it as Default & save:'
                        : 'Select Default Branch:'}
                    </div>
                  </div>
                  {storageAreas.length > 0 ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <select
                        value={inlineDefaultAreaId || storageAreas[0]?.id || ''}
                        onChange={e => setInlineDefaultAreaId(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        {storageAreas.map(area => (
                          <option key={area.id} value={area.id}>
                            {area.city} — {area.locality}
                            {area.godowns?.[0]?.name ? ` (${area.godowns[0].name})` : ''}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        disabled={isSaving}
                        onClick={async () => {
                          const targetId = inlineDefaultAreaId || storageAreas[0]?.id;
                          const picked = storageAreas.find(a => a.id === targetId);
                          if (!picked) return;
                          await updateServiceArea(picked.id, { isDefaultBranch: true });
                          setStorageAreas(prev => prev.map(s => ({ ...s, isDefaultBranch: s.id === picked.id })));
                          success('Default Branch Set', `${picked.city} (${picked.locality}) set as Default Branch.`);
                          await assignAndSaveWithArea({ ...picked, isDefaultBranch: true });
                        }}
                      >
                        {isSaving ? 'Saving...' : 'Set Default Branch & Save'}
                      </Button>
                    </div>
                  ) : (
                    <div className="text-xs text-amber-800">
                      No Service Areas found for A.M. Distributors. Please add one in Service Areas &amp; Coverage.
                    </div>
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-xs font-bold text-slate-700">
                  Remaining Unassigned Products: <strong className="text-slate-900">{unassigned.length}</strong> / {items.length}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={selectedItemIndices.length === 0}
                    onClick={() => setIsAssignFormVisible(true)}
                  >
                    Assign Selected ({selectedItemIndices.length}) to Location
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isSaving}
                    onClick={async () => {
                      if (!defaultArea) {
                        setIsDefaultPickerOpen(true);
                        if (!inlineDefaultAreaId && storageAreas[0]?.id) {
                          setInlineDefaultAreaId(storageAreas[0].id);
                        }
                        error('Select Default Branch', 'Please pick a Default Branch in the amber box above to save.');
                        return;
                      }
                      await assignAndSaveWithArea(defaultArea);
                    }}
                  >
                    {isSaving ? 'Saving...' : 'Assign Remaining to Default Branch & Save'}
                  </Button>
                </div>
              </div>

              {isAssignFormVisible && selectedItemIndices.length > 0 && (
                <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-3">
                  <div className="text-xs font-black text-teal-900 uppercase tracking-wider">
                    Select Destination (City → Area → Godown → Fridge) for {selectedItemIndices.length} Selected Product(s)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <Select
                      label="City *"
                      value={locCity}
                      onChange={e => {
                        setLocCity(e.target.value);
                        setLocArea('');
                        setLocGodown('');
                        setLocFridge('');
                      }}
                      options={[
                        { value: '', label: 'Select City' },
                        ...uniqueCities.map(c => ({ value: c, label: c }))
                      ]}
                    />
                    <Select
                      label="Area *"
                      value={locArea}
                      onChange={e => {
                        setLocArea(e.target.value);
                        setLocGodown('');
                        setLocFridge('');
                      }}
                      options={[
                        { value: '', label: 'Select Area' },
                        ...areaOptions.map(areaName => ({ value: areaName, label: areaName }))
                      ]}
                    />
                    <div>
                      <Select
                        label="Godown *"
                        value={locGodown}
                        onChange={e => {
                          setLocGodown(e.target.value);
                          setLocFridge('');
                        }}
                        options={[
                          { value: '', label: 'Select Godown' },
                          ...(selectedAreaObj?.godowns || []).map(g => ({ value: g.name, label: g.name }))
                        ]}
                      />
                      {selectedAreaObj && (
                        <div className="flex gap-1 mt-1.5">
                          <input
                            type="text"
                            placeholder="+ New Godown"
                            value={newGodownInline}
                            onChange={e => setNewGodownInline(e.target.value)}
                            className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-teal-200 bg-white text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const name = newGodownInline.trim();
                              if (!name || !selectedAreaObj) return;
                              const nextGodowns = [...(selectedAreaObj.godowns || []), { id: 'gd_' + Date.now(), name, fridges: [] }];
                              await updateServiceArea(selectedAreaObj.id, { godowns: nextGodowns });
                              setStorageAreas(prev => prev.map(a => a.id === selectedAreaObj.id ? { ...a, godowns: nextGodowns } : a));
                              setLocGodown(name);
                              setLocFridge('');
                              setNewGodownInline('');
                              success('Godown Added', `${name} added to ${selectedAreaObj.city}.`);
                            }}
                            className="px-2 py-1 rounded-lg bg-teal-600 text-white text-[10px] font-bold hover:bg-teal-700 cursor-pointer shrink-0"
                          >
                            Add
                          </button>
                        </div>
                      )}
                    </div>
                    <div>
                      <Select
                        label="Fridge *"
                        value={locFridge}
                        onChange={e => setLocFridge(e.target.value)}
                        options={[
                          { value: '', label: 'Select Fridge' },
                          ...(selectedGodownObj?.fridges || []).map(f => ({ value: f.name, label: `${f.name} (${f.temperature || '-18°C'})` }))
                        ]}
                      />
                      {selectedAreaObj && selectedGodownObj && (
                        <div className="flex gap-1 mt-1.5">
                          <input
                            type="text"
                            placeholder="+ New Fridge"
                            value={newFridgeInline}
                            onChange={e => setNewFridgeInline(e.target.value)}
                            className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-teal-200 bg-white text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const name = newFridgeInline.trim();
                              if (!name || !selectedAreaObj || !selectedGodownObj) return;
                              const nextGodowns = (selectedAreaObj.godowns || []).map(g =>
                                g.id === selectedGodownObj.id
                                  ? { ...g, fridges: [...g.fridges, { id: 'fr_' + Date.now(), name, temperature: '-18°C' }] }
                                  : g
                              );
                              await updateServiceArea(selectedAreaObj.id, { godowns: nextGodowns });
                              setStorageAreas(prev => prev.map(a => a.id === selectedAreaObj.id ? { ...a, godowns: nextGodowns } : a));
                              setLocFridge(name);
                              setNewFridgeInline('');
                              success('Fridge Added', `${name} added to ${selectedGodownObj.name}.`);
                            }}
                            className="px-2 py-1 rounded-lg bg-sky-600 text-white text-[10px] font-bold hover:bg-sky-700 cursor-pointer shrink-0"
                          >
                            Add
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => setIsAssignFormVisible(false)}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="teal"
                      disabled={!locCity || !locArea || !locGodown || !locFridge || isSaving}
                      onClick={async () => {
                        const loc = { city: locCity, area: locArea, godown: locGodown, fridge: locFridge };
                        const nextItems = items.map((it, idx) =>
                          selectedItemIndices.includes(idx) ? { ...it, storageLocation: loc } : it
                        );
                        setItems(nextItems);
                        const remainingAfter = nextItems.filter(it => !it.storageLocation).length;
                        setSelectedItemIndices([]);
                        setIsAssignFormVisible(false);
                        success('Location Assigned', `Assigned ${selectedItemIndices.length} product(s) to ${locFridge}.`);
                        if (remainingAfter === 0) {
                          await executeSavePurchase(nextItems);
                        }
                      }}
                    >
                      Confirm Assignment
                    </Button>
                  </div>
                </div>
              )}

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
                {unassigned.length === 0 ? (
                  <div className="p-6 text-center text-xs font-bold text-emerald-700 bg-emerald-50">
                    All fetched products have been assigned to a storage location!
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 font-bold">
                      <tr>
                        <th className="px-4 py-2.5 w-10">Select</th>
                        <th className="px-4 py-2.5">Product Name</th>
                        <th className="px-4 py-2.5">Qty</th>
                        <th className="px-4 py-2.5">Unit Cost</th>
                        <th className="px-4 py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unassigned.map(({ it, idx }) => {
                        const checked = selectedItemIndices.includes(idx);
                        return (
                          <tr
                            key={idx}
                            onClick={() =>
                              setSelectedItemIndices(prev =>
                                checked ? prev.filter(i => i !== idx) : [...prev, idx]
                              )
                            }
                            className={`cursor-pointer ${checked ? 'bg-teal-50/60' : 'hover:bg-slate-50'}`}
                          >
                            <td className="px-4 py-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {}}
                                className="w-4 h-4 rounded text-teal-600"
                              />
                            </td>
                            <td className="px-4 py-2.5 font-bold text-slate-900">{it.itemName}</td>
                            <td className="px-4 py-2.5 text-slate-700">{it.quantity}</td>
                            <td className="px-4 py-2.5 text-slate-700">₹{it.unitCost}</td>
                            <td className="px-4 py-2.5 text-right font-bold text-slate-900">₹{it.totalCost.toLocaleString('en-IN')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
