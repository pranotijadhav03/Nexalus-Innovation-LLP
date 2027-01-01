import React, { useState, useEffect } from 'react';
import { Navigate, Outlet, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AdminSidebar } from './AdminSidebar';
import { AdminNavbar } from './AdminNavbar';
import { Breadcrumbs } from '../common/Breadcrumbs';
import { BrandId } from '../../types';

export type AdminConsoleMode = 'master' | 'nexalus-innovations' | 'am-distributors';

export interface AdminOutletContext {
  activeBrandFilter: BrandId | 'corporate' | 'all';
  activeConsole: AdminConsoleMode;
  setActiveConsole: (mode: AdminConsoleMode) => void;
  openChildConsole: (brand: 'nexalus-innovations' | 'am-distributors') => void;
  returnToMaster: () => void;
}

const CONSOLE_STORAGE_KEY = 'nexalus_admin_console_active';

export const AdminLayout: React.FC = () => {
  const { currentUser, isAuthenticated, isLoading, brandScope, isSuperAdmin, isInnovationsAdmin, isAmAdmin, isCA, isFieldStaff, isCustomer, isAdmin } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  // Auto-recovery timeout: Never let AdminLayout hang indefinitely on loading
  const [forceTimeout, setForceTimeout] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setForceTimeout(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  const location = useLocation();

  // Synchronously compute effective console on EVERY render directly from URL, role, or storage
  const paramConsole = searchParams.get('console');
  const savedConsole = typeof window !== 'undefined'
    ? ((sessionStorage.getItem(CONSOLE_STORAGE_KEY) || localStorage.getItem(CONSOLE_STORAGE_KEY)) as AdminConsoleMode)
    : null;

  const effectiveConsole: AdminConsoleMode = isCA
    ? 'master'
    : isFieldStaff
    ? (currentUser?.assignedBrandId === 'am-distributors' ? 'am-distributors' : 'nexalus-innovations')
    : isInnovationsAdmin
    ? 'nexalus-innovations'
    : isAmAdmin
    ? 'am-distributors'
    : (paramConsole === 'nexalus-innovations' || paramConsole === 'am-distributors' || paramConsole === 'master')
    ? (paramConsole as AdminConsoleMode)
    : (savedConsole === 'nexalus-innovations' || savedConsole === 'am-distributors' || savedConsole === 'master')
    ? savedConsole
    : 'master';

  // Synchronize sessionStorage, localStorage and URL query param whenever effective console changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(CONSOLE_STORAGE_KEY, effectiveConsole);
      localStorage.setItem(CONSOLE_STORAGE_KEY, effectiveConsole);
    }
    const currentParam = searchParams.get('console');
    if (effectiveConsole !== 'master' && currentParam !== effectiveConsole) {
      const next = new URLSearchParams(searchParams);
      next.set('console', effectiveConsole);
      setSearchParams(next, { replace: true });
    } else if (effectiveConsole === 'master' && currentParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('console');
      setSearchParams(next, { replace: true });
    }
  }, [effectiveConsole, searchParams, setSearchParams]);

  const setActiveConsole = (mode: AdminConsoleMode) => {
    if (!isSuperAdmin) {
      if (isInnovationsAdmin && mode !== 'nexalus-innovations') return;
      if (isAmAdmin && mode !== 'am-distributors') return;
    }

    if (typeof window !== 'undefined') {
      sessionStorage.setItem(CONSOLE_STORAGE_KEY, mode);
      localStorage.setItem(CONSOLE_STORAGE_KEY, mode);
    }

    const currentParams = new URLSearchParams(searchParams);
    if (mode === 'master') {
      currentParams.delete('console');
    } else {
      currentParams.set('console', mode);
    }
    setSearchParams(currentParams, { replace: true });
  };

  const openChildConsole = (brand: 'nexalus-innovations' | 'am-distributors') => {
    setActiveConsole(brand);
  };

  const returnToMaster = () => {
    if (isSuperAdmin) {
      setActiveConsole('master');
    }
  };

  // If currentUser is cached or loaded, render instantly! Only show loader if no user and still checking with timeout
  if (isLoading && !currentUser && !forceTimeout) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-800">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading console...</p>
        </div>
      </div>
    );
  }

  // Strictly restrict Admin Layout to verified administrators only; redirect all others to Admin Login
  if (!isAuthenticated || !isAdmin || isCustomer || !currentUser || currentUser.role === 'customer') {
    return <Navigate to="/admin/login" replace />;
  }

  // CA (Chartered Accountant) has exclusive read-only access to the CA Reports & Invoices panels
  if (
    isCA &&
    !location.pathname.startsWith('/admin/ca-reports') &&
    !location.pathname.startsWith('/admin/ca-invoices')
  ) {
    return <Navigate to="/admin/ca-reports" replace />;
  }

  // Field Staff (Sales Person / Delivery Boy) access only their assigned tasks portal
  if (isFieldStaff && !location.pathname.startsWith('/admin/staff-tasks')) {
    return <Navigate to="/admin/staff-tasks" replace />;
  }

  // Active brand filter strictly scopes each console to its own business entity:
  // - Master Console: Nexalus Innovations LLP Corporate Parent ('nexalus')
  // - Nexalus Innovations Console: Tech, CCTV & Fiber Child Division ('nexalus-innovations')
  // - A.M. Distributors Console: Chiplun FMCG & Logistics Child Division ('am-distributors')
  let activeBrandFilter: BrandId | 'corporate' | 'all' = 'nexalus';
  if (effectiveConsole === 'nexalus-innovations') {
    activeBrandFilter = 'nexalus-innovations';
  } else if (effectiveConsole === 'am-distributors') {
    activeBrandFilter = 'am-distributors';
  } else {
    activeBrandFilter = 'nexalus';
  }

  const outletContext: AdminOutletContext = {
    activeBrandFilter,
    activeConsole: effectiveConsole,
    setActiveConsole,
    openChildConsole,
    returnToMaster
  };

  return (
    <div className="h-screen bg-slate-50 flex overflow-hidden">
      {/* Dynamic Sidebar */}
      <AdminSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeConsole={effectiveConsole}
        onConsoleChange={setActiveConsole}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <AdminNavbar
          onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
          activeConsole={effectiveConsole}
          onConsoleChange={setActiveConsole}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!isCA && !isFieldStaff && <Breadcrumbs variant="admin" />}
          <Outlet key={location.pathname + location.search} context={outletContext} />
        </main>
      </div>
    </div>
  );
};
