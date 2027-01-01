import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  subscribeToAdminNotifications,
  markAdminNotificationRead,
  clearAllAdminNotifications,
  resolveNotificationCompany
} from '../../firebase/services';
import { AdminNotification } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { AdminConsoleMode } from './AdminLayout';
import {
  Menu,
  Layers,
  LogOut,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  Database,
  Shield,
  Building,
  Check,
  Sparkles,
  LayoutDashboard,
  Bell,
  ShoppingCart,
  Clock,
  CheckCircle2
} from 'lucide-react';

interface AdminNavbarProps {
  onMenuToggle: () => void;
  activeConsole?: AdminConsoleMode;
  onConsoleChange?: (mode: AdminConsoleMode) => void;
}

export const AdminNavbar: React.FC<AdminNavbarProps> = ({
  onMenuToggle,
  activeConsole = 'master',
  onConsoleChange
}) => {
  const { isSuperAdmin, isInnovationsAdmin, isAmAdmin, isCA, isFieldStaff, isSalesPerson, currentUser, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const unsub = subscribeToAdminNotifications((list) => {
      setNotifications(list);
    });
    return () => unsub();
  }, []);

  const isAmConsole = activeConsole === 'am-distributors' || isAmAdmin;
  const isInnovationsConsole = activeConsole === 'nexalus-innovations' || isInnovationsAdmin;

  // Filter notifications strictly by active console company scope so child notifications never leak to parent and vice-versa
  const activeCompanyScope = isAmConsole
    ? 'am-distributors'
    : isInnovationsConsole
    ? 'nexalus-innovations'
    : 'nexalus-llp';

  // 48 hours (2 days) frontend retention cutoff in milliseconds
  const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;
  const now = Date.now();

  const scopedNotifications = notifications.filter(n => {
    // Frontend 2-day filter: keep notifications strictly within the last 48 hours without modifying DB
    if (n.createdAt) {
      const createdTime = new Date(n.createdAt).getTime();
      if (!isNaN(createdTime) && (now - createdTime) > TWO_DAYS_MS) {
        return false;
      }
    }

    // STRICT COMPANY SCOPING: Each admin console ONLY sees its own company's notifications.
    // Deep content resolution ensures that any notification referencing Ice Cream, Dairy, FMCG, Water, or Chiplun
    // goes exclusively to A.M. Distributors, CCTV/Networking goes exclusively to Nexalus Innovations,
    // and Broadband goes exclusively to Parent (Nexalus LLP).
    const notifCompany = resolveNotificationCompany(n);
    return notifCompany === activeCompanyScope;
  });

  const unreadCount = scopedNotifications.filter(n => !n.read).length;

  const formatNotificationDateTime = (isoDate: string) => {
    if (!isoDate) return '';
    try {
      const d = new Date(isoDate);
      if (isNaN(d.getTime())) return '';
      const dateStr = d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
      const timeStr = d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      return `${dateStr} • ${timeStr}`;
    } catch {
      return '';
    }
  };

  // Close notifications on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    if (isNotifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isNotifOpen]);

  const dropdownRef = useRef<HTMLDivElement>(null);


  const currentConsoleInfo = isAmConsole
    ? {
        name: 'A.M. Distributors Admin',
        subName: 'Chiplun Depot Admin Console',
        email: isAmAdmin ? currentUser?.email : 'am.distributors@nexalus.com',
        roleBadge: 'A.M. DISTRIBUTORS DEPOT ADMIN',
        badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        avatarBg: 'bg-gradient-to-tr from-emerald-600 via-teal-600 to-cyan-600',
        activeBtnBg: 'bg-emerald-600 text-white',
        ringColor: 'ring-emerald-500/10 border-emerald-400 bg-emerald-50/90',
        headerCardBg: 'bg-emerald-50/80 border-emerald-200/80',
        Icon: Building
      }
    : isInnovationsConsole
    ? {
        name: 'Nexalus Innovations Admin',
        subName: 'CCTV, Fiber & Networking Console',
        email: isInnovationsAdmin ? currentUser?.email : 'innovations@nexalus.com',
        roleBadge: 'NEXALUS INNOVATIONS ADMIN',
        badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        avatarBg: 'bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500',
        activeBtnBg: 'bg-indigo-600 text-white',
        ringColor: 'ring-indigo-500/10 border-indigo-400 bg-indigo-50/90',
        headerCardBg: 'bg-indigo-50/80 border-indigo-200/80',
        Icon: Shield
      }
    : {
        name: currentUser?.displayName || 'Nexalus Corporate Master Admin',
        subName: 'Corporate Administration',
        email: currentUser?.email || 'admin@nexalus.com',
        roleBadge: 'CORPORATE SUPER ADMIN',
        badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
        avatarBg: 'bg-gradient-to-tr from-blue-700 via-indigo-600 to-cyan-500',
        activeBtnBg: 'bg-blue-600 text-white',
        ringColor: 'ring-blue-500/10 border-blue-400 bg-blue-50/90',
        headerCardBg: 'bg-slate-50 border-slate-100',
        Icon: Layers
      };

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  const handleConsoleSelect = (mode: AdminConsoleMode) => {
    if (onConsoleChange) {
      onConsoleChange(mode);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs h-16 flex items-center justify-between px-3 sm:px-6 gap-2">
      {/* Left Menu & Corporate Console Branding */}
      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0 cursor-pointer"
          title="Toggle Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-8 h-8 rounded-lg ${currentConsoleInfo.avatarBg} text-white flex items-center justify-center shadow-xs shrink-0`}>
            <currentConsoleInfo.Icon className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-slate-900 leading-tight truncate">
              {currentConsoleInfo.name}
            </div>
            <div className="text-[10px] text-slate-500 font-semibold flex items-center gap-1.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>
                {currentConsoleInfo.subName}
              </span>
              
            </div>
          </div>
        </div>
      </div>


      {/* Right Controls: User Profile Dropdown with Consoles & Live Websites */}
      <div className="flex items-center gap-2 sm:gap-4">

        {/* IN-APP REAL-TIME ADMIN NOTIFICATIONS (Hidden for read-only CA) */}
        {!isCA && !isFieldStaff && (
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 transition-all cursor-pointer shadow-2xs"
            title="Real-Time Admin Alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white font-black text-[9px] flex items-center justify-center ring-2 ring-white animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-black uppercase tracking-wider">In-App Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-500 text-white">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {scopedNotifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clearAllAdminNotifications(activeCompanyScope)}
                    className="text-[10px] font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {scopedNotifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No notifications in the past 48 hours. New orders and payment confirmations will appear here in real-time.
                  </div>
                ) : (
                  scopedNotifications.slice(0, 15).map(n => {
                    const notifCompany = resolveNotificationCompany(n);
                    // Normalize misleading legacy titles
                    const displayTitle = (n.title === 'New Broadband Order' && notifCompany === 'am-distributors')
                      ? 'New A.M. Depot Order'
                      : (n.title === 'New Broadband Order' && notifCompany === 'nexalus-innovations')
                      ? 'New Tech & Security Order'
                      : n.title;

                    const ordersUrl = activeCompanyScope === 'am-distributors'
                      ? '/admin/orders?console=am-distributors'
                      : activeCompanyScope === 'nexalus-innovations'
                      ? '/admin/orders?console=nexalus-innovations'
                      : '/admin/orders';

                    const targetUrl =
                      n.type === 'support_ticket'
                        ? activeCompanyScope === 'am-distributors'
                          ? '/admin/enquiries?console=am-distributors'
                          : activeCompanyScope === 'nexalus-innovations'
                          ? '/admin/enquiries?console=nexalus-innovations'
                          : '/admin/enquiries'
                        : ordersUrl;

                    return (
                      <div
                        key={n.id}
                        onClick={() => {
                          markAdminNotificationRead(n.id);
                          setIsNotifOpen(false);
                          navigate(targetUrl);
                        }}
                        className={`p-3 hover:bg-slate-50 transition-colors cursor-pointer ${!n.read ? 'bg-blue-50/50' : ''}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            n.type === 'payment_collected'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {n.type === 'payment_collected' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <h4 className="text-xs font-bold text-slate-900 truncate">{displayTitle}</h4>
                              {!n.read && (
                                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" title="Unread" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug line-clamp-2">{n.message}</p>
                            <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
                              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{formatNotificationDateTime(n.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsNotifOpen(false);
                    const ordersUrl = activeCompanyScope === 'am-distributors'
                      ? '/admin/orders?console=am-distributors'
                      : activeCompanyScope === 'nexalus-innovations'
                      ? '/admin/orders?console=nexalus-innovations'
                      : '/admin/orders';
                    navigate(ordersUrl);
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
                >
                  View All Orders in Admin &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        )}

        {isCA || isFieldStaff ? (
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-black text-slate-900">{currentUser?.displayName || 'Staff User'}</div>
              <div className={`text-[10px] font-bold ${isCA ? 'text-emerald-700' : isSalesPerson ? 'text-amber-700' : 'text-sky-700'}`}>
                {isCA ? 'CA Audit Portal (Read-Only)' : isSalesPerson ? 'Sales Person Portal' : 'Delivery Boy Portal'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            aria-expanded={isDropdownOpen}
            aria-haspopup="true"
            className={`flex items-center gap-2 sm:gap-2.5 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border transition-all text-left cursor-pointer shadow-2xs group ${
              isDropdownOpen
                ? currentConsoleInfo.ringColor
                : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
            }`}
            title="Manage Admin Session & Consoles"
          >
            {/* Admin Avatar */}
            <div
              className={`w-9 h-9 rounded-xl ${currentConsoleInfo.avatarBg} text-white flex items-center justify-center font-black text-sm shadow-md ring-2 ring-white/30 shrink-0`}
            >
              <currentConsoleInfo.Icon className="w-4 h-4 text-white" />
            </div>

            {/* Admin Name & Console Subtitle */}
            <div className="text-left hidden sm:block min-w-0">
              <div className="text-xs font-black text-slate-900 leading-tight truncate max-w-[180px]">
                {currentConsoleInfo.name}
              </div>
              <div className="text-[10px] text-slate-500 font-medium truncate max-w-[180px]">
                {currentConsoleInfo.subName}
              </div>
            </div>

            {/* Dropdown Chevron Indicator */}
            <ChevronDown
              className={`w-4 h-4 text-slate-400 group-hover:text-slate-700 transition-transform duration-200 shrink-0 ${
                isDropdownOpen ? 'rotate-180 text-blue-600' : ''
              }`}
            />
          </button>

          {/* Dropdown Menu Modal / Popover */}
          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 p-3 space-y-2.5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
              {/* Account Identity Header */}
              <div className={`p-3 rounded-xl border flex items-center gap-3 ${currentConsoleInfo.headerCardBg}`}>
                <div className={`w-10 h-10 rounded-xl ${currentConsoleInfo.avatarBg} text-white flex items-center justify-center font-black text-base shadow-sm shrink-0`}>
                  <currentConsoleInfo.Icon className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-slate-900 truncate">
                    {currentConsoleInfo.name}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium truncate">
                    {currentConsoleInfo.email}
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${currentConsoleInfo.badgeColor}`}>
                      {currentConsoleInfo.roleBadge}
                    </span>
                  </div>
                </div>
              </div>

              {/* Operating Admin Panels Switcher */}
              <div className="p-2.5 bg-slate-50/80 rounded-xl space-y-1.5 border border-slate-100">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                  <span>Switch Admin Dashboard</span>
                  <span className="text-[9px] text-blue-600 font-black">3 Consoles</span>
                </div>

                <div className="space-y-1">
                  {/* Super Admin Console */}
                  <button
                    type="button"
                    disabled={!isSuperAdmin}
                    onClick={() => {
                      handleConsoleSelect('master');
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-all ${
                      activeConsole === 'master'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : isSuperAdmin
                        ? 'hover:bg-white text-slate-700 hover:text-blue-600'
                        : 'opacity-40 cursor-not-allowed text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Layers className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Super Admin Panel (Corporate)</div>
                        <div className={`text-[10px] truncate ${activeConsole === 'master' ? 'text-blue-100' : 'text-slate-400'}`}>
                          All brands & consolidated group data
                        </div>
                      </div>
                    </div>
                    {activeConsole === 'master' && <Check className="w-4 h-4 shrink-0 stroke-[3]" />}
                  </button>

                  {/* Nexalus Innovations Console */}
                  <button
                    type="button"
                    disabled={!isSuperAdmin && !isInnovationsAdmin}
                    onClick={() => {
                      handleConsoleSelect('nexalus-innovations');
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-all ${
                      activeConsole === 'nexalus-innovations'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : isSuperAdmin || isInnovationsAdmin
                        ? 'hover:bg-white text-slate-700 hover:text-blue-600'
                        : 'opacity-40 cursor-not-allowed text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Shield className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Nexalus Innovations Admin</div>
                        <div className={`text-[10px] truncate ${activeConsole === 'nexalus-innovations' ? 'text-indigo-100' : 'text-slate-400'}`}>
                          CCTV, Optical Fiber & Networking
                        </div>
                      </div>
                    </div>
                    {activeConsole === 'nexalus-innovations' && <Check className="w-4 h-4 shrink-0 stroke-[3]" />}
                  </button>

                  {/* A.M. Distributors Console */}
                  <button
                    type="button"
                    disabled={!isSuperAdmin && !isAmAdmin}
                    onClick={() => {
                      handleConsoleSelect('am-distributors');
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-lg text-left transition-all ${
                      activeConsole === 'am-distributors'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : isSuperAdmin || isAmAdmin
                        ? 'hover:bg-white text-slate-700 hover:text-emerald-700'
                        : 'opacity-40 cursor-not-allowed text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Building className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">A.M. Distributors Admin</div>
                        <div className={`text-[10px] truncate ${activeConsole === 'am-distributors' ? 'text-emerald-100' : 'text-slate-400'}`}>
                          Mineral Water, Dairy & Cold-Chain
                        </div>
                      </div>
                    </div>
                    {activeConsole === 'am-distributors' && <Check className="w-4 h-4 shrink-0 stroke-[3]" />}
                  </button>
                </div>
              </div>

              {/* Quick Website Links (The 3 Live Portals) */}
              <div className="p-2.5 bg-slate-50/80 rounded-xl space-y-1.5 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                  Live Websites &amp; Portals
                </div>
                <div className="space-y-1">
                  {/* Main Corporate Portal */}
                  <a
                    href="/"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:text-blue-600 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                      <span className="truncate">Nexalus Innovations LLP (Corporate)</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>

                  {/* Child Portal 1: Nexalus Innovations */}
                  <a
                    href="/brands/nexalus-innovations"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:text-blue-600 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                      <span className="truncate">Nexalus Innovations (Tech Portal)</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>

                  {/* Child Portal 2: A.M. Distributors Chiplun */}
                  <a
                    href="/brands/am-distributors"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:text-teal-600 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2 h-2 rounded-full bg-teal-500"></div>
                      <span className="truncate">A.M. Distributors Chiplun (Depot Portal)</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>
                </div>
              </div>

              {/* Sign Out Button */}
              <div className="pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsDropdownOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50/80 hover:bg-rose-100 hover:text-rose-700 border border-rose-200 transition-all cursor-pointer shadow-2xs"
                  title="Sign Out of Admin Console"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
        )}
      </div>
    </header>
  );
};
