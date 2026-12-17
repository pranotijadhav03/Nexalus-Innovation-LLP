import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Home } from 'lucide-react';

const SEGMENT_LABELS: Record<string, string> = {
  about: 'About Us',
  account: 'My Account',
  admin: 'Admin Console',
  'am-distributors': 'A.M. Distributors',
  'audit-logs': 'Audit Logs',
  brands: 'Our Brands',
  categories: 'Categories',
  contact: 'Contact',
  content: 'Website Content',
  enquiries: 'Inquiries CRM',
  faqs: 'FAQs',
  login: 'Login',
  'nexalus-innovations': 'Nexalus Innovations',
  orders: 'Orders & Bookings',
  plans: 'Plans & Pricing',
  products: 'Products',
  projects: 'Projects',
  purchases: 'Purchases & Stock-In',
  quote: 'Get a Quote',
  'receipt-settings': 'Receipt Settings',
  register: 'Register',
  reports: 'Reports',
  seo: 'SEO Settings',
  'service-areas': 'Service Areas',
  services: 'Services',
  solutions: 'Services',
  team: 'Leadership & Team',
  users: 'Customer Accounts',
};

function formatSegment(seg: string): string {
  if (SEGMENT_LABELS[seg]) return SEGMENT_LABELS[seg];
  if (seg.startsWith('prod-') || seg.startsWith('cat-')) {
    return seg
      .replace(/^(prod-|cat-)/, '')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }
  return seg
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

interface BreadcrumbsProps {
  variant?: 'public' | 'admin';
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ variant = 'public' }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const pathname = location.pathname;
  if (pathname === '/' || pathname === '/admin/login') {
    return null;
  }

  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  const params = new URLSearchParams(location.search);
  const sectionParam = params.get('section');
  const categoryParam = params.get('category');

  const crumbs: Array<{ label: string; to: string }> = [];

  if (variant === 'public') {
    crumbs.push({ label: 'Home', to: '/' });
  }

  let accPath = '';
  segments.forEach((seg, idx) => {
    accPath += `/${seg}`;
    // Skip '/brands' standalone link if it's just a prefix before a brand slug, or link to /brands
    const label = formatSegment(seg);
    const to =
      seg === 'brands' && idx < segments.length - 1
        ? '/brands'
        : accPath;
    crumbs.push({ label, to });
  });

  if (categoryParam) {
    crumbs.push({
      label: formatSegment(categoryParam),
      to: `${pathname}?category=${encodeURIComponent(categoryParam)}`,
    });
  }

  if (sectionParam) {
    crumbs.push({
      label: formatSegment(sectionParam.replace(/_/g, '-')),
      to: `${pathname}?section=${encodeURIComponent(sectionParam)}`,
    });
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={
        variant === 'admin'
          ? 'mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs shadow-2xs'
          : 'border-b border-slate-200/80 bg-slate-50/95'
      }
    >
      <div
        className={
          variant === 'admin'
            ? 'flex w-full flex-wrap items-center justify-between gap-2'
            : 'mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8'
        }
      >
        <ol className="flex flex-wrap items-center gap-1.5 text-slate-500">
          {crumbs.map((crumb, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <li key={`${crumb.to}-${idx}`} className="flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                {isLast ? (
                  <span className="font-bold text-slate-900 truncate max-w-[200px] sm:max-w-xs">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    to={crumb.to}
                    className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-blue-700 transition-colors"
                  >
                    {idx === 0 && variant === 'public' && <Home className="h-3.5 w-3.5 shrink-0" />}
                    <span>{crumb.label}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" />
          <span>Back</span>
        </button>
      </div>
    </nav>
  );
};
