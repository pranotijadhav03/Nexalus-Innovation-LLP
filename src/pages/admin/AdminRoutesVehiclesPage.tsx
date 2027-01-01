import React, { useState, useEffect, useMemo } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { MapPin, Truck, Plus, Trash2 } from 'lucide-react';
import { AmRoute, AmVehicle, CompanyScopeId } from '../../types';
import { db } from '../../firebase/config';
import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { AdminOutletContext } from '../../components/admin/AdminLayout';
import { useToast } from '../../context/ToastContext';
import { toCamelTitleCase } from '../../utils/textFormat';

export const AdminRoutesVehiclesPage: React.FC = () => {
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

  const { success, error } = useToast();
  const [routes, setRoutes] = useState<AmRoute[]>([]);

  const scopedRoutes = useMemo(() => {
    return routes.filter(r => {
      if (activeCompany === 'am-distributors') {
        return r.companyId === 'am-distributors' || !r.companyId;
      }
      return r.companyId === activeCompany;
    });
  }, [routes, activeCompany]);
  const [vehicles, setVehicles] = useState<AmVehicle[]>([]);

  const [routeName, setRouteName] = useState('');
  const [routeAreas, setRouteAreas] = useState('');
  const [routeDays, setRouteDays] = useState('Daily');

  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [assignedRouteId, setAssignedRouteId] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const cachedRoutes = localStorage.getItem('nexalus_am_routes');
        if (cachedRoutes) setRoutes(JSON.parse(cachedRoutes));
        const cachedVehicles = localStorage.getItem('nexalus_am_vehicles');
        if (cachedVehicles) setVehicles(JSON.parse(cachedVehicles));
      } catch {}
      if (!db) return;
      try {
        const [rRes, vRes] = await Promise.allSettled([
          getDocs(collection(db, 'am_routes')),
          getDocs(collection(db, 'am_vehicles'))
        ]);
        if (rRes.status === 'fulfilled') {
          const rList = rRes.value.docs.map(d => ({ id: d.id, ...d.data() } as AmRoute));
          setRoutes(rList);
          try { localStorage.setItem('nexalus_am_routes', JSON.stringify(rList)); } catch {}
        }
        if (vRes.status === 'fulfilled') {
          const vList = vRes.value.docs.map(d => ({ id: d.id, ...d.data() } as AmVehicle));
          setVehicles(vList);
          try { localStorage.setItem('nexalus_am_vehicles', JSON.stringify(vList)); } catch {}
        }
      } catch (err) {
        console.warn('Error loading routes/vehicles/sales:', err);
      }
    };
    loadData();
  }, []);

  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (routeName.trim().length < 3) {
      error('Validation Error', 'Route Name must be at least 3 characters.');
      return;
    }
    try {
      const payload: Omit<AmRoute, 'id'> = {
        companyId: activeCompany,
        name: routeName.trim(),
        areas: routeAreas.trim(),
        scheduleDays: routeDays.trim() || 'Daily',
        active: true,
        createdAt: new Date().toISOString()
      };
      let newId = `rt-${Date.now()}`;
      if (db) {
        try {
          const ref = await addDoc(collection(db, 'am_routes'), payload);
          newId = ref.id;
        } catch {}
      }
      setRoutes(prev => {
        const next = [{ id: newId, ...payload }, ...prev];
        try { localStorage.setItem('nexalus_am_routes', JSON.stringify(next)); } catch {}
        return next;
      });
      setRouteName('');
      setRouteAreas('');
      success('Route Added', `${payload.name} added.`);
    } catch (err: any) {
      error('Error', err.message || 'Could not add route.');
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVeh = vehicleNumber.trim().toUpperCase();
    if (!/^[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,2}[\s-]?\d{4}$/.test(cleanVeh)) {
      error('Invalid Vehicle No', 'Enter valid registration number (e.g. MH-08-AB-1234).');
      return;
    }
    if (!/^[A-Za-z\s.]{2,50}$/.test(driverName.trim())) {
      error('Invalid Driver Name', 'Driver Name must be 2–50 letters only.');
      return;
    }
    if (driverPhone.trim() && !/^\d{10}$/.test(driverPhone.trim())) {
      error('Invalid Phone', 'Driver Phone must be a valid 10-digit mobile number.');
      return;
    }
    const selectedRoute = routes.find(r => r.id === assignedRouteId);
    try {
      const payload: Omit<AmVehicle, 'id'> = {
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        assignedRouteId: selectedRoute?.id || '',
        assignedRouteName: selectedRoute?.name || '',
        status: 'active',
        createdAt: new Date().toISOString()
      };
      let newId = `veh-${Date.now()}`;
      if (db) {
        try {
          const ref = await addDoc(collection(db, 'am_vehicles'), payload);
          newId = ref.id;
        } catch {}
      }
      setVehicles(prev => {
        const next = [{ id: newId, ...payload }, ...prev];
        try { localStorage.setItem('nexalus_am_vehicles', JSON.stringify(next)); } catch {}
        return next;
      });
      setVehicleNumber('');
      setDriverName('');
      setDriverPhone('');
      setAssignedRouteId('');
      success('Vehicle Added', `${payload.vehicleNumber} added.`);
    } catch (err: any) {
      error('Error', err.message || 'Could not add vehicle.');
    }
  };

  const handleDeleteRoute = async (id: string) => {
    if (db) {
      try { await deleteDoc(doc(db, 'am_routes', id)); } catch {}
    }
    setRoutes(prev => {
      const next = prev.filter(r => r.id !== id);
      try { localStorage.setItem('nexalus_am_routes', JSON.stringify(next)); } catch {}
      return next;
    });
    success('Deleted', 'Route removed.');
  };

  const handleDeleteVehicle = async (id: string) => {
    if (db) {
      try { await deleteDoc(doc(db, 'am_vehicles', id)); } catch {}
    }
    setVehicles(prev => {
      const next = prev.filter(v => v.id !== id);
      try { localStorage.setItem('nexalus_am_vehicles', JSON.stringify(next)); } catch {}
      return next;
    });
    success('Deleted', 'Vehicle removed.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Routes &amp; Vehicles</h1>
        <p className="text-sm text-slate-500">Manage delivery routes and vehicles for order assignment.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Routes */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <MapPin className="w-5 h-5 text-emerald-600" /> Delivery Routes
          </div>
          <form onSubmit={handleAddRoute} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Route Name (e.g. Chiplun - Sangli Morning)"
              value={routeName}
              onChange={e => setRouteName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Areas / Towns covered"
                value={routeAreas}
                onChange={e => setRouteAreas(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="Schedule (e.g. Mon, Wed, Fri)"
                value={routeDays}
                onChange={e => setRouteDays(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button type="submit" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold">
              <Plus className="w-4 h-4" /> Add Route
            </button>
          </form>

          <div className="divide-y divide-slate-100 pt-2">
            {scopedRoutes.map(r => (
              <div key={r.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-slate-900">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.areas} • {r.scheduleDays}</div>
                </div>
                <button onClick={() => handleDeleteRoute(r.id)} className="text-rose-500 hover:text-rose-700 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Vehicles */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Truck className="w-5 h-5 text-sky-600" /> Cold-Chain Vehicles
          </div>
          <form onSubmit={handleAddVehicle} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                maxLength={13}
                placeholder="Vehicle No (e.g. MH-08-AB-1234)"
                value={vehicleNumber}
                onChange={e => setVehicleNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9\s-]/g, '').slice(0, 13))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
              />
              <input
                type="text"
                required
                maxLength={50}
                placeholder="Driver Name"
                value={driverName}
                onChange={e => setDriverName(e.target.value.replace(/[^A-Za-z\s.]/g, ''))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                maxLength={10}
                placeholder="Driver Phone (10 digits)"
                value={driverPhone}
                onChange={e => setDriverPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={assignedRouteId}
                onChange={e => setAssignedRouteId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="">Default Route (Optional)</option>
                {scopedRoutes.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold">
              <Plus className="w-4 h-4" /> Add Vehicle
            </button>
          </form>

          <div className="divide-y divide-slate-100 pt-2">
            {vehicles.map(v => (
              <div key={v.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-slate-900">{v.vehicleNumber}</div>
                  <div className="text-xs text-slate-500">
                    Driver: {v.driverName} {v.driverPhone ? `(${v.driverPhone})` : ''} {v.assignedRouteName ? `• ${v.assignedRouteName}` : ''}
                  </div>
                </div>
                <button onClick={() => handleDeleteVehicle(v.id)} className="text-rose-500 hover:text-rose-700 p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
