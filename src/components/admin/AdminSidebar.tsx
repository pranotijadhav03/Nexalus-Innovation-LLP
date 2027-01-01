import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { getCachedUsers } from '../../firebase/services';
import { useAuth } from '../../context/AuthContext';
import { AdminConsoleMode } from './AdminLayout';
import {
  LayoutDashboard,
  ShoppingCart,
  FolderGit2,
  Wifi,
  Package,
  Layers,
  Wrench,
  Image,
  Inbox,
  MapPin,
  HelpCircle,
  Users,
  UserCheck,
  BarChart3,
  Globe,
  ScrollText,
  ShieldCheck,
  Shield,
  Building,
  ExternalLink,
  Sliders,
  FileText,
  ClipboardList
} from 'lucide-react';

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeConsole?: AdminConsoleMode;
  onConsoleChange?: (mode: AdminConsoleMode) => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isOpen,
  onClose,
  activeConsole = 'master',
  onConsoleChange
}) => {
  const { isSuperAdmin, isAmAdmin, isInnovationsAdmin, isCA, isFieldStaff, currentUser } = useAuth();
  const location = useLocation();

  const isAmConsole = activeConsole === 'am-distributors' || isAmAdmin;
  const isInnovationsConsole = activeConsole === 'nexalus-innovations' || isInnovationsAdmin;
  const isStrictAmOnly = isAmConsole;

  const getConsoleLink = (path: string) => {
    if (isAmConsole) {
      return path.includes('?') ? `${path}&console=am-distributors` : `${path}?console=am-distributors`;
    }
    if (isInnovationsConsole) {
      return path.includes('?') ? `${path}&console=nexalus-innovations` : `${path}?console=nexalus-innovations`;
    }
    return path;
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden backdrop-blur-xs"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white text-slate-700 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-0 lg:h-screen lg:shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r border-slate-200 shadow-xs`}
      >
        {/* Brand Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-3">
            {isAmConsole ? (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 via-emerald-600 to-cyan-500 shadow-teal-500/20 flex items-center justify-center text-white shadow-md shrink-0">
                <Building className="w-5 h-5 text-white" />
              </div>
            ) : (
              <img
                src="/images/parent-company-logo.jpg"
                alt="Nexalus Innovations LLP"
                className="w-10 h-10 rounded-xl object-contain bg-white shadow-sm border border-slate-200/90 p-0.5 shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-black text-slate-900 tracking-tight leading-tight truncate">
                {isAmConsole
                  ? 'A.M. DISTRIBUTORS'
                  : isInnovationsConsole
                  ? 'NEXALUS INNOVATIONS'
                  : 'NEXALUS INNOVATIONS LLP'}
              </h2>
              <p className="text-[10px] font-bold text-slate-500 tracking-wider uppercase truncate">
                {isAmConsole
                  ? 'Chiplun Depot Admin Console'
                  : isInnovationsConsole
                  ? 'Tech & Security Panel'
                  : 'Corporate Administration'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-md border tracking-wider bg-indigo-50 text-indigo-700 border-indigo-200 flex items-center gap-1.5 w-full justify-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Firebase Online
            </span>
          </div>

          {/* Console Switcher for Super Admin */}
          {isSuperAdmin && activeConsole !== 'master' && (
            <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider">
                  Active Console
                </p>
                <p className="text-xs font-bold text-slate-800 truncate">
                  {isAmConsole ? 'A.M. Distributors Depot' : 'Nexalus Tech'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onConsoleChange?.('master')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[10px] font-bold shrink-0 transition-colors cursor-pointer shadow-2xs"
              >
                Exit to Master
              </button>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {/* 1. Overview & Analytics */}
          <div>
            <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
              Overview &amp; Analytics
            </div>
            <div className="space-y-1">
              {!isCA && !isFieldStaff && (
                <NavLink
                  to={getConsoleLink('/admin')}
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard Overview
                </NavLink>
              )}

              {isFieldStaff && (
                <NavLink
                  to="/admin/staff-tasks"
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-amber-600 text-white shadow-sm shadow-amber-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <ClipboardList className="w-4 h-4" />
                  <span>My Assigned Tasks</span>
                </NavLink>
              )}

              {(isSuperAdmin || isCA) && (
                <>
                  <NavLink
                    to="/admin/ca-reports"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>CA Reports &amp; Audit</span>
                  </NavLink>
                  <NavLink
                    to="/admin/ca-invoices"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <span>Invoices &amp; Receipts</span>
                  </NavLink>
                </>
              )}
            </div>
          </div>

          {!isCA && !isFieldStaff && (
          <>
          {/* 2. Catalog & Commercial Operations */}
          <div>
            <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
              Catalog &amp; Operations
            </div>
            <div className="space-y-1">
              {activeConsole !== 'master' && (
              <NavLink
                to={getConsoleLink('/admin/products')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Package className="w-4 h-4" />
                Products Catalog
              </NavLink>
              )}

              {activeConsole !== 'master' && (
              <NavLink
                to={getConsoleLink('/admin/categories')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Layers className="w-4 h-4" />
                Product Categories
              </NavLink>
              )}

              {!isAmConsole && !isInnovationsConsole && (
                <NavLink
                  to={getConsoleLink('/admin/plans')}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Wifi className="w-4 h-4" />
                  Internet Plans &amp; Tariffs
                </NavLink>
              )}

              {activeConsole !== 'master' && (
              <>
              <NavLink
                to={getConsoleLink('/admin/orders')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? isAmConsole
                        ? 'bg-teal-700 text-white shadow-sm shadow-teal-500/20'
                        : isInnovationsConsole
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                        : 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <ShoppingCart className="w-4 h-4 text-orange-500" />
                <span>{isAmConsole ? 'Orders & Delivery Challans' : 'Orders & Bookings'}</span>
              </NavLink>

              <NavLink
                to={getConsoleLink('/admin/purchases')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? isAmConsole
                        ? 'bg-teal-700 text-white shadow-sm shadow-teal-500/20'
                        : isInnovationsConsole
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                        : 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>Purchases &amp; Stock-In</span>
              </NavLink>

              <NavLink
                to={getConsoleLink('/admin/reports')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? isAmConsole
                        ? 'bg-teal-700 text-white shadow-sm shadow-teal-500/20'
                        : isInnovationsConsole
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                        : 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <span>Sales Reports &amp; P&amp;L</span>
              </NavLink>
              </>
              )}

              {/* Hidden for Parent Company Admin Panel: Receipt & Document Settings */}
              {(isAmConsole || isInnovationsConsole) && (
                <NavLink
                  to={getConsoleLink('/admin/receipt-settings')}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? isAmConsole
                          ? 'bg-teal-700 text-white shadow-sm shadow-teal-500/20'
                          : isInnovationsConsole
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                          : 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <FileText className="w-4 h-4 text-indigo-500" />
                  <span>{isAmConsole ? 'Challan & Receipt Settings' : 'Receipt & Document Settings'}</span>
                </NavLink>
              )}

              <NavLink
                to={getConsoleLink('/admin/projects')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <FolderGit2 className="w-4 h-4" />
                <span>Project Gallery</span>
              </NavLink>

              <NavLink
                to={getConsoleLink('/admin/services')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive && !location.search.includes('tab=solutions')
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Wrench className="w-4 h-4" />
                Services Portfolio
              </NavLink>



              <NavLink
                to={getConsoleLink('/admin/service-areas')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <MapPin className="w-4 h-4" />
                Service Areas &amp; Coverage
              </NavLink>

              {(isAmConsole || activeConsole === 'master') && (
                <NavLink
                  to={getConsoleLink('/admin/routes-vehicles')}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <MapPin className="w-4 h-4" />
                  Routes &amp; Vehicles
                </NavLink>
              )}
            </div>
          </div>

          {/* 3. Communications & CRM */}
          <div>
            <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
              Communications &amp; CRM
            </div>
            <div className="space-y-1">
              <NavLink
                to={getConsoleLink('/admin/enquiries')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Inbox className="w-4 h-4" />
                Inquiries CRM
              </NavLink>

              <NavLink
                to={getConsoleLink('/admin/team')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Users className="w-4 h-4" />
                Leadership &amp; Staff Team
              </NavLink>

              <NavLink
                to={getConsoleLink('/admin/faqs')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <HelpCircle className="w-4 h-4" />
                FAQs Management
              </NavLink>

              {isSuperAdmin && (
                <NavLink
                  to={getConsoleLink('/admin/users?tab=customers')}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <UserCheck className="w-4 h-4 text-emerald-500" />
                  <span className="flex-1">Customer &amp; Retailer Logins</span>
                  {(() => {
                    const pendingCount = getCachedUsers().filter(
                      u => u.accountType === 'retailer' && (u.retailerStatus === 'pending' || !u.retailerStatus)
                    ).length;
                    return pendingCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
                        {pendingCount}
                      </span>
                    ) : null;
                  })()}
                </NavLink>
              )}
            </div>
          </div>

          {/* 4. Website Management */}
          <div>
            <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
              Website Management
            </div>
            <div className="space-y-1">
              <NavLink
                to={getConsoleLink('/admin/content')}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Image className="w-4 h-4" />
                Website Content &amp; Slides
              </NavLink>
            </div>
          </div>

          {/* 5. System Administration (Super Admin) */}
          {isSuperAdmin && !isAmConsole && (
            <div>
              <div className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                System Governance
              </div>
              <div className="space-y-1">


                <NavLink
                  to={getConsoleLink('/admin/seo')}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Globe className="w-4 h-4" />
                  SEO &amp; Meta Settings
                </NavLink>


              </div>
            </div>
          )}
          </>
          )}
        </div>

        {/* User Pill & Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/60 shrink-0 space-y-2">
          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-2xs">
            <div className="min-w-0">
              <div className="text-xs font-black text-slate-900 truncate">
                {currentUser?.displayName || 'Admin User'}
              </div>
              <div className="text-[10px] font-medium text-slate-500 truncate">
                {currentUser?.email}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400 justify-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Nexalus Admin Suite v3.0</span>
          </div>
        </div>
      </aside>
    </>
  );
};
