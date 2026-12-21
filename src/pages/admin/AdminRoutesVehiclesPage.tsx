import React, { useState, useEffect } from 'react';
import { MapPin, Truck, Plus, Trash2 } from 'lucide-react';
import { AmRoute, AmVehicle } from '../../types';
import { db } from '../../firebase/config';
import { collection, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { useToast } from '../../context/ToastContext';

export const AdminRoutesVehiclesPage: React.FC = () => {
  const { success, error } = useToast();
  const [routes, setRoutes] = useState<AmRoute[]>([]);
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
      if (!db) return;
      try {
        const [rSnap, vSnap] = await Promise.all([
          getDocs(collection(db, 'am_routes')),
          getDocs(collection(db, 'am_vehicles'))
        ]);
        setRoutes(rSnap.docs.map(d => ({ id: d.id, ...d.data() } as AmRoute)));
        setVehicles(vSnap.docs.map(d => ({ id: d.id, ...d.data() } as AmVehicle)));
      } catch (err) {
        console.warn('Error loading routes/vehicles:', err);
      }
    };
    loadData();
  }, []);

  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeName.trim()) return;
    try {
      const payload: Omit<AmRoute, 'id'> = {
        name: routeName.trim(),
        areas: routeAreas.trim(),
        scheduleDays: routeDays.trim() || 'Daily',
        active: true,
        createdAt: new Date().toISOString()
      };
      if (db) {
        const ref = await addDoc(collection(db, 'am_routes'), payload);
        setRoutes(prev => [{ id: ref.id, ...payload }, ...prev]);
      }
      setRouteName('');
      setRouteAreas('');
      success('Route Added', `${payload.name} added.`);
    } catch (err: any) {
      error('Error', err.message || 'Could not add route.');
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleNumber.trim() || !driverName.trim()) return;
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
      if (db) {
        const ref = await addDoc(collection(db, 'am_vehicles'), payload);
        setVehicles(prev => [{ id: ref.id, ...payload }, ...prev]);
      }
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
    if (!db) return;
    await deleteDoc(doc(db, 'am_routes', id));
    setRoutes(prev => prev.filter(r => r.id !== id));
    success('Deleted', 'Route removed.');
  };

  const handleDeleteVehicle = async (id: string) => {
    if (!db) return;
    await deleteDoc(doc(db, 'am_vehicles', id));
    setVehicles(prev => prev.filter(v => v.id !== id));
    success('Deleted', 'Vehicle removed.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Routes &amp; Cold-Chain Vehicles</h1>
        <p className="text-sm text-slate-500">Manage delivery routes and refrigerated vehicles for order dispatch.</p>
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
            {routes.map(r => (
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
                placeholder="Vehicle No (e.g. MH-08-AB-1234)"
                value={vehicleNumber}
                onChange={e => setVehicleNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Driver Name"
                value={driverName}
                onChange={e => setDriverName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Driver Phone"
                value={driverPhone}
                onChange={e => setDriverPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={assignedRouteId}
                onChange={e => setAssignedRouteId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="">Default Route (Optional)</option>
                {routes.map(r => (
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
