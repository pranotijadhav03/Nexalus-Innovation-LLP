import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { useAuth } from '../../context/AuthContext';
import {
  getCachedPlanOrders,
  getCachedPurchases,
  subscribeToPlanOrders,
  subscribeToPurchases
} from '../../firebase/services';
import { printDocumentHtml } from '../../utils/documentGenerator';
import { DocumentViewerModal } from '../../components/common/DocumentViewerModal';
import type { PlanOrder, PurchaseRecord } from '../../types';
import { Button } from '../../components/common/Button';
import {
  Building2,
  Calendar,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Lock,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet
} from 'lucide-react';

type CaEntityFilter = 'all' | 'nexalus-llp' | 'nexalus-innovations' | 'am-distributors' | 'broadband';
type CaPeriodPreset = 'month' | 'fy' | 'all' | 'custom';
type CaSheetTab = 'pnl_summary' | 'sales_ledger' | 'purchase_ledger' | 'receivables';

function classifyOrderEntity(order: PlanOrder): Exclude<CaEntityFilter, 'all'> {
  const comp = (order.companyId || '').trim();
  const brand = (order.brandId || '').trim();
  const speedTxt = (order.speed || '').toLowerCase();
  const provTxt = (order.providerName || '').toLowerCase();
  const pId = (order.planId || '').toLowerCase();

  const isBroadband =
    speedTxt.includes('mbps') ||
    speedTxt.includes('gbps') ||
    provTxt.includes('airtel') ||
    provTxt.includes('bsnl') ||
    provTxt.includes('railwire') ||
    provTxt.includes('one broadband') ||
    pId.startsWith('airtel') ||
    pId.startsWith('bsnl') ||
    pId.startsWith('railwire');

  if (isBroadband) return 'broadband';
  if (comp === 'am-distributors' || brand === 'am-distributors') return 'am-distributors';
  if (comp === 'nexalus-innovations' || brand === 'nexalus-innovations') return 'nexalus-innovations';
  return 'nexalus-llp';
}

function classifyPurchaseEntity(p: PurchaseRecord): Exclude<CaEntityFilter, 'all'> {
  if (p.companyId === 'am-distributors') return 'am-distributors';
  if (p.companyId === 'nexalus-innovations') return 'nexalus-innovations';
  return 'nexalus-llp';
}

function getOrderAmount(order: PlanOrder): number {
  if (typeof order.price === 'number') return order.price;
  return parseFloat(String(order.price).replace(/[^0-9.]/g, '')) || 0;
}

function getOrderCollected(order: PlanOrder): number {
  const total = getOrderAmount(order);
  if (order.paymentStatus === 'paid') return Math.max(total, Number(order.paidAmount) || total);
  if (order.paymentStatus === 'partial') return Number(order.paidAmount ?? order.paymentDetails?.amount ?? 0);
  return 0;
}

function getOrderPendingDue(order: PlanOrder): number {
  const total = getOrderAmount(order);
  const collected = getOrderCollected(order);
  if (order.paymentStatus === 'paid') return 0;
  if (order.balanceDue !== undefined) return Math.max(0, Number(order.balanceDue));
  return Math.max(0, Number((total - collected).toFixed(2)));
}

function isOnlineOrderPayment(order: PlanOrder): boolean {
  const detailMethod = order.paymentDetails?.method;
  if (detailMethod) {
    return detailMethod === 'online_gateway' || detailMethod === 'bank_transfer' || detailMethod === 'card_pos';
  }
  return order.paymentMethod === 'online_upi' || order.paymentMethod === 'corporate_invoice';
}

const ENTITY_LABELS: Record<CaEntityFilter, string> = {
  all: 'All Companies',
  'nexalus-llp': 'Nexalus Innovations LLP (Parent)',
  'nexalus-innovations': 'Nexalus Innovations (Tech & Security)',
  'am-distributors': 'A.M. Distributors (Chiplun Depot)',
  broadband: 'Internet Broadband Providers'
};

