import React, { useState, useEffect } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import {
  subscribeToPlanOrders,
  createPlanOrder,
  updatePlanOrder,
  deletePlanOrder,
  getCachedPlanOrders,
  getCachedUsers,
  getCachedTeamMembers,
  recordPlanOrderPayment
} from '../../firebase/services';
import { DocumentViewerModal } from '../../components/common/DocumentViewerModal';
import { formatIndianCurrency, formatDateIndian } from '../../utils/documentGenerator';
import { PlanOrder, BrandId, AmRoute, AmVehicle, AmSalesPerson, AdminUser, TeamMember } from '../../types';
import { db } from '../../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import { Input, TextArea, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import {
  ShoppingCart,
  Zap,
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  User,
  CreditCard,
  Receipt,
  FileText,
  Wifi,
  ChevronRight,
  RefreshCw,
  Package,
  Shield,
  Building2
} from 'lucide-react';

const MAHARASHTRA_CITIES = [
  'Chiplun',
  'Ratnagiri',
  'Sangli',
  'Kolhapur',
  'Pune',
  'Mumbai',
  'Khed',
  'Satara',
  'Other'
];

export const AdminOrdersPage: React.FC = () => {
  const { currentUser, isSuperAdmin, isInnovationsAdmin, isAmAdmin, canManageBrand } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext>();
  const [searchParams] = useSearchParams();
  const consoleParam = searchParams.get('console');
  const effectiveConsole: 'master' | 'nexalus-innovations' | 'am-distributors' =
    isAmAdmin || consoleParam === 'am-distributors' || outletCtx?.activeConsole === 'am-distributors'
      ? 'am-distributors'
      : isInnovationsAdmin || consoleParam === 'nexalus-innovations' || outletCtx?.activeConsole === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : 'master';
  const { success, error } = useToast();

  const [orders, setOrders] = useState<PlanOrder[]>(() => getCachedPlanOrders());
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');

  // Document Viewer & Payment Collection State
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docModalOrder, setDocModalOrder] = useState<PlanOrder | null>(null);
  const [docModalType, setDocModalType] = useState<'booking_slip' | 'paid_receipt'>('booking_slip');

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentCandidate, setPaymentCandidate] = useState<PlanOrder | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number | string>(0);
  const [paymentMethodSelect, setPaymentMethodSelect] = useState<'cash' | 'upi_technician' | 'card_pos' | 'bank_transfer'>('cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentCollectionDate, setPaymentCollectionDate] = useState('');
  const [paymentTrackingMode, setPaymentTrackingMode] = useState<'full' | 'partial' | 'full_paid'>('full');
  const [isRecordingPayment, setIsRecordingPayment] = useState(false);

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<PlanOrder | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<PlanOrder | null>(null);

  // Form Fields for Create / Edit
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Chiplun');
  const [pincode, setPincode] = useState('415605');
  const [providerName, setProviderName] = useState('Airtel Xstream');
  const [planName, setPlanName] = useState('Airtel Fiber Basic 40 Mbps');
  const [speed, setSpeed] = useState('40 Mbps');
  const [price, setPrice] = useState<number | string>(499);
  const [billingPeriod, setBillingPeriod] = useState('monthly');
  const [preferredSlot, setPreferredSlot] = useState('Immediate / Next Working Day');
  const [paymentMethod, setPaymentMethod] = useState<PlanOrder['paymentMethod']>('pay_on_installation');
  const [orderStatus, setOrderStatus] = useState<PlanOrder['status']>('new');
  const [orderPaymentStatus, setOrderPaymentStatus] = useState<PlanOrder['paymentStatus']>('pending');
  const [notes, setNotes] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [editingRemarkOrderId, setEditingRemarkOrderId] = useState<string | null>(null);
  const [inlineRemarkText, setInlineRemarkText] = useState('');
  const [assignedEngineer, setAssignedEngineer] = useState('');
  const [assignedRouteId, setAssignedRouteId] = useState('');
  const [assignedVehicleId, setAssignedVehicleId] = useState('');
  const [assignedSalesPersonId, setAssignedSalesPersonId] = useState('');
  const [assignedDeliveryBoyId, setAssignedDeliveryBoyId] = useState('');
  const [rechargeDate, setRechargeDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [renewalDate, setRenewalDate] = useState('');
  const [amRoutes, setAmRoutes] = useState<AmRoute[]>([]);
  const [amVehicles, setAmVehicles] = useState<AmVehicle[]>([]);
  const [amSalesPersons, setAmSalesPersons] = useState<AmSalesPerson[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<AdminUser[]>(() =>
    getCachedUsers().filter(u => u.active !== false && (u.role === 'sales_person' || u.role === 'delivery_boy'))
  );
  const [teamStaffMembers, setTeamStaffMembers] = useState<TeamMember[]>(() =>
    getCachedTeamMembers('all').filter(m => {
      const r = (m.role || '').trim().toLowerCase();
      return r === 'sales person' || r === 'delivery boy';
    })
  );

  useEffect(() => {
    try {
      const cachedSales = localStorage.getItem('nexalus_am_sales_persons');
      if (cachedSales) setAmSalesPersons(JSON.parse(cachedSales));
    } catch {}
    if (!db) return;
    Promise.all([
      getDocs(collection(db, 'am_routes')),
      getDocs(collection(db, 'am_vehicles')),
      getDocs(collection(db, 'am_sales_persons')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'team_members'))
    ])
      .then(([rSnap, vSnap, sSnap, uSnap, tSnap]) => {
        setAmRoutes(rSnap.docs.map(d => ({ id: d.id, ...d.data() } as AmRoute)));
        setAmVehicles(vSnap.docs.map(d => ({ id: d.id, ...d.data() } as AmVehicle)));
        const sList = sSnap.docs.map(d => ({ id: d.id, ...d.data() } as AmSalesPerson));
        if (sList.length > 0) {
          setAmSalesPersons(sList);
          try { localStorage.setItem('nexalus_am_sales_persons', JSON.stringify(sList)); } catch {}
        }
        const uList = uSnap.docs
          .map(d => ({ uid: d.id, ...d.data() } as AdminUser))
          .filter(u => u.active !== false && (u.role === 'sales_person' || u.role === 'delivery_boy'));
        setStaffAccounts(uList);
        const tList = tSnap.docs
          .map(d => ({ id: d.id, ...d.data() } as TeamMember))
          .filter(m => {
            const r = (m.role || '').trim().toLowerCase();
            return r === 'sales person' || r === 'delivery boy';
          });
        if (tList.length > 0) setTeamStaffMembers(tList);
      })
      .catch(() => {});
  }, []);

  const scopedSalesOptions = React.useMemo(() => {
    const scope = effectiveConsole === 'am-distributors' ? 'am-distributors' : 'nexalus-innovations';
    const userSales = staffAccounts
      .filter(u => u.role === 'sales_person' && u.assignedBrandId === scope)
      .map(u => ({ id: u.uid, name: u.displayName, phone: u.phone || '' }));
    const teamSales = teamStaffMembers
      .filter(m => (m.role || '').trim().toLowerCase() === 'sales person' && (m.companyId === scope || m.division === scope))
      .map(m => ({ id: m.id, name: m.name, phone: '' }));
    const legacySales = scope === 'am-distributors' ? amSalesPersons : [];
    const merged = new Map<string, { id: string; name: string; phone?: string }>();
    const seenNames = new Set<string>();
    userSales.forEach(s => {
      merged.set(s.id, s);
      seenNames.add(s.name.trim().toLowerCase());
    });
    legacySales.forEach(s => {
      const k = s.name.trim().toLowerCase();
      if (!seenNames.has(k)) {
        merged.set(s.id, { id: s.id, name: s.name, phone: s.phone });
        seenNames.add(k);
      }
    });
    teamSales.forEach(s => {
      const k = s.name.trim().toLowerCase();
      if (!seenNames.has(k)) {
        merged.set(s.id, s);
        seenNames.add(k);
      }
    });
    return Array.from(merged.values());
  }, [staffAccounts, teamStaffMembers, amSalesPersons, effectiveConsole]);

  const scopedDeliveryOptions = React.useMemo(() => {
    const scope = effectiveConsole === 'am-distributors' ? 'am-distributors' : 'nexalus-innovations';
    const userDeliveries = staffAccounts
      .filter(u => u.role === 'delivery_boy' && u.assignedBrandId === scope)
      .map(u => ({ id: u.uid, name: u.displayName, phone: u.phone || '' }));
    const teamDeliveries = teamStaffMembers
      .filter(m => (m.role || '').trim().toLowerCase() === 'delivery boy' && (m.companyId === scope || m.division === scope))
      .map(m => ({ id: m.id, name: m.name, phone: '' }));
    const merged = new Map<string, { id: string; name: string; phone?: string }>();
    const seenNames = new Set<string>();
    userDeliveries.forEach(d => {
      merged.set(d.id, d);
      seenNames.add(d.name.trim().toLowerCase());
    });
    teamDeliveries.forEach(d => {
      const k = d.name.trim().toLowerCase();
      if (!seenNames.has(k)) {
        merged.set(d.id, d);
        seenNames.add(k);
      }
    });
    return Array.from(merged.values());
  }, [staffAccounts, teamStaffMembers, effectiveConsole]);

  const scopedRoutes = React.useMemo(() => {
    const scope =
      effectiveConsole === 'am-distributors'
        ? 'am-distributors'
        : effectiveConsole === 'nexalus-innovations'
        ? 'nexalus-innovations'
        : 'nexalus-llp';
    return amRoutes.filter(r => {
      if (scope === 'am-distributors') {
        return r.companyId === 'am-distributors' || !r.companyId;
      }
      return r.companyId === scope;
    });
  }, [amRoutes, effectiveConsole]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live Subscription
  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = subscribeToPlanOrders((liveOrders) => {
      setOrders(liveOrders);
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const openPaymentModal = (order: PlanOrder) => {
    const orderTotal = typeof order.price === 'number'
      ? order.price
      : parseFloat(String(order.price).replace(/[^0-9.]/g, '')) || 0;
    const alreadyPaid = Number(order.paidAmount) || 0;
    const remaining = Math.max(0, Number((orderTotal - alreadyPaid).toFixed(2)));
    setPaymentCandidate(order);
    setPaymentTrackingMode(order.paymentStatus === 'paid' ? 'full_paid' : 'full');
    setPaymentAmount(remaining > 0 ? remaining : orderTotal);
    setPaymentMethodSelect('cash');
    setPaymentReference('');
    setPaymentNotes('');
    setPaymentCollectionDate(new Date().toISOString().split('T')[0]);
    setIsPaymentModalOpen(true);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentCandidate || !currentUser) return;

    const orderExpectedAmount = typeof paymentCandidate.price === 'number'
      ? paymentCandidate.price
      : parseFloat(String(paymentCandidate.price).replace(/[^0-9.]/g, '')) || 0;
    const alreadyPaid = Number(paymentCandidate.paidAmount) || 0;
    const remainingDue = Math.max(0, Number((orderExpectedAmount - alreadyPaid).toFixed(2)));
    const enteredAmount = paymentTrackingMode === 'full_paid'
      ? (remainingDue > 0 ? remainingDue : orderExpectedAmount)
      : (Number(paymentAmount) || 0);

    if (enteredAmount <= 0 && paymentCandidate.paymentStatus !== 'paid') {
      error('Validation Error', 'Please enter a valid positive collection amount.');
      return;
    }

    if (paymentTrackingMode === 'partial' && remainingDue > 0 && enteredAmount >= remainingDue) {
      // Auto-upgrade to full settlement if collected covers full remaining balance
    }

    setIsRecordingPayment(true);
    try {
      const res = await recordPlanOrderPayment(
        paymentCandidate.id,
        {
          amount: enteredAmount,
          method: paymentMethodSelect,
          reference: paymentReference.trim() || undefined,
          notes: paymentNotes.trim() || undefined,
          collectionDate: paymentCollectionDate || undefined,
          paymentType: paymentTrackingMode === 'partial' && enteredAmount < remainingDue ? 'partial' : 'full'
        },
        {
          uid: currentUser.uid,
          email: currentUser.email || 'admin@nexalus.com',
          name: currentUser.displayName || currentUser.email || 'Admin'
        }
      );

      if (res.success) {
        const updatedOrder = res.order || paymentCandidate;
        const modeLabel = updatedOrder.paymentStatus === 'paid' ? 'Full Paid' : 'Partial Payment';
        success('Payment Recorded', `${modeLabel} (₹${enteredAmount}) recorded for Order #${paymentCandidate.id}. Generating Invoice ${res.receiptNumber}...`);
        setIsPaymentModalOpen(false);
        setPaymentCandidate(null);
        // Automatically generate and open the invoice/receipt
        openDocViewer(updatedOrder, 'paid_receipt');
      } else {
        error('Error', 'Could not record payment. Please try again.');
      }
    } catch (err: any) {
      error('Payment Failed', err.message || 'Could not record payment.');
    } finally {
      setIsRecordingPayment(false);
    }
  };

  const openDocViewer = (order: PlanOrder, type: 'booking_slip' | 'paid_receipt') => {
    setDocModalOrder(order);
    setDocModalType(type);
    setDocModalOpen(true);
  };

  const handlePaymentStatusChange = async (order: PlanOrder, newStatus: 'pending' | 'paid') => {
    try {
      if (newStatus === 'paid') {
        const res = await recordPlanOrderPayment(
          order.id,
          {
            amount: typeof order.price === 'number' ? order.price : parseFloat(String(order.price)) || 0,
            method: (order.paymentMethod === 'pay_on_installation' ? 'cash' : 'online_gateway') as any,
            notes: 'Status changed to Paid via Admin Orders Table'
          },
          {
            uid: currentUser?.uid || 'admin',
            email: currentUser?.email || 'admin@nexalus.com',
            name: currentUser?.displayName || 'Administrator'
          }
        );
        if (res.success) {
          success('Payment Confirmed', `Order #${order.id} marked as PAID. Official receipt issued.`);
        }
      } else {
        await updatePlanOrder(order.id, {
          paymentStatus: 'pending'
        });
        success('Payment Updated', `Order #${order.id} marked as PAYMENT PENDING.`);
      }
    } catch (err: any) {
      error('Update Failed', err?.message || 'Could not update payment status.');
    }
  };

  const openCreateModal = () => {
    setSelectedOrder(null);
    setCustomerName('');
    setPhone('');
    setEmail('');
    setAddress('');
    const isAm = effectiveConsole === 'am-distributors';
    const isNi = effectiveConsole === 'nexalus-innovations';
    setCity(isAm ? 'Chiplun' : 'Sangli');
    setPincode(isAm ? '415605' : '416416');
    setProviderName(isAm ? 'A.M. Distributors' : isNi ? 'Nexalus Innovations' : 'Airtel Xstream');
    setPlanName(isAm ? 'Packaged Mineral Water 20L Dispenser Jar' : isNi ? '4K Ultra HD AI Security Camera' : 'Airtel Fiber Basic 40 Mbps');
    setSpeed(isAm ? 'Food-Grade 20L Sealed Can' : isNi ? 'Commercial CCTV Surveillance' : '40 Mbps');
    setPrice(isAm ? 90 : isNi ? 2499 : 499);
    setBillingPeriod(isAm || isNi ? 'Standard Procurement' : 'monthly');
    setPreferredSlot(isAm ? 'Direct Depot Dispatch' : 'Immediate / Next Working Day');
    setPaymentMethod('pay_on_installation');
    setOrderStatus('new');
    setOrderPaymentStatus('pending');
    setNotes('');
    setAdminRemarks('');
    setAssignedEngineer('');
    setAssignedRouteId('');
    setAssignedVehicleId('');
    setAssignedSalesPersonId('');
    setAssignedDeliveryBoyId('');
    setRechargeDate('');
    setExpiryDate('');
    setRenewalDate('');
    setIsCreateModalOpen(true);
  };

  const openEditModal = (order: PlanOrder) => {
    setSelectedOrder(order);
    setCustomerName(order.customerName);
    setPhone(order.phone);
    setEmail(order.email);
    setAddress(order.address);
    setCity(order.city);
    setPincode(order.pincode);
    setProviderName(order.providerName);
    setPlanName(order.planName);
    setSpeed(order.speed);
    setPrice(order.price);
    setBillingPeriod(order.billingPeriod || 'monthly');
    setPreferredSlot(order.preferredSlot || 'Immediate / Next Working Day');
    setPaymentMethod(order.paymentMethod);
    setOrderStatus(order.status);
    setOrderPaymentStatus(order.paymentStatus || 'pending');
    setRechargeDate(order.rechargeDate || '');
    setExpiryDate(order.expiryDate || '');
    setRenewalDate(order.renewalDate || '');
    setNotes(order.notes || '');
    setAdminRemarks(order.adminRemarks || '');
    setAssignedEngineer(order.assignedEngineer || '');
    setAssignedRouteId(order.assignedRouteId || '');
    setAssignedVehicleId(order.assignedVehicleId || '');
    setAssignedSalesPersonId(order.assignedSalesPersonId || '');
    setAssignedDeliveryBoyId(order.assignedDeliveryBoyId || '');
    setIsEditModalOpen(true);
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim() || !phone.trim() || !email.trim()) {
      error('Validation Error', 'Customer Name, Phone, and Email are required.');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (!/^\d{10}$/.test(cleanPhone)) {
      error('Validation Error', 'Contact Phone Number must be exactly 10 digits.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      error('Validation Error', 'Please enter a valid Email Address.');
      return;
    }

    if (!address.trim() || !city.trim() || !pincode.trim()) {
      error('Validation Error', 'Complete address, city, and pincode are required.');
      return;
    }

    if (!/^\d{6}$/.test(pincode.trim())) {
      error('Validation Error', 'PIN Code must be exactly 6 digits.');
      return;
    }

    if (Number(price) <= 0 || Number.isNaN(Number(price))) {
      error('Validation Error', 'Total Price must be greater than 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (selectedOrder) {
        // Edit Existing Order
        const updated = await updatePlanOrder(selectedOrder.id, {
          customerName: customerName.trim(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          address: address.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          providerName,
          planName,
          speed,
          price: typeof price === 'number' ? price : Number(price) || price,
          billingPeriod,
          preferredSlot,
          paymentMethod,
          paymentStatus: orderPaymentStatus,
          status: orderStatus,
          notes: notes.trim(),
          adminRemarks: adminRemarks.trim(),
          assignedEngineer: assignedEngineer.trim(),
          assignedRouteId: assignedRouteId || undefined,
          assignedRouteName: scopedRoutes.find(r => r.id === assignedRouteId)?.name || undefined,
          assignedVehicleId: effectiveConsole === 'am-distributors' ? (assignedVehicleId || undefined) : undefined,
          assignedVehicleNumber: effectiveConsole === 'am-distributors' ? (amVehicles.find(v => v.id === assignedVehicleId)?.vehicleNumber || undefined) : undefined,
          assignedSalesPersonId: assignedSalesPersonId || undefined,
          assignedSalesPersonName: scopedSalesOptions.find(s => s.id === assignedSalesPersonId)?.name || undefined,
          assignedSalesPersonPhone: scopedSalesOptions.find(s => s.id === assignedSalesPersonId)?.phone || undefined,
          assignedDeliveryBoyId: assignedDeliveryBoyId || undefined,
          assignedDeliveryBoyName: scopedDeliveryOptions.find(s => s.id === assignedDeliveryBoyId)?.name || undefined,
          assignedDeliveryBoyPhone: scopedDeliveryOptions.find(s => s.id === assignedDeliveryBoyId)?.phone || undefined,
          rechargeDate: rechargeDate || undefined,
          expiryDate: expiryDate || undefined,
          renewalDate: renewalDate || undefined
        });

        if (updated) {
          success('Order Updated', `Order #${selectedOrder.id} successfully updated.`);
          setIsEditModalOpen(false);
          setSelectedOrder(null);
        }
      } else {
        // Create New Order scoped to active company
        const assignedComp = effectiveConsole === 'am-distributors'
          ? 'am-distributors'
          : effectiveConsole === 'nexalus-innovations'
          ? 'nexalus-innovations'
          : 'nexalus-llp';
        const assignedBrand = effectiveConsole === 'am-distributors'
          ? 'am-distributors'
          : effectiveConsole === 'nexalus-innovations'
          ? 'nexalus-innovations'
          : 'nexalus';

        const created = await createPlanOrder({
          customerName: customerName.trim(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          address: address.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          providerName,
          planName,
          speed,
          price: typeof price === 'number' ? price : Number(price) || price,
          billingPeriod,
          preferredSlot,
          paymentMethod,
          status: orderStatus,
          notes: notes.trim(),
          adminRemarks: adminRemarks.trim(),
          assignedEngineer: assignedEngineer.trim(),
          assignedRouteId: assignedRouteId || undefined,
          assignedRouteName: scopedRoutes.find(r => r.id === assignedRouteId)?.name || undefined,
          assignedVehicleId: effectiveConsole === 'am-distributors' ? (assignedVehicleId || undefined) : undefined,
          assignedVehicleNumber: effectiveConsole === 'am-distributors' ? (amVehicles.find(v => v.id === assignedVehicleId)?.vehicleNumber || undefined) : undefined,
          assignedSalesPersonId: assignedSalesPersonId || undefined,
          assignedSalesPersonName: scopedSalesOptions.find(s => s.id === assignedSalesPersonId)?.name || undefined,
          assignedSalesPersonPhone: scopedSalesOptions.find(s => s.id === assignedSalesPersonId)?.phone || undefined,
          assignedDeliveryBoyId: assignedDeliveryBoyId || undefined,
          assignedDeliveryBoyName: scopedDeliveryOptions.find(s => s.id === assignedDeliveryBoyId)?.name || undefined,
          assignedDeliveryBoyPhone: scopedDeliveryOptions.find(s => s.id === assignedDeliveryBoyId)?.phone || undefined,
          rechargeDate: rechargeDate || undefined,
          expiryDate: expiryDate || undefined,
          renewalDate: renewalDate || undefined,
          brandId: assignedBrand,
          companyId: assignedComp
        });

        success('Order Created', `Order #${created.id} recorded in Firebase successfully.`);
        setIsCreateModalOpen(false);
      }
    } catch (err: any) {
      error('Save Failed', err.message || 'Could not save order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await deletePlanOrder(deleteCandidate.id);
      success('Order Deleted', `Order #${deleteCandidate.id} has been permanently deleted.`);
      setDeleteCandidate(null);
    } catch (err: any) {
      error('Delete Failed', err.message || 'Failed to delete order.');
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    success('Copied', `${label} copied to clipboard.`);
  };

  // Strictly filter orders scoped to the active company workspace
  const scopedOrders = React.useMemo(() => {
    return orders.filter((order) => {
      const orderComp = (order.companyId || '').trim();
      const orderBrand = (order.brandId || '').trim();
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

      if (effectiveConsole === 'am-distributors') {
        return !isBroadbandPlan && (orderComp === 'am-distributors' || orderComp === 'am' || orderBrand === 'am-distributors');
      }

      if (effectiveConsole === 'nexalus-innovations') {
        return !isBroadbandPlan && (orderComp === 'nexalus-innovations' || orderBrand === 'nexalus-innovations');
      }

      // Master Console: Parent Company (Nexalus Innovations LLP)
      // Always include broadband plans; exclude child company hardware/FMCG orders!
      if (isBroadbandPlan) return true;
      if (orderComp === 'am-distributors' || orderComp === 'am' || orderBrand === 'am-distributors') {
        return false;
      }
      if (orderComp === 'nexalus-innovations' || orderBrand === 'nexalus-innovations') {
        return false;
      }
      return true;
    });
  }, [orders, effectiveConsole]);

  const filteredOrders = scopedOrders.filter((order) => {
    const s = search.toLowerCase();
    const matchesSearch =
      !s ||
      order.id.toLowerCase().includes(s) ||
      order.customerName.toLowerCase().includes(s) ||
      order.phone.toLowerCase().includes(s) ||
      order.email.toLowerCase().includes(s) ||
      order.city.toLowerCase().includes(s) ||
      order.planName.toLowerCase().includes(s) ||
      order.providerName.toLowerCase().includes(s);

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'in_progress_group'
        ? ['confirmed', 'processing', 'dispatched', 'installation_scheduled'].includes(order.status)
        : statusFilter === 'active_group'
        ? ['delivered', 'activated', 'converted'].includes(order.status)
        : order.status === statusFilter);
    const matchesProvider =
      providerFilter === 'all' ||
      order.providerName.toLowerCase().includes(providerFilter.toLowerCase());

    return matchesSearch && matchesStatus && matchesProvider;
  });

  // Status Metrics based on scopedOrders
  const totalCount = scopedOrders.length;
  const newCount = scopedOrders.filter((o) => o.status === 'new').length;
  const scheduledCount = scopedOrders.filter(
    (o) => ['confirmed', 'processing', 'dispatched', 'installation_scheduled'].includes(o.status)
  ).length;
  const convertedCount = scopedOrders.filter(
    (o) => ['delivered', 'activated', 'converted'].includes(o.status)
  ).length;
  const cancelledCount = scopedOrders.filter((o) => o.status === 'cancelled').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              {effectiveConsole === 'nexalus-innovations'
                ? 'Nexalus Innovations Work Desk'
                : effectiveConsole === 'am-distributors'
                ? 'A.M. Distributors Depot Desk'
                : 'Live Broadband Provisioning Desk'}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Firebase Synced
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 mt-1">
            {effectiveConsole === 'nexalus-innovations'
              ? 'Nexalus Innovations Orders & Deployments'
              : effectiveConsole === 'am-distributors'
              ? 'A.M. Distributors Wholesale Orders'
              : 'Broadband Plan Orders & Bookings'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {effectiveConsole === 'nexalus-innovations'
              ? 'Manage commercial CCTV surveillance installations, networking hardware, and turnkey engineering orders.'
              : effectiveConsole === 'am-distributors'
              ? 'Manage packaged mineral water, commercial dairy, and cold-chain ice cream wholesale dispatch.'
              : 'Manage customer plan orders, provisioning requests, and door-to-door installation status for Nexalus Innovations LLP.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="md"
            onClick={openCreateModal}
            className="flex items-center gap-2 shadow-md shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Order</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards (Clickable Status Filters) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-2xl bg-white border text-left transition-all cursor-pointer hover:shadow-md ${
            statusFilter === 'all'
              ? 'border-slate-900 ring-2 ring-slate-900/15 shadow-sm'
              : 'border-slate-200 shadow-xs'
          }`}
        >
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Total Orders
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalCount}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">All time bookings</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'new' ? 'all' : 'new')}
          className={`p-4 rounded-2xl bg-blue-50/40 border text-left transition-all cursor-pointer hover:shadow-md ${
            statusFilter === 'new'
              ? 'border-blue-600 ring-2 ring-blue-500/25 shadow-sm'
              : 'border-blue-200 shadow-xs'
          }`}
        >
          <div className="text-[11px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            New Bookings
          </div>
          <div className="text-2xl font-black text-blue-900 mt-1">{newCount}</div>
          <div className="text-[10px] text-blue-600 mt-0.5">Awaiting optical dispatch</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'in_progress_group' ? 'all' : 'in_progress_group')}
          className={`p-4 rounded-2xl bg-amber-50/40 border text-left transition-all cursor-pointer hover:shadow-md ${
            statusFilter === 'in_progress_group'
              ? 'border-amber-600 ring-2 ring-amber-500/25 shadow-sm'
              : 'border-amber-200 shadow-xs'
          }`}
        >
          <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
            Scheduled / In-Progress
          </div>
          <div className="text-2xl font-black text-amber-900 mt-1">{scheduledCount}</div>
          <div className="text-[10px] text-amber-600 mt-0.5">Technician line pulling</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'active_group' ? 'all' : 'active_group')}
          className={`p-4 rounded-2xl bg-emerald-50/40 border text-left transition-all cursor-pointer hover:shadow-md ${
            statusFilter === 'active_group'
              ? 'border-emerald-600 ring-2 ring-emerald-500/25 shadow-sm'
              : 'border-emerald-200 shadow-xs'
          }`}
        >
          <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
            Active / Connected
          </div>
          <div className="text-2xl font-black text-emerald-900 mt-1">{convertedCount}</div>
          <div className="text-[10px] text-emerald-600 mt-0.5">Online & provisioned</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'cancelled' ? 'all' : 'cancelled')}
          className={`p-4 rounded-2xl bg-rose-50/40 border text-left transition-all cursor-pointer hover:shadow-md col-span-2 sm:col-span-1 ${
            statusFilter === 'cancelled'
              ? 'border-rose-600 ring-2 ring-rose-500/25 shadow-sm'
              : 'border-rose-200 shadow-xs'
          }`}
        >
          <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
            Cancelled
          </div>
          <div className="text-2xl font-black text-rose-900 mt-1">{cancelledCount}</div>
          <div className="text-[10px] text-rose-600 mt-0.5">Rejected or non-serviceable</div>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search booking ID, customer, phone, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-hidden focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-700 focus:outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="in_progress_group">Scheduled / In-Progress</option>
            <option value="active_group">Active / Delivered / Connected</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="dispatched">Dispatched</option>
            <option value="delivered">Delivered</option>
            <option value="installation_scheduled">Installation Scheduled</option>
            <option value="converted">Active / Connected</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {effectiveConsole === 'master' && (
            <select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-700 focus:outline-hidden"
            >
              <option value="all">All Broadband Providers</option>
              <option value="Airtel">Airtel Xstream</option>
              <option value="BSNL">BSNL Bharat Fibre</option>
              <option value="RailWire">RailWire</option>
              <option value="One Broadband">One Broadband</option>
            </select>
          )}

          {(search || statusFilter !== 'all' || providerFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setProviderFilter('all');
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-bold px-2 py-1"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading && orders.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
            <p className="text-xs font-semibold">Connecting to Firebase Plan Orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">No plan orders found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {search || statusFilter !== 'all' || providerFilter !== 'all'
                  ? 'No orders match your filter criteria. Try clearing search filters.'
                  : 'Customer plan orders placed through "Buy Now" or cart checkout will appear here in real time.'}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={openCreateModal}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Order Manually
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-extrabold text-[10px]">
                <tr>
                  <th className="px-2.5 py-3">Customer</th>
                  <th className="px-2.5 py-3">
                    {effectiveConsole === 'am-distributors' ? 'Order, Date & Amount' : 'Plan, Date & Tariff'}
                  </th>
                  <th className="px-2.5 py-3">
                    {effectiveConsole === 'am-distributors' || effectiveConsole === 'nexalus-innovations'
                      ? 'Delivery Location'
                      : 'Installation Location'}
                  </th>
                  <th className="px-2.5 py-3">Vehicle &amp; Route</th>
                  <th className="px-2.5 py-3 w-[140px]">Status</th>
                  <th className="px-2.5 py-3 w-[112px] text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const statusColors: Record<PlanOrder['status'], { bg: string; text: string; border: string }> = {
                    new: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
                    confirmed: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
                    processing: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
                    site_survey: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
                    installation_scheduled: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
                    dispatched: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
                    delivered: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
                    activated: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
                    converted: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
                    cancelled: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' }
                  };
                  const color = statusColors[order.status] || statusColors.new;

                  return (
                    <tr
                      key={order.id}
                      onClick={() => openEditModal(order)}
                      className="hover:bg-slate-50/70 transition-colors cursor-pointer align-top"
                    >
                      {/* Customer Info */}
                      <td className="px-2.5 py-3 max-w-[175px]">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{order.customerName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <a
                            href={`tel:${order.phone}`}
                            className="text-slate-600 hover:text-blue-600 flex items-center gap-1 font-semibold text-[11px]"
                            title="Call customer"
                          >
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{order.phone}</span>
                          </a>
                          <a
                            href={`https://wa.me/91${order.phone.replace(/\D/g, '').slice(-10)}?text=Hello%20${encodeURIComponent(order.customerName)},%20this%20is%20Nexalus%20Innovations%20regarding%20your%20Broadband%20Plan%20Booking%20%23${order.id}%20for%20${encodeURIComponent(order.planName)}.`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-0.5 rounded text-emerald-600 hover:bg-emerald-50 transition-colors"
                            title="Chat on WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[165px]" title={order.email}>
                          {order.email}
                        </div>
                      </td>

                      {/* Plan & Tariff / FMCG Supply + Booking Date/Time */}
                      <td className="px-2.5 py-3 max-w-[210px]">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          {order.companyId === 'am-distributors' || order.brandId === 'am-distributors' ? (
                            <Package className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          ) : order.companyId === 'nexalus-innovations' || order.brandId === 'nexalus-innovations' ? (
                            <Shield className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          ) : (
                            <Wifi className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          )}
                          <span className="line-clamp-2">
                            {order.companyId === 'am-distributors' || order.companyId === 'nexalus-innovations'
                              ? order.planName
                              : `${order.providerName} - ${order.planName}`}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px] border border-slate-200 whitespace-nowrap">
                            {order.speed || 'Standard'}
                          </span>
                          <span className="font-extrabold text-slate-900 text-[11px] whitespace-nowrap">
                            ₹{order.price} <span className="text-[10px] font-normal text-slate-500">/{order.billingPeriod || 'unit'}</span>
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1.5 font-medium whitespace-nowrap">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            }) : 'Recent'}
                          </span>
                          <span>·</span>
                          <span>
                            {order.createdAt ? new Date(order.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true
                            }) : ''}
                          </span>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="px-2.5 py-3 max-w-[165px]">
                        <div className="font-bold text-slate-800 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                          <span className="line-clamp-2">{order.city} ({order.pincode})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 max-w-[160px]" title={order.address}>
                          {order.address}
                        </div>
                      </td>

                      {/* Assigned Vehicle, Sales & Delivery */}
                      <td className="px-2.5 py-3 max-w-[165px]" onClick={e => e.stopPropagation()}>
                        <div className="space-y-1.5 text-xs">
                          {effectiveConsole === 'am-distributors' && (
                            <select
                              value={order.assignedVehicleId || ''}
                              onChange={async (e) => {
                                const vehId = e.target.value;
                                const veh = amVehicles.find(v => v.id === vehId);
                                try {
                                  await updatePlanOrder(order.id, {
                                    assignedVehicleId: veh?.id || '',
                                    assignedVehicleNumber: veh?.vehicleNumber || '',
                                    assignedRouteId: veh?.assignedRouteId || order.assignedRouteId || '',
                                    assignedRouteName: veh?.assignedRouteName || order.assignedRouteName || '',
                                    assignedEngineer: veh?.driverName
                                      ? `${veh.driverName}${veh.driverPhone ? ` (${veh.driverPhone})` : ''}`
                                      : order.assignedEngineer || ''
                                  });
                                  success(
                                    'Vehicle Assigned',
                                    veh ? `${veh.vehicleNumber} assigned to order.` : 'Vehicle unassigned.'
                                  );
                                } catch (err: any) {
                                  error('Assign Failed', err.message || 'Could not assign vehicle.');
                                }
                              }}
                              className={`text-[11px] font-bold px-2 py-1 rounded-lg border cursor-pointer outline-none w-full max-w-[148px] ${
                                order.assignedVehicleNumber
                                  ? 'bg-sky-50 text-sky-800 border-sky-200'
                                  : 'bg-slate-50 text-slate-600 border-slate-200'
                              }`}
                            >
                              <option value="">Assign Vehicle...</option>
                              {amVehicles.map(v => (
                                <option key={v.id} value={v.id}>
                                  {v.vehicleNumber} ({v.driverName})
                                </option>
                              ))}
                            </select>
                          )}
                          <select
                            value={order.assignedRouteId || ''}
                            onChange={async (e) => {
                              const rId = e.target.value;
                              const rt = scopedRoutes.find(r => r.id === rId);
                              try {
                                await updatePlanOrder(order.id, {
                                  assignedRouteId: rt?.id || '',
                                  assignedRouteName: rt?.name || ''
                                });
                                success(
                                  'Route Assigned',
                                  rt ? `${rt.name} assigned to order.` : 'Route unassigned.'
                                );
                              } catch (err: any) {
                                error('Assign Failed', err.message || 'Could not assign route.');
                              }
                            }}
                            className={`text-[11px] font-bold px-2 py-1 rounded-lg border cursor-pointer outline-none w-full max-w-[148px] ${
                              order.assignedRouteName
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            <option value="">Assign Route...</option>
                            {scopedRoutes.map(r => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.scheduleDays})
                              </option>
                            ))}
                          </select>
                          <select
                            value={order.assignedSalesPersonId || ''}
                            onChange={async (e) => {
                              const spId = e.target.value;
                              const sp = scopedSalesOptions.find(s => s.id === spId);
                              try {
                                await updatePlanOrder(order.id, {
                                  assignedSalesPersonId: sp?.id || '',
                                  assignedSalesPersonName: sp?.name || '',
                                  assignedSalesPersonPhone: sp?.phone || ''
                                });
                                success(
                                  'Sales Person Assigned',
                                  sp ? `${sp.name} assigned to order.` : 'Sales person unassigned.'
                                );
                              } catch (err: any) {
                                error('Assign Failed', err.message || 'Could not assign sales person.');
                              }
                            }}
                            className={`text-[11px] font-bold px-2 py-1 rounded-lg border cursor-pointer outline-none w-full max-w-[148px] ${
                              order.assignedSalesPersonName
                                ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            <option value="">Assign Sales...</option>
                            {scopedSalesOptions.map(sp => (
                              <option key={sp.id} value={sp.id}>
                                {sp.name}{sp.phone ? ` (${sp.phone})` : ''}
                              </option>
                            ))}
                          </select>
                          <select
                            value={order.assignedDeliveryBoyId || ''}
                            onChange={async (e) => {
                              const dbId = e.target.value;
                              const dBoy = scopedDeliveryOptions.find(s => s.id === dbId);
                              try {
                                await updatePlanOrder(order.id, {
                                  assignedDeliveryBoyId: dBoy?.id || '',
                                  assignedDeliveryBoyName: dBoy?.name || '',
                                  assignedDeliveryBoyPhone: dBoy?.phone || ''
                                });
                                success(
                                  'Delivery Boy Assigned',
                                  dBoy ? `${dBoy.name} assigned to delivery.` : 'Delivery boy unassigned.'
                                );
                              } catch (err: any) {
                                error('Assign Failed', err.message || 'Could not assign delivery boy.');
                              }
                            }}
                            className={`text-[11px] font-bold px-2 py-1 rounded-lg border cursor-pointer outline-none w-full max-w-[148px] ${
                              order.assignedDeliveryBoyName
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            <option value="">Assign Delivery...</option>
                            {scopedDeliveryOptions.map(dbUser => (
                              <option key={dbUser.id} value={dbUser.id}>
                                {dbUser.name}{dbUser.phone ? ` (${dbUser.phone})` : ''}
                              </option>
                            ))}
                          </select>
                          {order.assignedRouteName && (
                            <div className="text-[10px] font-bold text-slate-800 truncate">
                              Route: {order.assignedRouteName}
                            </div>
                          )}
                          {order.assignedSalesPersonName && (
                            <div className="text-[10px] font-medium text-indigo-700 truncate">
                              Sales: {order.assignedSalesPersonName}
                            </div>
                          )}
                          {order.assignedDeliveryBoyName && (
                            <div className="text-[10px] font-medium text-emerald-700 truncate">
                              Delivery: {order.assignedDeliveryBoyName}
                            </div>
                          )}
                          {order.assignedEngineer && (
                            <div className="text-[10px] font-medium text-emerald-700 truncate">
                              Driver: {order.assignedEngineer}
                            </div>
                          )}
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{order.preferredSlot || 'Immediate'}</span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-2.5 py-3 w-[140px]" onClick={e => e.stopPropagation()}>
                        <div className="space-y-1.5">
                          <select
                            value={order.status}
                            onChange={async (e) => {
                              const next = e.target.value as PlanOrder['status'];
                              try {
                                await updatePlanOrder(order.id, { status: next });
                                success('Status Updated', `Order #${order.id} marked as ${next.replace(/_/g, ' ')}.`);
                              } catch (err: any) {
                                error('Update Failed', err.message || 'Could not update status.');
                              }
                            }}
                            className={`w-full text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-full border cursor-pointer focus:outline-hidden ${color.bg} ${color.text} ${color.border}`}
                            title="Change Order Status"
                          >
                            <option value="new">New</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            {((order.speed || '').toLowerCase().includes('mbps') || (order.speed || '').toLowerCase().includes('gbps')) ? (
                              <>
                                <option value="installation_scheduled">Technician Scheduled</option>
                                <option value="activated">Activated</option>
                              </>
                            ) : (
                              <>
                                <option value="dispatched">Dispatched</option>
                                <option value="delivered">Delivered</option>
                              </>
                            )}
                            <option value="cancelled">Cancelled</option>
                          </select>
                          {editingRemarkOrderId === order.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={inlineRemarkText}
                                onChange={(e) => setInlineRemarkText(e.target.value)}
                                placeholder="Customer remark..."
                                className="w-36 px-2 py-1 text-[10px] border border-blue-300 rounded-md bg-white focus:outline-hidden"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  await updatePlanOrder(order.id, { adminRemarks: inlineRemarkText.trim() });
                                  setEditingRemarkOrderId(null);
                                  success('Remark Saved', 'Customer-visible remark updated.');
                                }}
                                className="px-2 py-1 text-[10px] font-bold bg-blue-600 text-white rounded-md cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingRemarkOrderId(null)}
                                className="px-1.5 py-1 text-[10px] text-slate-500 hover:text-slate-700 cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRemarkOrderId(order.id);
                                setInlineRemarkText(order.adminRemarks || '');
                              }}
                              className="text-left text-[10px] text-slate-600 hover:text-blue-700 max-w-[190px] truncate block cursor-pointer"
                              title={order.adminRemarks ? `${order.adminRemarks} (Click to edit)` : 'Click to add customer-visible remark'}
                            >
                              {order.adminRemarks ? `Note: ${order.adminRemarks} ✎` : '+ Add Remark'}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Actions (2-row compact cluster to avoid horizontal scroll) */}
                      <td className="px-2.5 py-3 w-[112px] text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPaymentModal(order)}
                            className={`w-full justify-center px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                              order.paymentStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : order.paymentStatus === 'partial'
                                ? 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
                                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                            }`}
                            title={
                              order.paymentStatus === 'paid'
                                ? 'Full Paid — View Payment & Invoice'
                                : order.paymentStatus === 'partial'
                                ? `Partial Payment (₹${order.paidAmount || 0} paid, ₹${order.balanceDue ?? 0} due) — Track Payment`
                                : 'Track Payment (Full / Partial / Full Paid)'
                            }
                          >
                            <CreditCard className="w-3 h-3 shrink-0" />
                            <span>
                              {order.paymentStatus === 'paid'
                                ? 'Full Paid'
                                : order.paymentStatus === 'partial'
                                ? 'Partial'
                                : 'Pay Track'}
                            </span>
                          </button>

                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openDocViewer(
                                  order,
                                  order.paymentStatus === 'paid' || order.paymentStatus === 'partial'
                                    ? 'paid_receipt'
                                    : 'booking_slip'
                                )
                              }
                              className={`p-1 rounded-md border transition-colors cursor-pointer ${
                                order.paymentStatus === 'paid'
                                  ? 'text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-200 hover:border-emerald-300'
                                  : order.paymentStatus === 'partial'
                                  ? 'text-amber-700 hover:text-amber-800 hover:bg-amber-50 border-amber-200 hover:border-amber-300'
                                  : 'text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 border-slate-200 hover:border-indigo-300'
                              }`}
                              title={
                                order.paymentStatus === 'paid'
                                  ? 'View / Print Paid Invoice'
                                  : order.paymentStatus === 'partial'
                                  ? 'View / Print Partial Payment Invoice'
                                  : 'View / Print Booking Slip'
                              }
                            >
                              {order.paymentStatus === 'paid' || order.paymentStatus === 'partial' ? (
                                <Receipt className="w-3.5 h-3.5" />
                              ) : (
                                <FileText className="w-3.5 h-3.5 text-indigo-600" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(order)}
                              className="p-1 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-colors cursor-pointer"
                              title="Edit Order / Change Status"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteCandidate(order)}
                              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                              title="Delete Order"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT ORDER MODAL */}
      <Modal
        isOpen={isCreateModalOpen || isEditModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setIsEditModalOpen(false);
          setSelectedOrder(null);
        }}
        title={selectedOrder ? `Edit ${effectiveConsole === 'am-distributors' ? 'Wholesale' : effectiveConsole === 'nexalus-innovations' ? 'Hardware' : 'Broadband'} Order #${selectedOrder.id}` : 'Create New Order'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveOrder} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Customer Full Name *"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rahul Patil"
              required
            />

            <Input
              label="Contact Phone Number *"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit mobile number"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Email Address *"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rahul@example.com"
              required
            />

            <Select
              label={effectiveConsole === 'am-distributors' || effectiveConsole === 'nexalus-innovations' ? 'Delivery City *' : 'Installation City *'}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              options={MAHARASHTRA_CITIES.map((c) => ({ value: c, label: c }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Input
                label={effectiveConsole === 'am-distributors' || effectiveConsole === 'nexalus-innovations' ? 'Full Delivery Address *' : 'Full Installation Address *'}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House No, Society / Bldg, Road, Landmark"
                required
              />
            </div>
            <Input
              label="PIN Code *"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="415605"
              required
            />
          </div>

          {/* Plan & Pricing / Product Configuration */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              {effectiveConsole === 'am-distributors'
                ? 'A.M. Distributors Depot FMCG Configuration'
                : effectiveConsole === 'nexalus-innovations'
                ? 'Nexalus Innovations Tech Configuration'
                : 'Broadband Plan Configuration'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label={effectiveConsole === 'master' ? 'Provider Name' : 'Company Division / Hub'}
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                options={
                  effectiveConsole === 'am-distributors'
                    ? [
                        { value: 'A.M. Distributors', label: 'A.M. Distributors Chiplun' },
                        { value: 'Mineral Water Depot', label: 'Mineral Water Depot' },
                        { value: 'Dairy & Cold Chain', label: 'Dairy & Cold Chain' },
                        { value: 'Ice Cream Logistics Hub', label: 'Ice Cream Logistics Hub' }
                      ]
                    : effectiveConsole === 'nexalus-innovations'
                    ? [
                        { value: 'Nexalus Innovations', label: 'Nexalus Innovations' },
                        { value: 'Enterprise IT & Networking', label: 'Enterprise IT & Networking' },
                        { value: 'AI CCTV & Security', label: 'AI CCTV & Security' }
                      ]
                    : [
                        { value: 'Airtel Xstream', label: 'Airtel Xstream' },
                        { value: 'BSNL Bharat Fibre', label: 'BSNL Bharat Fibre' },
                        { value: 'RailWire Broadband', label: 'RailWire Broadband' },
                        { value: 'One Broadband', label: 'One Broadband' }
                      ]
                }
              />

              <Input
                label={effectiveConsole === 'am-distributors' ? 'Order / Product Title' : effectiveConsole === 'nexalus-innovations' ? 'Product / Hardware Name' : 'Plan Name'}
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder={effectiveConsole === 'am-distributors' ? 'e.g. Wholesale Order (3 SKUs)' : 'e.g. Airtel Fiber Basic 40 Mbps'}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label={effectiveConsole === 'am-distributors' ? 'Total Units / Qty' : effectiveConsole === 'nexalus-innovations' ? 'Quantity / Spec' : 'Speed'}
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                placeholder={effectiveConsole === 'am-distributors' ? 'e.g. 4 Units' : '40 Mbps / 100 Mbps'}
                required
              />

              <Input
                label="Total Price (₹)"
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="499"
                required
              />

              <Select
                label={effectiveConsole === 'am-distributors' ? 'Supply Type' : 'Billing Period'}
                value={billingPeriod}
                onChange={(e) => setBillingPeriod(e.target.value)}
                options={[
                  { value: 'Wholesale Supply', label: 'Wholesale Supply' },
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'quarterly', label: 'Quarterly' },
                  { value: 'half-yearly', label: 'Half-Yearly' },
                  { value: 'annual', label: 'Annual' }
                ]}
              />
            </div>

            {/* Itemized Order Products Breakdown */}
            {selectedOrder?.items && selectedOrder.items.length > 0 && (
              <div className="pt-2">
                <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Ordered Items Breakdown ({selectedOrder.items.length} {selectedOrder.items.length === 1 ? 'SKU' : 'SKUs'})
                </div>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100/80 text-slate-600 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="px-3 py-2">Product / Item</th>
                        <th className="px-3 py-2 text-center">Qty</th>
                        <th className="px-3 py-2 text-right">Unit Price</th>
                        <th className="px-3 py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedOrder.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2 font-semibold text-slate-800">{item.planName}</td>
                          <td className="px-3 py-2 text-center font-bold text-slate-700">{item.quantity}</td>
                          <td className="px-3 py-2 text-right text-slate-600">₹{Number(item.unitPrice || 0).toLocaleString('en-IN')}</td>
                          <td className="px-3 py-2 text-right font-bold text-slate-900">₹{Number(item.totalPrice || 0).toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Fulfillment Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Payment Method"
              value={paymentMethod === 'online_upi' ? 'online_upi' : 'pay_on_installation'}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              options={[
                { value: 'pay_on_installation', label: 'Offline (Cash / Pay on Delivery)' },
                { value: 'online_upi', label: 'Online (UPI / Bank Transfer)' }
              ]}
            />

            <Select
              label="Preferred Slot"
              value={preferredSlot}
              onChange={(e) => setPreferredSlot(e.target.value)}
              options={[
                { value: 'Morning (6-10 AM)', label: 'Morning (6-10 AM)' },
                { value: 'Afternoon (12-4 PM)', label: 'Afternoon (12-4 PM)' },
                { value: 'Evening (4-8 PM)', label: 'Evening (4-8 PM)' },
                { value: 'Immediate / Next Working Day', label: 'Immediate / Next Working Day' },
                { value: 'Morning (09:00 AM - 01:00 PM)', label: 'Morning (09:00 AM - 01:00 PM)' },
                { value: 'Afternoon (02:00 PM - 06:00 PM)', label: 'Afternoon (02:00 PM - 06:00 PM)' },
                { value: 'Weekend Slot', label: 'Weekend Slot' }
              ]}
            />

            <Select
              label="Order Status"
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value as any)}
              options={[
                { value: 'new', label: 'New Booking' },
                { value: 'confirmed', label: 'Confirmed' },
                { value: 'processing', label: 'Processing' },
                { value: 'dispatched', label: 'Dispatched' },
                { value: 'delivered', label: 'Delivered' },
                { value: 'installation_scheduled', label: 'Installation Scheduled' },
                { value: 'converted', label: 'Active & Connected' },
                { value: 'cancelled', label: 'Cancelled' }
              ]}
            />

            <Select
              label="Payment Status"
              value={orderPaymentStatus}
              onChange={(e) => setOrderPaymentStatus(e.target.value as any)}
              options={[
                { value: 'pending', label: 'Payment Pending' },
                { value: 'partial', label: 'Partial Payment' },
                { value: 'paid', label: 'Full Paid & Confirmed' }
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Assign Delivery / Service Route"
              value={assignedRouteId}
              onChange={(e) => setAssignedRouteId(e.target.value)}
              options={[
                { value: '', label: 'Select Route (Optional)' },
                ...scopedRoutes.map(r => ({ value: r.id, label: `${r.name} (${r.scheduleDays})` }))
              ]}
            />
            {effectiveConsole === 'am-distributors' && (
              <Select
                label="Assign Cold-Chain Vehicle"
                value={assignedVehicleId}
                onChange={(e) => setAssignedVehicleId(e.target.value)}
                options={[
                  { value: '', label: 'Select Vehicle (Optional)' },
                  ...amVehicles.map(v => ({ value: v.id, label: `${v.vehicleNumber} — ${v.driverName}` }))
                ]}
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Assign Sales Person"
              value={assignedSalesPersonId}
              onChange={(e) => setAssignedSalesPersonId(e.target.value)}
              options={[
                { value: '', label: 'Select Sales Person (Optional)' },
                ...scopedSalesOptions.map(sp => ({ value: sp.id, label: `${sp.name}${sp.phone ? ` (${sp.phone})` : ''}` }))
              ]}
            />

            <Select
              label="Assign Delivery Boy"
              value={assignedDeliveryBoyId}
              onChange={(e) => setAssignedDeliveryBoyId(e.target.value)}
              options={[
                { value: '', label: 'Select Delivery Boy (Optional)' },
                ...scopedDeliveryOptions.map(dbUser => ({ value: dbUser.id, label: `${dbUser.name}${dbUser.phone ? ` (${dbUser.phone})` : ''}` }))
              ]}
            />

            <Input
              label={effectiveConsole === 'am-distributors' ? 'Driver / Contact' : 'Assigned Technician / Engineer'}
              value={assignedEngineer}
              onChange={(e) => setAssignedEngineer(e.target.value)}
              placeholder="e.g. Ramesh Kadam (+91 9158886444)"
            />

            <TextArea
              label="Internal Admin Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal notes (not shown as remark)..."
              rows={2}
            />
          </div>

          {effectiveConsole !== 'am-distributors' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Date Of Recharge"
                type="date"
                value={rechargeDate}
                onChange={(e) => setRechargeDate(e.target.value)}
              />
              <Input
                label="Date Of Expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
              <Input
                label="Renewal Date"
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
              />
            </div>
          )}

          <TextArea
            label="Customer-Visible Admin Remarks"
            value={adminRemarks}
            onChange={(e) => setAdminRemarks(e.target.value)}
            placeholder="e.g. Order packed at Chiplun depot, dispatched via morning van / Technician arriving at 11 AM..."
            rows={2}
          />

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsCreateModalOpen(false);
                setIsEditModalOpen(false);
                setSelectedOrder(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {selectedOrder ? 'Update Order' : 'Create Order'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Confirm Permanent Deletion"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to permanently delete order{' '}
            <strong className="text-slate-900 font-mono">#{deleteCandidate?.id}</strong> for{' '}
            <strong>{deleteCandidate?.customerName}</strong> ({deleteCandidate?.planName})?
          </p>
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            This action removes the record from both Firestore and local database.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteCandidate(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              Yes, Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>

      {/* PAYMENT TRACKING MODAL */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Payment Tracking & Auto-Invoice"
        subtitle={paymentCandidate ? `Order #${paymentCandidate.id} — ${paymentCandidate.customerName}` : ''}
      >
        {(() => {
          const orderTotal = paymentCandidate
            ? (typeof paymentCandidate.price === 'number'
                ? paymentCandidate.price
                : parseFloat(String(paymentCandidate.price).replace(/[^0-9.]/g, '')) || 0)
            : 0;
          const alreadyPaid = Number(paymentCandidate?.paidAmount) || (paymentCandidate?.paymentStatus === 'paid' ? orderTotal : 0);
          const remainingDue = Math.max(0, Number((orderTotal - alreadyPaid).toFixed(2)));
          const enteredNum = Number(paymentAmount) || 0;
          const projectedBalance =
            paymentTrackingMode === 'full_paid' || paymentTrackingMode === 'full'
              ? 0
              : Math.max(0, Number((remainingDue - enteredNum).toFixed(2)));

          return (
            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Order / Plan:</span>
                  <span className="text-blue-700">{paymentCandidate?.providerName} - {paymentCandidate?.planName}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Customer:</span>
                  <span className="font-semibold text-slate-900">{paymentCandidate?.customerName} ({paymentCandidate?.phone})</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery / Premises:</span>
                  <span className="text-right">{paymentCandidate?.address}, {paymentCandidate?.city} - {paymentCandidate?.pincode}</span>
                </div>
                <div className="flex justify-between text-slate-700 pt-2 border-t border-slate-200 font-extrabold text-sm">
                  <span>Total Order Amount:</span>
                  <span className="text-slate-900">₹{orderTotal.toLocaleString('en-IN')}</span>
                </div>
                {alreadyPaid > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold text-xs">
                    <span>Already Collected:</span>
                    <span>₹{alreadyPaid.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-amber-700 font-extrabold text-xs">
                  <span>Remaining Balance Due:</span>
                  <span>₹{remainingDue.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {paymentCandidate?.paymentStatus !== 'paid' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select Payment Tracking Option *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentTrackingMode('full');
                        setPaymentAmount(remainingDue > 0 ? remainingDue : orderTotal);
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        paymentTrackingMode === 'full'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Full Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentTrackingMode('partial');
                        if (Number(paymentAmount) >= remainingDue && remainingDue > 0) {
                          setPaymentAmount(Math.round(remainingDue / 2));
                        }
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        paymentTrackingMode === 'partial'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Partial Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentTrackingMode('full_paid');
                        setPaymentAmount(remainingDue > 0 ? remainingDue : orderTotal);
                      }}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        paymentTrackingMode === 'full_paid'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      Full Paid
                    </button>
                  </div>
                </div>
              )}

              {paymentCandidate?.paymentHistory && paymentCandidate.paymentHistory.length > 0 && (
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Payment History</div>
                  {paymentCandidate.paymentHistory.map((h) => (
                    <div key={h.id} className="flex items-center justify-between text-xs text-slate-700 border-t border-slate-100 pt-1">
                      <span>{new Date(h.collectedAt).toLocaleString('en-IN')} · {h.method.replace('_', ' ')} ({h.paymentType})</span>
                      <span className="font-bold text-emerald-700">₹{h.amount.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Amount Received (INR) *
                  </label>
                  <Input
                    type="number"
                    value={paymentAmount}
                    onChange={e => setPaymentAmount(e.target.value)}
                    disabled={paymentTrackingMode === 'full_paid' || paymentCandidate?.paymentStatus === 'paid'}
                    required
                  />
                  {paymentTrackingMode === 'partial' && (
                    <p className="text-[11px] font-semibold text-amber-700 mt-1">
                      Balance after this payment: ₹{projectedBalance.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Collection Date *
                  </label>
                  <Input
                    type="date"
                    value={paymentCollectionDate}
                    onChange={e => setPaymentCollectionDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Method *
                </label>
                <Select
                  value={paymentMethodSelect}
                  onChange={e => setPaymentMethodSelect(e.target.value as any)}
                  options={[
                    { value: 'cash', label: 'Cash (Collected on Delivery / Field)' },
                    { value: 'upi_technician', label: 'UPI QR Code / PhonePe / GPay' },
                    { value: 'card_pos', label: 'Card Swipe / POS Terminal' },
                    { value: 'bank_transfer', label: 'Bank Direct Transfer (NEFT/IMPS/RTGS)' }
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Transaction Reference / Cheque No / UPI UTR (Optional)
                </label>
                <Input
                  placeholder="e.g. UPI-1294819284 or CASH-REC-01"
                  value={paymentReference}
                  onChange={e => setPaymentReference(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Internal Collection Remarks (Optional)
                </label>
                <TextArea
                  placeholder="e.g. Partial advance collected / Full payment settled."
                  value={paymentNotes}
                  onChange={e => setPaymentNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                <strong>Auto-Invoice Generation:</strong> Recording as {currentUser?.displayName || currentUser?.email}.
                Once saved, the official <strong>Tax Invoice / Payment Receipt</strong> will be generated and opened automatically.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPaymentModalOpen(false)}
                  disabled={isRecordingPayment}
                >
                  Cancel
                </Button>
                {paymentCandidate?.paymentStatus === 'paid' ? (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      const target = paymentCandidate;
                      setIsPaymentModalOpen(false);
                      if (target) openDocViewer(target, 'paid_receipt');
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    Open Generated Invoice
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isRecordingPayment}
                    className="bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20"
                  >
                    {paymentTrackingMode === 'partial'
                      ? 'Save Partial Payment & Generate Invoice'
                      : 'Mark Full Paid & Generate Invoice'}
                  </Button>
                )}
              </div>
            </form>
          );
        })()}
      </Modal>

      {/* DOCUMENT VIEWER MODAL */}
      <DocumentViewerModal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        order={docModalOrder}
        documentType={docModalType}
      />
    </div>
  );
};

