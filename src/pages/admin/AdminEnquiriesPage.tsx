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
import { Enquiry, EnquiryStatus, AdminUser, BrandId, AmSupportTicket } from '../../types';
import { db } from '../../firebase/config';
import { collection, getDocs, updateDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import {
  CustomFormField,
  CustomFormKey,
  BuiltInFieldConfig,
  DEFAULT_FORM_CONFIGS,
  readCachedFormConfig,
  getScopedFormDocId
} from '../../components/common/DynamicFormFields';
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
  Pencil,
  UserCheck,
  MessageSquare,
  Send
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
  const { currentUser, isInnovationsAdmin, isAmAdmin, canManageBrand } = useAuth();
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
  const [supportTickets, setSupportTickets] = useState<AmSupportTicket[]>([]);
  const [selectedSupportTicket, setSelectedSupportTicket] = useState<AmSupportTicket | null>(null);
  const [adminTicketReply, setAdminTicketReply] = useState('');
  const [sendingTicketReply, setSendingTicketReply] = useState(false);
  const [isFormBuilderOpen, setIsFormBuilderOpen] = useState(false);
  const [selectedFormKey, setSelectedFormKey] = useState<CustomFormKey>('enquiry');
  const [formTitleEdit, setFormTitleEdit] = useState('');
  const [formSubtitleEdit, setFormSubtitleEdit] = useState('');
  const [formSubmitLabelEdit, setFormSubmitLabelEdit] = useState('');
  const [builtInFieldsEdit, setBuiltInFieldsEdit] = useState<BuiltInFieldConfig[]>([]);
  const [customFields, setCustomFields] = useState<CustomFormField[]>([]);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFormField['type']>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [savingFormFields, setSavingFormFields] = useState(false);

  const formCompanyScope =
    effectiveConsole === 'am-distributors'
      ? 'am-distributors'
      : effectiveConsole === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : 'nexalus-llp';
  const scopedFormDocId = getScopedFormDocId(selectedFormKey, formCompanyScope);

  useEffect(() => {
    if (!isFormBuilderOpen) return;
    setEditingFieldId(null);
    setNewFieldLabel('');
    setNewFieldPlaceholder('');
    setNewFieldOptions('');
    setNewFieldRequired(false);

    const cached = readCachedFormConfig(selectedFormKey, formCompanyScope);
    const def = DEFAULT_FORM_CONFIGS[selectedFormKey];
    setFormTitleEdit(cached.formTitle ?? def.formTitle ?? '');
    setFormSubtitleEdit(cached.formSubtitle ?? def.formSubtitle ?? '');
    setFormSubmitLabelEdit(cached.submitButtonLabel ?? def.submitButtonLabel ?? '');
    setBuiltInFieldsEdit(cached.builtInFields || def.builtInFields || []);
    setCustomFields(cached.fields || []);

    if (!db) return;
    getDoc(doc(db, 'custom_form_fields', scopedFormDocId))
      .then(snap => {
        if (snap.exists()) {
          const data = snap.data() as any;
          const next = {
            formTitle: data.formTitle ?? def.formTitle ?? '',
            formSubtitle: data.formSubtitle ?? def.formSubtitle ?? '',
            submitButtonLabel: data.submitButtonLabel ?? def.submitButtonLabel ?? '',
            builtInFields:
              Array.isArray(data.builtInFields) && data.builtInFields.length > 0
                ? data.builtInFields
                : def.builtInFields || [],
            fields: Array.isArray(data.fields) ? data.fields : []
          };
          setFormTitleEdit(next.formTitle);
          setFormSubtitleEdit(next.formSubtitle);
          setFormSubmitLabelEdit(next.submitButtonLabel);
          setBuiltInFieldsEdit(next.builtInFields);
          setCustomFields(next.fields);
          try {
            localStorage.setItem(`nexalus_custom_form_${scopedFormDocId}`, JSON.stringify(next));
          } catch {}
        }
      })
      .catch(() => {});
  }, [isFormBuilderOpen, selectedFormKey, formCompanyScope, scopedFormDocId]);

  useEffect(() => {
    if (effectiveConsole !== 'am-distributors' || !db) return;
    getDocs(collection(db, 'am_support_tickets'))
      .then(snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AmSupportTicket));
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setSupportTickets(list);
      })
      .catch(err => console.warn('Could not load am_support_tickets:', err));
  }, [effectiveConsole]);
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
    if (statusFilter === 'in_progress_fulfilled') {
      if (!['in_progress', 'converted', 'closed'].includes(e.status)) return false;
    } else if (statusFilter !== 'all' && e.status !== statusFilter) {
      return false;
    }
    if (typeFilter === 'order' && e.enquiryType !== 'order') return false;
    if (typeFilter === 'enquiry' && e.enquiryType === 'order') return false;
    return [e.id, e.customerName, e.phone, e.email, e.websiteName, e.sourcePage, e.productOrServiceName, e.location, e.pincode]
      .some(value => String(value ?? '').toLowerCase().includes(query));
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Website Inquiries &amp; Customer CRM
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time inquiries, quote requests, and orders organized across all 3 operating websites with full page tracking.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<Plus className="w-4 h-4" />}
          onClick={() => setIsFormBuilderOpen(true)}
        >
          Manage Form Fields
        </Button>
      </div>

      {/* WEBSITE SELECTOR CARDS (Clickable Status Filter References) */}
      {effectiveConsole === 'am-distributors' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`p-4 rounded-2xl border bg-teal-50/70 text-slate-800 flex flex-col justify-between text-left cursor-pointer transition-all hover:shadow-md ${
              statusFilter === 'all' ? 'border-teal-600 ring-2 ring-teal-500/25 shadow-sm' : 'border-teal-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-800">Chiplun Depot Inquiries</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-teal-600 text-white">
                {scopedEnquiries.length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">A.M. Distributors Chiplun</div>
              <div className="text-[11px] mt-0.5 text-teal-700">Mineral Water, Ice Cream &amp; Dairy Orders</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'new' ? 'all' : 'new')}
            className={`p-4 rounded-2xl border bg-amber-50/70 text-slate-800 flex flex-col justify-between text-left cursor-pointer transition-all hover:shadow-md ${
              statusFilter === 'new' ? 'border-amber-600 ring-2 ring-amber-500/25 shadow-sm' : 'border-amber-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Pending / New Requests</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold">
                {scopedEnquiries.filter(e => e.status === 'new').length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Awaiting Dispatch Team</div>
              <div className="text-[11px] mt-0.5 text-amber-700">Unanswered inquiries &amp; route quotes</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'in_progress_fulfilled' ? 'all' : 'in_progress_fulfilled')}
            className={`p-4 rounded-2xl border bg-emerald-50/70 text-slate-800 flex flex-col justify-between text-left cursor-pointer transition-all hover:shadow-md ${
              statusFilter === 'in_progress_fulfilled' ? 'border-emerald-600 ring-2 ring-emerald-500/25 shadow-sm' : 'border-emerald-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">In Progress &amp; Fulfilled</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                {scopedEnquiries.filter(e => ['in_progress', 'converted', 'closed'].includes(e.status)).length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Active Deliveries</div>
              <div className="text-[11px] mt-0.5 text-emerald-700">Scheduled wholesale drops</div>
            </div>
          </button>
        </div>
      ) : effectiveConsole === 'nexalus-innovations' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`p-4 rounded-2xl border bg-indigo-50/70 text-slate-800 flex flex-col justify-between text-left cursor-pointer transition-all hover:shadow-md ${
              statusFilter === 'all' ? 'border-indigo-600 ring-2 ring-indigo-500/25 shadow-sm' : 'border-indigo-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-800">Tech &amp; Security Inquiries</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                {scopedEnquiries.length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Nexalus Innovations</div>
              <div className="text-[11px] mt-0.5 text-indigo-700">CCTV, Optical Fiber &amp; Switches</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'new' ? 'all' : 'new')}
            className={`p-4 rounded-2xl border bg-amber-50/70 text-slate-800 flex flex-col justify-between text-left cursor-pointer transition-all hover:shadow-md ${
              statusFilter === 'new' ? 'border-amber-600 ring-2 ring-amber-500/25 shadow-sm' : 'border-amber-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">New Site Requests</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold">
                {scopedEnquiries.filter(e => e.status === 'new').length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Unassigned Proposals</div>
              <div className="text-[11px] mt-0.5 text-amber-700">Pending engineer allocation</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'in_progress' ? 'all' : 'in_progress')}
            className={`p-4 rounded-2xl border bg-blue-50/70 text-slate-800 flex flex-col justify-between text-left cursor-pointer transition-all hover:shadow-md ${
              statusFilter === 'in_progress' ? 'border-blue-600 ring-2 ring-blue-500/25 shadow-sm' : 'border-blue-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-800">Active AMC &amp; Circuits</span>
              <span className="text-xs font-black px-2 py-0.5 rounded-full bg-blue-600 text-white">
                {scopedEnquiries.filter(e => e.status === 'in_progress').length}
              </span>
            </div>
            <div className="mt-3">
              <div className="font-black text-sm">Field Installations</div>
              <div className="text-[11px] mt-0.5 text-blue-700">Active engineering tickets</div>
            </div>
          </button>
        </div>
      ) : null}

      {/* A.M. Distributors Retailer Freezer & Stock Support Tickets */}
      {effectiveConsole === 'am-distributors' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900">Retailer Freezer &amp; Stock Support Tickets ({supportTickets.length})</h3>
              <p className="text-xs text-slate-500">Live tickets raised from the A.M. Distributors Retailer Portal.</p>
            </div>
          </div>
          {supportTickets.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No freezer or damaged stock support tickets raised yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">Retailer / Business</th>
                    <th className="px-4 py-3">Issue Type</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Raised &amp; Resolved Timestamps</th>
                    <th className="px-4 py-3">Chat &amp; Log</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supportTickets.map(t => (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedSupportTicket(t)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-4 py-3 font-bold text-slate-900">{t.businessName}</td>
                      <td className="px-4 py-3 capitalize font-semibold text-slate-700">
                        {t.type === 'custom' ? (t.customIssueType || 'Custom Issue') : t.type.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-md">{t.description}</td>
                      <td className="px-4 py-3 text-slate-500">
                        <div>{new Date(t.createdAt).toLocaleString('en-IN')}</div>
                        {t.resolvedAt && (
                          <div className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                            Resolved: {new Date(t.resolvedAt).toLocaleString('en-IN')}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setSelectedSupportTicket(t)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
                          <span>Chat ({t.messages?.length || 0})</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                        <select
                          value={t.status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value as AmSupportTicket['status'];
                            const now = new Date().toISOString();
                            const actor = currentUser?.displayName || currentUser?.email || 'Admin';
                            const nextHistory = [
                              ...(t.statusHistory || [{ status: t.status, timestamp: t.createdAt, by: t.businessName }]),
                              { status: nextStatus, timestamp: now, by: actor }
                            ];
                            const nextResolvedAt = nextStatus === 'resolved' ? now : '';
                            try {
                              if (db) {
                                await updateDoc(doc(db, 'am_support_tickets', t.id), {
                                  status: nextStatus,
                                  updatedAt: now,
                                  resolvedAt: nextResolvedAt,
                                  retailerUnread: true,
                                  statusHistory: nextHistory
                                });
                              }
                              setSupportTickets(prev =>
                                prev.map(item =>
                                  item.id === t.id
                                    ? {
                                        ...item,
                                        status: nextStatus,
                                        updatedAt: now,
                                        resolvedAt: nextResolvedAt || undefined,
                                        statusHistory: nextHistory
                                      }
                                    : item
                                )
                              );
                              success('Ticket Updated', `Ticket marked as ${nextStatus.replace('_', ' ')}.`);
                            } catch (err: any) {
                              error('Error', err.message || 'Could not update ticket status.');
                            }
                          }}
                          className={`text-xs font-bold px-2.5 py-1 rounded-full border cursor-pointer ${
                            t.status === 'resolved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : t.status === 'in_progress'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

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
            <option value="in_progress_fulfilled">In Progress &amp; Fulfilled</option>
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

      {/* Support Ticket Details, Status Log & Chat Modal */}
      <Modal
        isOpen={!!selectedSupportTicket}
        onClose={() => {
          setSelectedSupportTicket(null);
          setAdminTicketReply('');
        }}
        title={`Support Ticket — ${selectedSupportTicket?.businessName || ''}`}
        subtitle={selectedSupportTicket ? `Issue: ${selectedSupportTicket.type === 'custom' ? (selectedSupportTicket.customIssueType || 'Custom Issue') : selectedSupportTicket.type.replace('_', ' ')}` : ''}
        maxWidth="2xl"
      >
        {selectedSupportTicket && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700 uppercase">
                  {selectedSupportTicket.type === 'custom'
                    ? (selectedSupportTicket.customIssueType || 'Custom Issue')
                    : selectedSupportTicket.type.replace('_', ' ')}
                </span>
                <select
                  value={selectedSupportTicket.status}
                  onChange={async (e) => {
                    const nextStatus = e.target.value as AmSupportTicket['status'];
                    const now = new Date().toISOString();
                    const actor = currentUser?.displayName || currentUser?.email || 'Admin';
                    const nextHistory = [
                      ...(selectedSupportTicket.statusHistory || [
                        { status: selectedSupportTicket.status, timestamp: selectedSupportTicket.createdAt, by: selectedSupportTicket.businessName }
                      ]),
                      { status: nextStatus, timestamp: now, by: actor }
                    ];
                    const nextResolvedAt = nextStatus === 'resolved' ? now : '';
                    try {
                      if (db) {
                        await updateDoc(doc(db, 'am_support_tickets', selectedSupportTicket.id), {
                          status: nextStatus,
                          updatedAt: now,
                          resolvedAt: nextResolvedAt,
                          retailerUnread: true,
                          statusHistory: nextHistory
                        });
                      }
                      const updatedTicket: AmSupportTicket = {
                        ...selectedSupportTicket,
                        status: nextStatus,
                        updatedAt: now,
                        resolvedAt: nextResolvedAt || undefined,
                        statusHistory: nextHistory
                      };
                      setSelectedSupportTicket(updatedTicket);
                      setSupportTickets(prev => prev.map(item => (item.id === updatedTicket.id ? updatedTicket : item)));
                      success('Ticket Updated', `Status changed to ${nextStatus.replace('_', ' ')}.`);
                    } catch (err: any) {
                      error('Error', err.message || 'Could not update status.');
                    }
                  }}
                  className="text-xs font-bold px-3 py-1.5 rounded-full border border-slate-300 bg-white cursor-pointer"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <p className="text-sm text-slate-800 font-medium">{selectedSupportTicket.description}</p>
              <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-500">
                <span>
                  Raised: <strong className="text-slate-800">{new Date(selectedSupportTicket.createdAt).toLocaleString('en-IN')}</strong>
                </span>
                {selectedSupportTicket.resolvedAt && (
                  <span className="text-emerald-700">
                    Resolved: <strong>{new Date(selectedSupportTicket.resolvedAt).toLocaleString('en-IN')}</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Status History Log */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Status Change Log
              </h4>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {(selectedSupportTicket.statusHistory && selectedSupportTicket.statusHistory.length > 0
                  ? selectedSupportTicket.statusHistory
                  : [{ status: selectedSupportTicket.status, timestamp: selectedSupportTicket.createdAt, by: selectedSupportTicket.businessName }]
                ).map((log, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                    <span className="font-bold capitalize text-slate-800">
                      {log.status.replace('_', ' ')} {log.by ? `· by ${log.by}` : ''}
                    </span>
                    <span className="text-slate-500">{new Date(log.timestamp).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Two-Way Chat & Remarks */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Chat &amp; Admin Remarks ({selectedSupportTicket.messages?.length || 0})
              </h4>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {selectedSupportTicket.messages && selectedSupportTicket.messages.length > 0 ? (
                  selectedSupportTicket.messages.map(m => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl text-xs ${
                        m.sender === 'admin'
                          ? 'bg-sky-50 border border-sky-200 text-slate-900 ml-6'
                          : 'bg-slate-100 border border-slate-200 text-slate-900 mr-6'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                        <span className={m.sender === 'admin' ? 'text-sky-700' : 'text-slate-700'}>
                          {m.senderName} ({m.sender === 'admin' ? 'Admin' : 'Retailer'})
                        </span>
                        <span className="text-slate-400 font-normal">{new Date(m.timestamp).toLocaleString('en-IN')}</span>
                      </div>
                      <p>{m.text}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">No messages or remarks posted yet.</p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <Input
                  placeholder="Type admin remark or response to retailer..."
                  value={adminTicketReply}
                  onChange={e => setAdminTicketReply(e.target.value)}
                />
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={sendingTicketReply}
                  onClick={async () => {
                    const text = adminTicketReply.trim();
                    if (!text || !selectedSupportTicket) return;
                    setSendingTicketReply(true);
                    try {
                      const now = new Date().toISOString();
                      const msg = {
                        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        sender: 'admin' as const,
                        senderName: currentUser?.displayName || currentUser?.email || 'Admin',
                        text,
                        timestamp: now
                      };
                      const nextMessages = [...(selectedSupportTicket.messages || []), msg];
                      if (db) {
                        await updateDoc(doc(db, 'am_support_tickets', selectedSupportTicket.id), {
                          messages: nextMessages,
                          updatedAt: now,
                          retailerUnread: true
                        });
                      }
                      const updated = { ...selectedSupportTicket, messages: nextMessages, updatedAt: now };
                      setSelectedSupportTicket(updated);
                      setSupportTickets(prev => prev.map(item => (item.id === updated.id ? updated : item)));
                      setAdminTicketReply('');
                    } catch (err: any) {
                      error('Send Failed', err.message || 'Could not post remark.');
                    } finally {
                      setSendingTicketReply(false);
                    }
                  }}
                  icon={<Send className="w-3.5 h-3.5" />}
                >
                  Send
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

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

      {/* Dynamic Form Editor & Fields Manager Modal */}
      <Modal
        isOpen={isFormBuilderOpen}
        onClose={() => setIsFormBuilderOpen(false)}
        title={`Edit Public Form — ${
          formCompanyScope === 'am-distributors'
            ? 'A.M. Distributors'
            : formCompanyScope === 'nexalus-innovations'
            ? 'Nexalus Innovations'
            : 'Nexalus LLP (Parent)'
        }`}
        subtitle="Changes apply strictly to this company's website and portal forms."
        maxWidth="2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {([
              { key: 'enquiry', label: 'Enquiry / Quote Form' },
              { key: 'service', label: 'Service Form' },
              { key: 'contact', label: 'Contact Form' },
              { key: 'support', label: 'Support Ticket Form' }
            ] as const).map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedFormKey(tab.key)}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  selectedFormKey === tab.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Form Location Reference Banner */}
          <div className="p-3 rounded-xl bg-indigo-50/80 border border-indigo-200/80 text-xs text-indigo-950 flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold uppercase tracking-wider text-[10px] text-indigo-700 block">
                Where This Form Appears
              </span>
              <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
                {selectedFormKey === 'enquiry' && (
                  <>
                    <strong>Quote / Enquiry Popup Modal</strong> — opens when visitors click{' '}
                    <strong>Request Wholesale Quote</strong>, <strong>Get a Quote</strong>,{' '}
                    <strong>Request Proposal</strong>, or <strong>Enquire Now</strong> on Hero, Navbar, Who We Serve, and Product Cards across all 3 websites.
                  </>
                )}
                {selectedFormKey === 'service' && (
                  <>
                    <strong>Services &amp; Solutions Pages</strong> — shown on Service Enquiry modals opened from{' '}
                    <strong>Services Portfolio</strong> cards (<code>/services</code>, <code>/brands/nexalus-innovations/services</code>, <code>/brands/am-distributors/services</code>).
                  </>
                )}
                {selectedFormKey === 'contact' && (
                  <>
                    <strong>Public Contact Pages</strong> — shown on the main Contact &amp; Depot Enquiry forms (<code>/contact</code>, <code>/brands/nexalus-innovations/contact</code>, <code>/brands/am-distributors/contact</code>).
                  </>
                )}
                {selectedFormKey === 'support' && (
                  <>
                    <strong>Customer Portal → Support Tickets Modal</strong> — opens when logged-in customers click{' '}
                    <strong>Create Support Ticket</strong> / <strong>New Ticket</strong> inside <code>/account</code>, <code>/brands/nexalus-innovations/account</code>, and <code>/brands/am-distributors/account</code>.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* 1. Form Heading & Submit Button */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
              Form Header &amp; Submit Button
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Custom Form Title (Optional)"
                placeholder="Leave blank for default title"
                value={formTitleEdit}
                onChange={e => setFormTitleEdit(e.target.value)}
              />
              <Input
                label="Submit Button Label"
                placeholder="e.g. Submit Enquiry"
                value={formSubmitLabelEdit}
                onChange={e => setFormSubmitLabelEdit(e.target.value)}
              />
            </div>
            <Input
              label="Form Subtitle / Instruction (Optional)"
              placeholder="Short helper text shown at the top of the form"
              value={formSubtitleEdit}
              onChange={e => setFormSubtitleEdit(e.target.value)}
            />
          </div>

          {/* 2. Existing Built-In Fields Editor */}
          {builtInFieldsEdit.length > 0 && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
              <div className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                Existing Form Fields (Edit Label, Placeholder, Required or Hide)
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {builtInFieldsEdit.map((bf, idx) => (
                  <div key={bf.key} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs">
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        value={bf.label}
                        onChange={e => {
                          const val = e.target.value;
                          setBuiltInFieldsEdit(prev => prev.map((x, i) => i === idx ? { ...x, label: val } : x));
                        }}
                        placeholder="Field label"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        value={bf.placeholder || ''}
                        onChange={e => {
                          const val = e.target.value;
                          setBuiltInFieldsEdit(prev => prev.map((x, i) => i === idx ? { ...x, placeholder: val } : x));
                        }}
                        placeholder="Placeholder text"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600"
                      />
                    </div>
                    <label className="sm:col-span-2 flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(bf.required)}
                        onChange={e => {
                          const checked = e.target.checked;
                          setBuiltInFieldsEdit(prev => prev.map((x, i) => i === idx ? { ...x, required: checked } : x));
                        }}
                      />
                      <span>Required</span>
                    </label>
                    <label className="sm:col-span-2 flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bf.visible !== false}
                        onChange={e => {
                          const checked = e.target.checked;
                          setBuiltInFieldsEdit(prev => prev.map((x, i) => i === idx ? { ...x, visible: checked } : x));
                        }}
                      />
                      <span>Visible</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Add / Edit Custom Field */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                {editingFieldId ? 'Edit Custom Field' : 'Add Custom Field'}
              </span>
              {editingFieldId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFieldId(null);
                    setNewFieldLabel('');
                    setNewFieldPlaceholder('');
                    setNewFieldOptions('');
                    setNewFieldRequired(false);
                  }}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Field Label *"
                placeholder="e.g. Monthly Volume"
                value={newFieldLabel}
                onChange={e => setNewFieldLabel(e.target.value)}
              />
              <Input
                label="Placeholder (Optional)"
                placeholder="e.g. Enter quantity"
                value={newFieldPlaceholder}
                onChange={e => setNewFieldPlaceholder(e.target.value)}
              />
              <Select
                label="Field Type"
                value={newFieldType}
                onChange={e => setNewFieldType(e.target.value as any)}
                options={[
                  { value: 'text', label: 'Text Input' },
                  { value: 'number', label: 'Number Input' },
                  { value: 'textarea', label: 'Long Text / Notes' },
                  { value: 'select', label: 'Dropdown Options' }
                ]}
              />
            </div>
            {newFieldType === 'select' && (
              <Input
                label="Dropdown Options (comma separated)"
                placeholder="e.g. Small, Medium, Large"
                value={newFieldOptions}
                onChange={e => setNewFieldOptions(e.target.value)}
              />
            )}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newFieldRequired}
                  onChange={e => setNewFieldRequired(e.target.checked)}
                />
                Required Field
              </label>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (!newFieldLabel.trim()) return;
                  const built: CustomFormField = {
                    id: editingFieldId || ('fld_' + Date.now()),
                    label: newFieldLabel.trim(),
                    type: newFieldType,
                    required: newFieldRequired,
                    ...(newFieldPlaceholder.trim() ? { placeholder: newFieldPlaceholder.trim() } : {}),
                    ...(newFieldType === 'select'
                      ? { options: newFieldOptions.split(',').map(s => s.trim()).filter(Boolean) }
                      : {})
                  };
                  if (editingFieldId) {
                    setCustomFields(prev => prev.map(item => (item.id === editingFieldId ? built : item)));
                    setEditingFieldId(null);
                  } else {
                    setCustomFields(prev => [...prev, built]);
                  }
                  setNewFieldLabel('');
                  setNewFieldPlaceholder('');
                  setNewFieldOptions('');
                  setNewFieldRequired(false);
                }}
              >
                {editingFieldId ? 'Update Field' : '+ Add Field'}
              </Button>
            </div>
          </div>

          <div className="space-y-2 max-h-44 overflow-y-auto">
            {customFields.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-3">No custom fields added for this form yet.</p>
            ) : (
              customFields.map(f => (
                <div key={f.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{f.label}</span>
                    <span className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase text-[10px] font-bold">
                      {f.type}
                    </span>
                    {f.required && <span className="ml-1 text-rose-600 font-bold">*Required</span>}
                    {f.type === 'select' && f.options && f.options.length > 0 && (
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        Options: {f.options.join(', ')}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFieldId(f.id);
                        setNewFieldLabel(f.label);
                        setNewFieldPlaceholder(f.placeholder || '');
                        setNewFieldType(f.type);
                        setNewFieldOptions((f.options || []).join(', '));
                        setNewFieldRequired(Boolean(f.required));
                      }}
                      title="Edit field"
                      className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomFields(prev => prev.filter(item => item.id !== f.id))}
                      title="Delete field"
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={() => setIsFormBuilderOpen(false)}>
              Close
            </Button>
            <Button
              size="sm"
              disabled={savingFormFields}
              onClick={async () => {
                setSavingFormFields(true);
                try {
                  const fullConfig = {
                    formTitle: formTitleEdit.trim(),
                    formSubtitle: formSubtitleEdit.trim(),
                    submitButtonLabel: formSubmitLabelEdit.trim(),
                    builtInFields: builtInFieldsEdit,
                    fields: customFields,
                    updatedAt: new Date().toISOString()
                  };
                  try {
                    localStorage.setItem(`nexalus_custom_form_${scopedFormDocId}`, JSON.stringify(fullConfig));
                  } catch {}
                  if (db) {
                    try {
                      await setDoc(doc(db, 'custom_form_fields', scopedFormDocId), fullConfig);
                    } catch {}
                  }
                  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: `custom_form_${scopedFormDocId}` } }));
                  success('Form Updated', `Saved form settings & ${customFields.length} custom field(s) for ${selectedFormKey} form.`);
                  setIsFormBuilderOpen(false);
                } catch (err: any) {
                  error('Error', err.message || 'Could not save form fields.');
                } finally {
                  setSavingFormFields(false);
                }
              }}
            >
              {savingFormFields ? 'Saving...' : 'Save Form Changes'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
