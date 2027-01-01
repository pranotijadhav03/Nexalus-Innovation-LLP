import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useAuth } from '../../context/AuthContext';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import {
  getCachedEnquiries,
  getCachedPlanOrders,
  getCachedProducts,
  getCachedPurchases,
  getEnquiries,
  subscribeToPlanOrders,
  subscribeToProducts,
  subscribeToPurchases
} from '../../firebase/services';
import type { CompanyScopeId, Enquiry, PlanOrder, Product, PurchaseRecord } from '../../types';
import { Button } from '../../components/common/Button';
import {
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronRight,
  Download,
  MapPin,
  Package,
  Search,
  Snowflake,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Warehouse
} from 'lucide-react';

type DatePreset = 'today' | 'month' | 'all' | 'custom';
type ReportTab = 'day_wise' | 'item_wise' | 'route_wise' | 'executive_wise' | 'godown_wise' | 'profit_loss';

export const AdminReportsPage: React.FC = () => {
  const { isAmAdmin, isInnovationsAdmin } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext>();
  const [searchParams] = useSearchParams();

  const consoleParam = searchParams.get('console');
  const activeCompany: CompanyScopeId =
    isAmAdmin || consoleParam === 'am-distributors' || outletCtx?.activeConsole === 'am-distributors'
      ? 'am-distributors'
      : isInnovationsAdmin || consoleParam === 'nexalus-innovations' || outletCtx?.activeConsole === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : 'nexalus-llp';

  const companyLabel =
    activeCompany === 'am-distributors'
      ? 'A.M. Distributors Chiplun'
      : activeCompany === 'nexalus-innovations'
      ? 'Nexalus Innovations'
      : 'Nexalus Innovations LLP (Parent)';

  const [orders, setOrders] = useState<PlanOrder[]>(() => getCachedPlanOrders());
  const [purchases, setPurchases] = useState<PurchaseRecord[]>(() => getCachedPurchases(activeCompany));
  const [enquiries, setEnquiries] = useState<Enquiry[]>(() => getCachedEnquiries('all'));
  const [amProducts, setAmProducts] = useState<Product[]>(() => getCachedProducts('am-distributors'));

  const todayStr = new Date().toISOString().split('T')[0];
  const monthStartStr = `${todayStr.slice(0, 7)}-01`;

  const [datePreset, setDatePreset] = useState<DatePreset>('month');
  const [fromDate, setFromDate] = useState<string>(monthStartStr);
  const [toDate, setToDate] = useState<string>(todayStr);
  const [activeTab, setActiveTab] = useState<ReportTab>('day_wise');
  const [godownSearch, setGodownSearch] = useState('');
  const [expandedGodowns, setExpandedGodowns] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsubOrders = subscribeToPlanOrders(setOrders);
    const unsubPurchases = subscribeToPurchases(setPurchases, activeCompany);
    const unsubProducts =
      activeCompany === 'am-distributors'
        ? subscribeToProducts(setAmProducts, 'am-distributors')
        : () => {};
    getEnquiries().then(setEnquiries).catch(() => {});
    return () => {
      unsubOrders();
      unsubPurchases();
      unsubProducts();
    };
  }, [activeCompany]);

  const handlePresetChange = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset === 'today') {
      setFromDate(todayStr);
      setToDate(todayStr);
    } else if (preset === 'month') {
      setFromDate(monthStartStr);
      setToDate(todayStr);
    }
  };

  // Scope orders strictly to active department
  const scopedOrders = useMemo(() => {
    return orders.filter(order => {
      if (order.status === 'cancelled' || order.status === 'new') return false;
      const comp = (order.companyId || '').trim();
      const brand = (order.brandId || '').trim();
      const speedTxt = (order.speed || '').toLowerCase();
      const provTxt = (order.providerName || '').toLowerCase();
      const pId = (order.planId || '').toLowerCase();
      const isBroadbandPlan =
        speedTxt.includes('mbps') ||
        speedTxt.includes('gbps') ||
        provTxt.includes('airtel') ||
        provTxt.includes('bsnl') ||
        provTxt.includes('railwire') ||
        provTxt.includes('one broadband') ||
        pId.startsWith('airtel') ||
        pId.startsWith('bsnl') ||
        pId.startsWith('railwire') ||
        pId.startsWith('one-');

      if (activeCompany === 'am-distributors') {
        return !isBroadbandPlan && (comp === 'am-distributors' || comp === 'am' || brand === 'am-distributors');
      }
      if (activeCompany === 'nexalus-innovations') {
        return !isBroadbandPlan && (comp === 'nexalus-innovations' || brand === 'nexalus-innovations');
      }
      if (isBroadbandPlan) return true;
      return (
        comp !== 'am-distributors' &&
        comp !== 'am' &&
        brand !== 'am-distributors' &&
        comp !== 'nexalus-innovations' &&
        brand !== 'nexalus-innovations'
      );
    });
  }, [orders, activeCompany]);

  const inDateRange = (isoDate?: string) => {
    if (datePreset === 'all') return true;
    const d = (isoDate || '').slice(0, 10);
    if (!d) return false;
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  };

  const filteredOrders = useMemo(
    () => scopedOrders.filter(o => inDateRange(o.createdAt)),
    [scopedOrders, datePreset, fromDate, toDate]
  );

  const filteredPurchases = useMemo(
    () => purchases.filter(p => inDateRange(p.purchaseDate || p.createdAt)),
    [purchases, datePreset, fromDate, toDate]
  );

  // Projections: Today, Monthly, Filtered
  const todaySales = useMemo(
    () =>
      scopedOrders
        .filter(o => (o.createdAt || '').slice(0, 10) === todayStr)
        .reduce((s, o) => s + (Number(o.price) || 0), 0),
    [scopedOrders, todayStr]
  );

  const monthSales = useMemo(
    () =>
      scopedOrders
        .filter(o => (o.createdAt || '').slice(0, 7) === todayStr.slice(0, 7))
        .reduce((s, o) => s + (Number(o.price) || 0), 0),
    [scopedOrders, todayStr]
  );

  const periodSales = useMemo(
    () => filteredOrders.reduce((s, o) => s + (Number(o.price) || 0), 0),
    [filteredOrders]
  );

  const periodPurchases = useMemo(
    () => filteredPurchases.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0),
    [filteredPurchases]
  );

  const netProfit = periodSales - periodPurchases;
  const profitMargin = periodSales > 0 ? Math.round((netProfit / periodSales) * 100) : 0;

  // 1. Collection Register (Exact Tracker PDF columns)
  const collectionRegisterRows = useMemo(() => {
    const todayMs = new Date(todayStr).getTime();
    return [...filteredOrders]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .map((o, idx) => {
        const dateStr = (o.createdAt || '').slice(0, 10) || todayStr;
        const invAmt = Number(o.price) || 0;
        const collectedAmt = o.paymentStatus === 'paid' ? invAmt : 0;
        const balanceDue = Math.max(0, invAmt - collectedAmt);
        const dueDate = dateStr;
        const daysOverdue =
          balanceDue > 0 && dateStr
            ? Math.max(0, Math.floor((todayMs - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24)))
            : 0;
        const payMode =
          o.paymentMethod === 'online_upi'
            ? 'UPI'
            : o.paymentMethod === 'corporate_invoice'
            ? 'NEFT / Invoice'
            : 'Cash';
        const statusLabel =
          o.paymentStatus === 'paid'
            ? 'Paid'
            : daysOverdue > 0
            ? 'Overdue'
            : 'Pending';

        return {
          srNo: idx + 1,
          date: dateStr,
          invoiceNo: o.id,
          outletName: o.customerName || 'Walk-in',
          beatRoute: (o.assignedRouteName || o.city || 'Unspecified').trim(),
          salesperson: (o.assignedSalesPersonName || o.assignedEngineer || 'Unassigned').trim(),
          invoiceAmount: invAmt,
          collectedAmount: collectedAmt,
          balanceDue,
          paymentMode: payMode,
          dueDate,
          daysOverdue,
          status: statusLabel
        };
      });
  }, [filteredOrders, todayStr]);

  // 1b. Day-wise aggregation
  const dayWiseRows = useMemo(() => {
    const map = new Map<string, { date: string; count: number; sales: number; paid: number }>();
    filteredOrders.forEach(o => {
      const date = (o.createdAt || '').slice(0, 10) || 'Unknown';
      const cur = map.get(date) || { date, count: 0, sales: 0, paid: 0 };
      const amt = Number(o.price) || 0;
      cur.count += 1;
      cur.sales += amt;
      if (o.paymentStatus === 'paid') cur.paid += amt;
      map.set(date, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredOrders]);

  // 2. Item-wise aggregation
  const itemWiseRows = useMemo(() => {
    const map = new Map<string, { itemName: string; units: number; ordersCount: number; revenue: number }>();
    filteredOrders.forEach(o => {
      if (Array.isArray(o.items) && o.items.length > 0) {
        o.items.forEach(it => {
          const key = it.planName || o.planName;
          const cur = map.get(key) || { itemName: key, units: 0, ordersCount: 0, revenue: 0 };
          cur.units += Number(it.quantity) || 1;
          cur.ordersCount += 1;
          cur.revenue += Number(it.totalPrice) || Number(it.unitPrice) || 0;
          map.set(key, cur);
        });
      } else {
        const key = o.planName || 'Selected Item';
        const cur = map.get(key) || { itemName: key, units: 0, ordersCount: 0, revenue: 0 };
        cur.units += Number(o.quantity) || 1;
        cur.ordersCount += 1;
        cur.revenue += Number(o.price) || 0;
        map.set(key, cur);
      }
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [filteredOrders]);

  // 3. Beat / Route-wise Collection & Recovery Summary
  const routeWiseRows = useMemo(() => {
    const map = new Map<
      string,
      { route: string; ordersCount: number; invoiced: number; collected: number; pending: number; salesperson: string }
    >();
    filteredOrders.forEach(o => {
      const route = (o.assignedRouteName || o.city || 'Unspecified').trim();
      const cur = map.get(route) || {
        route,
        ordersCount: 0,
        invoiced: 0,
        collected: 0,
        pending: 0,
        salesperson: ''
      };
      const inv = Number(o.price) || 0;
      const col = o.paymentStatus === 'paid' ? inv : 0;
      cur.ordersCount += 1;
      cur.invoiced += inv;
      cur.collected += col;
      cur.pending += Math.max(0, inv - col);
      const sp = (o.assignedSalesPersonName || o.assignedEngineer || '').trim();
      if (sp && !cur.salesperson) cur.salesperson = sp;
      map.set(route, cur);
    });
    return Array.from(map.values())
      .map(r => ({
        ...r,
        recoveryPct: r.invoiced > 0 ? Math.round((r.collected / r.invoiced) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.invoiced - a.invoiced);
  }, [filteredOrders]);

  // 4. Salesperson (SR) Performance Summary
  const executiveWiseRows = useMemo(() => {
    const map = new Map<
      string,
      { executive: string; beat: string; ordersCount: number; deliveredCount: number; invoiced: number; collected: number; pending: number }
    >();
    filteredOrders.forEach(o => {
      const exec = (o.assignedSalesPersonName || o.assignedEngineer || 'Unassigned').trim() || 'Unassigned';
      const cur = map.get(exec) || {
        executive: exec,
        beat: '',
        ordersCount: 0,
        deliveredCount: 0,
        invoiced: 0,
        collected: 0,
        pending: 0
      };
      const inv = Number(o.price) || 0;
      const col = o.paymentStatus === 'paid' ? inv : 0;
      cur.ordersCount += 1;
      if (['delivered', 'activated', 'converted'].includes(o.status)) {
        cur.deliveredCount += 1;
      }
      cur.invoiced += inv;
      cur.collected += col;
      cur.pending += Math.max(0, inv - col);
      const rt = (o.assignedRouteName || o.city || '').trim();
      if (rt && !cur.beat) cur.beat = rt;
      map.set(exec, cur);
    });
    return Array.from(map.values())
      .map(r => ({
        ...r,
        achievementPct: r.invoiced > 0 ? Math.round((r.collected / r.invoiced) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.invoiced - a.invoiced);
  }, [filteredOrders]);

  // 5. Payment Mode Breakdown
  const paymentModeRows = useMemo(() => {
    const buckets: Record<string, { mode: string; count: number; collected: number }> = {
      UPI: { mode: 'UPI', count: 0, collected: 0 },
      Cash: { mode: 'Cash', count: 0, collected: 0 },
      'NEFT / Invoice': { mode: 'NEFT / Invoice', count: 0, collected: 0 }
    };
    collectionRegisterRows.forEach(r => {
      if (r.collectedAmount > 0) {
        const key = buckets[r.paymentMode] ? r.paymentMode : 'Cash';
        buckets[key].count += 1;
        buckets[key].collected += r.collectedAmount;
      }
    });
    const totalCol = Object.values(buckets).reduce((s, b) => s + b.collected, 0);
    return Object.values(buckets).map(b => ({
      ...b,
      sharePct: totalCol > 0 ? Math.round((b.collected / totalCol) * 1000) / 10 : 0,
      avgTicket: b.count > 0 ? Math.round(b.collected / b.count) : 0
    }));
  }, [collectionRegisterRows]);

  const godownSummaryRows = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        city: string;
        area: string;
        godown: string;
        fridge: string;
        skuCount: number;
        totalQty: number;
        stockValue: number;
        productsList: Array<{ name: string; qty: number; unitPrice: number; value: number }>;
      }
    >();

    amProducts.forEach(p => {
      const loc = p.storageLocation;
      const city = loc?.city || 'Unassigned';
      const area = loc?.area || 'General';
      const godown = loc?.godown || 'Default Branch';
      const fridge = loc?.fridge || '—';
      const key = `${city}|${area}|${godown}|${fridge}`;
      const qty = Math.max(0, Number(p.stockQuantity ?? 0));
      const unitPrice = Number(p.price) || 0;
      const val = Number((qty * unitPrice).toFixed(2));

      if (!map.has(key)) {
        map.set(key, {
          key,
          city,
          area,
          godown,
          fridge,
          skuCount: 0,
          totalQty: 0,
          stockValue: 0,
          productsList: []
        });
      }
      const entry = map.get(key)!;
      entry.skuCount += 1;
      entry.totalQty += qty;
      entry.stockValue = Number((entry.stockValue + val).toFixed(2));
      entry.productsList.push({ name: p.name, qty, unitPrice, value: val });
    });

    return Array.from(map.values())
      .map(entry => ({
        ...entry,
        productsList: entry.productsList.sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name))
      }))
      .sort((a, b) => b.totalQty - a.totalQty);
  }, [amProducts]);

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        collectionRegisterRows.map(r => ({
          'Sr.No': r.srNo,
          Date: r.date,
          'Invoice No': r.invoiceNo,
          'Retailer / Outlet Name': r.outletName,
          'Beat / Route': r.beatRoute,
          'Salesperson (SR)': r.salesperson,
          'Invoice Amount': r.invoiceAmount,
          'Collected Amount': r.collectedAmount,
          'Balance Due': r.balanceDue,
          'Payment Mode': r.paymentMode,
          'Due Date': r.dueDate,
          'Days Overdue': r.daysOverdue,
          Status: r.status
        }))
      ),
      'Collection_Register'
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dayWiseRows), 'Day_Wise_Sales');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemWiseRows), 'Item_Wise_Sales');
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        routeWiseRows.map(r => ({
          'Beat / Route': r.route,
          'Outlets Visited': r.ordersCount,
          'Invoiced Amount': r.invoiced,
          'Collected Amount': r.collected,
          'Pending Balance': r.pending,
          'Recovery %': `${r.recoveryPct}%`,
          'Assigned Salesperson': r.salesperson || 'Unassigned'
        }))
      ),
      'Beat_Route_Summary'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        executiveWiseRows.map(r => ({
          'Salesperson (SR)': r.executive,
          'Assigned Beat': r.beat || 'All',
          'Outlets Covered': r.ordersCount,
          'Total Invoiced': r.invoiced,
          'Total Collected': r.collected,
          'Pending Balance': r.pending,
          'Achievement %': `${r.achievementPct}%`
        }))
      ),
      'Salesperson_Performance'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        paymentModeRows.map(p => ({
          'Payment Mode': p.mode,
          'Transaction Count': p.count,
          'Total Collected': p.collected,
          '% of Total Collections': `${p.sharePct}%`,
          'Average Ticket Size': p.avgTicket
        }))
      ),
      'Payment_Mode_Breakdown'
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet([
        {
          Department: companyLabel,
          Period: datePreset === 'all' ? 'All Time' : `${fromDate} to ${toDate}`,
          'Total Sales (INR)': periodSales,
          'Total Purchases (INR)': periodPurchases,
          'Net Profit / Loss (INR)': netProfit,
          'Margin %': `${profitMargin}%`,
          'Total Orders': filteredOrders.length,
          'Total Enquiries': enquiries.length
        }
      ]),
      'Profit_Loss_Summary'
    );
    if (activeCompany === 'am-distributors') {
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          godownSummaryRows.map(g => ({
            City: g.city,
            Area: g.area,
            Godown: g.godown,
            Fridge: g.fridge,
            'SKU Count': g.skuCount,
            'Total Stock Units': g.totalQty,
            'Stock Value (INR)': g.stockValue,
            Products: g.productsList.map(p => `${p.name} (${p.qty})`).join(', ')
          }))
        ),
        'Godown_Wise_Summary'
      );
    }
    XLSX.writeFile(wb, `Reports_${activeCompany}_${todayStr}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 mb-1.5">
            {companyLabel}
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Sales Projections, Order Reports &amp; Profit / Loss
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Daily, monthly, and custom date-wise projections across items, routes, executives, purchases, and net P&amp;L.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleExportExcel}
          icon={<Download className="w-4 h-4" />}
        >
          Export Report (.xlsx)
        </Button>
      </div>

      {/* Date Preset & Custom Range Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'today', label: 'Daily (Today)' },
            { id: 'month', label: 'Monthly (This Month)' },
            { id: 'all', label: 'All Time' },
            { id: 'custom', label: 'Custom Date Range' }
          ] as { id: DatePreset; label: string }[]).map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePresetChange(p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                datePreset === p.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {datePreset !== 'all' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={fromDate}
              onChange={e => {
                setDatePreset('custom');
                setFromDate(e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700"
            />
            <span className="text-slate-400 font-bold">to</span>
            <input
              type="date"
              value={toDate}
              onChange={e => {
                setDatePreset('custom');
                setToDate(e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold text-slate-700"
            />
          </div>
        )}
      </div>

      {/* KPI Projection Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Today&apos;s Sales</div>
          <div className="text-xl font-black text-slate-900 mt-1">₹{todaySales.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{todayStr}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Monthly Sales</div>
          <div className="text-xl font-black text-blue-700 mt-1">₹{monthSales.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Current month</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Period Sales</div>
          <div className="text-xl font-black text-slate-900 mt-1">₹{periodSales.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{filteredOrders.length} orders</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Period Purchases</div>
          <div className="text-xl font-black text-amber-700 mt-1">₹{periodPurchases.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{filteredPurchases.length} purchase bills</div>
        </div>
        <div
          className={`p-4 rounded-2xl border shadow-xs ${
            netProfit >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600 flex items-center justify-between">
            <span>Net Profit / Loss</span>
            {netProfit >= 0 ? (
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-600" />
            )}
          </div>
          <div className={`text-xl font-black mt-1 ${netProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
            {netProfit >= 0 ? '+' : '-'}₹{Math.abs(netProfit).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] font-bold text-slate-600 mt-0.5">Margin: {profitMargin}%</div>
        </div>
      </div>

      {/* Report Dimension Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'day_wise', label: 'Day-Wise Orders', icon: <BarChart3 className="w-3.5 h-3.5" /> },
          { id: 'item_wise', label: 'Item-Wise Sales', icon: <Package className="w-3.5 h-3.5" /> },
          { id: 'route_wise', label: 'Route / City-Wise', icon: <MapPin className="w-3.5 h-3.5" /> },
          { id: 'executive_wise', label: 'Sales Executive-Wise', icon: <UserCheck className="w-3.5 h-3.5" /> },
          ...(activeCompany === 'am-distributors'
            ? [{ id: 'godown_wise' as ReportTab, label: 'Godown-Wise Summary', icon: <Warehouse className="w-3.5 h-3.5" /> }]
            : []),
          { id: 'profit_loss', label: 'Profit & Loss (P&L)', icon: <TrendingUp className="w-3.5 h-3.5" /> }
        ] as { id: ReportTab; label: string; icon: React.ReactNode }[]).map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Report Tables */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {activeTab === 'day_wise' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[980px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-3 px-3">Sr.No</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Invoice No</th>
                  <th className="py-3 px-3">Retailer / Outlet Name</th>
                  <th className="py-3 px-3">Beat / Route</th>
                  <th className="py-3 px-3">Salesperson (SR)</th>
                  <th className="py-3 px-3 text-right">Invoice Amount</th>
                  <th className="py-3 px-3 text-right">Collected Amount</th>
                  <th className="py-3 px-3 text-right">Balance Due</th>
                  <th className="py-3 px-3">Payment Mode</th>
                  <th className="py-3 px-3">Due Date</th>
                  <th className="py-3 px-3 text-center">Days Overdue</th>
                  <th className="py-3 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collectionRegisterRows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="p-8 text-center text-slate-500">
                      No orders in selected date range.
                    </td>
                  </tr>
                ) : (
                  collectionRegisterRows.map(r => (
                    <tr key={r.invoiceNo} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono text-slate-500">{r.srNo}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{r.date}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-800 whitespace-nowrap">{r.invoiceNo}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{r.outletName}</td>
                      <td className="py-2.5 px-3">{r.beatRoute}</td>
                      <td className="py-2.5 px-3 font-semibold text-indigo-700">{r.salesperson}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">₹{r.invoiceAmount.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">₹{r.collectedAmount.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-rose-700">₹{r.balanceDue.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-3">{r.paymentMode}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{r.dueDate}</td>
                      <td className="py-2.5 px-3 text-center">{r.daysOverdue}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.status === 'Paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : r.status === 'Overdue'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'item_wise' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Product / Plan Name</th>
                  <th className="py-3.5 px-4">Orders</th>
                  <th className="py-3.5 px-4">Units Sold</th>
                  <th className="py-3.5 px-4 text-right">Total Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itemWiseRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-500">
                      No item sales in selected date range.
                    </td>
                  </tr>
                ) : (
                  itemWiseRows.map(r => (
                    <tr key={r.itemName} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{r.itemName}</td>
                      <td className="py-3 px-4">{r.ordersCount}</td>
                      <td className="py-3 px-4 font-semibold">{r.units}</td>
                      <td className="py-3 px-4 text-right font-black text-slate-900">₹{r.revenue.toLocaleString('en-IN')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'route_wise' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Beat / Route</th>
                  <th className="py-3.5 px-4">Outlets / Orders</th>
                  <th className="py-3.5 px-4 text-right">Invoiced Amount</th>
                  <th className="py-3.5 px-4 text-right">Collected Amount</th>
                  <th className="py-3.5 px-4 text-right">Pending Balance</th>
                  <th className="py-3.5 px-4 text-center">Recovery %</th>
                  <th className="py-3.5 px-4">Assigned Salesperson</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routeWiseRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      No route sales in selected date range.
                    </td>
                  </tr>
                ) : (
                  routeWiseRows.map(r => (
                    <tr key={r.route} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{r.route}</td>
                      <td className="py-3 px-4">{r.ordersCount}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">₹{r.invoiced.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-700">₹{r.collected.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-semibold text-rose-700">₹{r.pending.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-center font-bold">{r.recoveryPct}%</td>
                      <td className="py-3 px-4 text-slate-700">{r.salesperson || 'Unassigned'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'executive_wise' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Salesperson (SR)</th>
                  <th className="py-3.5 px-4">Assigned Beat</th>
                  <th className="py-3.5 px-4">Outlets Covered</th>
                  <th className="py-3.5 px-4 text-right">Total Invoiced</th>
                  <th className="py-3.5 px-4 text-right">Total Collected</th>
                  <th className="py-3.5 px-4 text-right">Pending Balance</th>
                  <th className="py-3.5 px-4 text-center">Achievement %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {executiveWiseRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      No executive data in selected date range.
                    </td>
                  </tr>
                ) : (
                  executiveWiseRows.map(r => (
                    <tr key={r.executive} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-slate-900">{r.executive}</td>
                      <td className="py-3 px-4 text-slate-600">{r.beat || 'All'}</td>
                      <td className="py-3 px-4">{r.ordersCount}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">₹{r.invoiced.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-700">₹{r.collected.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-semibold text-rose-700">₹{r.pending.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-center font-bold">{r.achievementPct}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'godown_wise' && activeCompany === 'am-distributors' && (() => {
          const q = godownSearch.trim().toLowerCase();
          const filteredRows = godownSummaryRows.filter(row => {
            if (!q) return true;
            return (
              row.city.toLowerCase().includes(q) ||
              row.area.toLowerCase().includes(q) ||
              row.godown.toLowerCase().includes(q) ||
              row.fridge.toLowerCase().includes(q) ||
              row.productsList.some(p => p.name.toLowerCase().includes(q))
            );
          });
          const totalUnitsAll = filteredRows.reduce((s, r) => s + r.totalQty, 0);
          const totalValueAll = filteredRows.reduce((s, r) => s + r.stockValue, 0);
          const totalSkusAll = filteredRows.reduce((s, r) => s + r.skuCount, 0);

          return (
            <div className="p-5 sm:p-6 space-y-5">
              {/* Top KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Storage Units</div>
                  <div className="mt-1 text-xl font-black text-slate-900">{filteredRows.length}</div>
                  <div className="text-[11px] text-slate-500">Active Godown / Freezer slots</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total SKUs</div>
                  <div className="mt-1 text-xl font-black text-slate-900">{totalSkusAll}</div>
                  <div className="text-[11px] text-slate-500">Assigned catalog items</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Stock</div>
                  <div className="mt-1 text-xl font-black text-slate-900">{totalUnitsAll.toLocaleString('en-IN')} units</div>
                  <div className="text-[11px] text-slate-500">On-hand cold inventory</div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Stock Valuation</div>
                  <div className="mt-1 text-xl font-black text-emerald-800">₹{totalValueAll.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-emerald-700">Wholesale stock value</div>
                </div>
              </div>

              {/* Search & Expand Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={godownSearch}
                    onChange={e => setGodownSearch(e.target.value)}
                    placeholder="Search by city, godown, freezer, or product..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                {filteredRows.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next: Record<string, boolean> = {};
                        filteredRows.forEach(r => { next[r.key] = true; });
                        setExpandedGodowns(next);
                      }}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      Expand All
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedGodowns({})}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Collapse All
                    </button>
                  </div>
                )}
              </div>

              {/* Accordion Cards */}
              {filteredRows.length === 0 ? (
                <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-500">
                  No godown/fridge stock matching your filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRows.map(row => {
                    const isExpanded = Boolean(expandedGodowns[row.key]) || Boolean(q && row.productsList.some(p => p.name.toLowerCase().includes(q)));
                    const visibleProducts = q
                      ? row.productsList.filter(p => p.name.toLowerCase().includes(q) || row.godown.toLowerCase().includes(q) || row.city.toLowerCase().includes(q) || row.fridge.toLowerCase().includes(q))
                      : row.productsList;

                    return (
                      <div key={row.key} className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs transition-all">
                        <button
                          type="button"
                          onClick={() => setExpandedGodowns(prev => ({ ...prev, [row.key]: !prev[row.key] }))}
                          className="w-full px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white hover:bg-slate-50/80 transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-start sm:items-center gap-3">
                            <div className="mt-0.5 sm:mt-0 w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </div>
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-black text-slate-900">{row.godown}</span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                                  <Snowflake className="w-3 h-3" />
                                  {row.fridge}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                                  <MapPin className="w-3 h-3 text-slate-500" />
                                  {row.city} • {row.area}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 sm:gap-5 pl-10 md:pl-0">
                            <div className="text-left sm:text-right">
                              <div className="text-[10px] font-semibold uppercase text-slate-400">SKUs</div>
                              <div className="text-xs font-black text-slate-800">{row.skuCount}</div>
                            </div>
                            <div className="text-left sm:text-right">
                              <div className="text-[10px] font-semibold uppercase text-slate-400">Total Stock</div>
                              <div className="text-xs font-black text-slate-900">{row.totalQty.toLocaleString('en-IN')} units</div>
                            </div>
                            <div className="text-left sm:text-right">
                              <div className="text-[10px] font-semibold uppercase text-slate-400">Value</div>
                              <div className="text-xs font-black text-emerald-700">₹{row.stockValue.toLocaleString('en-IN')}</div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-700">
                              {isExpanded ? 'Hide Items' : `View ${row.productsList.length} Items`}
                            </span>
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="border-t border-slate-200 bg-slate-50/50 overflow-x-auto">
                            <table className="w-full text-left text-xs min-w-[540px]">
                              <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                                <tr>
                                  <th className="py-2.5 px-4 w-12">#</th>
                                  <th className="py-2.5 px-4">Product / SKU</th>
                                  <th className="py-2.5 px-4 text-right">Unit Rate</th>
                                  <th className="py-2.5 px-4 text-right">Available Qty</th>
                                  <th className="py-2.5 px-4 text-right">Stock Value</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200/70 bg-white">
                                {visibleProducts.map((p, idx) => (
                                  <tr key={`${row.key}-${idx}`} className="hover:bg-slate-50/80">
                                    <td className="py-2 px-4 text-slate-400 font-semibold">{idx + 1}</td>
                                    <td className="py-2 px-4 font-semibold text-slate-800">{p.name}</td>
                                    <td className="py-2 px-4 text-right text-slate-600">₹{p.unitPrice.toLocaleString('en-IN')}</td>
                                    <td className="py-2 px-4 text-right">
                                      <span className={`inline-flex px-2 py-0.5 rounded-md font-bold text-[11px] ${p.qty > 0 ? 'bg-slate-100 text-slate-800' : 'bg-rose-50 text-rose-600'}`}>
                                        {p.qty} units
                                      </span>
                                    </td>
                                    <td className="py-2 px-4 text-right font-bold text-emerald-700">₹{p.value.toLocaleString('en-IN')}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {activeTab === 'profit_loss' && (
          <div className="p-6 space-y-6">
            <h3 className="text-sm font-black text-slate-900">
              Profit &amp; Loss Statement — {companyLabel}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Total Sales Revenue</div>
                <div className="text-2xl font-black text-slate-900 mt-1">₹{periodSales.toLocaleString('en-IN')}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{filteredOrders.length} active orders</div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Total Purchase Cost</div>
                <div className="text-2xl font-black text-amber-700 mt-1">₹{periodPurchases.toLocaleString('en-IN')}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{filteredPurchases.length} purchase bills</div>
              </div>
              <div
                className={`p-4 rounded-xl border ${
                  netProfit >= 0 ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'
                }`}
              >
                <div className="text-[11px] font-bold text-slate-600 uppercase">
                  {netProfit >= 0 ? 'Net Profit' : 'Net Loss'}
                </div>
                <div className={`text-2xl font-black mt-1 ${netProfit >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                  {netProfit >= 0 ? '+' : '-'}₹{Math.abs(netProfit).toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] font-bold text-slate-600 mt-0.5">Profit Margin: {profitMargin}%</div>
              </div>
            </div>

            <div className="pt-2">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-3">
                Payment Mode Breakdown &amp; Collection Channel Analysis
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold">
                    <tr>
                      <th className="py-3 px-4">Payment Mode</th>
                      <th className="py-3 px-4">Transaction Count</th>
                      <th className="py-3 px-4 text-right">Total Collected</th>
                      <th className="py-3 px-4 text-center">% of Total Collections</th>
                      <th className="py-3 px-4 text-right">Average Ticket Size</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paymentModeRows.map(pm => (
                      <tr key={pm.mode} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-bold text-slate-900">{pm.mode}</td>
                        <td className="py-2.5 px-4">{pm.count}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700">₹{pm.collected.toLocaleString('en-IN')}</td>
                        <td className="py-2.5 px-4 text-center">{pm.sharePct}%</td>
                        <td className="py-2.5 px-4 text-right font-semibold">₹{pm.avgTicket.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
