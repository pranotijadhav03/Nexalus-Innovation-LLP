import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getCachedPlanOrders,
  recordPlanOrderPayment,
  subscribeToPlanOrders,
  updatePlanOrder
} from '../../firebase/services';
import { DocumentViewerModal } from '../../components/common/DocumentViewerModal';
import type { PlanOrder } from '../../types';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  IndianRupee,
  MapPin,
  Package,
  Phone,
  Route,
  Search,
  TrendingUp,
  Truck,
  UserCheck
} from 'lucide-react';

export const AdminStaffTasksPage: React.FC = () => {
  const { currentUser, isSalesPerson, isDeliveryBoy } = useAuth();
  const { success, error } = useToast();

  const [orders, setOrders] = useState<PlanOrder[]>(() => getCachedPlanOrders());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'all'>('active');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Payment Collection Modal
  const [payOrder, setPayOrder] = useState<PlanOrder | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<'cash' | 'upi_technician' | 'bank_transfer'>('cash');
  const [payNote, setPayNote] = useState('');

  // Invoice Preview Modal (for Sales Person)
  const [docOrder, setDocOrder] = useState<PlanOrder | null>(null);

  useEffect(() => {
    const unsub = subscribeToPlanOrders(setOrders);
    return () => unsub();
  }, []);

  const staffCompany: 'am-distributors' | 'nexalus-innovations' =
    currentUser?.assignedBrandId === 'am-distributors' ? 'am-distributors' : 'nexalus-innovations';

  const isDoneStatus = (st: PlanOrder['status']) =>
    st === 'delivered' || st === 'activated' || st === 'converted';

  const myTasks = useMemo(() => {
    if (!currentUser) return [];
    const uid = currentUser.uid;
    const myName = (currentUser.displayName || '').trim().toLowerCase();

    return orders
      .filter(order => {
        if (order.status === 'cancelled') return false;
        const comp = (order.companyId || order.brandId || '').trim();
        const isAmOrder = comp === 'am-distributors' || comp === 'am';
        if (staffCompany === 'am-distributors' && !isAmOrder) return false;
        if (staffCompany === 'nexalus-innovations' && isAmOrder) return false;

        if (isSalesPerson) {
          return (
            order.assignedSalesPersonId === uid ||
            (myName && (order.assignedSalesPersonName || '').trim().toLowerCase() === myName)
          );
        }
        if (isDeliveryBoy) {
          return (
            order.assignedDeliveryBoyId === uid ||
            (myName && (order.assignedDeliveryBoyName || '').trim().toLowerCase() === myName) ||
            (myName && (order.assignedEngineer || '').toLowerCase().includes(myName))
          );
        }
        return Boolean(order.assignedSalesPersonId || order.assignedDeliveryBoyId);
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, currentUser, staffCompany, isSalesPerson, isDeliveryBoy]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myTasks.filter(o => {
      if (statusFilter === 'active' && isDoneStatus(o.status)) return false;
      if (statusFilter === 'completed' && !isDoneStatus(o.status)) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.phone || '').toLowerCase().includes(q) ||
        (o.city || '').toLowerCase().includes(q) ||
        (o.assignedRouteName || '').toLowerCase().includes(q) ||
        (o.planName || '').toLowerCase().includes(q)
      );
    });
  }, [myTasks, statusFilter, search]);

  const stats = useMemo(() => {
    const active = myTasks.filter(o => !isDoneStatus(o.status)).length;
    const completed = myTasks.filter(o => isDoneStatus(o.status)).length;
    const readyPickup = myTasks.filter(o => o.status === 'new' || o.status === 'confirmed').length;
    const outForDelivery = myTasks.filter(o => o.status === 'dispatched').length;
    const totalOrderValue = myTasks.reduce((s, o) => s + (Number(o.price) || 0), 0);
    const collected = myTasks.reduce((s, o) => s + (Number(o.paidAmount) || 0), 0);
    const pendingDue = Math.max(0, totalOrderValue - collected);
    return { total: myTasks.length, active, completed, readyPickup, outForDelivery, totalOrderValue, collected, pendingDue };
  }, [myTasks]);

  const handleStatusChange = async (order: PlanOrder, nextStatus: PlanOrder['status'], remark: string) => {
    setBusyId(order.id);
    try {
      const nextHistory = [
        ...(order.statusHistory || []),
        {
          status: nextStatus,
          remark: `${remark} (by ${currentUser?.displayName || 'Staff'})`,
          updatedAt: new Date().toISOString(),
          updatedBy: currentUser?.displayName || currentUser?.email || 'Staff'
        }
      ];
      await updatePlanOrder(order.id, { status: nextStatus, statusHistory: nextHistory });
      success('Task Updated', `Order #${order.id} marked as ${nextStatus.toUpperCase()}.`);
    } catch (err: any) {
      error('Update Failed', err.message || 'Could not update order status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCollectPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payOrder) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      error('Invalid Amount', 'Please enter a valid collected amount.');
      return;
    }
    setBusyId(payOrder.id);
    try {
      await recordPlanOrderPayment(
        payOrder.id,
        {
          amount: amt,
          method: payMode,
          notes: payNote.trim() || `${isDeliveryBoy ? 'COD Delivery' : 'Sales'} collection`
        },
        {
          uid: currentUser?.uid || 'staff',
          email: currentUser?.email || 'staff@nexalus.com',
          name: currentUser?.displayName || 'Field Staff'
        }
      );
      success('Collection Recorded', `₹${amt.toLocaleString('en-IN')} logged for Order #${payOrder.id}.`);
      setPayOrder(null);
      setPayAmount('');
      setPayNote('');
    } catch (err: any) {
      error('Payment Error', err.message || 'Could not record payment.');
    } finally {
      setBusyId(null);
    }
  };

  const companyName =
    staffCompany === 'am-distributors' ? 'A.M. Distributors (Chiplun)' : 'Nexalus Innovations';

  return (
    <div className="space-y-6 pb-10">
      {/* Role-Differentiated Header */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDeliveryBoy
            ? 'bg-gradient-to-r from-sky-50 via-white to-emerald-50 border-sky-200'
            : 'bg-gradient-to-r from-amber-50 via-white to-indigo-50 border-amber-200'
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold ${
                isDeliveryBoy
                  ? 'bg-sky-600 text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              {isDeliveryBoy ? <Truck className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
              <span>{isDeliveryBoy ? 'DELIVERY & DISPATCH DESK' : 'FIELD SALES & COLLECTIONS DESK'}</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-[11px] font-bold">
              {companyName}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {isDeliveryBoy
              ? 'My Delivery Runs & COD Drops'
              : isSalesPerson
              ? 'My Sales Orders & Payment Recovery'
              : 'Field Staff — Assigned Orders & Tasks'}
          </h1>
          <p className="text-xs text-slate-600">
            Signed in as <strong>{currentUser?.displayName}</strong> ({currentUser?.email})
          </p>
        </div>
      </div>

      {/* Role-Specific KPI Cards */}
      {isDeliveryBoy ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Assigned Drops</div>
            <div className="mt-1 text-2xl font-black text-slate-900">{stats.total}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Total dispatches</div>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Ready for Pickup</div>
            <div className="mt-1 text-2xl font-black text-amber-900">{stats.readyPickup}</div>
            <div className="text-[11px] text-amber-700 mt-0.5">Awaiting dispatch</div>
          </div>
          <div className="bg-white rounded-2xl border border-sky-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Out for Delivery</div>
            <div className="mt-1 text-2xl font-black text-sky-900">{stats.outForDelivery}</div>
            <div className="text-[11px] text-sky-700 mt-0.5">Currently in transit</div>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Delivered &amp; COD</div>
            <div className="mt-1 text-2xl font-black text-emerald-800">{stats.completed}</div>
            <div className="text-[11px] text-emerald-700 mt-0.5">₹{stats.collected.toLocaleString('en-IN')} collected</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">My Sales Orders</div>
            <div className="mt-1 text-2xl font-black text-slate-900">{stats.total}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{stats.active} active pipeline</div>
          </div>
          <div className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Order Book Value</div>
            <div className="mt-1 text-2xl font-black text-indigo-900">₹{stats.totalOrderValue.toLocaleString('en-IN')}</div>
            <div className="text-[11px] text-indigo-700 mt-0.5">Total billed sales</div>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Collected Revenue</div>
            <div className="mt-1 text-2xl font-black text-emerald-800">₹{stats.collected.toLocaleString('en-IN')}</div>
            <div className="text-[11px] text-emerald-700 mt-0.5">{stats.completed} closed orders</div>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending Recovery</div>
            <div className="mt-1 text-2xl font-black text-amber-900">₹{stats.pendingDue.toLocaleString('en-IN')}</div>
            <div className="text-[11px] text-amber-700 mt-0.5">Balance to collect</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['active', 'completed', 'all'] as const).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors cursor-pointer ${
                statusFilter === tab
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab === 'active'
                ? `${isDeliveryBoy ? 'Pending Drops' : 'Open Pipeline'} (${stats.active})`
                : tab === 'completed'
                ? `${isDeliveryBoy ? 'Delivered' : 'Closed'} (${stats.completed})`
                : `All (${stats.total})`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              isDeliveryBoy
                ? 'Search address, route, customer...'
                : 'Search order ID, customer, item...'
            }
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>
      </div>

      {/* Role-Specific Task Cards */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
          <ClipboardList className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-slate-700">
            {isDeliveryBoy ? 'No deliveries assigned right now' : 'No sales orders assigned right now'}
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Orders assigned to you from Admin Orders will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTasks.map(order => {
            const totalAmt = Number(order.price) || 0;
            const paidAmt = Number(order.paidAmount) || 0;
            const balanceAmt = Math.max(0, totalAmt - paidAmt);
            const payStatus = order.paymentStatus || 'pending';
            const done = isDoneStatus(order.status);

            if (isDeliveryBoy) {
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    {/* Delivery Route & Status Banner */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-mono font-bold text-slate-500">#{order.id}</span>
                          {order.assignedRouteName && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-bold">
                              <Route className="w-3 h-3" />
                              {order.assignedRouteName}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-black text-slate-900 mt-1">{order.customerName}</h3>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                          done
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : order.status === 'dispatched'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {order.status === 'dispatched' ? 'Out for Delivery' : order.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {/* Drop Address + Map + Call + Slot */}
                    <div className="space-y-2 text-xs text-slate-700">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                          <span className="font-semibold text-slate-900">
                            {order.address}, {order.city} {order.pincode ? `(${order.pincode})` : ''}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pl-6 pt-1">
                          <a
                            href={`tel:${order.phone}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            {order.phone}
                          </a>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                          <Package className="w-3.5 h-3.5 text-slate-400" />
                          {order.planName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="w-3 h-3" />
                          {order.preferredSlot || 'Immediate'}
                        </span>
                      </div>
                    </div>

                    {/* COD vs Prepaid Strip */}
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                        balanceAmt > 0
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <span className="font-bold">
                        {balanceAmt > 0 ? 'Cash / UPI to Collect on Delivery' : 'Payment Status'}
                      </span>
                      <span className="font-black text-sm">
                        {balanceAmt > 0 ? `₹${balanceAmt.toLocaleString('en-IN')} DUE` : 'PREPAID / PAID'}
                      </span>
                    </div>
                  </div>

                  {/* Delivery Actions */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    {(order.status === 'new' || order.status === 'confirmed') && (
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        disabled={busyId === order.id}
                        onClick={() => handleStatusChange(order, 'dispatched', 'Out for delivery')}
                      >
                        <Truck className="w-3.5 h-3.5 mr-1" />
                        Start Delivery
                      </Button>
                    )}
                    {!done && (
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        disabled={busyId === order.id}
                        onClick={() => handleStatusChange(order, 'delivered', 'Delivered to customer')}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Mark Delivered
                      </Button>
                    )}
                    {balanceAmt > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === order.id}
                        onClick={() => {
                          setPayOrder(order);
                          setPayAmount(String(balanceAmt));
                        }}
                      >
                        <IndianRupee className="w-3.5 h-3.5 mr-1" />
                        Collect COD
                      </Button>
                    )}
                  </div>
                </div>
              );
            }

            // SALES PERSON CARD
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono font-bold text-slate-500">
                        {order.receiptNumber || `#${order.id}`}
                      </div>
                      <h3 className="text-base font-black text-slate-900">{order.customerName}</h3>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                        done
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : order.status === 'confirmed'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <a href={`tel:${order.phone}`} className="font-semibold text-blue-600 hover:underline">
                        {order.phone}
                      </a>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>
                        {order.city} {order.pincode ? `(${order.pincode})` : ''} — {order.address}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800">{order.planName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                      {order.assignedDeliveryBoyName && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <UserCheck className="w-3 h-3" />
                          Delivery: {order.assignedDeliveryBoyName}
                        </span>
                      )}
                      {order.assignedRouteName && (
                        <span className="inline-flex items-center gap-1 text-indigo-700 font-semibold">
                          <Route className="w-3 h-3" />
                          {order.assignedRouteName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Sales Billing & Collection Box */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Deal Value</div>
                      <div className="font-black text-slate-900 text-sm">₹{totalAmt.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Payment ({payStatus})</div>
                      <div className={`font-bold ${balanceAmt === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                        Paid ₹{paidAmt.toLocaleString('en-IN')} • Due ₹{balanceAmt.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sales Actions */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  {order.status === 'new' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={busyId === order.id}
                      onClick={() => handleStatusChange(order, 'confirmed', 'Order confirmed by sales')}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                      Confirm Sale
                    </Button>
                  )}
                  {balanceAmt > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === order.id}
                      onClick={() => {
                        setPayOrder(order);
                        setPayAmount(String(balanceAmt));
                      }}
                    >
                      <IndianRupee className="w-3.5 h-3.5 mr-1" />
                      Log Collection
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setDocOrder(order)}
                  >
                    <Eye className="w-3.5 h-3.5 mr-1" />
                    View Invoice
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Collect Payment Modal */}
      <Modal
        isOpen={Boolean(payOrder)}
        onClose={() => setPayOrder(null)}
        title={`Record Collection — #${payOrder?.id || ''}`}
        maxWidth="sm"
      >
        <form onSubmit={handleCollectPayment} className="space-y-4">
          <Input
            label="Collected Amount (₹) *"
            type="number"
            min="1"
            step="0.01"
            value={payAmount}
            onChange={e => setPayAmount(e.target.value)}
            required
          />
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Payment Mode</label>
            <select
              value={payMode}
              onChange={e => setPayMode(e.target.value as any)}
              className="w-full text-xs py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
            >
              <option value="cash">Cash</option>
              <option value="upi_technician">UPI / QR</option>
              <option value="bank_transfer">Bank Transfer / NEFT</option>
            </select>
          </div>
          <Input
            label="Remarks (Optional)"
            placeholder="Receipt ref or delivery note"
            value={payNote}
            onChange={e => setPayNote(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayOrder(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={Boolean(busyId)}>
              Save Collection
            </Button>
          </div>
        </form>
      </Modal>

      {/* Invoice / Slip Preview Modal */}
      <DocumentViewerModal
        isOpen={Boolean(docOrder)}
        onClose={() => setDocOrder(null)}
        order={docOrder}
        documentType="paid_receipt"
      />
    </div>
  );
};
