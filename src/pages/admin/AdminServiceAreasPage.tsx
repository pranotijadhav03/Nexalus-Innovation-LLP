import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  getServiceAreas,
  createServiceArea,
  updateServiceArea,
  deleteServiceArea,
  getCachedServiceAreas,
  syncAllStandardServiceAreas
} from '../../firebase/services';
import { ServiceArea, BrandId, AmGodownLocation } from '../../types';
import { Input, Select } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import {
  Plus,
  Edit2,
  Trash2,
  MapPin,
  ShieldAlert,
  Search,
  Check,
  X,
  Building2,
  Truck,
  Shield,
  Wifi,
  Sparkles,
  Tag,
  RefreshCw,
  Layers,
  CheckCircle2,
  Clock,
  Filter
} from 'lucide-react';

const PRESET_TECH_SERVICES = [
  '4K CCTV Surveillance',
  'Optical Fiber Internet',
  'Enterprise Networking & Switching',
  'Annual Maintenance Contract (AMC)'
];

const PRESET_AM_SERVICES = [
  '20-Litre Packaged Drinking Water',
  'Premium Bulk Ice Cream Delivery',
  'Farm Fresh Cow & Buffalo Milk',
  'Cold-Chain Logistics & Transport'
];

export const AdminServiceAreasPage: React.FC = () => {
  const { isAmAdmin, isInnovationsAdmin, isSuperAdmin, isAdmin } = useAuth();
  const outletCtx = useOutletContext<AdminOutletContext>();
  const activeConsole = outletCtx?.activeConsole || 'master';
  const { success, error } = useToast();

  const [areas, setAreas] = useState<ServiceArea[]>(() => getCachedServiceAreas());
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<string>('nexalus');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<ServiceArea | null>(null);

  // Form State
  const [brandId, setBrandId] = useState<ServiceArea['brandId']>('all');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [status, setStatus] = useState<'fully_operational' | 'expanding_soon' | 'planned'>('fully_operational');
  const [notes, setNotes] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [customTechInput, setCustomTechInput] = useState('');
  const [customAmInput, setCustomAmInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [deleteCandidate, setDeleteCandidate] = useState<ServiceArea | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  // Sync initial brand selection with active console
  useEffect(() => {
    if (activeConsole === 'am-distributors' || isAmAdmin) {
      setBrandFilter('am-distributors');
    } else {
      setBrandFilter('nexalus');
    }
  }, [activeConsole, isAmAdmin]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await getServiceAreas();
      setAreas(data);
    } catch (err: any) {
      error('Failed to Load', err?.message || 'Could not fetch service areas.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncAllHubs = async () => {
    setIsSyncingAll(true);
    try {
      const all = await syncAllStandardServiceAreas();
      setAreas(all);
      success('Standard Hubs Synced', `All ${all.length} Maharashtra hubs (Chiplun, Ratnagiri, Sangli, Kolhapur, Pune, Mumbai, Khed, Satara, Karad, Jaysinghpur) are active and synced.`);
    } catch (err: any) {
      error('Sync Failed', err?.message || 'Could not sync hubs');
    } finally {
      setIsSyncingAll(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingArea(null);
    const isAm = activeConsole === 'am-distributors' || isAmAdmin;
    const defaultBrand: ServiceArea['brandId'] = isAm ? 'am-distributors' : 'nexalus';
    const defaultServices = isAm ? [...PRESET_AM_SERVICES] : [...PRESET_TECH_SERVICES];

    setBrandId(defaultBrand);
    setLocality('');
    setCity('');
    setState('');
    setPincode('');
    setStatus('fully_operational');
    setNotes('');
    setSelectedServices(defaultServices);
    setCustomTechInput('');
    setCustomAmInput('');
    setGodowns([]);
    setIsDefaultBranch(false);
    setNewGodownName('');
    setFridgeInputs({});
    setIsModalOpen(true);
  };

  const [godowns, setGodowns] = useState<AmGodownLocation[]>([]);
  const [isDefaultBranch, setIsDefaultBranch] = useState(false);
  const [newGodownName, setNewGodownName] = useState('');
  const [fridgeInputs, setFridgeInputs] = useState<Record<string, { name: string; temp: string }>>({});

  const openEditModal = (area: ServiceArea) => {
    setEditingArea(area);
    const isAm = activeConsole === 'am-distributors' || isAmAdmin;
    setBrandId(isAm ? 'am-distributors' : 'nexalus');
    setLocality(area.locality);
    setCity(area.city);
    setState(area.state);
    setPincode(area.pincode);
    setStatus(area.status);
    setNotes(area.notes || '');
    setSelectedServices(area.services && area.services.length > 0 ? [...area.services] : []);
    setGodowns(area.godowns ? [...area.godowns] : []);
    setIsDefaultBranch(Boolean(area.isDefaultBranch));
    setNewGodownName('');
    setFridgeInputs({});
    setCustomTechInput('');
    setCustomAmInput('');
    setIsModalOpen(true);
  };

  const togglePresetService = (serviceName: string) => {
    if (selectedServices.includes(serviceName)) {
      setSelectedServices(selectedServices.filter(s => s !== serviceName));
    } else {
      setSelectedServices([...selectedServices, serviceName]);
    }
  };

  const handleRemoveService = (serviceToRemove: string) => {
    setSelectedServices(selectedServices.filter(s => s !== serviceToRemove));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locality.trim() || !pincode.trim() || !city.trim()) {
      error('Validation Error', 'City, Locality, and 6-digit PIN code are required.');
      return;
    }

    const isAm = activeConsole === 'am-distributors' || isAmAdmin;
    const effectiveBrandId: ServiceArea['brandId'] = isAm ? 'am-distributors' : 'nexalus';

    setIsSaving(true);
    try {
      const payload = {
        brandId: effectiveBrandId,
        locality: locality.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        status,
        notes: notes.trim(),
        services: selectedServices,
        ...(isAm ? { godowns, isDefaultBranch } : {})
      };

      if (editingArea) {
        const updated = await updateServiceArea(editingArea.id, payload);
        if (updated) {
          setAreas(prev => prev.map(a => a.id === updated.id ? updated : a));
        }
        success('Service Area Updated', `${locality} (${city}) has been updated.`);
      } else {
        const created = await createServiceArea(payload);
        if (created) {
          setAreas(prev => [created, ...prev]);
        }
        success('Service Area Added', `${locality} (${city}) registered with ${selectedServices.length} active services.`);
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      error('Failed to save area', err.message || 'Error occurred while saving.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCandidate) return;
    try {
      const idToDelete = deleteCandidate.id;
      setAreas(prev => prev.filter(a => a.id !== idToDelete));
      await deleteServiceArea(idToDelete);
      success('Area Removed', `${deleteCandidate.locality} was deleted from registry.`);
      setDeleteCandidate(null);
      loadData();
    } catch (err: any) {
      error('Delete Failed', err.message);
    }
  };

  // Filtered list with strict corporate isolation
  const filteredAreas = useMemo(() => {
    return areas.filter(a => {
      const isAmConsole = activeConsole === 'am-distributors' || isAmAdmin;
      if (isAmConsole) {
        if (a.brandId !== 'am-distributors') return false;
      } else {
        // Parent Company console: NEVER display A.M. Distributors coverage zones or FMCG services
        if (a.brandId === 'am-distributors') return false;
      }

      if (statusFilter !== 'all' && a.status !== statusFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inCity = a.city.toLowerCase().includes(q);
        const inLocality = a.locality.toLowerCase().includes(q);
        const inPin = a.pincode.includes(q);
        const inServices = (a.services || []).some(s => s.toLowerCase().includes(q));
        const inNotes = (a.notes || '').toLowerCase().includes(q);
        return inCity || inLocality || inPin || inServices || inNotes;
      }

      return true;
    });
  }, [areas, activeConsole, isAmAdmin, statusFilter, searchQuery]);

  // Aggregate stats
  const totalCities = useMemo(() => {
    const s = new Set<string>();
    areas.forEach(a => s.add(a.city.toLowerCase().trim()));
    return s.size;
  }, [areas]);

  const totalServices = useMemo(() => {
    const s = new Set<string>();
    areas.forEach(a => (a.services || []).forEach(serv => s.add(serv)));
    return s.size;
  }, [areas]);

  if (!isAdmin) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-rose-200 text-center max-w-lg mx-auto space-y-4 shadow-sm my-12 animate-in fade-in duration-150">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
        <p className="text-xs text-slate-600">
          Service area management is restricted to authorized administrative consoles.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-2 border border-blue-200">
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            <span>Operational Geographic Registry</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Areas Covered &amp; City Services Registry
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Manage operational cities, local delivery hubs, PIN codes, and available services across Nexalus Innovations LLP and A.M. Distributors.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <Button
            variant="outline"
            size="md"
            onClick={handleSyncAllHubs}
            isLoading={isSyncingAll}
            icon={<Sparkles className="w-4 h-4 text-amber-500" />}
            title="Populate and sync all standard Maharashtra operational cities into Firestore"
          >
            Sync All Cities
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={loadData}
            isLoading={isLoading}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            Refresh
          </Button>
          <Button
            variant="teal"
            size="md"
            onClick={openCreateModal}
            icon={<Plus className="w-4 h-4" />}
            className="shadow-md shadow-teal-700/20"
          >
            Add Service Area
          </Button>
        </div>
      </div>

      {/* Cloud Firestore Live Status Banner */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-black text-slate-900">Cloud Firestore Synced (service_areas):</span>
          <span className="text-slate-600">
            Any city, locality, or services added here are immediately saved to Firebase and updated on the public website.
          </span>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{areas.length}</div>
            <div className="text-xs font-bold text-slate-500">Registered Localities</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{totalCities}</div>
            <div className="text-xs font-bold text-slate-500">Operational Cities</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{totalServices}</div>
            <div className="text-xs font-bold text-slate-500">Service Types Offered</div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">
              {areas.filter(a => a.status === 'fully_operational').length}
            </div>
            <div className="text-xs font-bold text-slate-500">Fully Active Zones</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search city, PIN code, locality, or service..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Division Filter Tabs - Strictly scoped to active workspace */}
          {activeConsole === 'am-distributors' || isAmAdmin ? (
            <div className="inline-flex rounded-xl bg-teal-50 p-1 text-xs font-bold border border-teal-200">
              <span className="px-3 py-1.5 rounded-lg bg-teal-600 text-white shadow-xs">
                A.M. Distributors Chiplun FMCG Zones
              </span>
            </div>
          ) : (
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <span className="px-3 py-1.5 rounded-lg bg-white text-blue-700 shadow-xs font-bold">
                Parent Company Coverage (Nexalus Innovations)
              </span>
            </div>
          )}

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            aria-label="Filter areas by operational status"
            className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="fully_operational">Fully Operational</option>
            <option value="expanding_soon">Expanding Soon</option>
            <option value="planned">Planned Nodes</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">PIN &amp; Locality</th>
                <th className="py-3.5 px-4">City / State</th>
                <th className="py-3.5 px-4">Division</th>
                <th className="py-3.5 px-4 min-w-[280px]">Available Services in City</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Feeder / Schedule Notes</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAreas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 space-y-2">
                    <MapPin className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="font-semibold">No service areas found matching your query.</p>
                    <button
                      onClick={() => { setSearchQuery(''); setBrandFilter('all'); setStatusFilter('all'); }}
                      className="text-xs text-blue-600 hover:underline font-bold"
                    >
                      Clear all filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredAreas.map(area => {
                  const isAm = area.brandId === 'am-distributors';
                  const isTech = area.brandId === 'nexalus' || area.brandId === 'one-broadband';

                  return (
                    <tr
                      key={area.id}
                      onClick={() => openEditModal(area)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      {/* PIN & Locality */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-black text-slate-900 text-sm">{area.pincode}</div>
                        <div className="font-bold text-slate-800 text-xs mt-0.5">{area.locality}</div>
                      </td>

                      {/* City & State */}
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{area.city}</span>
                          {area.isDefaultBranch && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-100 text-teal-800 text-[9px] font-black uppercase">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">{area.state}</div>
                      </td>

                      {/* Division Badge */}
                      <td className="py-3.5 px-4">
                        {area.brandId === 'all' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            <Sparkles className="w-3 h-3" />
                            All Divisions
                          </span>
                        ) : isAm ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                            <Truck className="w-3 h-3" />
                            A.M. Distributors
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            <Shield className="w-3 h-3" />
                            Nexalus Tech
                          </span>
                        )}
                      </td>

                      {/* Available Services */}
                      <td className="py-3.5 px-4">
                        {area.services && area.services.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {area.services.map((svc, idx) => {
                              const isWater = svc.toLowerCase().includes('water');
                              const isMilk = svc.toLowerCase().includes('milk') || svc.toLowerCase().includes('ice');
                              const isCctv = svc.toLowerCase().includes('cctv');
                              const isFiber = svc.toLowerCase().includes('fiber') || svc.toLowerCase().includes('net');

                              let badgeClass = 'bg-slate-100 text-slate-700 border-slate-200';
                              if (isWater) badgeClass = 'bg-cyan-50 text-cyan-800 border-cyan-200';
                              else if (isMilk) badgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                              else if (isCctv) badgeClass = 'bg-indigo-50 text-indigo-800 border-indigo-200';
                              else if (isFiber) badgeClass = 'bg-blue-50 text-blue-800 border-blue-200';

                              return (
                                <span
                                  key={idx}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${badgeClass}`}
                                >
                                  <Tag className="w-2.5 h-2.5 opacity-70" />
                                  <span>{svc}</span>
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">No explicit services tagged</span>
                        )}
                      </td>

                      {/* Operational Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full ${
                            area.status === 'fully_operational'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : area.status === 'expanding_soon'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              area.status === 'fully_operational'
                                ? 'bg-emerald-500 animate-pulse'
                                : area.status === 'expanding_soon'
                                ? 'bg-amber-500'
                                : 'bg-slate-400'
                            }`}
                          />
                          {area.status === 'fully_operational'
                            ? 'OPERATIONAL'
                            : area.status === 'expanding_soon'
                            ? 'EXPANDING'
                            : 'PLANNED'}
                        </span>
                      </td>

                      {/* Notes */}
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate text-[11px]">
                        {area.notes || '—'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(area)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Service Area"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteCandidate(area)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Service Area"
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

      {/* CREATE & EDIT MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingArea ? `Edit Service Area — ${editingArea.locality}` : 'Register New Service Area & City Services'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {/* Operating Division / Entity Display (Strictly Scoped) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Operating Division / Entity
            </label>
            {activeConsole === 'am-distributors' || isAmAdmin ? (
              <div className="p-3.5 rounded-xl border border-teal-200 bg-teal-50/70 text-teal-900 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4 text-teal-600" />
                  <div>
                    <div className="font-extrabold text-xs">A.M. Distributors Chiplun</div>
                    <div className="text-[10px] text-teal-700">Chiplun Water, Dairy &amp; Cold-Chain Logistics</div>
                  </div>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-teal-200 text-teal-900">
                  Child Division
                </span>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/70 text-blue-900 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-blue-600" />
                  <div>
                    <div className="font-extrabold text-xs">Nexalus Innovations LLP</div>
                    <div className="text-[10px] text-blue-700">Commercial 4K CCTV, Fiber Leased Lines &amp; Enterprise IT</div>
                  </div>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-blue-200 text-blue-900">
                  Parent Company
                </span>
              </div>
            )}
          </div>

          {/* Location Coordinates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="City Name *"
              placeholder="e.g. Chiplun, Ratnagiri, Sangli, Pune..."
              value={city}
              onChange={e => setCity(e.target.value)}
              required
            />
            <Input
              label="Area / Zone *"
              placeholder="e.g. Chiplun MIDC & Industrial Area"
              value={locality}
              onChange={e => setLocality(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="PIN Code *"
              placeholder="e.g. 415605"
              value={pincode}
              onChange={e => setPincode(e.target.value)}
              required
            />
            <Input
              label="State *"
              placeholder="e.g. Maharashtra"
              value={state}
              onChange={e => setState(e.target.value)}
              required
            />
          </div>

          <div>
            <Select
              label="Operational Status *"
              value={status}
              onChange={e => setStatus(e.target.value as any)}
              options={[
                { value: 'fully_operational', label: 'Fully Operational (Active Dispatch)' },
                { value: 'expanding_soon', label: 'Expanding Soon (Rolling Out)' },
                { value: 'planned', label: 'Planned / Future Node' }
              ]}
            />
          </div>

          {/* Available Services in this Area / City */}
          <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
            {/* Quick 1-Click Checkboxes with Sectional Add Inputs */}
            <div className="space-y-3">
              {/* Nexalus Tech Section (Shown for All Divisions and Nexalus Innovations, NOT for A.M. Distributors) */}
              {brandId !== 'am-distributors' && (
                <div className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1.5 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                        Nexalus Innovations Tech Services
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                        {selectedServices.filter(s => PRESET_TECH_SERVICES.includes(s) || !PRESET_AM_SERVICES.includes(s)).length} Selected
                      </span>
                    </div>
                    <div className="flex gap-1.5 sm:w-80">
                      <input
                        type="text"
                        placeholder="Add custom tech service..."
                        value={customTechInput}
                        onChange={e => setCustomTechInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (customTechInput.trim() && !selectedServices.includes(customTechInput.trim())) {
                              setSelectedServices(prev => [...prev, customTechInput.trim()]);
                              setCustomTechInput('');
                            }
                          }
                        }}
                        className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (customTechInput.trim() && !selectedServices.includes(customTechInput.trim())) {
                            setSelectedServices(prev => [...prev, customTechInput.trim()]);
                            setCustomTechInput('');
                          }
                        }}
                        icon={<Plus className="w-3.5 h-3.5" />}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PRESET_TECH_SERVICES.map(svc => {
                      const isChecked = selectedServices.includes(svc);
                      return (
                        <label
                          key={svc}
                          className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-blue-50/80 border-blue-400 text-blue-900 font-bold'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePresetService(svc)}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <span>{svc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* A.M. Distributors Section (STRICTLY ONLY shown when A.M. Distributors is selected) */}
              {brandId === 'am-distributors' && (
                <div className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1.5 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                        A.M. Distributors Wholesale Logistics
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                        {selectedServices.filter(s => PRESET_AM_SERVICES.includes(s)).length} Selected
                      </span>
                    </div>
                    <div className="flex gap-1.5 sm:w-80">
                      <input
                        type="text"
                        placeholder="Add custom depot/logistics service..."
                        value={customAmInput}
                        onChange={e => setCustomAmInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (customAmInput.trim() && !selectedServices.includes(customAmInput.trim())) {
                              setSelectedServices(prev => [...prev, customAmInput.trim()]);
                              setCustomAmInput('');
                            }
                          }
                        }}
                        className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (customAmInput.trim() && !selectedServices.includes(customAmInput.trim())) {
                            setSelectedServices(prev => [...prev, customAmInput.trim()]);
                            setCustomAmInput('');
                          }
                        }}
                        icon={<Plus className="w-3.5 h-3.5" />}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PRESET_AM_SERVICES.map(svc => {
                      const isChecked = selectedServices.includes(svc);
                      return (
                        <label
                          key={svc}
                          className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-teal-50/80 border-teal-400 text-teal-900 font-bold'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePresetService(svc)}
                            className="rounded text-teal-600 focus:ring-teal-500"
                          />
                          <span>{svc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Active Selected Services Tag Cloud with Remove Button */}
            {selectedServices.length > 0 && (
              <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-1.5">
                {selectedServices.map(svc => (
                  <span
                    key={svc}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-white border border-slate-300 text-slate-800 shadow-2xs"
                  >
                    <span>{svc}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveService(svc)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Remove service"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>



          {(activeConsole === 'am-distributors' || isAmAdmin) && (
            <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-200 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-teal-900 pb-2 border-b border-teal-200/70">
                <input
                  type="checkbox"
                  checked={isDefaultBranch}
                  onChange={e => setIsDefaultBranch(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-600"
                />
                Set as Default Branch (used for &ldquo;Assign Remaining to Default Branch&rdquo;)
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-teal-900 uppercase tracking-wider">
                    Godowns &amp; Fridges in this Area ({godowns.length})
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Add multiple godowns in this area and multiple fridges inside each godown.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="Godown name (e.g. Main Cold Godown)"
                    value={newGodownName}
                    onChange={e => setNewGodownName(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-teal-200 bg-white text-xs w-52"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newGodownName.trim()) return;
                      setGodowns(prev => [
                        ...prev,
                        { id: 'gd_' + Date.now(), name: newGodownName.trim(), fridges: [] }
                      ]);
                      setNewGodownName('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                  >
                    + Godown
                  </button>
                </div>
              </div>

              {godowns.length > 0 && (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {godowns.map(gd => {
                    const frVal = fridgeInputs[gd.id] || { name: '', temp: '-18°C' };
                    return (
                      <div key={gd.id} className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900">{gd.name}</span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Fridge name (e.g. Freezer-01)"
                              value={frVal.name}
                              onChange={e =>
                                setFridgeInputs(prev => ({ ...prev, [gd.id]: { ...frVal, name: e.target.value } }))
                              }
                              className="px-2 py-1 rounded-lg border border-slate-200 text-xs w-40"
                            />
                            <input
                              type="text"
                              placeholder="-18°C"
                              value={frVal.temp}
                              onChange={e =>
                                setFridgeInputs(prev => ({ ...prev, [gd.id]: { ...frVal, temp: e.target.value } }))
                              }
                              className="px-2 py-1 rounded-lg border border-slate-200 text-xs w-16"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!frVal.name.trim()) return;
                                setGodowns(prev =>
                                  prev.map(item =>
                                    item.id === gd.id
                                      ? {
                                          ...item,
                                          fridges: [
                                            ...item.fridges,
                                            { id: 'fr_' + Date.now(), name: frVal.name.trim(), temperature: frVal.temp || '-18°C' }
                                          ]
                                        }
                                      : item
                                  )
                                );
                                setFridgeInputs(prev => ({ ...prev, [gd.id]: { name: '', temp: '-18°C' } }));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 cursor-pointer"
                            >
                              + Fridge
                            </button>
                            <button
                              type="button"
                              onClick={() => setGodowns(prev => prev.filter(item => item.id !== gd.id))}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                              title="Remove Godown"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {gd.fridges.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {gd.fridges.map(fr => (
                              <span
                                key={fr.id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-bold"
                              >
                                {fr.name} ({fr.temperature || '-18°C'})
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGodowns(prev =>
                                      prev.map(item =>
                                        item.id === gd.id
                                          ? { ...item, fridges: item.fridges.filter(f => f.id !== fr.id) }
                                          : item
                                      )
                                    )
                                  }
                                  className="text-sky-600 hover:text-rose-600 cursor-pointer"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="teal"
              size="md"
              isLoading={isSaving}
              icon={<Check className="w-4 h-4" />}
            >
              Save Service Area &amp; Services
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={!!deleteCandidate}
        onClose={() => setDeleteCandidate(null)}
        title="Confirm Area Deletion"
        maxWidth="sm"
      >
        <div className="space-y-4 text-xs text-slate-600">
          <p>
            Are you sure you want to delete <strong className="text-slate-900">{deleteCandidate?.locality}</strong> ({deleteCandidate?.city}, {deleteCandidate?.pincode})?
          </p>
          <p className="text-[11px] text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
            This will immediately remove this coverage hub and its services from the public city coverage checker on both parent and child websites.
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
