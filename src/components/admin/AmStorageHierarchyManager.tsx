import React, { useState, useEffect } from 'react';
import { MapPin, Warehouse, Snowflake, Plus, Trash2 } from 'lucide-react';
import { AmCityStorage } from '../../types';
import { db } from '../../firebase/config';
import { collection, getDocs, setDoc, deleteDoc, doc } from 'firebase/firestore';
import { useToast } from '../../context/ToastContext';

const LOCAL_KEY = 'am_storage_locations_v1';

export const getCachedStorageLocations = (): AmCityStorage[] => {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const AmStorageHierarchyManager: React.FC = () => {
  const { success, error } = useToast();
  const [cities, setCities] = useState<AmCityStorage[]>(() => getCachedStorageLocations());
  const [newCityName, setNewCityName] = useState('');
  const [areaInputs, setAreaInputs] = useState<Record<string, string>>({});
  const [godownInputs, setGodownInputs] = useState<Record<string, string>>({});
  const [fridgeInputs, setFridgeInputs] = useState<Record<string, { name: string; temp: string }>>({});

  useEffect(() => {
    if (!db) return;
    getDocs(collection(db, 'am_storage_locations'))
      .then(snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AmCityStorage));
        if (list.length > 0) {
          setCities(list);
          localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
        }
      })
      .catch(() => {});
  }, []);

  const persistCity = async (cityObj: AmCityStorage) => {
    setCities(prev => {
      const idx = prev.findIndex(c => c.id === cityObj.id);
      const next = idx >= 0 ? prev.map(c => (c.id === cityObj.id ? cityObj : c)) : [cityObj, ...prev];
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      return next;
    });
    if (db) {
      try {
        await setDoc(doc(db, 'am_storage_locations', cityObj.id), cityObj);
      } catch (err: any) {
        error('Sync Warning', err.message || 'Saved locally; Firestore sync failed.');
      }
    }
  };

  const handleAddCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName.trim()) return;
    const id = newCityName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (cities.some(c => c.id === id)) {
      error('Exists', `${newCityName.trim()} already exists.`);
      return;
    }
    const cityObj: AmCityStorage = {
      id,
      city: newCityName.trim(),
      areas: [],
      updatedAt: new Date().toISOString()
    };
    await persistCity(cityObj);
    setNewCityName('');
    success('City Added', `${cityObj.city} added to storage hierarchy.`);
  };

  const handleDeleteCity = async (cityId: string) => {
    setCities(prev => {
      const next = prev.filter(c => c.id !== cityId);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      return next;
    });
    if (db) {
      try {
        await deleteDoc(doc(db, 'am_storage_locations', cityId));
      } catch {}
    }
    success('Removed', 'City removed from storage hierarchy.');
  };

  const handleAddArea = async (cityObj: AmCityStorage) => {
    const name = (areaInputs[cityObj.id] || '').trim();
    if (!name) return;
    const updated: AmCityStorage = {
      ...cityObj,
      areas: [...cityObj.areas, { id: 'area_' + Date.now(), name, godowns: [] }],
      updatedAt: new Date().toISOString()
    };
    await persistCity(updated);
    setAreaInputs(prev => ({ ...prev, [cityObj.id]: '' }));
    success('Area Added', `${name} added under ${cityObj.city}.`);
  };

  const handleAddGodown = async (cityObj: AmCityStorage, areaId: string) => {
    const key = `${cityObj.id}_${areaId}`;
    const name = (godownInputs[key] || '').trim();
    if (!name) return;
    const updated: AmCityStorage = {
      ...cityObj,
      areas: cityObj.areas.map(a =>
        a.id === areaId
          ? { ...a, godowns: [...a.godowns, { id: 'gd_' + Date.now(), name, fridges: [] }] }
          : a
      ),
      updatedAt: new Date().toISOString()
    };
    await persistCity(updated);
    setGodownInputs(prev => ({ ...prev, [key]: '' }));
    success('Godown Added', `${name} added.`);
  };

  const handleAddFridge = async (cityObj: AmCityStorage, areaId: string, godownId: string) => {
    const key = `${cityObj.id}_${areaId}_${godownId}`;
    const inp = fridgeInputs[key];
    if (!inp?.name?.trim()) return;
    const updated: AmCityStorage = {
      ...cityObj,
      areas: cityObj.areas.map(a =>
        a.id === areaId
          ? {
              ...a,
              godowns: a.godowns.map(g =>
                g.id === godownId
                  ? {
                      ...g,
                      fridges: [
                        ...g.fridges,
                        { id: 'fr_' + Date.now(), name: inp.name.trim(), temperature: inp.temp?.trim() || '-18°C' }
                      ]
                    }
                  : g
              )
            }
          : a
      ),
      updatedAt: new Date().toISOString()
    };
    await persistCity(updated);
    setFridgeInputs(prev => ({ ...prev, [key]: { name: '', temp: '' } }));
    success('Fridge Added', `${inp.name.trim()} added.`);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900">
            Cold-Chain Storage Hierarchy (City → Areas → Godowns → Fridges)
          </h2>
          <p className="text-xs text-slate-500">
            Add multiple areas per city, multiple godowns per area, and multiple fridges per godown for stock assignment.
          </p>
        </div>
        <form onSubmit={handleAddCity} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="New City (e.g. Chiplun)"
            value={newCityName}
            onChange={e => setNewCityName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold w-48"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add City
          </button>
        </form>
      </div>

      {cities.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
          No cities configured yet. Add a city above to start building Areas → Godowns → Fridges.
        </div>
      ) : (
        <div className="space-y-4">
          {cities.map(cityObj => (
            <div key={cityObj.id} className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-black text-slate-900 text-sm">
                  <MapPin className="w-4 h-4 text-teal-600" />
                  <span>{cityObj.city}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-teal-100 text-teal-800">
                    {cityObj.areas.length} Area(s)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add Area in city..."
                    value={areaInputs[cityObj.id] || ''}
                    onChange={e => setAreaInputs(prev => ({ ...prev, [cityObj.id]: e.target.value }))}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddArea(cityObj)}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700 cursor-pointer"
                  >
                    + Area
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCity(cityObj.id)}
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {cityObj.areas.length > 0 && (
                <div className="pl-4 border-l-2 border-teal-200 space-y-3">
                  {cityObj.areas.map(area => {
                    const gdKey = `${cityObj.id}_${area.id}`;
                    return (
                      <div key={area.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-bold text-slate-800">
                            Area: {area.name} <span className="text-slate-400 font-normal">({area.godowns.length} Godowns)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Add Godown..."
                              value={godownInputs[gdKey] || ''}
                              onChange={e => setGodownInputs(prev => ({ ...prev, [gdKey]: e.target.value }))}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddGodown(cityObj, area.id)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                            >
                              + Godown
                            </button>
                          </div>
                        </div>

                        {area.godowns.length > 0 && (
                          <div className="pl-3 border-l-2 border-indigo-200 space-y-2">
                            {area.godowns.map(gd => {
                              const frKey = `${cityObj.id}_${area.id}_${gd.id}`;
                              const frVal = fridgeInputs[frKey] || { name: '', temp: '-18°C' };
                              return (
                                <div key={gd.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                                      <Warehouse className="w-3.5 h-3.5 text-indigo-600" />
                                      <span>{gd.name}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        placeholder="Fridge name (e.g. Freezer-01)"
                                        value={frVal.name}
                                        onChange={e =>
                                          setFridgeInputs(prev => ({
                                            ...prev,
                                            [frKey]: { ...frVal, name: e.target.value }
                                          }))
                                        }
                                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs w-40"
                                      />
                                      <input
                                        type="text"
                                        placeholder="-18°C"
                                        value={frVal.temp}
                                        onChange={e =>
                                          setFridgeInputs(prev => ({
                                            ...prev,
                                            [frKey]: { ...frVal, temp: e.target.value }
                                          }))
                                        }
                                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs w-20"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleAddFridge(cityObj, area.id, gd.id)}
                                        className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 cursor-pointer"
                                      >
                                        + Fridge
                                      </button>
                                    </div>
                                  </div>
                                  {gd.fridges.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                      {gd.fridges.map(fr => (
                                        <span
                                          key={fr.id}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-bold"
                                        >
                                          <Snowflake className="w-3 h-3 text-sky-600" />
                                          {fr.name} ({fr.temperature || '-18°C'})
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
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
