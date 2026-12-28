import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Package, ShoppingBag, FileText, Wrench, ShoppingCart,
  Truck, Plus, Minus, Search, X, AlertTriangle, Download, User, Save,
  MessageSquare, Send, Clock
} from 'lucide-react';
import { AdminUser, PlanOrder, Product, AmSupportTicket } from '../../types';
import { DocumentViewerModal } from '../common/DocumentViewerModal';
import { db } from '../../firebase/config';
import { collection, addDoc, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import {
  getCachedProducts,
  subscribeToProducts,
  createPlanOrder,
  subscribeToCustomerPlanOrders,
  getScopedPlanCart,
  addToPlanCart,
  removeFromPlanCart,
  clearPlanCart,
  updateCustomerProfile,
  createAdminNotification
} from '../../firebase/services';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { toCamelTitleCase } from '../../utils/textFormat';

interface AmRetailerDashboardProps {
  currentUser: AdminUser;
  orders: PlanOrder[];
  products: Product[];
  onLogout: () => void;
}

export const AmRetailerDashboard: React.FC<AmRetailerDashboardProps> = ({
  currentUser,
  orders: initialOrders,
  products: propProducts
}) => {
  const { success, error } = useToast();
  const { refreshUserProfile } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'catalog' | 'orders' | 'invoices' | 'support' | 'profile'>('catalog');
  const [ticketReplyText, setTicketReplyText] = useState<Record<string, string>>({});
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);

  // Live Products (all A.M. Distributors products from Admin Panel / Landing Page)
  const [liveProducts, setLiveProducts] = useState<Product[]>(() => {
    const cached = getCachedProducts('am-distributors');
    return cached.length > 0 ? cached : propProducts;
  });

  useEffect(() => {
    const unsub = subscribeToProducts((allProds) => {
      const filtered = allProds.filter(
        p => (p.brandId === 'am-distributors' || p.companyId === 'am-distributors') && p.published !== false
      );
      setLiveProducts(filtered);
    });
    return () => unsub();
  }, []);

  // Live Orders synced with Admin Panel status changes
  const [liveOrders, setLiveOrders] = useState<PlanOrder[]>(initialOrders);
  useEffect(() => {
    const unsub = subscribeToCustomerPlanOrders(
      currentUser.uid,
      currentUser.email,
      (fetched) => {
        const unique = fetched.filter(
          (o, idx, arr) => arr.findIndex(x => x.id === o.id) === idx
        );
        setLiveOrders(unique);
      }
    );
    return () => unsub();
  }, [currentUser.uid, currentUser.email]);

  // Catalog Search & Category Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});

  // Order Cart Drawer (synced with shared A.M. Distributors cart)
  const [cart, setCart] = useState<Array<{ product: Product; quantity: number }>>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Open drawer when ?section=my_cart is visited or navbar cart icon is clicked
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('section') === 'my_cart') {
      setIsCartOpen(true);
    }
  }, [location.search]);

  useEffect(() => {
    const openDrawer = () => setIsCartOpen(true);
    window.addEventListener('am_open_retailer_cart_drawer', openDrawer);
    return () => window.removeEventListener('am_open_retailer_cart_drawer', openDrawer);
  }, []);

  // Hydrate & sync retailer cart with shared scoped plan cart (so navbar cart badge & items match)
  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const scoped = getScopedPlanCart('am-distributors', currentUser.uid);
        setCart(
          scoped.map(ci => {
            const matched = liveProducts.find(p => p.id === ci.planId);
            const fallbackProduct: Product = {
              id: ci.planId || ci.id,
              name: ci.planName,
              slug: (ci.planId || ci.id).toLowerCase(),
              price: ci.unitPrice ?? (Number(ci.price) || 0) / (ci.quantity || 1),
              brandId: 'am-distributors',
              companyId: 'am-distributors',
              categoryId: '',
              categoryName: 'Wholesale Supply',
              description: '',
              specifications: {},
              images: [],
              availability: 'in_stock',
              featured: false,
              published: true,
              createdAt: ci.addedAt || new Date().toISOString(),
              updatedAt: ci.addedAt || new Date().toISOString()
            };
            return { product: matched || fallbackProduct, quantity: ci.quantity || 1 };
          })
        );
      } catch {}
    };
    syncFromStorage();
    window.addEventListener('nexalus_plan_cart_updated', syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener('nexalus_plan_cart_updated', syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, [currentUser.uid, liveProducts]);
  const [preferredSlot, setPreferredSlot] = useState('Morning (6-10 AM)');
  const [paymentMode, setPaymentMode] = useState<'online' | 'offline'>('offline');
  const [orderNotes, setOrderNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<PlanOrder | null>(null);

  // Freezer / Stock Support Tickets
  const [tickets, setTickets] = useState<AmSupportTicket[]>([]);
  const [ticketType, setTicketType] = useState<'freezer_repair' | 'damaged_stock' | 'custom'>('freezer_repair');
  const [customIssueType, setCustomIssueType] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const unreadSupportCount = tickets.filter(t => t.retailerUnread).length;

  // Editable Retailer Profile State
  const [profBusinessName, setProfBusinessName] = useState(currentUser.businessName || '');
  const [profDisplayName, setProfDisplayName] = useState(currentUser.displayName || '');
  const [profPhone, setProfPhone] = useState(currentUser.phone || '');
  const [profGstin, setProfGstin] = useState(currentUser.gstin || '');
  const [profAddress, setProfAddress] = useState(currentUser.deliveryAddress?.address || '');
  const [profCity, setProfCity] = useState(currentUser.city || currentUser.deliveryAddress?.city || '');
  const [profPincode, setProfPincode] = useState(currentUser.deliveryAddress?.postcode || '');
  const [profState, setProfState] = useState(currentUser.deliveryAddress?.state || 'Maharashtra');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setProfBusinessName(currentUser.businessName || '');
    setProfDisplayName(currentUser.displayName || '');
    setProfPhone(currentUser.phone || '');
    setProfGstin(currentUser.gstin || '');
    setProfAddress(currentUser.deliveryAddress?.address || '');
    setProfCity(currentUser.city || currentUser.deliveryAddress?.city || '');
    setProfPincode(currentUser.deliveryAddress?.postcode || '');
    setProfState(currentUser.deliveryAddress?.state || 'Maharashtra');
  }, [currentUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profBusinessName.trim() || !profPhone.trim() || !profCity.trim()) {
      error('Required Fields', 'Please enter Business Name, Phone, and City.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateCustomerProfile(currentUser.uid, {
        businessName: profBusinessName.trim(),
        displayName: profDisplayName.trim() || profBusinessName.trim(),
        phone: profPhone.trim(),
        gstin: profGstin.trim().toUpperCase(),
        city: profCity.trim(),
        companyScope: 'am-distributors',
        deliveryAddress: {
          address: profAddress.trim(),
          city: profCity.trim(),
          postcode: profPincode.trim(),
          state: profState.trim() || 'Maharashtra',
          country: currentUser.deliveryAddress?.country || 'India'
        }
      });
      await refreshUserProfile();
      success('Profile Updated', 'Your retailer business & delivery details have been saved.');
    } catch (err: any) {
      error('Update Failed', err.message || 'Could not save retailer profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const amProducts = useMemo(() => {
    return liveProducts.filter(
      p => (p.brandId === 'am-distributors' || p.companyId === 'am-distributors') && p.published !== false
    );
  }, [liveProducts]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    amProducts.forEach(p => {
      if (p.categoryName) set.add(p.categoryName);
    });
    return Array.from(set);
  }, [amProducts]);

  const filteredProducts = useMemo(() => {
    return amProducts.filter(p => {
      const matchesCat = selectedCategory === 'all' || p.categoryName === selectedCategory;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q) ||
        (p.modelNumber || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [amProducts, selectedCategory, searchTerm]);

  useEffect(() => {
    const loadTickets = async () => {
      if (!db) return;
      try {
        const q = query(collection(db, 'am_support_tickets'), where('userId', '==', currentUser.uid));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AmSupportTicket));
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setTickets(list);
      } catch (err) {
        console.warn('Could not load support tickets:', err);
      }
    };
    loadTickets();
  }, [currentUser.uid]);

  const adjustQty = (productId: string, delta: number) => {
    setQtyMap(prev => ({
      ...prev,
      [productId]: Math.max(1, (prev[productId] || 1) + delta)
    }));
  };

  const handleAddToCart = (product: Product) => {
    const qty = qtyMap[product.id] || 1;
    addToPlanCart(
      {
        planId: product.id,
        planName: product.name,
        providerName: 'A.M. Distributors Chiplun',
        speed: 'Wholesale Supply',
        price: (Number(product.price) || 0) * qty,
        unitPrice: Number(product.price) || 0,
        quantity: qty,
        billingPeriod: 'Wholesale Supply',
        companyId: 'am-distributors',
        brandId: 'am-distributors'
      },
      currentUser.uid
    );
    success('Added to Order Cart', `${qty} x ${product.name}`);
  };

  const cartTotalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotalAmount = cart.reduce((sum, item) => sum + (Number(item.product.price) || 0) * item.quantity, 0);

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    setPlacingOrder(true);
    try {
      const orderItems = cart.map(c => ({
        planId: c.product.id,
        planName: c.product.name,
        providerName: 'A.M. Distributors Chiplun',
        quantity: c.quantity,
        unitPrice: Number(c.product.price) || 0,
        totalPrice: (Number(c.product.price) || 0) * c.quantity
      }));

      const created = await createPlanOrder({
        authUid: currentUser.uid,
        planName:
          orderItems.length === 1
            ? `${orderItems[0].planName} (${orderItems[0].quantity})`
            : `Wholesale Order (${orderItems.length} SKUs)`,
        providerName: 'A.M. Distributors Chiplun',
        speed: `${cartTotalCount} Units`,
        price: cartTotalAmount,
        quantity: cartTotalCount,
        currency: 'INR',
        billingPeriod: 'Wholesale Supply',
        brandId: 'am-distributors',
        companyId: 'am-distributors',
        customerName: currentUser.businessName || currentUser.displayName,
        phone: currentUser.phone || '',
        email: currentUser.email,
        address: currentUser.deliveryAddress?.address || '',
        city: currentUser.city || currentUser.deliveryAddress?.city || '',
        pincode: currentUser.deliveryAddress?.postcode || '',
        preferredSlot,
        paymentMethod: paymentMode === 'online' ? 'online_upi' : 'pay_on_installation',
        status: 'new',
        items: orderItems,
        notes: orderNotes.trim() || 'B2B Retailer Portal Order'
      });

      setLiveOrders(prev => (prev.some(o => o.id === created.id) ? prev : [created, ...prev]));
      clearPlanCart('am-distributors', currentUser.uid);
      setCart([]);
      setOrderNotes('');
      setIsCartOpen(false);
      setActiveTab('orders');
      success('Order Placed!', 'Your wholesale order has been sent to A.M. Distributors Admin.');
    } catch (err: any) {
      error('Order Failed', err.message || 'Could not place order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ticketType === 'custom' && !customIssueType.trim()) {
      error('Required', 'Please enter your custom issue type.');
      return;
    }
    if (!ticketDesc.trim()) {
      error('Required', 'Please describe the issue.');
      return;
    }
    setSubmittingTicket(true);
    try {
      const now = new Date().toISOString();
      const actorName = currentUser.businessName || currentUser.displayName || 'Retailer';
      const payload: Omit<AmSupportTicket, 'id'> = {
        userId: currentUser.uid,
        businessName: actorName,
        type: ticketType,
        ...(ticketType === 'custom' ? { customIssueType: customIssueType.trim() } : {}),
        description: ticketDesc.trim(),
        status: 'open',
        createdAt: now,
        updatedAt: now,
        retailerUnread: false,
        statusHistory: [
          {
            status: 'open',
            timestamp: now,
            by: actorName,
            note: 'Ticket raised by retailer'
          }
        ],
        messages: []
      };
      let createdTicketId = `tkt-${Date.now()}`;
      if (db) {
        const ref = await addDoc(collection(db, 'am_support_tickets'), payload);
        createdTicketId = ref.id;
        setTickets(prev => [{ id: ref.id, ...payload }, ...prev]);
      }
      const issueLabel = ticketType === 'custom'
        ? customIssueType.trim()
        : ticketType === 'freezer_repair'
        ? 'Freezer Repair'
        : 'Damaged Stock';
      await createAdminNotification({
        type: 'support_ticket',
        title: 'New Retailer Support Ticket',
        message: `${actorName} raised ${issueLabel}: ${ticketDesc.trim().slice(0, 90)}`,
        orderId: createdTicketId,
        companyId: 'am-distributors',
        brandId: 'am-distributors'
      }).catch(() => {});
      setCustomIssueType('');
      setTicketDesc('');
      success('Ticket Submitted', 'Support request has been sent to A.M. Distributors.');
    } catch (err: any) {
      error('Failed', err.message || 'Could not submit support ticket.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handleSendTicketReply = async (ticket: AmSupportTicket) => {
    const text = (ticketReplyText[ticket.id] || '').trim();
    if (!text) return;
    setSendingReplyId(ticket.id);
    try {
      const now = new Date().toISOString();
      const newMsg = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'retailer' as const,
        senderName: currentUser.businessName || currentUser.displayName || 'Retailer',
        text,
        timestamp: now
      };
      const updatedMessages = [...(ticket.messages || []), newMsg];
      if (db) {
        await updateDoc(doc(db, 'am_support_tickets', ticket.id), {
          messages: updatedMessages,
          updatedAt: now
        });
      }
      setTickets(prev =>
        prev.map(t => (t.id === ticket.id ? { ...t, messages: updatedMessages, updatedAt: now } : t))
      );
      setTicketReplyText(prev => ({ ...prev, [ticket.id]: '' }));
    } catch (err: any) {
      error('Reply Failed', err.message || 'Could not send message.');
    } finally {
      setSendingReplyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Retailer Header (No Logout button here; navbar handles user menu) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-lg">
            {(currentUser.businessName || currentUser.displayName || 'R').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">
                {currentUser.businessName || currentUser.displayName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                Approved Retailer
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {currentUser.gstin ? `GSTIN: ${currentUser.gstin} • ` : ''}
              {currentUser.city ? `City: ${currentUser.city} • ` : ''}
              {currentUser.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold cursor-pointer"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Order Cart ({cartTotalCount})</span>
        </button>
      </div>

      {/* 5 Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: 'catalog', label: 'Order Catalog', icon: Package },
          { id: 'orders', label: 'My Orders & Processing', icon: ShoppingBag },
          { id: 'invoices', label: 'GST Invoices', icon: FileText },
          { id: 'support', label: 'Freezer Support', icon: Wrench },
          { id: 'profile', label: 'My Profile', icon: User }
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={async () => {
                setActiveTab(tab.id as any);
                if (tab.id === 'support' && unreadSupportCount > 0) {
                  const unreadIds = tickets.filter(t => t.retailerUnread).map(t => t.id);
                  setTickets(prev => prev.map(t => (t.retailerUnread ? { ...t, retailerUnread: false } : t)));
                  if (db) {
                    await Promise.all(
                      unreadIds.map(id => updateDoc(doc(db!, 'am_support_tickets', id), { retailerUnread: false }))
                    ).catch(() => {});
                  }
                }
              }}
              className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              {tab.id === 'support' && unreadSupportCount > 0 && (
                <span
                  className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none"
                  title={`${unreadSupportCount} ticket update(s) or admin message(s)`}
                >
                  {unreadSupportCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Order Catalog */}
      {activeTab === 'catalog' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search SKUs, flavors, categories..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {filteredProducts.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No products available in catalog yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map(p => {
                const qty = qtyMap[p.id] || 1;
                return (
                  <div key={p.id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between bg-slate-50/30">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          {p.categoryName}
                        </span>
                        {p.modelNumber && (
                          <span className="text-[10px] font-mono text-slate-400">{p.modelNumber}</span>
                        )}
                      </div>
                      {p.images?.[0] && (
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="w-full h-36 object-cover rounded-lg mb-3 bg-white border border-slate-100"
                        />
                      )}
                      <h3 className="font-bold text-slate-900">{p.name}</h3>
                      {p.description && !p.description.startsWith('Added via Purchase Bill') && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-base font-black text-slate-900">
                          {p.price ? `₹${p.price}` : 'Quote on Request'}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg">
                          {p.stockQuantity !== undefined ? `Stock: ${p.stockQuantity}` : 'In Stock'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center border border-slate-200 rounded-lg bg-white">
                          <button
                            type="button"
                            onClick={() => adjustQty(p.id, -1)}
                            className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-bold text-slate-900">{qty}</span>
                          <button
                            type="button"
                            onClick={() => adjustQty(p.id, 1)}
                            className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddToCart(p)}
                          className="flex-1 py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                        >
                          Add to Order
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: My Orders & Processing */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">My Orders &amp; Processing</h2>
            <p className="text-xs text-slate-500 mt-0.5">Live status updates from A.M. Distributors Admin.</p>
          </div>
          {liveOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No orders placed yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-bold">
                  <tr>
                    <th className="px-6 py-3">Order ID</th>
                    <th className="px-6 py-3">Date &amp; Slot</th>
                    <th className="px-6 py-3">Items / Qty</th>
                    <th className="px-6 py-3">Total</th>
                    <th className="px-6 py-3">Route &amp; Vehicle</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {liveOrders.map(o => (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-bold text-slate-900">{o.id}</td>
                      <td className="px-6 py-4 text-slate-600">
                        <div>{new Date(o.createdAt).toLocaleDateString()}</div>
                        {o.preferredSlot && <div className="text-xs text-slate-400">{o.preferredSlot}</div>}
                      </td>
                      <td className="px-6 py-4 text-slate-700">{o.quantity || o.items?.length || 1}</td>
                      <td className="px-6 py-4 font-bold text-slate-900">₹{o.price}</td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {o.assignedRouteName || o.assignedVehicleNumber || o.assignedEngineer ? (
                          <div className="space-y-0.5">
                            {o.assignedRouteName && (
                              <div className="font-semibold text-slate-800">{o.assignedRouteName}</div>
                            )}
                            {o.assignedVehicleNumber && (
                              <div className="text-sky-600 flex items-center gap-1 font-semibold">
                                <Truck className="w-3 h-3" /> {o.assignedVehicleNumber}
                              </div>
                            )}
                            {o.assignedEngineer && (
                              <div className="text-emerald-700 font-medium">
                                Tech/Driver: {o.assignedEngineer}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Pending Dispatch</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 capitalize">
                          {o.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {o.status !== 'new' && o.status !== 'cancelled' ? (
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(o)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" /> Invoice PDF
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">On Confirmation</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: GST Invoices */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">GST Invoices</h2>
          {liveOrders.length === 0 ? (
            <p className="text-sm text-slate-500">No invoices available yet.</p>
          ) : (
            <div className="space-y-3">
              {liveOrders.map(o => (
                <div key={o.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-xl">
                  <div>
                    <div className="font-bold text-slate-900">Invoice #{o.receiptNumber || o.id}</div>
                    <div className="text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString()} • ₹{o.price}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-700 capitalize">
                      Order: {o.status.replace(/_/g, ' ')}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      o.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      Payment: {o.paymentStatus.toUpperCase()}
                    </span>
                    {o.status !== 'new' && o.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(o)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Freezer Support */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Raise Freezer / Stock Support Ticket</h2>
            <form onSubmit={handleSubmitTicket} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Issue Type</label>
                <select
                  value={ticketType}
                  onChange={e => setTicketType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="freezer_repair">Deep Freezer Repair / Cooling Issue</option>
                  <option value="damaged_stock">Damaged / Melted Stock Claim</option>
                  <option value="custom">Custom Issue (Type Your Own)</option>
                </select>
              </div>
              {ticketType === 'custom' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Custom Issue Type *</label>
                  <input
                    type="text"
                    required
                    value={customIssueType}
                    onChange={e => setCustomIssueType(e.target.value)}
                    placeholder="e.g. Billing Discrepancy, Late Route Delivery, Door Seal..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={4}
                  value={ticketDesc}
                  onChange={e => setTicketDesc(e.target.value)}
                  placeholder="Describe the freezer issue or damaged stock details..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingTicket}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> {submittingTicket ? 'Submitting...' : 'Submit Support Ticket'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">My Support Tickets</h2>
            {tickets.length === 0 ? (
              <p className="text-sm text-slate-500">No support tickets raised yet.</p>
            ) : (
              <div className="space-y-4">
                {tickets.map(t => (
                  <div key={t.id} className="p-4 border border-slate-200 rounded-xl space-y-3 bg-slate-50/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase text-slate-800 flex items-center gap-1.5">
                        {t.type === 'freezer_repair' ? <Wrench className="w-3.5 h-3.5 text-sky-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                        {t.type === 'custom' ? (t.customIssueType || 'Custom Issue') : t.type.replace('_', ' ')}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                        t.status === 'resolved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : t.status === 'in_progress'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {t.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700">{t.description}</p>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Raised: <strong className="text-slate-700">{new Date(t.createdAt).toLocaleString('en-IN')}</strong>
                      </span>
                      {t.resolvedAt && (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Clock className="w-3 h-3" />
                          Resolved: <strong>{new Date(t.resolvedAt).toLocaleString('en-IN')}</strong>
                        </span>
                      )}
                    </div>

                    {t.statusHistory && t.statusHistory.length > 0 && (
                      <div className="bg-white rounded-lg border border-slate-200 p-2.5 space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status History</div>
                        {t.statusHistory.map((log, i) => (
                          <div key={i} className="flex items-center justify-between text-[11px] text-slate-600">
                            <span className="capitalize font-semibold">{log.status.replace('_', ' ')}{log.by ? ` · ${log.by}` : ''}</span>
                            <span className="text-slate-400">{new Date(log.timestamp).toLocaleString('en-IN')}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Ticket Chat & Admin Remarks */}
                    <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> Conversation &amp; Admin Remarks ({t.messages?.length || 0})
                      </div>
                      {t.messages && t.messages.length > 0 ? (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {t.messages.map(m => (
                            <div
                              key={m.id}
                              className={`p-2.5 rounded-lg text-xs ${
                                m.sender === 'admin'
                                  ? 'bg-sky-50 border border-sky-200 text-slate-800 mr-6'
                                  : 'bg-slate-100 border border-slate-200 text-slate-800 ml-6'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold mb-0.5">
                                <span className={m.sender === 'admin' ? 'text-sky-700' : 'text-slate-700'}>
                                  {m.senderName} ({m.sender === 'admin' ? 'Admin' : 'You'})
                                </span>
                                <span className="text-slate-400 font-normal">{new Date(m.timestamp).toLocaleString('en-IN')}</span>
                              </div>
                              <p>{m.text}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">No remarks or messages yet.</p>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={ticketReplyText[t.id] || ''}
                          onChange={e => setTicketReplyText(prev => ({ ...prev, [t.id]: e.target.value }))}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSendTicketReply(t);
                            }
                          }}
                          placeholder="Write a message or follow-up to Admin..."
                          className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-900"
                        />
                        <button
                          type="button"
                          disabled={sendingReplyId === t.id || !(ticketReplyText[t.id] || '').trim()}
                          onClick={() => handleSendTicketReply(t)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Send className="w-3 h-3" /> Send
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Editable Retailer My Profile */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-3xl">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Retailer Business Profile</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Update your shop/outlet details, GSTIN, contact phone, and cold-chain delivery address.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
              Approved Retailer
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Shop / Business Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={profBusinessName}
                  onChange={e => setProfBusinessName(toCamelTitleCase(e.target.value))}
                  placeholder="e.g. Patel Supermart"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Owner / Contact Name
                </label>
                <input
                  type="text"
                  value={profDisplayName}
                  onChange={e => setProfDisplayName(toCamelTitleCase(e.target.value))}
                  placeholder="e.g. Rahul Patel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mobile / WhatsApp <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={profPhone}
                  onChange={e => setProfPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  GSTIN (Optional)
                </label>
                <input
                  type="text"
                  value={profGstin}
                  onChange={e => setProfGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm uppercase focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email || ''}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Delivery Address
              </label>
              <input
                type="text"
                value={profAddress}
                onChange={e => setProfAddress(toCamelTitleCase(e.target.value))}
                placeholder="Shop No, Market Road, Landmark"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  City <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={profCity}
                  onChange={e => setProfCity(toCamelTitleCase(e.target.value))}
                  placeholder="e.g. Chiplun"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  PIN Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={profPincode}
                  onChange={e => setProfPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="e.g. 415605"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={profState}
                  onChange={e => setProfState(toCamelTitleCase(e.target.value))}
                  placeholder="Maharashtra"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Order Cart Slide-Over Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/50 flex justify-end">
          <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Wholesale Order Cart ({cartTotalCount})</h3>
              <button onClick={() => setIsCartOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {cart.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-10">Your order cart is empty.</p>
              ) : (
                cart.map(item => (
                  <div key={item.product.id} className="p-3 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-slate-900">{item.product.name}</div>
                      <div className="text-xs text-slate-500">
                        {item.quantity} x ₹{item.product.price || 0} = ₹{(Number(item.product.price) || 0) * item.quantity}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        const scoped = getScopedPlanCart('am-distributors', currentUser.uid);
                        const target = scoped.find(ci => ci.planId === item.product.id || ci.id === item.product.id);
                        if (target) {
                          removeFromPlanCart(target.id, currentUser.uid);
                        } else {
                          setCart(prev => prev.filter(c => c.product.id !== item.product.id));
                        }
                      }}
                      className="text-xs font-bold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}

              {cart.length > 0 && (
                <div className="pt-4 space-y-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Delivery Slot</label>
                    <select
                      value={preferredSlot}
                      onChange={e => setPreferredSlot(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    >
                      <option value="Morning (6-10 AM)">Morning (6-10 AM)</option>
                      <option value="Afternoon (12-4 PM)">Afternoon (12-4 PM)</option>
                      <option value="Evening (4-8 PM)">Evening (4-8 PM)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Payment Mode</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMode('online')}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                          paymentMode === 'online'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        Online
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMode('offline')}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                          paymentMode === 'offline'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        Offline
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Order Notes (Optional)</label>
                    <input
                      type="text"
                      value={orderNotes}
                      onChange={e => setOrderNotes(e.target.value)}
                      placeholder="Any delivery or cold-chain instructions..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-slate-200 space-y-3 bg-slate-50">
                <div className="flex items-center justify-between text-base font-black text-slate-900">
                  <span>Estimated Total</span>
                  <span>₹{cartTotalAmount.toLocaleString('en-IN')}</span>
                </div>
                <button
                  type="button"
                  disabled={placingOrder}
                  onClick={handlePlaceOrder}
                  className="w-full py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {placingOrder ? 'Placing Order...' : 'Place Wholesale Order'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {invoiceOrder && (
        <DocumentViewerModal
          isOpen={!!invoiceOrder}
          onClose={() => setInvoiceOrder(null)}
          order={invoiceOrder}
          documentType={invoiceOrder.paymentStatus === 'paid' ? 'paid_receipt' : 'booking_slip'}
        />
      )}
    </div>
  );
};
