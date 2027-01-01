import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getCachedPlanOrders, subscribeToPlanOrders } from '../../firebase/services';
import { DocumentViewerModal } from '../../components/common/DocumentViewerModal';
import type { PlanOrder } from '../../types';
import {
  Building2,
  Eye,
  FileText,
  Lock,
  Receipt,
  Search,
  ShieldCheck
} from 'lucide-react';

type CaCompanyTab = 'all' | 'nexalus-llp' | 'nexalus-innovations' | 'am-distributors' | 'broadband';

function classifyOrderEntity(order: PlanOrder): Exclude<CaCompanyTab, 'all'> {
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
    pId.startsWith('railwire') ||
    pId.startsWith('one-');

  if (comp === 'am-distributors' || comp === 'am' || brand === 'am-distributors') return 'am-distributors';
  if (comp === 'nexalus-innovations' || brand === 'nexalus-innovations') return 'nexalus-innovations';
  if (isBroadband) return 'broadband';
  return 'nexalus-llp';
}

const COMPANY_TABS: Array<{ id: CaCompanyTab; label: string }> = [
  { id: 'all', label: 'All Companies' },
  { id: 'nexalus-llp', label: 'Nexalus Innovations LLP (Parent)' },
  { id: 'nexalus-innovations', label: 'Nexalus Innovations (Tech & Security)' },
  { id: 'am-distributors', label: 'A.M. Distributors (Chiplun Depot)' },
  { id: 'broadband', label: 'Internet Broadband Providers' }
];

const ENTITY_LABELS: Record<Exclude<CaCompanyTab, 'all'>, string> = {
  'nexalus-llp': 'Nexalus Innovations LLP',
  'nexalus-innovations': 'Nexalus Innovations',
  'am-distributors': 'A.M. Distributors',
  broadband: 'Broadband Providers'
};

export const AdminCaInvoicesPage: React.FC = () => {
  const { isSuperAdmin, isCA, currentUser } = useAuth();
  const [orders, setOrders] = useState<PlanOrder[]>(() => getCachedPlanOrders());
  const [companyTab, setCompanyTab] = useState<CaCompanyTab>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'partial' | 'pending'>('all');
  const [search, setSearch] = useState('');
  const [docModalOrder, setDocModalOrder] = useState<PlanOrder | null>(null);
  const [docModalType, setDocModalType] = useState<'booking_slip' | 'paid_receipt'>('paid_receipt');

  useEffect(() => {
    const unsub = subscribeToPlanOrders(setOrders);
    return () => unsub();
  }, []);

  if (!isSuperAdmin && !isCA) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-rose-200 text-center max-w-lg mx-auto space-y-4 shadow-sm my-12">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Restricted to CA &amp; Super Admin</h2>
        <p className="text-xs text-slate-600">
          Only Chartered Accountants and Super Administrators can access multi-company invoices.
        </p>
      </div>
    );
  }

  const allInvoices = useMemo(() => {
    return orders
      .filter(o => {
        if (o.status === 'cancelled') return false;
        if (o.status === 'new' && !o.receiptNumber && o.paymentStatus === 'pending') return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders]);

  const companyCounts = useMemo(() => {
    const counts: Record<CaCompanyTab, number> = {
      all: allInvoices.length,
      'nexalus-llp': 0,
      'nexalus-innovations': 0,
      'am-distributors': 0,
      broadband: 0
    };
    allInvoices.forEach(o => {
      counts[classifyOrderEntity(o)] += 1;
    });
    return counts;
  }, [allInvoices]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allInvoices.filter(o => {
      const entity = classifyOrderEntity(o);
      if (companyTab !== 'all' && entity !== companyTab) return false;
      if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false;
      if (!q) return true;
      return (
        (o.receiptNumber || '').toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.phone || '').toLowerCase().includes(q) ||
        (o.planName || '').toLowerCase().includes(q)
      );
    });
  }, [allInvoices, companyTab, paymentFilter, search]);

  const totals = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let due = 0;
    filteredInvoices.forEach(o => {
      const totalAmt = Number(o.price) || 0;
      const paidAmt =
        o.paymentStatus === 'paid'
          ? Number(o.paidAmount ?? totalAmt)
          : Number(o.paidAmount ?? o.paymentDetails?.amount ?? 0);
      billed += totalAmt;
      paid += paidAmt;
      due += Math.max(0, totalAmt - paidAmt);
    });
    return { billed, paid, due };
  }, [filteredInvoices]);

  const openOrderInvoice = (order: PlanOrder) => {
    setDocModalOrder(order);
    setDocModalType('paid_receipt');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold tracking-wide mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>READ-ONLY INVOICE REGISTER</span>
            <span className="text-emerald-600/80 font-semibold">• Signed in as {currentUser?.displayName || 'CA'}</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Receipt className="w-6 h-6 text-emerald-600" />
            <span>Company-Wise Invoices &amp; Receipts</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Inspect and download generated tax invoices, receipts, and challans across all companies.
          </p>
        </div>
      </div>

      {/* Company-Wise Panel Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
          <Building2 className="w-3.5 h-3.5" />
          <span>Select Company Panel</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {COMPANY_TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCompanyTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-2 ${
                companyTab === tab.id
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                  companyTab === tab.id ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {companyCounts[tab.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-slate-500">Total Invoiced ({filteredInvoices.length})</div>
          <div className="text-2xl font-black text-slate-900 mt-1">₹{totals.billed.toLocaleString('en-IN')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-emerald-200 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-emerald-700">Total Collected</div>
          <div className="text-2xl font-black text-emerald-800 mt-1">₹{totals.paid.toLocaleString('en-IN')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-amber-800">Pending Balance</div>
          <div className="text-2xl font-black text-amber-900 mt-1">₹{totals.due.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search invoice no, customer, phone, or item..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'paid', 'partial', 'pending'] as const).map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setPaymentFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer transition-colors ${
                paymentFilter === st
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Invoice / Receipt No.</th>
                <th className="px-4 py-3">Company / Entity</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Order / Plan</th>
                <th className="px-4 py-3">Payment Status</th>
                <th className="px-4 py-3 text-right">Invoice Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No invoices or receipts found for the selected company filter.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(o => {
                  const totalAmt = Number(o.price) || 0;
                  const paidAmt =
                    o.paymentStatus === 'paid'
                      ? Number(o.paidAmount ?? totalAmt)
                      : Number(o.paidAmount ?? o.paymentDetails?.amount ?? 0);
                  const dueAmt = Math.max(0, totalAmt - paidAmt);

                  return (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{o.createdAt?.slice(0, 10)}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {o.receiptNumber || o.id}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        {ENTITY_LABELS[classifyOrderEntity(o)]}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{o.customerName}</div>
                        <div className="text-[10px] text-slate-500">{o.phone}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-700 max-w-[200px] truncate" title={o.planName}>
                        {o.planName}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            o.paymentStatus === 'paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : o.paymentStatus === 'partial'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        ₹{totalAmt.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700">
                        ₹{paidAmt.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-amber-700">
                        ₹{dueAmt.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openOrderInvoice(o)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View / PDF</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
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
