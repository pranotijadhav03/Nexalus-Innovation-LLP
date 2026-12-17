import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  subscribeToEnquiries,
  createManualEnquiry,
  updateEnquiryStatus,
  promoteEnquiryToOrder,
  deleteEnquiry,
  getUsers,
  getCachedUsers
} from '../../firebase/services';
import { Enquiry, EnquiryStatus, AdminUser, BrandId } from '../../types';
import { Input, TextArea, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { BrandBadge } from '../../components/common/BrandBadge';
import {
  Inbox,
  ShoppingCart,
  Plus,
  Zap,
  Search,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  MapPin,
  Calendar,
  UserCheck
} from 'lucide-react';

function enquiryWebsite(enquiry: Enquiry) {
  if (enquiry.websiteId === 'corporate' || enquiry.websiteId === 'nexalus-innovations' || enquiry.websiteId === 'am-distributors') {
    return enquiry.websiteId;
  }
  if (enquiry.brandId === 'am-distributors') return 'am-distributors';
  if (['nexalus-innovations', 'cp-plus', 'one-broadband', 'itti-networking'].includes(enquiry.brandId)) {
    return 'nexalus-innovations';
  }
  return 'corporate';
}

export const AdminEnquiriesPage: React.FC = () => {
  const { isInnovationsAdmin, isAmAdmin, canManageBrand } = useAuth();
  const outletCtx = useOutletContext<{ activeConsole?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const consoleParam = searchParams.get('console');
  const effectiveConsole = (isAmAdmin || consoleParam === 'am-distributors' || outletCtx?.activeConsole === 'am-distributors')
    ? 'am-distributors'
    : (isInnovationsAdmin || consoleParam === 'nexalus-innovations' || outletCtx?.activeConsole === 'nexalus-innovations')
    ? 'nexalus-innovations'
    : 'master';

  const [allEnquiriesRaw, setAllEnquiriesRaw] = useState<Enquiry[]>([]);
  const [users, setUsers] = useState<AdminUser[]>(() => getCachedUsers());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'order' | 'enquiry'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void getUsers().then(list => {
      if (active) setUsers(list);
    });
    const unsubscribe = subscribeToEnquiries(list => {
      setAllEnquiriesRaw(list);
      setIsLoading(false);
    }, err => {
      console.warn('Unable to listen for enquiries:', err);
      setLoadFailed(true);
      setIsLoading(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Create Manual Enquiry Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newBrandId, setNewBrandId] = useState<BrandId | 'corporate'>('corporate');
  const [newLocation, setNewLocation] = useState('Chiplun');
  const [newPincode, setNewPincode] = useState('415605');
  const [newProductOrServiceName, setNewProductOrServiceName] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newStatus, setNewStatus] = useState<EnquiryStatus>('new');
  const [isSubmittingNew, setIsSubmittingNew] = useState(false);

  const handleCreateManualEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerName.trim() || !newPhone.trim() || !newEmail.trim()) {
      error('Validation Error', 'Customer Name, Phone and Email are required.');
      return;
    }

    setIsSubmittingNew(true);
    try {
      const created = await createManualEnquiry({
        customerName: newCustomerName.trim(),
        phone: newPhone.trim(),
        email: newEmail.trim().toLowerCase(),
        brandId: newBrandId === 'corporate' ? ('general' as any) : newBrandId,
        websiteId: newBrandId === 'corporate' ? 'corporate' : (newBrandId as any),
        websiteName: newBrandId === 'corporate' ? 'Nexalus Corporate Group' : newBrandId === 'am-distributors' ? 'A.M. Distributors Chiplun' : 'Nexalus Innovations Tech',
        sourcePage: 'Admin Manual Entry',
        enquiryType: 'general',
        productOrServiceName: newProductOrServiceName.trim() || 'General Corporate Inquiry',
        location: newLocation.trim(),
        pincode: newPincode.trim(),
        message: newMessage.trim() || 'Direct lead created by Admin.',
        status: newStatus
      });

      success('Lead Created', `Lead #${created.id} saved to Firebase successfully.`);
      setIsCreateModalOpen(false);
      setNewCustomerName('');
      setNewPhone('');
      setNewEmail('');
      setNewProductOrServiceName('');
      setNewMessage('');
    } catch (err: any) {
      error('Failed to create lead', err.message || 'Error creating lead.');
    } finally {
      setIsSubmittingNew(false);
    }
  };

  // Detail Modal State
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('new');
  const [internalNotes, setInternalNotes] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete State
  const [deleteCandidate, setDeleteCandidate] = useState<Enquiry | null>(null);

  const openDetailModal = (enq: Enquiry) => {
    if (!canManageBrand(enq.brandId)) {
      error('Access Denied', 'You cannot view enquiries outside your assigned brand.');
      return;
    }
    setSelectedEnquiry(enq);
    setEditStatus(enq.status);
    setInternalNotes(enq.internalNotes || '');
    setAssignedTo(enq.assignedTo || '');
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry) return;

    setIsUpdating(true);
    try {
      if (
        effectiveConsole !== 'master' &&
        (editStatus === 'in_progress' || editStatus === 'processing' || editStatus === 'dispatched' || editStatus === 'delivered')
      ) {
        const orderTargetStatus = editStatus === 'in_progress' ? 'processing' : editStatus;
        const { order, enquiry } = await promoteEnquiryToOrder(
          selectedEnquiry,
          orderTargetStatus,
          effectiveConsole,
          internalNotes
        );
        setSelectedEnquiry(enquiry);
        success(
          'Moved to Orders & Bookings',
          `Enquiry #${selectedEnquiry.id} is now ${orderTargetStatus.toUpperCase()} (Order #${order.id}).`
        );
        setSelectedEnquiry(null);
        navigate(`/admin/orders?console=${effectiveConsole}`);
        return;
      }

      const updated = await updateEnquiryStatus(
        selectedEnquiry,
        editStatus,
        internalNotes,
        assignedTo
      );
      setSelectedEnquiry(updated);
      success('Enquiry Updated', `Status changed to ${editStatus.replace('_', ' ').toUpperCase()}`);
    } catch (err: any) {
      error('Update Failed', err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCandidate) return;
    try {
      await deleteEnquiry(deleteCandidate);
      success('Enquiry Removed', `Record #${deleteCandidate.id} was deleted.`);
      setDeleteCandidate(null);
      if (selectedEnquiry?.id === deleteCandidate.id) setSelectedEnquiry(null);
    } catch (err: any) {
      error('Delete Failed', err.message);
    }
  };

  const website = effectiveConsole === 'master' ? 'corporate' : effectiveConsole;
  const scopedEnquiries = allEnquiriesRaw.filter(enquiry => enquiryWebsite(enquiry) === website);
  const orderCount = scopedEnquiries.filter(e => e.enquiryType === 'order').length;
  const query = search.trim().toLowerCase();
  const filtered = scopedEnquiries.filter(e => {
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (typeFilter === 'order' && e.enquiryType !== 'order') return false;
    if (typeFilter === 'enquiry' && e.enquiryType === 'order') return false;
    return [e.id, e.customerName, e.phone, e.email, e.websiteName, e.sourcePage, e.productOrServiceName, e.location, e.pincode]
      .some(value => String(value ?? '').toLowerCase().includes(query));
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Website Inquiries &amp; Customer CRM
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Real-time inquiries, quote requests, and orders organized across all 3 operating websites with full page tracking.
        </p>
      </div>

      {/* WEBSITE SELECTOR CARDS (Scoped strictly by active workspace) */}
      {effectiveConsole === 'am-distributors' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl border border-teal-200 bg-teal-50/70 text-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-800">Chiplun Depot Inquiries</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-teal-600 text-white">
                {scopedEnquiries.length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">A.M. Distributors Chiplun</div>
              <div className="text-[11px] mt-0.5 text-teal-700">Mineral Water, Ice Cream &amp; Dairy Orders</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/70 text-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Pending / New Requests</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold">
                {scopedEnquiries.filter(e => e.status === 'new').length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Awaiting Dispatch Team</div>
              <div className="text-[11px] mt-0.5 text-amber-700">Unanswered inquiries &amp; route quotes</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 text-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">In Progress &amp; Fulfilled</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                {scopedEnquiries.filter(e => ['in_progress', 'converted', 'closed'].includes(e.status)).length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Active Deliveries</div>
              <div className="text-[11px] mt-0.5 text-emerald-700">Scheduled wholesale drops</div>
            </div>
          </div>
        </div>
      ) : effectiveConsole === 'nexalus-innovations' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 text-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-800">Tech &amp; Security Inquiries</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                {scopedEnquiries.length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Nexalus Innovations</div>
              <div className="text-[11px] mt-0.5 text-indigo-700">CCTV, Optical Fiber &amp; Switches</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/70 text-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">New Site Requests</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold">
                {scopedEnquiries.filter(e => e.status === 'new').length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Unassigned Proposals</div>
              <div className="text-[11px] mt-0.5 text-amber-700">Pending engineer allocation</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/70 text-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-800">Active AMC &amp; Circuits</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-blue-600 text-white">
                {scopedEnquiries.filter(e => e.status === 'in_progress').length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Field Installations</div>
              <div className="text-[11px] mt-0.5 text-blue-700">Active engineering tickets</div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="w-full md:w-96">
          <Input
            placeholder="Search by customer, phone, website, or page..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          <select
            className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 font-bold"
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value as any)}
          >
            <option value="all">All Record Types</option>
            <option value="order">⚡ Plan Orders ({orderCount})</option>
            <option value="enquiry">General Leads &amp; Quotes</option>
          </select>
          <select
            className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white text-slate-700 font-medium"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses ({filtered.length})</option>
            <option value="new">New (Uncontacted)</option>
            <option value="contacted">Contacted</option>
            <option value="in_progress">In Progress</option>
            <option value="quotation_sent">Quotation Sent</option>
            <option value="converted">Converted (Won)</option>
            <option value="closed">Closed / Archived</option>
          </select>
        </div>
      </div>

      {loadFailed && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Enquiries could not be loaded. Refresh the page to try again.
        </p>
      )}

      {/* Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4 whitespace-nowrap">Ticket</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Enquiry Date</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Origin Website &amp; Page</th>
                <th className="py-3.5 px-4">Requirement / Location</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    {isLoading ? 'Loading enquiries…' : loadFailed ? 'Enquiries unavailable.' : 'No enquiries match these filters.'}
                  </td>
                </tr>
              ) : (
                filtered.map(enq => {
                  const origin = enquiryWebsite(enq);
                  const isAmDist = origin === 'am-distributors';
                  const isNexTech = origin === 'nexalus-innovations';

                  const websiteDisplay = enq.websiteName || (isAmDist
                    ? 'A.M. Distributors Chiplun'
                    : isNexTech
                    ? 'Nexalus Innovations'
                    : 'Nexalus Innovations LLP');

                  return (
                    <tr key={enq.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-[11px] border border-slate-200 inline-block">
                          #{enq.id}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>
                            {new Date(enq.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 font-mono">
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            {new Date(enq.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true
                            })}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{enq.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{enq.phone}</div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[160px]">{enq.email}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          {enq.enquiryType === 'order' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300">
                              <Zap className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                              PLAN ORDER
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                isAmDist
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : isNexTech
                                  ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                  : 'bg-blue-50 text-blue-800 border-blue-200'
                              }`}
                            >
                              {websiteDisplay}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500 font-medium">
                            {enq.sourcePage || 'General Form'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-800 truncate">
                          {enq.productOrServiceName || 'General Enquiry'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {enq.location || 'Location unlisted'} {enq.pincode ? `• PIN ${enq.pincode}` : ''}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {effectiveConsole !== 'master' ? (
                          <select
                            value={enq.status}
                            onChange={async (e) => {
                              const next = e.target.value as EnquiryStatus;
                              try {
                                if (next === 'in_progress' || next === 'processing' || next === 'dispatched' || next === 'delivered') {
                                  const orderTargetStatus = next === 'in_progress' ? 'processing' : next;
                                  const { order } = await promoteEnquiryToOrder(
                                    enq,
                                    orderTargetStatus,
                                    effectiveConsole,
                                    enq.internalNotes
                                  );
                                  success(
                                    'Redirected to Orders',
                                    `Enquiry #${enq.id} moved to Orders (#${order.id}) as ${orderTargetStatus.toUpperCase()}.`
                                  );
                                  navigate(`/admin/orders?console=${effectiveConsole}`);
                                } else {
                                  await updateEnquiryStatus(enq, next, enq.internalNotes, enq.assignedTo);
                                  success('Status Updated', `Enquiry #${enq.id} updated to ${next.replace(/_/g, ' ')}.`);
                                }
                              } catch (err: any) {
                                error('Update Failed', err.message || 'Could not update status.');
                              }
                            }}
                            className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border cursor-pointer focus:outline-hidden ${
                              enq.status === 'delivered' || enq.status === 'converted'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : enq.status === 'dispatched'
                                ? 'bg-purple-50 text-purple-800 border-purple-200'
                                : enq.status === 'processing' || enq.status === 'in_progress'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : enq.status === 'new'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            <option value="new">New</option>
                            <option value="in_progress">In Progress</option>
                            <option value="processing">Processing</option>
                            <option value="dispatched">Dispatched</option>
                            <option value="delivered">Delivered</option>
                            <option value="closed">Closed</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              enq.status === 'new'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : enq.status === 'contacted'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : enq.status === 'in_progress'
                                ? 'bg-purple-50 text-purple-800 border-purple-200'
                                : enq.status === 'quotation_sent'
                                ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                                : enq.status === 'converted'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            {enq.status.replace('_', ' ').toUpperCase()}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {enq.phone && (
                            <a
                              href={`https://wa.me/${enq.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                              title="Chat on WhatsApp"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openDetailModal(enq)}
                            icon={<Eye className="w-3.5 h-3.5" />}
                          >
                            Inspect
                          </Button>
                          <button
                            onClick={() => setDeleteCandidate(enq)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Delete Lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enquiry Inspect & Workflow Modal */}
      <Modal
        isOpen={!!selectedEnquiry}
        onClose={() => setSelectedEnquiry(null)}
        title={`Enquiry Ticket #${selectedEnquiry?.id}`}
        subtitle={`Registered on ${selectedEnquiry ? new Date(selectedEnquiry.createdAt).toLocaleString() : ''}`}
        maxWidth="2xl"
      >
        {selectedEnquiry && (
          <div className="space-y-6">
            {/* Origin Website & Source Page Banner */}
            <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-indigo-900 uppercase text-[10px]">Origin Website:</span>
                <span className="font-black text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-200">
                  {selectedEnquiry.websiteName || (selectedEnquiry.brandId === 'am-distributors' ? 'A.M. Distributors Chiplun' : selectedEnquiry.brandId === 'nexalus-innovations' ? 'Nexalus Innovations' : 'Nexalus Innovations LLP')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500 uppercase text-[10px]">Submitted On Page:</span>
                <span className="font-semibold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {selectedEnquiry.sourcePage || 'Contact / Quote Modal'}
                </span>
              </div>
            </div>

            {/* Customer Details Box */}
            <div className="p-4.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Customer Name</span>
                <span className="font-bold text-slate-900 text-sm">{selectedEnquiry.customerName}</span>
              </div>
              <div>
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Phone &amp; Mobile</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-semibold text-slate-800">{selectedEnquiry.phone}</span>
                  <a
                    href={`https://wa.me/${selectedEnquiry.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold text-[10px] hover:bg-emerald-500 transition-colors"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`tel:${selectedEnquiry.phone}`}
                    className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-bold text-[10px] hover:bg-blue-500 transition-colors"
                  >
                    Call
                  </a>
                </div>
              </div>
              <div>
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Email Address</span>
                <span className="font-semibold text-slate-800">{selectedEnquiry.email || '—'}</span>
              </div>
              <div>
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Premises Location / PIN</span>
                <span className="font-semibold text-slate-800">
                  {selectedEnquiry.location} {selectedEnquiry.pincode ? `(${selectedEnquiry.pincode})` : ''}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Enquiry Date &amp; Time</span>
                <span className="font-bold text-slate-900 flex items-center gap-1.5 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  {new Date(selectedEnquiry.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                  <span className="text-slate-400 font-normal">•</span>
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  {new Date(selectedEnquiry.createdAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  })}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Enquiry Ticket ID</span>
                <span className="font-mono font-bold text-slate-900 mt-0.5 block">
                  #{selectedEnquiry.id}
                </span>
              </div>
            </div>

            {/* Inquired Product / Message */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Inquiry Details & Message:
              </div>
              {selectedEnquiry.enquiryType === 'order' ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-black text-[10px] uppercase tracking-wider flex items-center gap-1">
                      <Zap className="w-3 h-3 fill-current" /> BROADBAND PLAN ORDER
                    </span>
                    <span className="font-extrabold text-slate-900">{selectedEnquiry.productOrServiceName}</span>
                  </div>
                  <div className="text-[11px] text-emerald-800 pt-1">
                    Customer selected this plan for immediate connection provisioning.
                  </div>
                </div>
              ) : selectedEnquiry.productOrServiceName && (
                <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200 text-xs text-blue-900 font-medium">
                  Associated Item: <span className="font-bold">{selectedEnquiry.productOrServiceName}</span>
                </div>
              )}
              <div className="p-4 rounded-xl bg-slate-100 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                {selectedEnquiry.message || 'No additional message provided.'}
              </div>
            </div>

            {/* Workflow Management Form */}
            <form onSubmit={handleUpdateStatus} className="pt-4 border-t border-slate-200 space-y-4">
              <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Lead Status & Staff Action
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Workflow Stage"
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value as EnquiryStatus)}
                  options={
                    effectiveConsole !== 'master'
                      ? [
                          { value: 'new', label: '1. New (Pending Review)' },
                          { value: 'in_progress', label: '2. In Progress (Reviewing)' },
                          { value: 'processing', label: '3. Processing (Move to Orders)' },
                          { value: 'dispatched', label: '4. Dispatched (In Transit)' },
                          { value: 'delivered', label: '5. Delivered (Completed)' },
                          { value: 'closed', label: '6. Closed / Cancelled' }
                        ]
                      : [
                          { value: 'new', label: '1. New (Pending Review)' },
                          { value: 'contacted', label: '2. Contacted (Phone / Email)' },
                          { value: 'in_progress', label: '3. In Progress (Site Survey)' },
                          { value: 'quotation_sent', label: '4. Quotation Sent' },
                          { value: 'converted', label: '5. Converted (Won / Client)' },
                          { value: 'closed', label: '6. Closed / Lost' }
                        ]
                  }
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Assign Staff Officer
                  </label>
                  <select
                    className="block w-full rounded-lg border border-slate-300 text-sm px-3.5 py-2.5 bg-white"
                    value={assignedTo}
                    onChange={e => setAssignedTo(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {users.map(u => (
                      <option key={u.uid} value={u.email}>
                        {u.displayName} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <TextArea
                label="Internal Confidential Notes"
                placeholder="Log customer phone calls, site visit observations, and quote negotiation notes..."
                rows={3}
                value={internalNotes}
                onChange={e => setInternalNotes(e.target.value)}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedEnquiry(null)}>
                  Close
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={isUpdating}>
                  Save Lead Updates
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Delete Lead Modal */}
      <Modal
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Confirm Lead Removal"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs text-slate-600">
          <p>
            Are you sure you want to remove inquiry record <strong className="text-slate-900">#{deleteCandidate?.id}</strong> from {deleteCandidate?.customerName}?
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