export const AdminCaReportsPage: React.FC = () => {
  const { isSuperAdmin, isCA, currentUser } = useAuth();

  const [orders, setOrders] = useState<PlanOrder[]>(() => getCachedPlanOrders());
  const [purchases, setPurchases] = useState<PurchaseRecord[]>(() => [
    ...getCachedPurchases('nexalus-llp'),
    ...getCachedPurchases('nexalus-innovations'),
    ...getCachedPurchases('am-distributors')
  ]);

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const monthStartStr = `${todayStr.slice(0, 7)}-01`;
  const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  const fyStartStr = `${fyStartYear}-04-01`;
  const fyEndStr = `${fyStartYear + 1}-03-31`;

  const [entityFilter, setEntityFilter] = useState<CaEntityFilter>('all');
  const [periodPreset, setPeriodPreset] = useState<CaPeriodPreset>('fy');
  const [fromDate, setFromDate] = useState<string>(fyStartStr);
  const [toDate, setToDate] = useState<string>(todayStr);
  const [activeSheet, setActiveSheet] = useState<CaSheetTab>('pnl_summary');
  const [docModalOrder, setDocModalOrder] = useState<PlanOrder | null>(null);
  const [docModalType, setDocModalType] = useState<'booking_slip' | 'paid_receipt'>('paid_receipt');

  const openOrderInvoice = (order: PlanOrder) => {
    const isPaidOrPartial = order.paymentStatus === 'paid' || order.paymentStatus === 'partial';
    setDocModalOrder(order);
    setDocModalType(isPaidOrPartial ? 'paid_receipt' : 'booking_slip');
  };

  useEffect(() => {
    const unsubOrders = subscribeToPlanOrders(setOrders);
    const unsubPurchases = subscribeToPurchases(setPurchases, undefined);
    return () => {
      unsubOrders();
      unsubPurchases();
    };
  }, []);

  if (!isSuperAdmin && !isCA) {
    return (
      <div className="p-10 bg-white rounded-3xl border border-rose-200 text-center space-y-2 max-w-lg mx-auto mt-10">
        <Lock className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-base font-black text-slate-900">Restricted Access — CA Audit Portal</h2>
        <p className="text-xs text-slate-500">
          This read-only financial portal is accessible exclusively to Super Admin and Chartered Accountant (CA) accounts.
        </p>
      </div>
    );
  }

  const handlePresetChange = (preset: CaPeriodPreset) => {
    setPeriodPreset(preset);
    if (preset === 'month') {
      setFromDate(monthStartStr);
      setToDate(todayStr);
    } else if (preset === 'fy') {
      setFromDate(fyStartStr);
      setToDate(fyEndStr);
    }
  };

  const inDateRange = (isoOrDate?: string) => {
    if (periodPreset === 'all') return true;
    if (!isoOrDate) return false;
    const d = isoOrDate.slice(0, 10);
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  };

  // Confirmed+ Orders (exclude 'new' and 'cancelled' from recognized revenue)
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (o.status === 'new' || o.status === 'cancelled') return false;
      const entity = classifyOrderEntity(o);
      if (entityFilter !== 'all' && entity !== entityFilter) return false;
      return inDateRange(o.createdAt);
    });
  }, [orders, entityFilter, periodPreset, fromDate, toDate]);

  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      const entity = classifyPurchaseEntity(p);
      if (entityFilter !== 'all') {
        if (entityFilter === 'broadband') return false;
        if (entity !== entityFilter) return false;
      }
      return inDateRange(p.purchaseDate || p.createdAt);
    });
  }, [purchases, entityFilter, periodPreset, fromDate, toDate]);

  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let onlineCollected = 0;
    let offlineCollected = 0;
    let pendingDues = 0;

    filteredOrders.forEach(o => {
      const amt = getOrderAmount(o);
      const collected = getOrderCollected(o);
      const due = getOrderPendingDue(o);
      totalRevenue += amt;
      pendingDues += due;
      if (collected > 0) {
        if (isOnlineOrderPayment(o)) onlineCollected += collected;
        else offlineCollected += collected;
      }
    });

    const totalPurchases = filteredPurchases.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);
    const totalInputGst = filteredPurchases.reduce((s, p) => s + (Number(p.taxAmount) || 0), 0);
    const purchasePending = filteredPurchases
      .filter(p => p.paymentStatus !== 'paid')
      .reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);

    const netMargin = totalRevenue - totalPurchases;
    const marginPct = totalRevenue > 0 ? (netMargin / totalRevenue) * 100 : 0;

    return {
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalPurchases: Number(totalPurchases.toFixed(2)),
      totalInputGst: Number(totalInputGst.toFixed(2)),
      purchasePending: Number(purchasePending.toFixed(2)),
      netMargin: Number(netMargin.toFixed(2)),
      marginPct: Number(marginPct.toFixed(1)),
      onlineCollected: Number(onlineCollected.toFixed(2)),
      offlineCollected: Number(offlineCollected.toFixed(2)),
      totalCollected: Number((onlineCollected + offlineCollected).toFixed(2)),
      pendingDues: Number(pendingDues.toFixed(2))
    };
  }, [filteredOrders, filteredPurchases]);

  const entityBreakdown = useMemo(() => {
    const keys: Array<Exclude<CaEntityFilter, 'all'>> = [
      'nexalus-llp',
      'nexalus-innovations',
      'am-distributors',
      'broadband'
    ];
    return keys.map(key => {
      const eOrders = filteredOrders.filter(o => classifyOrderEntity(o) === key);
      const ePurchases = key === 'broadband' ? [] : filteredPurchases.filter(p => classifyPurchaseEntity(p) === key);
      const revenue = eOrders.reduce((s, o) => s + getOrderAmount(o), 0);
      const collected = eOrders.reduce((s, o) => s + getOrderCollected(o), 0);
      const dues = eOrders.reduce((s, o) => s + getOrderPendingDue(o), 0);
      const cost = ePurchases.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0);
      return {
        key,
        label: ENTITY_LABELS[key],
        orderCount: eOrders.length,
        revenue: Number(revenue.toFixed(2)),
        collected: Number(collected.toFixed(2)),
        dues: Number(dues.toFixed(2)),
        purchaseCost: Number(cost.toFixed(2)),
        netMargin: Number((revenue - cost).toFixed(2))
      };
    });
  }, [filteredOrders, filteredPurchases]);

  const receivablesList = useMemo(
    () => filteredOrders.filter(o => getOrderPendingDue(o) > 0),
    [filteredOrders]
  );

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    const pnlRows = [
      { Metric: 'Entity Scope', Value: ENTITY_LABELS[entityFilter] },
      { Metric: 'Period', Value: periodPreset === 'all' ? 'All Time' : `${fromDate} to ${toDate}` },
      { Metric: 'Recognized Sales Revenue (INR)', Value: metrics.totalRevenue },
      { Metric: 'Total Purchase Costs (INR)', Value: metrics.totalPurchases },
      { Metric: 'Input GST on Purchases (INR)', Value: metrics.totalInputGst },
      { Metric: 'Net Margin / Profit (INR)', Value: metrics.netMargin },
      { Metric: 'Net Margin (%)', Value: `${metrics.marginPct}%` },
      { Metric: 'Online Collections (INR)', Value: metrics.onlineCollected },
      { Metric: 'Offline / Cash Collections (INR)', Value: metrics.offlineCollected },
      { Metric: 'Pending Customer Receivables (INR)', Value: metrics.pendingDues },
      { Metric: 'Pending Supplier Payables (INR)', Value: metrics.purchasePending }
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pnlRows), 'P&L Summary');

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        entityBreakdown.map(e => ({
          Entity: e.label,
          Orders: e.orderCount,
          Revenue_INR: e.revenue,
          Collected_INR: e.collected,
          Pending_Dues_INR: e.dues,
          Purchase_Cost_INR: e.purchaseCost,
          Net_Margin_INR: e.netMargin
        }))
      ),
      'Entity Breakdown'
    );

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        filteredOrders.map(o => ({
          Order_ID: o.id,
          Date: o.createdAt?.slice(0, 10) || '',
          Entity: ENTITY_LABELS[classifyOrderEntity(o)],
          Customer: o.customerName,
          Phone: o.phone,
          Order_Item: o.planName,
          Order_Status: o.status,
          Payment_Status: o.paymentStatus,
          Collection_Channel: isOnlineOrderPayment(o) ? 'Online' : 'Offline',
          Total_INR: getOrderAmount(o),
          Collected_INR: getOrderCollected(o),
          Balance_Due_INR: getOrderPendingDue(o),
          Receipt_No: o.receiptNumber || ''
        }))
      ),
      'Sales & Collections'
    );

    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        filteredPurchases.map(p => ({
          Bill_No: p.billNumber,
          Date: p.purchaseDate,
          Entity: ENTITY_LABELS[classifyPurchaseEntity(p)],
          Supplier: p.supplierName,
          Supplier_GSTIN: p.supplierGstin || '',
          Subtotal_INR: p.subtotal,
          GST_INR: p.taxAmount,
          Total_INR: p.totalAmount,
          Payment_Status: p.paymentStatus,
          Payment_Mode: p.paymentMode
        }))
      ),
      'Purchase Ledger'
    );

    const fileSuffix = `${entityFilter}-${periodPreset === 'all' ? 'all' : `${fromDate}_to_${toDate}`}`;
    XLSX.writeFile(wb, `CA-Audit-Report-${fileSuffix}.xlsx`);
  };

  const handleExportPdf = () => {
    const periodLabel = periodPreset === 'all' ? 'All Time' : `${fromDate} to ${toDate}`;
    const entityRowsHtml = entityBreakdown
      .map(
        e => `
        <tr>
          <td>${e.label}</td>
          <td style="text-align:right">${e.orderCount}</td>
          <td style="text-align:right">₹${e.revenue.toLocaleString('en-IN')}</td>
          <td style="text-align:right">₹${e.collected.toLocaleString('en-IN')}</td>
          <td style="text-align:right">₹${e.dues.toLocaleString('en-IN')}</td>
          <td style="text-align:right">₹${e.purchaseCost.toLocaleString('en-IN')}</td>
          <td style="text-align:right;font-weight:700">₹${e.netMargin.toLocaleString('en-IN')}</td>
        </tr>`
      )
      .join('');

    const html = `<!doctype html><html><head><title>CA Financial Audit Report</title>
      <style>
        body{font-family:Arial,sans-serif;padding:24px;color:#0f172a;font-size:12px}
        h1{margin:0 0 4px;font-size:20px} .sub{color:#475569;margin-bottom:16px}
        .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px}
        .card{border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc}
        .card .k{font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700}
        .card .v{font-size:16px;font-weight:800;margin-top:4px}
        table{width:100%;border-collapse:collapse;margin-top:10px}
        th,td{border:1px solid #cbd5e1;padding:7px 8px;text-align:left}
        th{background:#f1f5f9;font-size:11px;text-transform:uppercase}
      </style></head><body>
      <h1>CA (Chartered Accountant) Financial &amp; Audit Report</h1>
      <div class="sub">Entity: <strong>${ENTITY_LABELS[entityFilter]}</strong> | Period: <strong>${periodLabel}</strong> | Generated by: ${currentUser?.displayName || currentUser?.email}</div>
      <div class="grid">
        <div class="card"><div class="k">Recognized Revenue</div><div class="v">₹${metrics.totalRevenue.toLocaleString('en-IN')}</div></div>
        <div class="card"><div class="k">Purchase Costs (Incl. GST)</div><div class="v">₹${metrics.totalPurchases.toLocaleString('en-IN')}</div></div>
        <div class="card"><div class="k">Net Margin (${metrics.marginPct}%)</div><div class="v">₹${metrics.netMargin.toLocaleString('en-IN')}</div></div>
        <div class="card"><div class="k">Online Collections</div><div class="v">₹${metrics.onlineCollected.toLocaleString('en-IN')}</div></div>
        <div class="card"><div class="k">Offline / Cash Collections</div><div class="v">₹${metrics.offlineCollected.toLocaleString('en-IN')}</div></div>
        <div class="card"><div class="k">Pending Receivables</div><div class="v">₹${metrics.pendingDues.toLocaleString('en-IN')}</div></div>
      </div>
      <h3>Entity-Wise P&amp;L &amp; Receivables Summary</h3>
      <table>
        <thead><tr><th>Entity</th><th style="text-align:right">Orders</th><th style="text-align:right">Revenue</th><th style="text-align:right">Collected</th><th style="text-align:right">Pending Dues</th><th style="text-align:right">Purchases</th><th style="text-align:right">Net Margin</th></tr></thead>
        <tbody>${entityRowsHtml}</tbody>
      </table>
      </body></html>`;

    printDocumentHtml(`CA-Audit-Report-${entityFilter}`, html);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" /> Read-Only Audit Portal
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Signed in as {currentUser?.displayName || currentUser?.email}
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
            CA (Chartered Accountant) Reports &amp; Audit Panel
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-company P&amp;L, GST purchase ledger, online/offline collection split, and pending receivables with PDF &amp; Excel export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            icon={<FileText className="w-4 h-4 text-rose-600" />}
          >
            Export PDF
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleExportExcel}
            icon={<FileSpreadsheet className="w-4 h-4" />}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            Export Excel (.xlsx)
          </Button>
        </div>
      </div>

      {/* Multi-Company & Period Filters */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5" /> Entity / Company Scope
          </label>
          <select
            value={entityFilter}
            onChange={e => setEntityFilter(e.target.value as CaEntityFilter)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 text-slate-800"
          >
            <option value="all">All Companies (Consolidated)</option>
            <option value="nexalus-llp">Nexalus Innovations LLP (Parent)</option>
            <option value="nexalus-innovations">Nexalus Innovations (Tech &amp; Security)</option>
            <option value="am-distributors">A.M. Distributors (Chiplun Depot)</option>
            <option value="broadband">Internet Broadband Providers</option>
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> Accounting Period
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'month', label: 'Month' },
                { id: 'fy', label: 'FY' },
                { id: 'all', label: 'All' },
                { id: 'custom', label: 'Custom' }
              ] as const
            ).map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  periodPreset === p.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-4 grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              disabled={periodPreset === 'all'}
              onChange={e => {
                setPeriodPreset('custom');
                setFromDate(e.target.value);
              }}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              disabled={periodPreset === 'all'}
              onChange={e => {
                setPeriodPreset('custom');
                setToDate(e.target.value);
              }}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      {/* P&L & Receivables Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Recognized Revenue</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">₹{metrics.totalRevenue.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-1">{filteredOrders.length} confirmed+ orders</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Purchase Costs</span>
            <TrendingDown className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">₹{metrics.totalPurchases.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-1">Input GST: ₹{metrics.totalInputGst.toLocaleString('en-IN')}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Net Margin</span>
            <IndianRupee className="w-4 h-4 text-blue-600" />
          </div>
          <div className={`text-2xl font-black mt-1 ${metrics.netMargin >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            ₹{metrics.netMargin.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Margin: {metrics.marginPct}%</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Collection Split</span>
            <Wallet className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-lg font-black text-slate-900 mt-1">
            Online: ₹{metrics.onlineCollected.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-bold text-slate-600 mt-0.5">
            Offline/Cash: ₹{metrics.offlineCollected.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-amber-800 uppercase">
            <span>Pending Receivables</span>
            <Download className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-black text-amber-900 mt-1">₹{metrics.pendingDues.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-amber-700 mt-1">{receivablesList.length} orders with due</div>
        </div>
      </div>

      {/* Sheet Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'pnl_summary', label: 'Entity P&L Breakdown' },
            { id: 'sales_ledger', label: `Sales & Collections (${filteredOrders.length})` },
            { id: 'purchase_ledger', label: `Purchase & Input GST (${filteredPurchases.length})` },
            { id: 'receivables', label: `Pending Receivables (${receivablesList.length})` }
          ] as const
        ).map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSheet(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              activeSheet === tab.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sheet Content */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {activeSheet === 'pnl_summary' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Company / Entity</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Revenue</th>
                  <th className="px-4 py-3 text-right">Collected</th>
                  <th className="px-4 py-3 text-right">Pending Dues</th>
                  <th className="px-4 py-3 text-right">Purchase Costs</th>
                  <th className="px-4 py-3 text-right">Net Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entityBreakdown.map(row => (
                  <tr key={row.key} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{row.label}</td>
                    <td className="px-4 py-3 text-right font-semibold">{row.orderCount}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">₹{row.revenue.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">₹{row.collected.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-bold text-amber-700">₹{row.dues.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-semibold text-rose-700">₹{row.purchaseCost.toLocaleString('en-IN')}</td>
                    <td className={`px-4 py-3 text-right font-black ${row.netMargin >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      ₹{row.netMargin.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeSheet === 'sales_ledger' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Invoice / Ref</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Order / Plan</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Collected</th>
                  <th className="px-4 py-3 text-right">Due</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-4 py-8 text-center text-slate-500">No sales records in selected filter.</td>
                  </tr>
                ) : (
                  filteredOrders.map(o => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{o.createdAt?.slice(0, 10)}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-800 whitespace-nowrap">{o.receiptNumber || o.id}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{ENTITY_LABELS[classifyOrderEntity(o)]}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">{o.customerName}</td>
                      <td className="px-4 py-3 text-slate-700">{o.planName}</td>
                      <td className="px-4 py-3 font-semibold">{isOnlineOrderPayment(o) ? 'Online' : 'Offline'}</td>
                      <td className="px-4 py-3 uppercase font-bold text-[10px]">{o.paymentStatus}</td>
                      <td className="px-4 py-3 text-right font-bold">₹{getOrderAmount(o).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">₹{getOrderCollected(o).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-bold text-amber-700">₹{getOrderPendingDue(o).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openOrderInvoice(o)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeSheet === 'purchase_ledger' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Bill No.</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Supplier &amp; GSTIN</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                  <th className="px-4 py-3 text-right">Input GST</th>
                  <th className="px-4 py-3 text-right">Grand Total</th>
                  <th className="px-4 py-3 text-right">Payment</th>
                  <th className="px-4 py-3 text-right">Bill PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">No purchase bills in selected filter.</td>
                  </tr>
                ) : (
                  filteredPurchases.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{p.purchaseDate}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">{p.billNumber}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{ENTITY_LABELS[classifyPurchaseEntity(p)]}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{p.supplierName}</div>
                        {p.supplierGstin && <div className="text-[10px] text-slate-500 font-mono">{p.supplierGstin}</div>}
                      </td>
                      <td className="px-4 py-3 text-right">₹{(Number(p.subtotal) || 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right text-slate-600">₹{(Number(p.taxAmount) || 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-black text-slate-900">₹{(Number(p.totalAmount) || 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right uppercase font-bold text-[10px]">{p.paymentStatus}</td>
                      <td className="px-4 py-3 text-right">
                        {p.attachmentDataUrl ? (
                          <a
                            href={p.attachmentDataUrl}
                            download={p.attachmentName || `${p.billNumber}.pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 text-[11px] font-bold"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Bill</span>
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeSheet === 'receivables' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Order Date</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Payment Status</th>
                  <th className="px-4 py-3 text-right">Order Total</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Balance Due</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receivablesList.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">All orders are settled — zero pending receivables.</td>
                  </tr>
                ) : (
                  receivablesList.map(o => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600">{o.createdAt?.slice(0, 10)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{ENTITY_LABELS[classifyOrderEntity(o)]}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{o.customerName}</div>
                        <div className="text-[10px] text-slate-500">{o.phone}</div>
                      </td>
                      <td className="px-4 py-3 uppercase font-bold text-[10px] text-amber-700">{o.paymentStatus}</td>
                      <td className="px-4 py-3 text-right font-semibold">₹{getOrderAmount(o).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">₹{getOrderCollected(o).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-black text-rose-700">₹{getOrderPendingDue(o).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openOrderInvoice(o)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DocumentViewerModal
        isOpen={Boolean(docModalOrder)}
        onClose={() => setDocModalOrder(null)}
        order={docModalOrder}
        documentType={docModalType}
      />
    </div>
  );
};
