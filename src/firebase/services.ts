export type { ReceiptSettings, CompanyScopeId, CustomerCompanyProfile } from '../types';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, isFirebaseConfigured, auth, firebaseConfig } from './config';
import { initializeApp as initSecondaryApp, deleteApp as deleteSecondaryApp } from 'firebase/app';
import { getAuth as getSecondaryAuth, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile } from 'firebase/auth';
import {
  Brand,
  CustomerCompanyProfile,
  CustomerDeliveryAddress,
  CustomerRegistrationData,
  PlanOrder,
  PaymentStatus,
  OrderInstallationStatus,
  PlanOrderPaymentDetails,
  PlanSnapshot,
  AdminNotification,
  CartPlanItem,
  BrandId,
  ProductCategory,
  Product,
  InternetPlan,
  BroadbandProvider,
  BroadbandPlan,
  validateBroadbandPlan,
  validateBroadbandProvider,
  Service,
  Project,
  Enquiry,
  EnquiryStatus,
  ServiceArea,
  FAQ,
  AdminUser,
  PurchaseItem,
  PurchaseRecord,
  UserRole,
  AuditLog,
  SiteBanner,
  SeoSettings,
  TeamMember,
  SolutionRequirement,
  CompanyScopeId,
  ReceiptSettings
} from '../types';
import {
  initialBrands,
  initialCategories,
  initialProducts,
  initialInternetPlans,
  initialBroadbandProviders,
  initialBroadbandPlans,
  initialServices,
  initialProjects,
  initialServiceAreas,
  initialFaqs,
  initialBanners,
  initialUsers,
  initialEnquiries,
  initialSeoSettings,
  initialTeamMembers,
  initialSolutionRequirements
} from '../data/initialData';

// Storage Keys for resilient local state
const DATA_VERSION = 'v11_';
const STORAGE_KEYS = {
  BRANDS: DATA_VERSION + 'nexalus_store_brands',
  CATEGORIES: DATA_VERSION + 'nexalus_store_categories',
  PRODUCTS: DATA_VERSION + 'nexalus_store_products',
  PLANS: DATA_VERSION + 'nexalus_store_plans',
  BROADBAND_PROVIDERS: DATA_VERSION + 'nexalus_store_broadband_providers',
  BROADBAND_PLANS: DATA_VERSION + 'nexalus_store_broadband_plans',
  SERVICES: DATA_VERSION + 'nexalus_store_services',
  SOLUTION_REQUIREMENTS: DATA_VERSION + 'nexalus_store_solution_requirements',
  PROJECTS: DATA_VERSION + 'nexalus_store_projects',
  ENQUIRIES: DATA_VERSION + 'nexalus_store_enquiries',
  PLAN_ORDERS: DATA_VERSION + 'nexalus_store_plan_orders',
  ADMIN_NOTIFICATIONS: DATA_VERSION + 'nexalus_store_admin_notifications',
  SERVICE_AREAS: DATA_VERSION + 'nexalus_store_service_areas',
  FAQS: DATA_VERSION + 'nexalus_store_faqs',
  BANNERS: DATA_VERSION + 'nexalus_store_banners',
  USERS: DATA_VERSION + 'nexalus_store_users',
  AUDIT_LOGS: DATA_VERSION + 'nexalus_store_audit_logs',
  SEO: DATA_VERSION + 'nexalus_store_seo',
  TEAM: DATA_VERSION + 'nexalus_store_team',
  RECEIPT_SETTINGS: DATA_VERSION + 'nexalus_store_receipt_settings',
  PURCHASES: DATA_VERSION + 'nexalus_store_purchases'
};


export function withTimeout<T>(promise: Promise<T>, ms = 1200): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`Firestore request timed out after ${ms}ms`)), ms))
  ]);
}

// Cross-Tab & Cross-Window Real-Time Broadcast Synchronization
const hasBroadcastChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window;
const tabSyncChannel = hasBroadcastChannel
  ? new BroadcastChannel('nexalus_tab_sync_channel')
  : null;

if (tabSyncChannel) {
  tabSyncChannel.onmessage = (event) => {
    if (event.data?.type === 'nexalus_data_update' && event.data?.key) {
      window.dispatchEvent(new CustomEvent('nexalus_data_update', { 
        detail: { key: event.data.key, source: 'remote' } 
      }));
    }
  };
} else if (typeof window !== 'undefined') {
  // Fallback ONLY when BroadcastChannel is not supported by the environment
  window.addEventListener('storage', (event) => {
    if (event.key && event.key.startsWith('nexalus_')) {
      window.dispatchEvent(new CustomEvent('nexalus_data_update', { 
        detail: { key: event.key, source: 'remote' } 
      }));
    }
  });
}

// Throttle event notifications per key to prevent storming / CPU spin loops across tabs
const lastNotifyTimes = new Map<string, number>();

function notifyDataUpdate(key: string): void {
  const now = Date.now();
  const lastTime = lastNotifyTimes.get(key) || 0;
  // If notification for this exact key fired less than 200ms ago, skip to eliminate ping-pong storms
  if (now - lastTime < 200) {
    return;
  }
  lastNotifyTimes.set(key, now);

  try {
    // 1. Dispatch event to current tab
    window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key, source: 'local' } }));
    // 2. Broadcast immediately across all open tabs/windows
    tabSyncChannel?.postMessage({ type: 'nexalus_data_update', key, timestamp: now });
  } catch (err) {
    console.error('Failed to notify data update:', err);
  }
}

function sanitizeStoredBanners(parsed: any): any {
  if (!Array.isArray(parsed)) return parsed;
  return parsed.map((b: any) => {
    if (!b) return b;
    const defaultBanner = initialBanners.find(ib => ib.id === b.id || ib.brandId === b.brandId);
    let t = b.title;
    let s = b.subtitle;
    let c1 = b.ctaText;
    let c2 = b.secondaryCtaText;
    if (t && (t.includes('aaa') || t.includes('.aaa') || t.toLowerCase() === 'aaa')) {
      t = 'Connecting Businesses. Protecting What Matters.';
    }
    if (s && (s.includes('aaaa') || s.includes('aaa') || s.toLowerCase() === 'aaa')) {
      s = 'Nexalus Innovations LLP delivers connectivity, security and networking solutions designed for homes, businesses and modern enterprises.';
    }
    if (c1 && c1.includes('aaa')) c1 = 'Request a Quotation';
    if (c2 && c2.includes('aaa')) c2 = 'Explore Solutions';
    return {
      ...(defaultBanner || {}),
      ...b,
      navbarSettings: b.navbarSettings || defaultBanner?.navbarSettings,
      ourBrandsCards: b.ourBrandsCards || defaultBanner?.ourBrandsCards,
      whereServicesUsed: b.whereServicesUsed || defaultBanner?.whereServicesUsed,
      distributionVerticals: b.distributionVerticals || defaultBanner?.distributionVerticals,
      footerSettings: b.footerSettings || defaultBanner?.footerSettings,
      showcaseProductIds: b.showcaseProductIds || defaultBanner?.showcaseProductIds,
      title: t,
      subtitle: s,
      ctaText: c1,
      secondaryCtaText: c2
    };
  });
}

// Generic Local Storage Helpers
function getLocalItem<T>(key: string, defaultValue: T): T {
  try {
    let saved = localStorage.getItem(key);
    if (!saved && key === STORAGE_KEYS.BANNERS) {
      saved = localStorage.getItem("nexalus_site_banners");
    }
    if (!saved) {
      localStorage.setItem(key, JSON.stringify(defaultValue));
      if (key === STORAGE_KEYS.BANNERS) {
        try { localStorage.setItem("nexalus_site_banners", JSON.stringify(defaultValue)); } catch {}
      }
      return defaultValue;
    }
    const parsed = JSON.parse(saved);
    if (key === STORAGE_KEYS.BANNERS || key === 'nexalus_site_banners') {
      return sanitizeStoredBanners(parsed);
    }
    return parsed;
  } catch {
    return defaultValue;
  }
}

function setLocalItem<T>(key: string, value: T, notify = true): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    if (key === STORAGE_KEYS.BANNERS) {
      try { localStorage.setItem("nexalus_site_banners", JSON.stringify(value)); } catch {}
    }
    // Dispatch cross-tab update event ONLY if notify is true
    if (notify) {
      notifyDataUpdate(key);
      if (key === STORAGE_KEYS.BANNERS) {
        notifyDataUpdate("nexalus_site_banners");
      }
    }
  } catch (err) {
    console.error("Failed to save to localStorage:", err);
  }
}

/**
 * Recursively cleans any undefined properties so Firestore writes never fail
 * with "Unsupported field value: undefined"
 */
export function cleanFirestoreData<T extends Record<string, any>>(obj: T): any {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => (typeof item === 'object' && item !== null ? cleanFirestoreData(item) : item));
  }
  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        clean[key] = cleanFirestoreData(value);
      } else if (Array.isArray(value)) {
        clean[key] = value.map(item => (typeof item === 'object' && item !== null ? cleanFirestoreData(item) : item));
      } else {
        clean[key] = value;
      }
    }
  }
  return clean;
}

// Auto-seed localStorage only on first visit when keys do not exist yet
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const rawProds = window.localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (rawProds === null) {
      window.localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(initialProducts));
    }
    const rawCats = window.localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (rawCats === null) {
      window.localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(initialCategories));
    }
  } catch {
    // Ignore storage parse issues
  }
}

// ----------------------------------------------------
// SYNCHRONOUS CACHE GETTERS (Instant 0ms Page Paint)
// ----------------------------------------------------
export function getCachedProducts(brandId?: BrandId | CompanyScopeId | 'corporate' | 'all'): Product[] {
  let products = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
  
  // Guard against any obsolete products in storage (purely in-memory, no write loops)
  const hasInvalid = !Array.isArray(products) || products.some(p => 
    !p || typeof p.id !== 'string' || (
      !p.id.includes('nexalus-llp') && 
      !(p.id.startsWith('prod-nexalus-') && !p.id.includes('llp')) && 
      !p.id.startsWith('prod-am')
    )
  );
  if (hasInvalid || products.length === 0) {
    products = initialProducts;
  }

  // Deduplicate products strictly by id to eliminate duplicate React key errors
  const uniqueProductsMap = new Map<string, Product>();
  products.forEach(p => {
    if (p && p.id && !uniqueProductsMap.has(p.id)) {
      uniqueProductsMap.set(p.id, p);
    }
  });
  if (uniqueProductsMap.size !== products.length) {
    products = Array.from(uniqueProductsMap.values());
  }

  // Ensure all recent and existing products have explicit inventory fields populated in memory
  products = products.map(p => {
    if (p.stockQuantity === undefined || p.lowStockThreshold === undefined) {
      const isAm = p.id.startsWith('prod-am') || p.brandId === 'am-distributors';
      const defaultStock = isAm ? 120 : 25;
      const defaultThresh = isAm ? 20 : 8;
      const finalStock = p.stockQuantity !== undefined ? p.stockQuantity : (p.availability === 'out_of_stock' ? 0 : defaultStock);
      const finalThresh = p.lowStockThreshold !== undefined ? p.lowStockThreshold : defaultThresh;
      return {
        ...p,
        stockQuantity: finalStock,
        lowStockThreshold: finalThresh,
        availability: finalStock === 0 ? 'out_of_stock' : p.availability
      };
    }
    return p;
  });

  if (brandId && brandId !== 'all') {
    if (brandId === 'am-distributors' || (brandId as any) === 'am') {
      return products.filter(p => p.id.startsWith('prod-am') || p.companyId === 'am-distributors' || p.brandId === 'am-distributors');
    }
    if (brandId === 'nexalus-innovations') {
      return products.filter(p => ((p.id.startsWith('prod-nexalus-') && !p.id.includes('llp')) || p.companyId === 'nexalus-innovations' || p.brandId === 'nexalus-innovations') && !p.id.includes('llp') && p.companyId !== 'nexalus-llp');
    }
    // Parent company: Nexalus Innovations LLP (ONLY products with nexalus-llp in ID or companyId or brandId)
    return products.filter(p => p.id.includes('nexalus-llp') || p.companyId === 'nexalus-llp' || p.brandId === 'nexalus');
  }
  return products;
}

export function subscribeToProducts(
  callback: (products: Product[]) => void,
  brandId?: BrandId | CompanyScopeId | 'corporate' | 'all'
): () => void {
  const emitCached = () => {
    try {
      const prods = getCachedProducts(brandId);
      callback(prods);
    } catch (err) {
      console.warn('Initial product emit warning:', err);
    }
  };

  emitCached();

  let unsubFirestore: (() => void) | null = null;
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, 'products');
      unsubFirestore = onSnapshot(colRef, () => {
        getProducts(brandId === 'all' ? undefined : brandId).then(data => callback(data)).catch(() => emitCached());
      }, () => emitCached());
    } catch {
      emitCached();
    }
  }

  const handleUpdate = (e: any) => {
    if (e.detail?.key === STORAGE_KEYS.PRODUCTS) {
      emitCached();
    }
  };

  window.addEventListener('nexalus_data_update', handleUpdate);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
  };
}

export const OBSOLETE_CATEGORY_IDS = new Set([
  'cat-access', 'cat-bullet', 'cat-cctv-surveillance', 'cat-dome',
  'cat-enterprise-networking', 'cat-extenders', 'cat-ip', 'cat-mesh',
  'cat-nvr', 'cat-onu', 'cat-optical-fiber', 'cat-ptz', 'cat-routers'
]);

export function isObsoleteCategoryId(id: string): boolean {
  if (!id || typeof id !== 'string') return true;
  if (OBSOLETE_CATEGORY_IDS.has(id)) return true;
  if (id.startsWith('cat-itti-')) return true;
  if (id.startsWith('cat-nex-') && !id.startsWith('cat-nexalus-')) return true;
  const isParent = id.includes('nexalus-llp');
  const isInnovations = id.startsWith('cat-nexalus-') && !id.includes('llp');
  const isAm = id.startsWith('cat-am');
  return !(isParent || isInnovations || isAm);
}

export function getCachedCategories(brandId?: BrandId | CompanyScopeId | 'corporate' | 'all'): ProductCategory[] {
  let categories = getLocalItem<ProductCategory[]>(STORAGE_KEYS.CATEGORIES, initialCategories);
  
  // Guard against any obsolete categories in storage (purely in-memory, zero write side-effects)
  categories = categories.filter(c => c && typeof c.id === 'string' && !isObsoleteCategoryId(c.id));
  if (categories.length === 0) {
    categories = initialCategories;
  }

  if (brandId && brandId !== 'all') {
    if (brandId === 'am-distributors' || (brandId as any) === 'am') {
      return categories.filter(c => c.id.startsWith('cat-am') || c.companyId === 'am-distributors');
    }
    if (brandId === 'nexalus-innovations') {
      return categories.filter(c => (c.id.startsWith('cat-nexalus-') && !c.id.includes('llp')) || c.companyId === 'nexalus-innovations');
    }
    // Parent company: Nexalus Innovations LLP (ONLY categories with nexalus-llp in ID or companyId)
    return categories.filter(c => c.id.includes('nexalus-llp') || c.companyId === 'nexalus-llp');
  }
  return categories;
}

export function subscribeToCategories(
  callback: (categories: ProductCategory[]) => void,
  brandId?: BrandId | CompanyScopeId | 'corporate' | 'all'
): () => void {
  const emitCached = () => {
    try {
      const cats = getCachedCategories(brandId);
      callback(cats);
    } catch (err) {
      console.warn('Initial category emit warning:', err);
    }
  };

  emitCached();

  let unsubFirestore: (() => void) | null = null;
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, 'categories');
      unsubFirestore = onSnapshot(colRef, () => {
        getCategories(brandId === 'all' ? undefined : brandId).then(data => callback(data)).catch(() => emitCached());
      }, () => emitCached());
    } catch {
      emitCached();
    }
  }

  const handleUpdate = (e: any) => {
    if (e.detail?.key === STORAGE_KEYS.CATEGORIES) {
      emitCached();
    }
  };

  window.addEventListener('nexalus_data_update', handleUpdate);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
  };
}

export function getCachedServices(brandId?: BrandId | 'nexalus' | 'corporate' | 'all'): Service[] {
  let services = getLocalItem<Service[]>(STORAGE_KEYS.SERVICES, initialServices);
  if (!services.some(s => s.id === 'srv-nex-2') || services.length < initialServices.length) {
    services = initialServices;
  }
  if (brandId && brandId !== 'all') {
    if (brandId === 'nexalus-innovations') {
      services = services.filter(s =>
        s.brandId === 'nexalus-innovations' ||
        s.brandId === 'cp-plus' ||
        s.brandId === 'one-broadband' ||
        s.brandId === 'itti-networking'
      );
    } else if (brandId === 'corporate' || (brandId as any) === 'nexalus') {
      services = services.filter(s => s.brandId === 'nexalus');
    } else {
      services = services.filter(s => s.brandId === brandId);
    }
  }
  return services;
}

export function getCachedEnquiries(brandScope?: BrandId | 'all' | 'general' | 'corporate', statusFilter?: EnquiryStatus | 'all'): Enquiry[] {
  let enquiries = getLocalItem<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, initialEnquiries);
  if (brandScope && brandScope !== 'all') {
    if (brandScope === 'nexalus-innovations') {
      enquiries = enquiries.filter(e =>
        e.brandId === 'nexalus-innovations' ||
        e.brandId === 'cp-plus' ||
        e.brandId === 'one-broadband' ||
        e.brandId === 'itti-networking'
      );
    } else if (brandScope === 'corporate' || (brandScope as any) === 'nexalus') {
      enquiries = enquiries.filter(e => e.websiteId === 'corporate' || e.brandId === 'nexalus' || !e.brandId || (e.brandId as any) === 'general');
    } else {
      enquiries = enquiries.filter(e => e.brandId === brandScope);
    }
  }
  if (statusFilter && statusFilter !== 'all') {
    enquiries = enquiries.filter(e => e.status === statusFilter);
  }
  return enquiries;
}

export function getCachedUsers(): AdminUser[] {
  const users = getLocalItem<AdminUser[]>(STORAGE_KEYS.USERS, initialUsers);
  return [...users].sort((a, b) => {
    const timeA = new Date(a.createdAt || a.lastLogin || 0).getTime();
    const timeB = new Date(b.createdAt || b.lastLogin || 0).getTime();
    return timeB - timeA;
  });
}

export function getCachedTeamMembers(division?: string): TeamMember[] {
  const members = getLocalItem<TeamMember[]>(STORAGE_KEYS.TEAM, initialTeamMembers);
  if (!division || division === 'all') return members;
  return members.filter(m => m.division === division || m.division === 'all');
}

export function getCachedAuditLogs(): AuditLog[] {
  return getLocalItem<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, []);
}

export function getCachedInternetPlans(): InternetPlan[] {
  return getLocalItem<InternetPlan[]>(STORAGE_KEYS.PLANS, initialInternetPlans);
}

export function alignPlanSpeedWithDetails(p: BroadbandPlan): BroadbandPlan {
  if (p && p.speed && p.name) {
    const speedNumMatch = p.speed.match(/(\d+)/);
    const nameNumMatch = p.name.match(/(\d+)\s*Mbps/i);
    if (speedNumMatch && nameNumMatch && speedNumMatch[1] !== nameNumMatch[1]) {
      const oldNum = nameNumMatch[1];
      const newNum = speedNumMatch[1];
      const oldText = `${oldNum} Mbps`;
      const newText = `${newNum} Mbps`;
      const newName = p.name.replace(new RegExp(oldText, 'gi'), newText);
      const newDesc = p.description ? p.description.replace(new RegExp(oldText, 'gi'), newText) : p.description;
      const newFeats = Array.isArray(p.features) ? p.features.map(f => f.replace(new RegExp(oldText, 'gi'), newText)) : p.features;
      return {
        ...p,
        name: newName,
        description: newDesc,
        features: newFeats
      };
    }
  }
  return p;
}

export function getCachedBroadbandPlans(providerId?: string): BroadbandPlan[] {
  let plans = getLocalItem<BroadbandPlan[]>(STORAGE_KEYS.BROADBAND_PLANS, initialBroadbandPlans);
  plans = plans.map(alignPlanSpeedWithDetails);
  if (providerId) return plans.filter(p => p.providerId === providerId);
  return plans;
}

const PUBLISHED_BROADBAND_CACHE = 'nexalus_published_broadband_catalog';

export function getCachedPublishedBroadbandPlans(providerId?: string): BroadbandPlan[] {
  const published = getLocalItem<BroadbandPlan[] | null>(PUBLISHED_BROADBAND_CACHE, null);
  return (published ?? getCachedBroadbandPlans())
    .filter(plan => plan.published === true && (!providerId || plan.providerId === providerId))
    .map(alignPlanSpeedWithDetails);
}

export function getCachedBroadbandProviders(enabledOnly = false): BroadbandProvider[] {
  let providers = getLocalItem<BroadbandProvider[]>(STORAGE_KEYS.BROADBAND_PROVIDERS, initialBroadbandProviders);
  if (enabledOnly) {
    providers = providers.filter(p => p.enabled);
  }
  return providers.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
}

export function getCachedBanners(brandId?: BrandId | 'nexalus'): SiteBanner[] {
  const banners = getLocalItem<SiteBanner[]>(STORAGE_KEYS.BANNERS, initialBanners);
  if (brandId) {
    return banners.filter(b => {
      if (brandId === 'nexalus' || (brandId as any) === 'corporate') {
        return b.brandId === 'nexalus' || b.id === 'ban-parent';
      }
      if (brandId === 'nexalus-innovations') {
        return b.brandId === 'nexalus-innovations' || b.id === 'ban-innovations';
      }
      if (brandId === 'am-distributors') {
        return b.brandId === 'am-distributors' || b.id === 'ban-am';
      }
      return b.brandId === brandId;
    });
  }
  return banners;
}

export function getCachedFaqs(brandId?: BrandId | 'nexalus' | 'corporate' | 'all'): FAQ[] {
  const faqs = getLocalItem<FAQ[]>(STORAGE_KEYS.FAQS, initialFaqs);
  if (brandId && brandId !== 'all') {
    if (brandId === 'nexalus-innovations') {
      return faqs.filter(f =>
        f.brandId === 'nexalus-innovations' ||
        f.brandId === 'cp-plus' ||
        f.brandId === 'one-broadband' ||
        f.brandId === 'itti-networking'
      );
    } else if (brandId === 'corporate' || (brandId as any) === 'nexalus') {
      return faqs.filter(f => f.brandId === 'nexalus');
    }
    return faqs.filter(f => f.brandId === brandId);
  }
  return faqs;
}

export function mergeWithInitialServiceAreas(incomingAreas: ServiceArea[]): ServiceArea[] {
  const map = new Map<string, ServiceArea>();

  // 1. Populate all initial baseline cities (Chiplun, Ratnagiri, Sangli, Kolhapur, Pune, Mumbai, Khed, Satara, Karad, Jaysingpur)
  initialServiceAreas.forEach(a => {
    map.set(a.city.toLowerCase().trim(), a);
  });

  // 2. Overlay or add any items from Firestore / Admin additions
  (incomingAreas || []).forEach(a => {
    if (a && a.city) {
      const key = a.city.toLowerCase().trim();
      const existing = map.get(key);
      const mergedArea = { ...(existing || {}), ...a };
      // Sanitize Satara if cached local storage or database had obsolete Karad reference in locality
      if (mergedArea.city?.toLowerCase().trim() === 'satara' && mergedArea.locality?.toLowerCase().includes('karad')) {
        mergedArea.locality = 'Satara MIDC, Satara City Center & Highway Corridor';
      }
      map.set(key, mergedArea);
    }
  });

  return Array.from(map.values());
}

export function getCachedServiceAreas(): ServiceArea[] {
  const local = getLocalItem<ServiceArea[]>(STORAGE_KEYS.SERVICE_AREAS, initialServiceAreas);
  return mergeWithInitialServiceAreas(local);
}

// ----------------------------------------------------
// AUDIT LOGGING
// ----------------------------------------------------
export async function addAuditLog(
  action: string,
  details: string,
  brandId?: BrandId | 'general',
  userEmail: string = 'system'
): Promise<void> {
  const newLog: AuditLog = {
    id: 'log-' + Date.now(),
    timestamp: new Date().toISOString(),
    userId: 'admin-action',
    userEmail,
    action,
    details,
    brandId: brandId || 'general'
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'auditLogs', newLog.id), newLog);
      return;
    } catch (e) {
      console.warn('Firestore addAuditLog error:', e);
    }
  }

  const logs = getLocalItem<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, []);
  setLocalItem(STORAGE_KEYS.AUDIT_LOGS, [newLog, ...logs].slice(0, 200));
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'));
      const snapshot = await withTimeout(getDocs(q), 1200);
      if (!snapshot.empty) {
        return snapshot.docs.map(d => d.data() as AuditLog);
      }
    } catch (e) {
      console.warn('Firestore getAuditLogs error:', e);
    }
  }
  return getLocalItem<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, []);
}

// ----------------------------------------------------
// BRANDS
// ----------------------------------------------------
export async function getBrands(): Promise<Brand[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await withTimeout(getDocs(collection(db, 'brands')), 1200);
      if (!snapshot.empty) {
        return snapshot.docs.map(d => d.data() as Brand);
      }
    } catch (e) {
      console.warn('Firestore getBrands error:', e);
    }
  }
  return getLocalItem<Brand[]>(STORAGE_KEYS.BRANDS, initialBrands);
}

export async function getBrandById(id: BrandId): Promise<Brand | undefined> {
  const brands = await getBrands();
  return brands.find(b => b.id === id);
}

// ----------------------------------------------------
// PRODUCT CATEGORIES
// ----------------------------------------------------
export async function getCategories(brandId?: BrandId | CompanyScopeId | 'corporate' | 'all'): Promise<ProductCategory[]> {
  if (isFirebaseConfigured && db) {
    try {
      const q = collection(db, 'categories');
      const snapshot = await withTimeout(getDocs(q), 2500);
      if (!snapshot.empty) {
        const fsCats = snapshot.docs
          .map(d => ({ id: d.id, ...d.data() } as ProductCategory))
          .filter(c => c && typeof c.id === 'string' && !isObsoleteCategoryId(c.id));
        if (fsCats.length > 0) {
          setLocalItem(STORAGE_KEYS.CATEGORIES, fsCats, false);
        }
      }
    } catch (e) {
      console.warn('Firestore getCategories error:', e);
    }
  }

  return getCachedCategories(brandId);
}

export async function createCategory(cat: Omit<ProductCategory, 'id'>, companyScope?: CompanyScopeId): Promise<ProductCategory> {
  const compId: CompanyScopeId = companyScope || cat.companyId || (
    cat.brandId === 'am-distributors'
      ? 'am-distributors'
      : (cat.brandId === 'nexalus' ? 'nexalus-llp' : 'nexalus-innovations')
  );

  const companyKey = compId === 'am-distributors'
    ? 'am'
    : compId === 'nexalus-innovations'
    ? 'nexalus'
    : 'nexalus-llp';

  const assignedBrand: BrandId = compId === 'am-distributors'
    ? 'am-distributors'
    : compId === 'nexalus-innovations'
    ? 'nexalus-innovations'
    : 'nexalus';

  const slugified = (cat.slug || cat.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const cleanSlug = slugified.replace(/^cat-(nexalus-llp|nexalus|am|llp|nex)-/, '');
  const id = `cat-${companyKey}-${cleanSlug || 'general'}`;

  const companyName = compId === 'am-distributors'
    ? 'A.M. Distributors Chiplun'
    : compId === 'nexalus-innovations'
    ? 'Nexalus Innovations'
    : 'Nexalus Innovations LLP';

  const newCat: ProductCategory = {
    ...cat,
    id,
    brandId: assignedBrand,
    companyId: compId,
    companyName
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'categories', newCat.id), cleanFirestoreData(newCat));
    } catch (e: any) {
      console.error('Firestore createCategory error:', e);
      throw new Error(`Failed to save category to database: ${e.message}`);
    }
  }

  const categories = getLocalItem<ProductCategory[]>(STORAGE_KEYS.CATEGORIES, initialCategories);
  const updated = [...categories, newCat];
  setLocalItem(STORAGE_KEYS.CATEGORIES, updated);
  await addAuditLog('CREATE_CATEGORY', `Created category: ${newCat.name}`, newCat.brandId);
  return newCat;
}

export async function updateCategory(id: string, updates: Partial<ProductCategory>): Promise<ProductCategory | null> {
  const categories = getLocalItem<ProductCategory[]>(STORAGE_KEYS.CATEGORIES, initialCategories);
  const index = categories.findIndex(c => c.id === id);
  if (index === -1) return null;

  const prevName = categories[index].name;
  const updatedCat: ProductCategory = {
    ...categories[index],
    ...updates,
    id
  };
  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'categories', id), cleanFirestoreData(updates));
    } catch (e) {
      console.warn('Firestore updateCategory error:', e);
    }
  }

  categories[index] = updatedCat;
  setLocalItem(STORAGE_KEYS.CATEGORIES, categories);

  // If category name was updated, synchronize all products carrying this categoryId
  if (updates.name && updates.name !== prevName) {
    const products = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
    let changed = false;
    const updatedProducts = products.map(p => {
      if (p.categoryId === id) {
        changed = true;
        return { ...p, categoryName: updates.name! };
      }
      return p;
    });
    if (changed) {
      setLocalItem(STORAGE_KEYS.PRODUCTS, updatedProducts);
    }
    // Also update all matching products in Firestore so categoryName stays in sync
    if (isFirebaseConfigured && db) {
      try {
        const qProds = query(collection(db, 'products'), where('categoryId', '==', id));
        getDocs(qProds).then(snap => {
          snap.forEach(async (docSnap) => {
            try {
              await updateDoc(docSnap.ref, { categoryName: updates.name });
            } catch {}
          });
        }).catch(err => {
          console.warn('Firestore sync product categoryName error:', err);
        });
      } catch (err) {
        console.warn('Firestore sync product categoryName error:', err);
      }
    }
  }

  await addAuditLog('UPDATE_CATEGORY', `Updated category: ${updatedCat.name}`, updatedCat.brandId);
  return updatedCat;
}

export async function deleteCategory(id: string): Promise<void> {
  const categories = getLocalItem<ProductCategory[]>(STORAGE_KEYS.CATEGORIES, initialCategories);
  const target = categories.find(c => c.id === id);
  const updated = categories.filter(c => c.id !== id);

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (e) {
      console.warn('Firestore deleteCategory error:', e);
    }
  }

  setLocalItem(STORAGE_KEYS.CATEGORIES, updated);
  if (target) {
    await addAuditLog('DELETE_CATEGORY', `Deleted category: ${target.name}`, target.brandId);
  }
}

// ----------------------------------------------------
// PRODUCTS
// ----------------------------------------------------
export async function getProducts(brandId?: BrandId | CompanyScopeId | 'corporate' | 'all', publishedOnly = false): Promise<Product[]> {
  if (isFirebaseConfigured && db) {
    try {
      const q = collection(db, 'products');
      const snapshot = await withTimeout(getDocs(q), 2500);
      const fsProds = snapshot.docs
        .map(d => {
          const data = d.data();
          const isAm = d.id.startsWith('prod-am') || data.brandId === 'am-distributors' || data.companyId === 'am-distributors';
          const defaultStock = isAm ? 120 : 25;
          const defaultThresh = isAm ? 20 : 8;
          const stockQty = data.stockQuantity !== undefined ? data.stockQuantity : (data.availability === 'out_of_stock' ? 0 : defaultStock);
          const thresh = data.lowStockThreshold !== undefined ? data.lowStockThreshold : defaultThresh;
          return {
            id: d.id,
            ...data,
            stockQuantity: stockQty,
            lowStockThreshold: thresh,
            availability: stockQty === 0 ? 'out_of_stock' : (data.availability || 'in_stock')
          } as Product;
        })
        .filter(p => Boolean(p.name));
      setLocalItem(STORAGE_KEYS.PRODUCTS, fsProds, false);
    } catch (e) {
      console.warn('Firestore getProducts error:', e);
    }
  }

  let products = getCachedProducts(brandId);
  if (publishedOnly) {
    products = products.filter(p => p.published !== false);
  }
  return products;
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  const products = await getProducts();
  return products.find(p => p.slug === slug);
}

export async function createProduct(
  productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  companyScope?: CompanyScopeId
): Promise<Product> {
  const compId: CompanyScopeId = companyScope || productData.companyId || (
    productData.brandId === 'am-distributors'
      ? 'am-distributors'
      : (productData.brandId === 'nexalus' ? 'nexalus-llp' : 'nexalus-innovations')
  );

  const companyKey = compId === 'am-distributors'
    ? 'am'
    : compId === 'nexalus-innovations'
    ? 'nexalus'
    : 'nexalus-llp';

  const assignedBrand: BrandId = compId === 'am-distributors'
    ? 'am-distributors'
    : compId === 'nexalus-innovations'
    ? 'nexalus-innovations'
    : 'nexalus';

  const rawSlug = (productData.slug || productData.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const cleanSlug = rawSlug.replace(/^prod-(nexalus-llp|nexalus|am|llp|nex|cp|ob|itti)-/, '');
  const existingProducts = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
  let id = `prod-${companyKey}-${cleanSlug || 'item'}`;
  if (existingProducts.some(p => p.id === id)) {
    id = `${id}-${Date.now().toString(36).slice(-4)}-${Math.floor(Math.random() * 900 + 100)}`;
  }

  const now = new Date().toISOString();
  const companyName = compId === 'am-distributors'
    ? 'A.M. Distributors Chiplun'
    : compId === 'nexalus-innovations'
    ? 'Nexalus Innovations'
    : 'Nexalus Innovations LLP';

  const newProduct: Product = {
    ...productData,
    id,
    brandId: assignedBrand,
    companyId: compId,
    companyName,
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'products', id), cleanFirestoreData(newProduct));
    } catch (e: any) {
      console.error('Firestore createProduct error:', e);
      throw new Error(`Failed to save product to database: ${e.message}`);
    }
  }

  const updatedList = [newProduct, ...existingProducts.filter(p => p.id !== id)];
  setLocalItem(STORAGE_KEYS.PRODUCTS, updatedList);
  await addAuditLog('CREATE_PRODUCT', `Added product: ${newProduct.name}${newProduct.modelNumber ? ` (${newProduct.modelNumber})` : ''}`, newProduct.brandId);
  return newProduct;
}

export async function updateProduct(id: string, updates: Partial<Product>): Promise<Product | null> {
  const now = new Date().toISOString();
  const products = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
  const index = products.findIndex(p => p.id === id);

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'products', id), cleanFirestoreData({ ...updates, updatedAt: now }));
    } catch (e) {
      console.warn('Firestore updateProduct error:', e);
    }
  }

  let updated: Product;
  if (index !== -1) {
    updated = {
      ...products[index],
      ...updates,
      updatedAt: now
    };
    products[index] = updated;
    setLocalItem(STORAGE_KEYS.PRODUCTS, products);
  } else {
    updated = {
      id,
      ...updates,
      updatedAt: now
    } as Product;
    setLocalItem(STORAGE_KEYS.PRODUCTS, [updated, ...products]);
  }
  // Immediate cross-tab and in-tab broadcast
  notifyDataUpdate(STORAGE_KEYS.PRODUCTS);

  await addAuditLog('UPDATE_PRODUCT', `Updated product: ${updated.name || id}`, updated.brandId);
  return updated;
}

export async function updateProductStock(id: string, newStock: number, customThreshold?: number): Promise<Product | null> {
  const products = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
  const existing = products.find(p => p.id === id);
  const threshold = customThreshold !== undefined ? customThreshold : (existing?.lowStockThreshold ?? 10);
  const validStock = Math.max(0, Math.round(newStock));
  const autoAvailability = validStock === 0 ? 'out_of_stock' : 'in_stock';
  
  return updateProduct(id, {
    stockQuantity: validStock,
    lowStockThreshold: threshold,
    availability: autoAvailability
  });
}

export async function deleteProduct(id: string): Promise<boolean> {
  const products = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
  const target = products.find(p => p.id === id);
  if (!target) return false;

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (e) {
      console.warn('Firestore deleteProduct error:', e);
    }
  }

  const updated = products.filter(p => p.id !== id);
  setLocalItem(STORAGE_KEYS.PRODUCTS, updated);
  notifyDataUpdate(STORAGE_KEYS.PRODUCTS);
  await addAuditLog('DELETE_PRODUCT', `Deleted product: ${target.name}`, target.brandId);
  return true;
}

// ----------------------------------------------------
// INTERNET PLANS (One Broadband)
// ----------------------------------------------------
export async function getInternetPlans(publishedOnly = false): Promise<InternetPlan[]> {
  if (isFirebaseConfigured && db) {
    try {
      const constraints: any[] = [];
      if (publishedOnly) constraints.push(where('published', '==', true));
      const q = constraints.length > 0
        ? query(collection(db, 'plans'), ...constraints)
        : collection(db, 'plans');
      const snapshot = await withTimeout(getDocs(q), 1200);
      if (!snapshot.empty) {
        return snapshot.docs.map(d => d.data() as InternetPlan);
      }
    } catch (e) {
      console.warn('Firestore getPlans error:', e);
    }
  }

  let plans = getLocalItem<InternetPlan[]>(STORAGE_KEYS.PLANS, initialInternetPlans);
  // Auto-heal: Ensure plans match latest tariffs from user specifications
  const needsSync = !plans.some(p => p.id === 'plan-60') || plans.some(p => !p.originalPrice);
  if (needsSync) {
    plans = initialInternetPlans;
    setLocalItem(STORAGE_KEYS.PLANS, initialInternetPlans);
  }
  if (publishedOnly) {
    plans = plans.filter(p => p.published);
  }
  return plans.sort((a, b) => a.speedNumeric - b.speedNumeric);
}

export async function createInternetPlan(planData: Omit<InternetPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<InternetPlan> {
  const id = 'plan-' + Date.now();
  const now = new Date().toISOString();
  const newPlan: InternetPlan = {
    ...planData,
    id,
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'plans', id), newPlan);
    } catch (e) {
      console.warn('Firestore createPlan error:', e);
    }
  }

  const plans = getLocalItem<InternetPlan[]>(STORAGE_KEYS.PLANS, initialInternetPlans);
  setLocalItem(STORAGE_KEYS.PLANS, [...plans, newPlan]);
  await addAuditLog('CREATE_PLAN', `Created internet plan: ${newPlan.name} (${newPlan.speed})`, 'one-broadband');
  return newPlan;
}

export async function updateInternetPlan(id: string, updates: Partial<InternetPlan>): Promise<InternetPlan | null> {
  const now = new Date().toISOString();
  const plans = getLocalItem<InternetPlan[]>(STORAGE_KEYS.PLANS, initialInternetPlans);
  const index = plans.findIndex(p => p.id === id);
  if (index === -1) return null;

  const updated: InternetPlan = {
    ...plans[index],
    ...updates,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'plans', id), { ...updates, updatedAt: now });
    } catch (e) {
      console.warn('Firestore updatePlan error:', e);
    }
  }

  plans[index] = updated;
  setLocalItem(STORAGE_KEYS.PLANS, plans);
  await addAuditLog('UPDATE_PLAN', `Updated internet plan: ${updated.name}`, 'one-broadband');
  return updated;
}

export async function deleteInternetPlan(id: string): Promise<boolean> {
  const plans = getLocalItem<InternetPlan[]>(STORAGE_KEYS.PLANS, initialInternetPlans);
  const target = plans.find(p => p.id === id);
  if (!target) return false;

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'plans', id));
    } catch (e) {
      console.warn('Firestore deletePlan error:', e);
    }
  }

  const updated = plans.filter(p => p.id !== id);
  setLocalItem(STORAGE_KEYS.PLANS, updated);
  await addAuditLog('DELETE_PLAN', `Deleted internet plan: ${target.name}`, 'one-broadband');
  return true;
}
// ----------------------------------------------------
// MULTI-PROVIDER BROADBAND PLANS & PROVIDERS (Phase 2 Data Model)
// ----------------------------------------------------

function sanitizeForFirestore(data: any): any {
  if (data === undefined) return null;
  if (data === null || typeof data !== 'object') return data;
  if (Array.isArray(data)) {
    return data
      .map(item => sanitizeForFirestore(item))
      .filter(item => item !== undefined);
  }
  const sanitized: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) {
      sanitized[key] = sanitizeForFirestore(val);
    }
  }
  return sanitized;
}

export function formatBroadbandPrice(amount: number, currency = 'INR'): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  } catch {
    return `₹${amount}`;
  }
}

// 1. PROVIDERS
export async function getBroadbandProviders(enabledOnly = false): Promise<BroadbandProvider[]> {
  if (isFirebaseConfigured && db) {
    try {
      const constraints: any[] = [];
      if (enabledOnly) constraints.push(where('enabled', '==', true));
      const q = constraints.length > 0
        ? query(collection(db, 'broadbandProviders'), ...constraints)
        : collection(db, 'broadbandProviders');
      const snapshot = await withTimeout(getDocs(q), 1200);
      if (!snapshot.empty) {
        const providers = snapshot.docs.map(d => d.data() as BroadbandProvider);
        return providers.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
      }
    } catch (e) {
      console.warn('Firestore getBroadbandProviders error:', e);
    }
  }

  let providers = getLocalItem<BroadbandProvider[]>(STORAGE_KEYS.BROADBAND_PROVIDERS, initialBroadbandProviders);
  if (enabledOnly) {
    providers = providers.filter(p => p.enabled);
  }
  return providers.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
}

export async function getBroadbandProviderById(providerId: string): Promise<BroadbandProvider | null> {
  if (isFirebaseConfigured && db) {
    try {
      const docSnap = await getDoc(doc(db, 'broadbandProviders', providerId));
      if (docSnap.exists()) {
        return docSnap.data() as BroadbandProvider;
      }
    } catch (e) {
      console.warn('Firestore getBroadbandProviderById error:', e);
    }
  }

  const providers = getLocalItem<BroadbandProvider[]>(STORAGE_KEYS.BROADBAND_PROVIDERS, initialBroadbandProviders);
  return providers.find(p => p.id === providerId) || null;
}

export async function createBroadbandProvider(
  providerData: Omit<BroadbandProvider, 'createdAt' | 'updatedAt'>
): Promise<BroadbandProvider> {
  const validation = validateBroadbandProvider(providerData);
  if (!validation.isValid) {
    throw new Error(`Invalid provider data: ${validation.errors.map(e => e.message).join(' ')}`);
  }

  const now = new Date().toISOString();
  const newProvider: BroadbandProvider = {
    ...providerData,
    displayOrder: typeof providerData.displayOrder === 'number' ? providerData.displayOrder : 0,
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'broadbandProviders', newProvider.id), sanitizeForFirestore(newProvider));
    } catch (e) {
      console.warn('Firestore createBroadbandProvider error:', e);
    }
  }

  const providers = getLocalItem<BroadbandProvider[]>(STORAGE_KEYS.BROADBAND_PROVIDERS, initialBroadbandProviders);
  const existingIndex = providers.findIndex(p => p.id === newProvider.id);
  const updatedProviders = existingIndex >= 0
    ? providers.map(p => (p.id === newProvider.id ? newProvider : p))
    : [...providers, newProvider];
  setLocalItem(STORAGE_KEYS.BROADBAND_PROVIDERS, updatedProviders);

  await addAuditLog(
    'CREATE_BROADBAND_PROVIDER',
    `Created broadband provider: ${newProvider.name} (${newProvider.id})`,
    'general'
  );

  return newProvider;
}

export async function updateBroadbandProvider(
  id: string,
  updates: Partial<BroadbandProvider>
): Promise<BroadbandProvider | null> {
  const providers = getLocalItem<BroadbandProvider[]>(STORAGE_KEYS.BROADBAND_PROVIDERS, initialBroadbandProviders);
  const index = providers.findIndex(p => p.id === id);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const updated: BroadbandProvider = {
    ...providers[index],
    ...updates,
    id,
    updatedAt: now
  };

  const validation = validateBroadbandProvider(updated);
  if (!validation.isValid) {
    throw new Error(`Invalid provider update: ${validation.errors.map(e => e.message).join(' ')}`);
  }

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'broadbandProviders', id), sanitizeForFirestore({ ...updates, updatedAt: now }));
    } catch (e) {
      console.warn('Firestore updateBroadbandProvider error:', e);
    }
  }

  providers[index] = updated;
  setLocalItem(STORAGE_KEYS.BROADBAND_PROVIDERS, providers);

  await addAuditLog(
    'UPDATE_BROADBAND_PROVIDER',
    `Updated broadband provider: ${updated.name}`,
    'general'
  );

  return updated;
}

export async function deleteBroadbandProvider(id: string): Promise<boolean> {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'broadbandProviders', id));
    } catch (e) {
      console.warn('Firestore deleteBroadbandProvider error:', e);
    }
  }

  const providers = getLocalItem<BroadbandProvider[]>(STORAGE_KEYS.BROADBAND_PROVIDERS, initialBroadbandProviders);
  const target = providers.find(p => p.id === id);
  const updated = providers.filter(p => p.id !== id);
  setLocalItem(STORAGE_KEYS.BROADBAND_PROVIDERS, updated);

  await addAuditLog(
    'DELETE_BROADBAND_PROVIDER',
    `Deleted broadband provider: ${target ? target.name : id}`,
    'general'
  );

  return true;
}

export function subscribeToBroadbandProviders(
  callback: (providers: BroadbandProvider[]) => void,
  enabledOnly = false
): () => void {
  let unsubFirestore: (() => void) | null = null;

  const emitProviders = async () => {
    try {
      const providers = await getBroadbandProviders(enabledOnly);
      callback(providers);
    } catch (e) {
      console.warn('Error in subscribeToBroadbandProviders:', e);
    }
  };

  callback(getCachedBroadbandProviders(enabledOnly));

  if (isFirebaseConfigured && db) {
    try {
      const constraints: any[] = [];
      if (enabledOnly) constraints.push(where('enabled', '==', true));
      const q = constraints.length > 0
        ? query(collection(db, 'broadbandProviders'), ...constraints)
        : collection(db, 'broadbandProviders');

      unsubFirestore = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map(d => d.data() as BroadbandProvider);
          list.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
          setLocalItem(STORAGE_KEYS.BROADBAND_PROVIDERS, list, false);
          callback(list);
        } else {
          emitProviders();
        }
      }, () => emitProviders());
    } catch (e) {
      emitProviders();
    }
  }

  const handleUpdate = (e: any) => {
    if (e.detail?.key === STORAGE_KEYS.BROADBAND_PROVIDERS) {
      emitProviders();
    }
  };

  window.addEventListener('nexalus_data_update', handleUpdate);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
  };
}

// 2. PLANS
export async function getBroadbandPlans(
  options?: { providerId?: string; publishedOnly?: boolean; city?: string }
): Promise<BroadbandPlan[]> {
  if (isFirebaseConfigured && db) {
    try {
      const constraints: any[] = [];
      if (options?.providerId) {
        constraints.push(where('providerId', '==', options.providerId));
      }
      if (options?.publishedOnly) {
        constraints.push(where('published', '==', true));
      }
      const q = constraints.length > 0
        ? query(collection(db, 'broadbandPlans'), ...constraints)
        : collection(db, 'broadbandPlans');
      const snapshot = await withTimeout(getDocs(q), 1200);
      if (!snapshot.empty) {
        let results = snapshot.docs.map(d => alignPlanSpeedWithDetails(d.data() as BroadbandPlan));
        if (options?.city) {
          const cityQuery = options.city.toLowerCase();
          results = results.filter(p =>
            !p.city ||
            p.city.toLowerCase() === 'all' ||
            p.city.toLowerCase().includes(cityQuery) ||
            (p.cities && p.cities.some((c: string) => c.toLowerCase().includes(cityQuery)))
          );
        }
        return results.map(alignPlanSpeedWithDetails).sort((a, b) => {
          if (a.displayOrder !== b.displayOrder) {
            return (a.displayOrder || 0) - (b.displayOrder || 0);
          }
          return (a.speedNumeric || 0) - (b.speedNumeric || 0);
        });
      }
    } catch (e) {
      console.warn('Firestore getBroadbandPlans error:', e);
    }
  }

  let plans = getLocalItem<BroadbandPlan[]>(STORAGE_KEYS.BROADBAND_PLANS, initialBroadbandPlans).map(alignPlanSpeedWithDetails);
  if (options?.providerId) {
    plans = plans.filter(p => p.providerId === options.providerId);
  }
  if (options?.publishedOnly) {
    plans = plans.filter(plan => plan.published === true);
  }
  if (options?.city) {
    const cityQuery = options.city.toLowerCase();
    plans = plans.filter(p =>
      !p.city ||
      p.city.toLowerCase() === 'all' ||
      p.city.toLowerCase().includes(cityQuery) ||
      (p.cities && p.cities.some((c: string) => c.toLowerCase().includes(cityQuery)))
    );
  }
  return plans.sort((a, b) => {
    if (a.displayOrder !== b.displayOrder) {
      return (a.displayOrder || 0) - (b.displayOrder || 0);
    }
    return (a.speedNumeric || 0) - (b.speedNumeric || 0);
  });
}

export async function getPublishedBroadbandPlans(providerId?: string): Promise<BroadbandPlan[]> {
  return getBroadbandPlans({ providerId, publishedOnly: true });
}

export async function getBroadbandPlansByProvider(
  providerId: string,
  publishedOnly = false
): Promise<BroadbandPlan[]> {
  return getBroadbandPlans({ providerId, publishedOnly });
}

export async function getBroadbandPlanById(id: string): Promise<BroadbandPlan | null> {
  if (isFirebaseConfigured && db) {
    try {
      const docSnap = await getDoc(doc(db, 'broadbandPlans', id));
      if (docSnap.exists()) {
        return docSnap.data() as BroadbandPlan;
      }
    } catch (e) {
      console.warn('Firestore getBroadbandPlanById error:', e);
    }
  }

  const plans = getLocalItem<BroadbandPlan[]>(STORAGE_KEYS.BROADBAND_PLANS, initialBroadbandPlans);
  return plans.find(p => p.id === id) || null;
}

export async function createBroadbandPlan(
  planData: Omit<BroadbandPlan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<BroadbandPlan> {
  const generatedSlug = planData.slug || planData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const id = planData.id || `plan-${planData.providerId}-${generatedSlug}-${Date.now().toString().slice(-4)}`;
  const now = new Date().toISOString();

  const newPlan: BroadbandPlan = {
    ...planData,
    id,
    slug: generatedSlug,
    price: Number(planData.price),
    originalPrice: planData.originalPrice !== undefined ? Number(planData.originalPrice) : undefined,
    currency: planData.currency || 'INR',
    displayOrder: typeof planData.displayOrder === 'number' ? planData.displayOrder : 0,
    speedNumeric: typeof planData.speedNumeric === 'number' ? planData.speedNumeric : 0,
    features: Array.isArray(planData.features) ? planData.features : [],
    availability: planData.availability || 'active',
    published: typeof planData.published === 'boolean' ? planData.published : true,
    createdAt: now,
    updatedAt: now
  };

  const validation = validateBroadbandPlan(newPlan);
  if (!validation.isValid) {
    throw new Error(`Invalid plan data: ${validation.errors.map(e => e.message).join(' ')}`);
  }

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'broadbandPlans', id), sanitizeForFirestore(newPlan));
    } catch (e) {
      console.warn('Firestore createBroadbandPlan error:', e);
    }
  }

  const plans = getLocalItem<BroadbandPlan[]>(STORAGE_KEYS.BROADBAND_PLANS, initialBroadbandPlans);
  setLocalItem(STORAGE_KEYS.BROADBAND_PLANS, [...plans, newPlan]);

  await addAuditLog(
    'CREATE_BROADBAND_PLAN',
    `Created broadband plan: ${newPlan.name} (${newPlan.speed}, ₹${newPlan.price}) for ${newPlan.providerId}`,
    'general'
  );

  return newPlan;
}

export async function updateBroadbandPlan(
  id: string,
  updates: Partial<BroadbandPlan>
): Promise<BroadbandPlan | null> {
  const plans = getLocalItem<BroadbandPlan[]>(STORAGE_KEYS.BROADBAND_PLANS, initialBroadbandPlans);
  const index = plans.findIndex(p => p.id === id);
  if (index === -1) return null;

  const now = new Date().toISOString();
  const updated: BroadbandPlan = {
    ...plans[index],
    ...updates,
    id,
    updatedAt: now
  };

  if (updates.price !== undefined) {
    updated.price = Number(updates.price);
  }
  if (updates.originalPrice !== undefined) {
    updated.originalPrice = Number(updates.originalPrice);
  }

  const validation = validateBroadbandPlan(updated);
  if (!validation.isValid) {
    throw new Error(`Invalid plan update: ${validation.errors.map(e => e.message).join(' ')}`);
  }

  // 1. Instantly update local cache and broadcast across all tabs (0ms immediate UI update)
  plans[index] = updated;
  setLocalItem(STORAGE_KEYS.BROADBAND_PLANS, plans);

  // 2. Persist to Cloud Firestore asynchronously
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'broadbandPlans', id), sanitizeForFirestore({ ...updated, updatedAt: now }), { merge: true });
    } catch (e) {
      console.warn('Firestore updateBroadbandPlan error:', e);
    }
  }

  await addAuditLog(
    'UPDATE_BROADBAND_PLAN',
    `Updated broadband plan: ${updated.name}`,
    'general'
  );

  return updated;
}

export async function setBroadbandPlanPublished(
  id: string,
  published: boolean
): Promise<BroadbandPlan | null> {
  const updated = await updateBroadbandPlan(id, { published });
  if (updated) {
    await addAuditLog(
      published ? 'PUBLISH_BROADBAND_PLAN' : 'UNPUBLISH_BROADBAND_PLAN',
      `${published ? 'Published' : 'Unpublished'} plan: ${updated.name}`,
      'general'
    );
  }
  return updated;
}

export async function updateBroadbandPlanDisplayOrder(
  id: string,
  displayOrder: number
): Promise<BroadbandPlan | null> {
  if (typeof displayOrder !== 'number' || isNaN(displayOrder)) {
    throw new Error('displayOrder must be a valid number.');
  }
  return updateBroadbandPlan(id, { displayOrder });
}

export async function updateBroadbandPlansOrder(
  orderedIds: string[]
): Promise<boolean> {
  const plans = getLocalItem<BroadbandPlan[]>(STORAGE_KEYS.BROADBAND_PLANS, initialBroadbandPlans);
  const planMap = new Map(plans.map(p => [p.id, p]));
  const now = new Date().toISOString();

  orderedIds.forEach((id, index) => {
    const plan = planMap.get(id);
    if (plan) {
      plan.displayOrder = index + 1;
      plan.updatedAt = now;
      if (isFirebaseConfigured && db) {
        updateDoc(doc(db, 'broadbandPlans', id), { displayOrder: index + 1, updatedAt: now }).catch(e =>
          console.warn('Firestore updateBroadbandPlansOrder error for id ' + id, e)
        );
      }
    }
  });

  setLocalItem(STORAGE_KEYS.BROADBAND_PLANS, Array.from(planMap.values()));
  await addAuditLog(
    'REORDER_BROADBAND_PLANS',
    `Reordered ${orderedIds.length} broadband plans`,
    'general'
  );
  return true;
}

export async function deleteBroadbandPlan(id: string): Promise<boolean> {
  const plans = getLocalItem<BroadbandPlan[]>(STORAGE_KEYS.BROADBAND_PLANS, initialBroadbandPlans);
  const target = plans.find(p => p.id === id);
  if (!target) return false;

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'broadbandPlans', id));
    } catch (e) {
      console.warn('Firestore deleteBroadbandPlan error:', e);
    }
  }

  const updated = plans.filter(p => p.id !== id);
  setLocalItem(STORAGE_KEYS.BROADBAND_PLANS, updated);
  await addAuditLog('DELETE_BROADBAND_PLAN', `Deleted plan: ${target.name}`, 'general');
  return true;
}


// ----------------------------------------------------
// SERVICES
// ----------------------------------------------------
export async function getServices(brandId?: BrandId | 'nexalus' | 'corporate', publishedOnly = false): Promise<Service[]> {
  let services = getLocalItem<Service[]>(STORAGE_KEYS.SERVICES, initialServices);
  if (!services.some(s => s.id === 'srv-nex-2') || services.length < initialServices.length) {
    services = initialServices;
    setLocalItem(STORAGE_KEYS.SERVICES, initialServices, false);
  }
  if (brandId) {
    if (brandId === 'nexalus-innovations') {
      services = services.filter(s =>
        s.brandId === 'nexalus-innovations' ||
        s.brandId === 'cp-plus' ||
        s.brandId === 'one-broadband' ||
        s.brandId === 'itti-networking'
      );
    } else if (brandId === 'corporate' || (brandId as any) === 'nexalus') {
      services = services.filter(s => s.brandId === 'nexalus');
    } else {
      services = services.filter(s => s.brandId === brandId);
    }
  }
  if (publishedOnly) {
    services = services.filter(s => s.published);
  }
  return services;
}

export async function createService(serviceData: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>): Promise<Service> {
  const id = 'srv-' + Date.now();
  const now = new Date().toISOString();
  const newService: Service = {
    ...serviceData,
    id,
    createdAt: now,
    updatedAt: now
  };

  const services = getLocalItem<Service[]>(STORAGE_KEYS.SERVICES, initialServices);
  setLocalItem(STORAGE_KEYS.SERVICES, [newService, ...services]);
  await addAuditLog('CREATE_SERVICE', `Created service: ${newService.title}`, newService.brandId === 'nexalus' ? 'general' : newService.brandId);
  return newService;
}

export async function updateService(id: string, updates: Partial<Service>): Promise<Service | null> {
  const services = getLocalItem<Service[]>(STORAGE_KEYS.SERVICES, initialServices);
  const index = services.findIndex(s => s.id === id);
  if (index === -1) return null;

  const updated = {
    ...services[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  services[index] = updated;
  setLocalItem(STORAGE_KEYS.SERVICES, services);
  await addAuditLog('UPDATE_SERVICE', `Updated service: ${updated.title}`, updated.brandId === 'nexalus' ? 'general' : updated.brandId);
  return updated;
}

export async function deleteService(id: string): Promise<boolean> {
  const services = getLocalItem<Service[]>(STORAGE_KEYS.SERVICES, initialServices);
  const target = services.find(s => s.id === id);
  if (!target) return false;

  const updated = services.filter(s => s.id !== id);
  setLocalItem(STORAGE_KEYS.SERVICES, updated);
  await addAuditLog('DELETE_SERVICE', `Deleted service: ${target.title}`, target.brandId === 'nexalus' ? 'general' : target.brandId);
  return true;
}

// ----------------------------------------------------
// SOLUTION REQUIREMENTS (Quotation Modal Dropdown)
// ----------------------------------------------------
export function getCachedSolutionRequirements(brandId?: BrandId | 'general' | 'all'): SolutionRequirement[] {
  let solutions = getLocalItem<SolutionRequirement[]>(STORAGE_KEYS.SOLUTION_REQUIREMENTS, initialSolutionRequirements);
  if (!solutions || solutions.length === 0) {
    solutions = initialSolutionRequirements;
  }
  if (brandId && brandId !== 'all') {
    solutions = solutions.filter(s => s.brandId === brandId || s.brandId === 'general' || s.brandId === 'all');
  }
  return [...solutions].sort((a, b) => (a.order || 0) - (b.order || 0));
}

export async function getSolutionRequirements(brandId?: BrandId | 'general' | 'all', publishedOnly = false): Promise<SolutionRequirement[]> {
  let solutions = getLocalItem<SolutionRequirement[]>(STORAGE_KEYS.SOLUTION_REQUIREMENTS, initialSolutionRequirements);
  if (!solutions || solutions.length === 0) {
    solutions = initialSolutionRequirements;
    setLocalItem(STORAGE_KEYS.SOLUTION_REQUIREMENTS, initialSolutionRequirements, false);
  }
  if (brandId && brandId !== 'all') {
    solutions = solutions.filter(s => s.brandId === brandId || s.brandId === 'general' || s.brandId === 'all');
  }
  if (publishedOnly) {
    solutions = solutions.filter(s => s.published);
  }
  return [...solutions].sort((a, b) => (a.order || 0) - (b.order || 0));
}

export async function createSolutionRequirement(
  solutionData: Omit<SolutionRequirement, 'id' | 'createdAt' | 'updatedAt'>
): Promise<SolutionRequirement> {
  const id = 'sol-' + Date.now();
  const now = new Date().toISOString();
  const newSolution: SolutionRequirement = {
    ...solutionData,
    id,
    value: solutionData.value || id,
    createdAt: now,
    updatedAt: now
  };

  const current = getLocalItem<SolutionRequirement[]>(STORAGE_KEYS.SOLUTION_REQUIREMENTS, initialSolutionRequirements);
  const updated = [...current, newSolution];
  setLocalItem(STORAGE_KEYS.SOLUTION_REQUIREMENTS, updated);
  await addAuditLog('CREATE_SOLUTION_REQUIREMENT', `Created quote solution requirement: ${newSolution.label}`, (newSolution.brandId as any) || 'general');
  return newSolution;
}

export async function updateSolutionRequirement(
  id: string,
  updates: Partial<SolutionRequirement>
): Promise<SolutionRequirement | null> {
  const solutions = getLocalItem<SolutionRequirement[]>(STORAGE_KEYS.SOLUTION_REQUIREMENTS, initialSolutionRequirements);
  const index = solutions.findIndex(s => s.id === id);
  if (index === -1) return null;

  const updated: SolutionRequirement = {
    ...solutions[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  solutions[index] = updated;
  setLocalItem(STORAGE_KEYS.SOLUTION_REQUIREMENTS, solutions);
  await addAuditLog('UPDATE_SOLUTION_REQUIREMENT', `Updated quote solution requirement: ${updated.label}`, (updated.brandId as any) || 'general');
  return updated;
}

export async function deleteSolutionRequirement(id: string): Promise<boolean> {
  const solutions = getLocalItem<SolutionRequirement[]>(STORAGE_KEYS.SOLUTION_REQUIREMENTS, initialSolutionRequirements);
  const target = solutions.find(s => s.id === id);
  if (!target) return false;

  const updated = solutions.filter(s => s.id !== id);
  setLocalItem(STORAGE_KEYS.SOLUTION_REQUIREMENTS, updated);
  await addAuditLog('DELETE_SOLUTION_REQUIREMENT', `Deleted quote solution requirement: ${target.label}`, (target.brandId as any) || 'general');
  return true;
}

// ----------------------------------------------------
// PROJECTS
// ----------------------------------------------------
// PROJECT GALLERY & DYNAMIC CATEGORIES
// ----------------------------------------------------
export const DEFAULT_PROJECT_CATEGORIES = [
  '4K CCTV Surveillance',
  'Optical Fiber FTTH',
  'Enterprise Switching & IT',
  'Infrastructure & Server Racks',
  'Mineral Water Jars',
  'Refrigerated Ice Cream',
  'Morning Milk & Dairy',
  'Cold-Chain Logistics'
];

export function getProjectCategories(): string[] {
  const custom = getLocalItem<string[]>('nexalus_project_categories_list', DEFAULT_PROJECT_CATEGORIES);
  const combined = Array.from(new Set([...DEFAULT_PROJECT_CATEGORIES, ...custom]));
  return combined;
}

export async function addProjectCategory(categoryName: string): Promise<string[]> {
  const clean = categoryName.trim();
  if (!clean) return getProjectCategories();
  const current = getProjectCategories();
  if (!current.includes(clean)) {
    const updated = [...current, clean];
    setLocalItem('nexalus_project_categories_list', updated);
    if (isFirebaseConfigured && db) {
      try {
        await withTimeout(setDoc(doc(db, 'project_categories', 'all'), { categories: updated }), 4000);
      } catch {}
    }
    window.dispatchEvent(new CustomEvent('nexalus_project_categories_updated', { detail: updated }));
    return updated;
  }
  return current;
}

export async function deleteProjectCategory(categoryName: string): Promise<string[]> {
  const current = getProjectCategories();
  const updated = current.filter(c => c !== categoryName);
  setLocalItem('nexalus_project_categories_list', updated);
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'project_categories', 'all'), { categories: updated }), 4000);
    } catch {}
  }
  window.dispatchEvent(new CustomEvent('nexalus_project_categories_updated', { detail: updated }));
  return updated;
}

export async function getProjects(brandId?: BrandId | 'nexalus', publishedOnly = false): Promise<Project[]> {
  let projects = getLocalItem<Project[]>(STORAGE_KEYS.PROJECTS, []);
  if (!projects || projects.length === 0) {
    projects = initialProjects;
    setLocalItem(STORAGE_KEYS.PROJECTS, initialProjects, false);
  }

  // Deduplicate and ensure all projects have strictly unique IDs
  const seenIds = new Set<string>();
  let needsSync = false;
  const uniqueProjects: Project[] = [];

  for (let i = 0; i < projects.length; i++) {
    const p = projects[i];
    if (!p) continue;
    let pid = p.id;
    if (!pid || pid === 'proj-1793190569157' || seenIds.has(pid)) {
      needsSync = true;
      // If duplicate proj-4, assign proj-3 if vacant, otherwise generate unique sequential ID
      if (pid === 'proj-4' && !seenIds.has('proj-3') && !projects.some(other => other.id === 'proj-3')) {
        pid = 'proj-3';
      } else {
        pid = `proj-${p.brandId === 'am-distributors' ? 'am-' : ''}${i + 1}`;
        if (seenIds.has(pid)) {
          pid = `${pid}-${Date.now().toString().slice(-4)}`;
        }
      }
    }
    seenIds.add(pid);
    uniqueProjects.push(pid === p.id ? p : { ...p, id: pid });
  }

  if (needsSync) {
    projects = uniqueProjects;
    setLocalItem(STORAGE_KEYS.PROJECTS, projects, false);
  } else {
    projects = uniqueProjects;
  }

  if (brandId) {
    if (brandId === 'nexalus') {
      projects = projects.filter(p => p.brandId === 'nexalus');
    } else if (brandId === 'nexalus-innovations') {
      const techBrands = ['nexalus-innovations', 'cp-plus', 'one-broadband', 'itti-networking'];
      projects = projects.filter(p => techBrands.includes(p.brandId));
    } else {
      projects = projects.filter(p => p.brandId === brandId);
    }
  }
  if (publishedOnly) {
    projects = projects.filter(p => p.published);
  }
  return projects;
}

export async function createProject(projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
  const brand = projectData.brandId;
  let prefix = 'proj-';
  if (brand === 'am-distributors') {
    prefix = 'proj-am-';
  } else if (brand === 'nexalus-innovations') {
    prefix = 'proj-nex-';
  } else if (brand === 'cp-plus') {
    prefix = 'proj-cp-';
  } else if (brand === 'one-broadband') {
    prefix = 'proj-ob-';
  } else if (brand === 'itti-networking') {
    prefix = 'proj-itti-';
  } else {
    prefix = 'proj-';
  }

  // Determine next sequential project ID across local cache (instant, no network wait)
  const projects = getLocalItem<Project[]>(STORAGE_KEYS.PROJECTS, initialProjects);
  let maxSeq = 0;
  for (const p of projects) {
    if (p.id && p.id.startsWith(prefix)) {
      const rest = p.id.slice(prefix.length);
      const num = parseInt(rest, 10);
      if (!isNaN(num) && num > maxSeq && num < 1000000) {
        maxSeq = num;
      }
    }
  }

  let nextId = `${prefix}${maxSeq + 1}`;
  if (projects.some(p => p.id === nextId)) {
    nextId = `${prefix}${Date.now()}`;
  }
  const id = nextId;
  const now = new Date().toISOString();
  const newProject: Project = {
    ...projectData,
    id,
    createdAt: now,
    updatedAt: now
  };

  const updated = [newProject, ...projects.filter(p => p.id !== id)];
  setLocalItem(STORAGE_KEYS.PROJECTS, updated);
  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: STORAGE_KEYS.PROJECTS } }));

  // Non-blocking Firestore save & audit log for instantaneous UI response
  if (isFirebaseConfigured && db) {
    setDoc(doc(db, 'projects', id), cleanFirestoreData(newProject)).catch(e => {
      console.warn('Firestore createProject background save error:', e);
    });
  }

  addAuditLog('CREATE_PROJECT', 'Created project: ' + newProject.title, newProject.brandId === 'nexalus' ? 'general' : newProject.brandId).catch(() => {});
  return newProject;
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<Project | null> {
  const projects = getLocalItem<Project[]>(STORAGE_KEYS.PROJECTS, initialProjects);
  const index = projects.findIndex(p => p.id === id);
  if (index === -1) return null;

  const updated = {
    ...projects[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };
  projects[index] = updated;
  setLocalItem(STORAGE_KEYS.PROJECTS, projects);
  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: STORAGE_KEYS.PROJECTS } }));

  // Non-blocking Firestore save & audit log
  if (isFirebaseConfigured && db) {
    setDoc(doc(db, 'projects', id), cleanFirestoreData(updated), { merge: true }).catch(e => {
      console.warn('Firestore updateProject background save error:', e);
    });
  }

  addAuditLog('UPDATE_PROJECT', 'Updated project: ' + updated.title, updated.brandId === 'nexalus' ? 'general' : updated.brandId).catch(() => {});
  return updated;
}

export async function deleteProject(id: string): Promise<boolean> {
  const projects = getLocalItem<Project[]>(STORAGE_KEYS.PROJECTS, initialProjects);
  const target = projects.find(p => p.id === id);
  if (!target) return false;

  const updated = projects.filter(p => p.id !== id);
  setLocalItem(STORAGE_KEYS.PROJECTS, updated);
  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: STORAGE_KEYS.PROJECTS } }));

  // Non-blocking Firestore delete & audit log
  if (isFirebaseConfigured && db) {
    deleteDoc(doc(db, 'projects', id)).catch(e => {
      console.warn('Firestore deleteProject background delete error:', e);
    });
  }

  addAuditLog('DELETE_PROJECT', 'Deleted project: ' + target.title, target.brandId === 'nexalus' ? 'general' : target.brandId).catch(() => {});
  return true;
}

// ----------------------------------------------------
// ENQUIRIES & LEADS
// ----------------------------------------------------
const newestEnquiryFirst = (a: Enquiry, b: Enquiry) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);

export async function getEnquiries(brandScope?: BrandId | 'all', statusFilter?: string): Promise<Enquiry[]> {
  if (isFirebaseConfigured && db) {
    try {
      const constraints: any[] = [];
      if (brandScope && brandScope !== 'all') {
        constraints.push(where('brandId', '==', brandScope));
      }
      if (statusFilter && statusFilter !== 'all') {
        constraints.push(where('status', '==', statusFilter));
      }
      const q = constraints.length > 0
        ? query(collection(db, 'enquiries'), ...constraints)
        : collection(db, 'enquiries');
      const snapshot = await withTimeout(getDocs(q), 1200);
      if (!snapshot.empty) {
        return snapshot.docs
          .map(d => ({ ...d.data(), id: d.id }) as Enquiry)
          .sort(newestEnquiryFirst);
      }
    } catch (e) {
      console.warn('Firestore getEnquiries error:', e);
    }
  }

  let enquiries = getLocalItem<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, initialEnquiries);
  if (brandScope && brandScope !== 'all') {
    if (brandScope === 'nexalus-innovations') {
      enquiries = enquiries.filter(e =>
        e.brandId === 'nexalus-innovations' ||
        e.brandId === 'cp-plus' ||
        e.brandId === 'one-broadband' ||
        e.brandId === 'itti-networking'
      );
    } else {
      enquiries = enquiries.filter(e => e.brandId === brandScope);
    }
  }
  if (statusFilter && statusFilter !== 'all') {
    enquiries = enquiries.filter(e => e.status === statusFilter);
  }
  return enquiries.sort(newestEnquiryFirst);
}

export function subscribeToEnquiries(
  onEnquiries: (enquiries: Enquiry[]) => void,
  onError: (error: Error) => void
): () => void {
  const emitLocal = () => onEnquiries(getCachedEnquiries('all').sort(newestEnquiryFirst));
  const handleUpdate = (event: Event) => {
    if ((event as CustomEvent<{ key: string }>).detail?.key === STORAGE_KEYS.ENQUIRIES) emitLocal();
  };

  emitLocal();
  window.addEventListener('nexalus_data_update', handleUpdate);

  let unsubFirestore: (() => void) | null = null;
  if (isFirebaseConfigured && db) {
    unsubFirestore = onSnapshot(
      collection(db, 'enquiries'),
      snapshot => {
        const remote = snapshot.docs.map(entry => ({ ...entry.data(), id: entry.id }) as Enquiry);
        const local = getCachedEnquiries('all');
        const mergedMap = new Map<string, Enquiry>();
        local.forEach(e => mergedMap.set(e.id, e));
        remote.forEach(e => mergedMap.set(e.id, e));
        const merged = Array.from(mergedMap.values()).sort(newestEnquiryFirst);
        setLocalItem(STORAGE_KEYS.ENQUIRIES, merged);
        onEnquiries(merged);
      },
      err => {
        console.warn('Firestore enquiries subscription error, falling back to local cache:', err);
        emitLocal();
        if (getCachedEnquiries('all').length === 0) {
          onError(err);
        }
      }
    );
  }

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
  };
}

function newEnquiryId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const suffix = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `enq-${suffix}`;
}

export async function submitEnquiry(
  data: Omit<Enquiry, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<{ success: boolean; id: string; message: string }> {
  const customerName = data.customerName.trim();
  const phone = data.phone.trim();
  const email = data.email.trim();
  if (!customerName || !phone) {
    throw new Error('Please enter your name and mobile number.');
  }
  if (data.enquiryType !== 'coverage' && !email) {
    throw new Error('Please enter your email address.');
  }

  const id = newEnquiryId();
  const now = new Date().toISOString();
  const newEnquiry: Enquiry = {
    ...data,
    customerName,
    phone,
    email,
    id,
    status: 'new',
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured) {
    try {
      if (!db || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        throw new Error('Firestore is unavailable.');
      }
      await setDoc(doc(db, 'enquiries', id), cleanFirestoreData(newEnquiry));
    } catch (e) {
      console.warn('Firestore submitEnquiry error, falling back to local persistence:', e);
    }
  }

  const enquiries = getLocalItem<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, initialEnquiries);
  setLocalItem(STORAGE_KEYS.ENQUIRIES, [newEnquiry, ...(Array.isArray(enquiries) ? enquiries : initialEnquiries)]);
  try {
    window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: STORAGE_KEYS.ENQUIRIES } }));
  } catch {}
  if (!isFirebaseConfigured || auth?.currentUser) {
    void addAuditLog(
      'NEW_ENQUIRY_RECEIVED',
      `Received enquiry #${id} from ${newEnquiry.customerName} (${newEnquiry.phone})`,
      newEnquiry.brandId === 'general' ? undefined : newEnquiry.brandId
    );
  }

  return {
    success: true,
    id,
    message: 'Your enquiry has been successfully registered. Our technical advisor will contact you shortly.'
  };
}

export async function createManualEnquiry(
  data: Omit<Enquiry, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Enquiry> {
  const id = newEnquiryId();
  const now = new Date().toISOString();
  const newEnquiry: Enquiry = {
    ...data,
    id,
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured) {
    if (!db) throw new Error('Firestore is unavailable.');
    await setDoc(doc(db, 'enquiries', id), cleanFirestoreData(newEnquiry));
  }

  const enquiries = getLocalItem<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, initialEnquiries);
  const updatedList = [newEnquiry, ...enquiries.filter(e => e.id !== id)];
  setLocalItem(STORAGE_KEYS.ENQUIRIES, updatedList);

  void addAuditLog(
    'MANUAL_ENQUIRY_CREATED',
    `Admin created manual lead #${id} for ${newEnquiry.customerName} (${newEnquiry.phone})`,
    newEnquiry.brandId === 'general' ? undefined : newEnquiry.brandId
  );

  return newEnquiry;
}

// ----------------------------------------------------
// BROADBAND PLAN ORDER SERVICES (BUY NOW & CART CHECKOUT)
// ----------------------------------------------------
export async function submitPlanOrder(
  orderData: Omit<PlanOrder, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'paymentStatus'> & {
    paymentStatus?: PaymentStatus;
    status?: OrderInstallationStatus;
  }
): Promise<{ success: boolean; id: string; order: PlanOrder }> {
  const id = 'ORD-PLN-' + Math.floor(100000 + Math.random() * 900000);
  const now = new Date().toISOString();

  const newOrder: PlanOrder = {
    ...orderData,
    id,
    paymentStatus: orderData.paymentStatus || 'pending',
    status: orderData.status || 'new',
    statusHistory: [
      {
        status: orderData.status || 'new',
        remark: 'Order placed',
        updatedAt: now
      }
    ],
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'plan_orders', id), cleanFirestoreData(newOrder)), 8000);
    } catch (e) {
      console.warn('Firestore submitPlanOrder error:', e);
    }
  }

  // Admin In-App Notification (Strictly Scoped by Entity)
  const notifId = 'notif-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
  const detectedCompany = resolveNotificationCompany({
    companyId: newOrder.companyId,
    brandId: newOrder.brandId,
    title: newOrder.planName,
    message: `${newOrder.planName} ${newOrder.speed} ${newOrder.customerName}`
  });
  const notifTitle = detectedCompany === 'am-distributors'
    ? 'New A.M. Depot Order'
    : detectedCompany === 'nexalus-innovations'
    ? 'New Tech & Security Order'
    : 'New Broadband Order';

  const adminNotif: AdminNotification = {
    id: notifId,
    type: 'order_created',
    title: notifTitle,
    message: `Order #${id} placed by ${newOrder.customerName} for ${newOrder.planName} (${newOrder.speed}). Status: ${newOrder.paymentStatus.toUpperCase()}`,
    orderId: id,
    companyId: detectedCompany,
    brandId: newOrder.brandId,
    read: false,
    createdAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'admin_notifications', notifId), adminNotif), 4000);
    } catch (e) {
      console.warn('Firestore admin notification error:', e);
    }
  }

  const existingNotifs = getLocalItem<AdminNotification[]>(STORAGE_KEYS.ADMIN_NOTIFICATIONS, []);
  setLocalItem(STORAGE_KEYS.ADMIN_NOTIFICATIONS, [adminNotif, ...existingNotifs]);
  window.dispatchEvent(new CustomEvent('nexalus_admin_notifications_updated', { detail: [adminNotif, ...existingNotifs] }));

  try {
    await submitEnquiry({
      customerName: orderData.customerName,
      phone: orderData.phone,
      email: orderData.email,
      brandId: orderData.brandId === 'one-broadband' ? 'one-broadband' : 'nexalus',
      websiteId: 'corporate',
      websiteName: orderData.providerName + ' Broadband Portal',
      sourcePage: 'Plans & Pricing (Direct Plan Order)',
      enquiryType: 'order',
      productOrServiceId: orderData.planId,
      productOrServiceName: `${orderData.providerName} - ${orderData.planName} (${orderData.speed}) [₹${orderData.price}/${orderData.billingPeriod}]`,
      location: `${orderData.address}, ${orderData.city}`,
      pincode: orderData.pincode,
      message: `Plan Order #${id}. Slot: ${orderData.preferredSlot || 'Standard'}. Payment: ${orderData.paymentMethod.replace(/_/g, ' ').toUpperCase()}. Notes: ${orderData.notes || 'None'}`
    });
  } catch (enqErr) {
    console.warn('Could not mirror plan order to enquiries:', enqErr);
  }

  const orders = getLocalItem<PlanOrder[]>(STORAGE_KEYS.PLAN_ORDERS, []);
  setLocalItem(STORAGE_KEYS.PLAN_ORDERS, [newOrder, ...orders]);
  window.dispatchEvent(new CustomEvent('nexalus_plan_orders_updated', { detail: [newOrder, ...orders] }));

  try {
    await addAuditLog(
      'PLAN_ORDER_PLACED',
      `New broadband plan order #${id} placed by ${newOrder.customerName} for ${newOrder.planName} (${newOrder.speed})`,
      orderData.brandId === 'one-broadband' ? 'one-broadband' : undefined,
      newOrder.email
    );
  } catch (logErr) {
    console.warn('Could not write audit log:', logErr);
  }

  try {
    if (newOrder.planId) {
      const qty = Math.max(1, newOrder.quantity || 1);
      await deductProductStock(newOrder.planId, qty);
    }
  } catch (stockErr) {
    console.warn('Could not deduct product stock for order:', stockErr);
  }

  return { success: true, id, order: newOrder };
}

export function getCachedPlanOrders(): PlanOrder[] {
  return getLocalItem<PlanOrder[]>(STORAGE_KEYS.PLAN_ORDERS, []);
}

export async function getPlanOrders(): Promise<PlanOrder[]> {
  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'plan_orders'), orderBy('createdAt', 'desc'));
      const snap = await withTimeout(getDocs(q), 3000);
      if (!snap.empty) {
        const list: PlanOrder[] = [];
        snap.forEach(d => list.push(d.data() as PlanOrder));
        setLocalItem(STORAGE_KEYS.PLAN_ORDERS, list);
        return list;
      }
    } catch (e) {
      console.warn('Firestore getPlanOrders error:', e);
    }
  }
  return getLocalItem<PlanOrder[]>(STORAGE_KEYS.PLAN_ORDERS, []);
}

export function subscribeToPlanOrders(callback: (orders: PlanOrder[]) => void): () => void {
  callback(getCachedPlanOrders());

  let unsubFirestore: (() => void) | null = null;

  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'plan_orders'), orderBy('createdAt', 'desc'));
      unsubFirestore = onSnapshot(
        q,
        (snap) => {
          const remote: PlanOrder[] = [];
          snap.forEach(d => remote.push(d.data() as PlanOrder));
          const local = getCachedPlanOrders();
          const mergedMap = new Map<string, PlanOrder>();
          local.forEach(o => mergedMap.set(o.id, o));
          remote.forEach(o => mergedMap.set(o.id, o));
          const merged = Array.from(mergedMap.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setLocalItem(STORAGE_KEYS.PLAN_ORDERS, merged);
          callback(merged);
        },
        (err) => {
          console.warn('Firestore plan_orders subscription error:', err);
        }
      );
    } catch (err) {
      console.warn('Failed to attach plan_orders onSnapshot:', err);
    }
  }

  const handleCustomEvent = (e: any) => {
    if (e.detail) {
      callback(Array.isArray(e.detail) ? e.detail : getCachedPlanOrders());
    } else {
      callback(getCachedPlanOrders());
    }
  };
  window.addEventListener('nexalus_plan_orders_updated', handleCustomEvent);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_plan_orders_updated', handleCustomEvent);
  };
}

export function subscribeToCustomerPlanOrders(
  authUid: string,
  email?: string,
  callback?: (orders: PlanOrder[]) => void
): () => void {
  if (!callback) return () => {};

  const cleanEmail = email ? email.toLowerCase().trim() : '';
  const filterCustomerOrders = (all: PlanOrder[]) => {
    return all.filter(o => {
      if (o.authUid && o.authUid === authUid) return true;
      if (cleanEmail && o.email && o.email.toLowerCase().trim() === cleanEmail) return true;
      return false;
    });
  };

  callback(filterCustomerOrders(getCachedPlanOrders()));

  let unsubFirestoreUid: (() => void) | null = null;
  let unsubFirestoreEmail: (() => void) | null = null;

  const updateFromSnapshots = (newOrders: PlanOrder[]) => {
    const currentAll = getCachedPlanOrders();
    const map = new Map<string, PlanOrder>();
    currentAll.forEach(o => map.set(o.id, o));
    newOrders.forEach(o => map.set(o.id, o));
    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setLocalItem(STORAGE_KEYS.PLAN_ORDERS, merged);
    callback(filterCustomerOrders(merged));
  };

  if (isFirebaseConfigured && db && authUid) {
    try {
      const q = query(
        collection(db, 'plan_orders'),
        where('authUid', '==', authUid)
      );
      unsubFirestoreUid = onSnapshot(
        q,
        (snap) => {
          const list: PlanOrder[] = [];
          snap.forEach(d => list.push(d.data() as PlanOrder));
          updateFromSnapshots(list);
        },
        (err) => {
          console.warn('Firestore customer plan_orders authUid subscription error:', err);
        }
      );
    } catch (err) {
      console.warn('Failed to attach customer plan_orders onSnapshot:', err);
    }
  }

  if (isFirebaseConfigured && db && cleanEmail) {
    try {
      const emailQ = query(
        collection(db, 'plan_orders'),
        where('email', '==', cleanEmail)
      );
      unsubFirestoreEmail = onSnapshot(
        emailQ,
        (snap) => {
          const list: PlanOrder[] = [];
          snap.forEach(d => list.push(d.data() as PlanOrder));
          updateFromSnapshots(list);
        },
        (err) => {
          console.warn('Firestore customer plan_orders email subscription error:', err);
        }
      );
    } catch {}
  }

  const handleCustomEvent = (e: any) => {
    const all = Array.isArray(e.detail) ? e.detail : getCachedPlanOrders();
    callback(filterCustomerOrders(all));
  };
  window.addEventListener('nexalus_plan_orders_updated', handleCustomEvent);

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.PLAN_ORDERS && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        if (Array.isArray(parsed)) {
          callback(filterCustomerOrders(parsed));
        }
      } catch {}
    }
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    if (unsubFirestoreUid) unsubFirestoreUid();
    if (unsubFirestoreEmail) unsubFirestoreEmail();
    window.removeEventListener('nexalus_plan_orders_updated', handleCustomEvent);
    window.removeEventListener('storage', handleStorage);
  };
}

export async function createPlanOrder(
  orderData: Omit<PlanOrder, 'id' | 'createdAt' | 'updatedAt' | 'paymentStatus'> & {
    paymentStatus?: PaymentStatus;
    status?: OrderInstallationStatus;
  }
): Promise<PlanOrder> {
  const id = 'ORD-PLN-' + Math.floor(100000 + Math.random() * 900000);
  const now = new Date().toISOString();

  const newOrder: PlanOrder = {
    ...orderData,
    id,
    paymentStatus: orderData.paymentStatus || 'pending',
    status: orderData.status || 'new',
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'plan_orders', id), cleanFirestoreData(newOrder)), 5000);
    } catch (e) {
      console.warn('Firestore createPlanOrder error:', e);
    }
  }

  try {
    await submitEnquiry({
      customerName: newOrder.customerName,
      phone: newOrder.phone,
      email: newOrder.email,
      brandId: newOrder.brandId === 'one-broadband' ? 'one-broadband' : 'nexalus',
      websiteId: 'corporate',
      websiteName: newOrder.providerName + ' Broadband Desk',
      sourcePage: 'Admin Direct Order Entry',
      enquiryType: 'order',
      productOrServiceId: newOrder.planId,
      productOrServiceName: `${newOrder.providerName} - ${newOrder.planName} (${newOrder.speed}) [₹${newOrder.price}/${newOrder.billingPeriod}]`,
      location: `${newOrder.address}, ${newOrder.city}`,
      pincode: newOrder.pincode,
      message: `Direct Order #${id}. Slot: ${newOrder.preferredSlot || 'Immediate'}. Payment: ${newOrder.paymentMethod.replace(/_/g, ' ').toUpperCase()}. Notes: ${newOrder.notes || 'Created by Admin'}`
    });
  } catch {}

  const orders = getCachedPlanOrders();
  const updatedOrders = [newOrder, ...orders.filter(o => o.id !== id)];
  setLocalItem(STORAGE_KEYS.PLAN_ORDERS, updatedOrders);
  window.dispatchEvent(new CustomEvent('nexalus_plan_orders_updated', { detail: updatedOrders }));

  await addAuditLog(
    'ADMIN_PLAN_ORDER_CREATED',
    `Admin created broadband order #${id} for ${newOrder.customerName} (${newOrder.planName})`,
    newOrder.brandId === 'one-broadband' ? 'one-broadband' : undefined
  );

  return newOrder;
}

export async function updatePlanOrder(
  orderId: string,
  updates: Partial<PlanOrder>
): Promise<PlanOrder | null> {
  const orders = getCachedPlanOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx === -1) return null;

  const now = new Date().toISOString();
  const prevOrder = orders[idx];
  const nextStatus = updates.status || prevOrder.status;
  const statusChanged = updates.status && updates.status !== prevOrder.status;
  const remarkChanged = updates.adminRemarks !== undefined && updates.adminRemarks !== prevOrder.adminRemarks;
  const existingHistory = Array.isArray(prevOrder.statusHistory) ? prevOrder.statusHistory : [];
  const nextHistory =
    statusChanged || remarkChanged
      ? [
          ...existingHistory,
          {
            status: nextStatus,
            remark: updates.adminRemarks !== undefined ? updates.adminRemarks : prevOrder.adminRemarks,
            updatedAt: now
          }
        ]
      : existingHistory;

  const shouldDeductStock =
    ['confirmed', 'processing', 'dispatched', 'delivered', 'activated', 'converted'].includes(nextStatus) &&
    !prevOrder.stockDeducted;
  const shouldRestoreStock = nextStatus === 'cancelled' && Boolean(prevOrder.stockDeducted);

  const updated: PlanOrder = {
    ...prevOrder,
    ...updates,
    ...(shouldDeductStock ? { stockDeducted: true } : shouldRestoreStock ? { stockDeducted: false } : {}),
    statusHistory: nextHistory,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'plan_orders', orderId), cleanFirestoreData(updated), { merge: true }), 4000);
    } catch (e) {
      console.warn('Firestore updatePlanOrder error:', e);
    }
  }

  const prevStatus = orders[idx].status;
  orders[idx] = updated;
  setLocalItem(STORAGE_KEYS.PLAN_ORDERS, orders);
  window.dispatchEvent(new CustomEvent('nexalus_plan_orders_updated', { detail: orders }));

  // Auto-deduct or restore Product Catalog stock on Order Confirmation / Cancellation (A.M. Distributors & Nexalus Innovations)
  if (shouldDeductStock || shouldRestoreStock) {
    try {
      const catalogProducts = getCachedProducts();
      const orderLineItems =
        updated.items && updated.items.length > 0
          ? updated.items.map(it => ({ id: it.planId, name: it.planName, qty: Number(it.quantity) || 1 }))
          : [{ id: updated.planId, name: updated.planName, qty: Number(updated.quantity) || 1 }];

      for (const line of orderLineItems) {
        const matchedProd = catalogProducts.find(
          p =>
            (line.id && p.id === line.id) ||
            (line.name && p.name.trim().toLowerCase() === line.name.trim().toLowerCase())
        );
        if (matchedProd && matchedProd.stockQuantity !== undefined) {
          const delta = shouldDeductStock ? -line.qty : line.qty;
          const nextQty = Math.max(0, matchedProd.stockQuantity + delta);
          const nextAvail: Product['availability'] =
            nextQty === 0
              ? 'out_of_stock'
              : matchedProd.availability === 'pre_order'
              ? 'pre_order'
              : 'in_stock';
          await updateProduct(matchedProd.id, {
            stockQuantity: nextQty,
            availability: nextAvail
          });
        }
      }
    } catch (stockErr) {
      console.warn('Auto stock adjustment error:', stockErr);
    }
  }

  // Sync status back to linked enquiry if this order was promoted from an enquiry
  if (updated.enquiryId && statusChanged) {
    try {
      const enqs = getCachedEnquiries('all');
      const linked = enqs.find(e => e.id === updated.enquiryId);
      if (linked) {
        const mappedEnqStatus: EnquiryStatus =
          nextStatus === 'processing' || nextStatus === 'dispatched' || nextStatus === 'delivered'
            ? nextStatus
            : nextStatus === 'cancelled'
            ? 'closed'
            : linked.status;
        await updateEnquiryStatus(linked, mappedEnqStatus, updated.adminRemarks ?? linked.internalNotes, linked.assignedTo, updated.id);
      }
    } catch {}
  }

  // Auto-restore stock if an order gets cancelled
  if (updates.status === 'cancelled' && prevStatus !== 'cancelled' && updated.planId) {
    try {
      await restoreProductStock(updated.planId, 1);
    } catch (restErr) {
      console.warn('Could not restore stock on cancellation:', restErr);
    }
  }

  await addAuditLog(
    'PLAN_ORDER_UPDATED',
    `Updated broadband order #${orderId} (Status: ${updated.status}, Payment: ${updated.paymentStatus})`,
    updated.brandId === 'one-broadband' ? 'one-broadband' : undefined
  );

  return updated;
}

export async function recordPlanOrderPayment(
  orderId: string,
  paymentData: {
    amount: number;
    method: 'cash' | 'upi_technician' | 'card_pos' | 'bank_transfer' | 'online_gateway';
    reference?: string;
    notes?: string;
    collectionDate?: string;
    paymentType?: 'full' | 'partial';
  },
  adminUser: {
    uid: string;
    email: string;
    name?: string;
  }
): Promise<{ success: boolean; order: PlanOrder | null; receiptNumber: string }> {
  const orders = getCachedPlanOrders();
  const existing = orders.find(o => o.id === orderId);
  if (!existing) {
    return { success: false, order: null, receiptNumber: '' };
  }

  // Idempotency: Prevent duplicate payment recording if already fully paid
  if (existing.paymentStatus === 'paid' && existing.receiptNumber) {
    return { success: true, order: existing, receiptNumber: existing.receiptNumber };
  }

  // Sequential-style unique receipt number
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const cleanId = orderId.replace(/^ORD-(?:PLN-)?/, '').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || '0001';
  const receiptNumber = existing.receiptNumber || `REC-${dateStr}-${cleanId}`;
  const now = new Date().toISOString();
  const collectedAtDate = paymentData.collectionDate
    ? (paymentData.collectionDate.includes('T') ? paymentData.collectionDate : `${paymentData.collectionDate}T${now.slice(11)}`)
    : now;

  const orderTotal = typeof existing.price === 'number'
    ? existing.price
    : parseFloat(String(existing.price).replace(/[^0-9.]/g, '')) || 0;
  const previouslyPaid = Number(existing.paidAmount) || 0;
  const modeType: 'full' | 'partial' =
    paymentData.paymentType || (previouslyPaid + paymentData.amount >= orderTotal - 0.01 ? 'full' : 'partial');
  const newPaidAmount =
    modeType === 'full'
      ? Math.max(orderTotal, Number((previouslyPaid + paymentData.amount).toFixed(2)))
      : Number((previouslyPaid + paymentData.amount).toFixed(2));
  const isFullyPaid = modeType === 'full' || (orderTotal > 0 && newPaidAmount >= orderTotal - 0.01);
  const newBalanceDue = isFullyPaid ? 0 : Math.max(0, Number((orderTotal - newPaidAmount).toFixed(2)));

  const paymentDetails: PlanOrderPaymentDetails = {
    collectedAt: collectedAtDate,
    collectedBy: {
      uid: adminUser.uid,
      email: adminUser.email,
      name: adminUser.name || adminUser.email.split('@')[0]
    },
    method: paymentData.method,
    amount: newPaidAmount,
    reference: paymentData.reference?.trim() || undefined,
    receiptNumber,
    notes: paymentData.notes?.trim() || undefined
  };

  const historyEntry = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    amount: paymentData.amount,
    method: paymentData.method,
    ...(paymentData.reference?.trim() ? { reference: paymentData.reference.trim() } : {}),
    ...(paymentData.notes?.trim() ? { notes: paymentData.notes.trim() } : {}),
    collectedAt: collectedAtDate,
    collectedBy: adminUser.name || adminUser.email.split('@')[0],
    paymentType: isFullyPaid ? ('full' as const) : ('partial' as const)
  };

  const updated = await updatePlanOrder(orderId, {
    paymentStatus: isFullyPaid ? 'paid' : 'partial',
    paidAmount: newPaidAmount,
    balanceDue: newBalanceDue,
    paymentHistory: [...(existing.paymentHistory || []), historyEntry],
    status: existing.status === 'new' ? 'confirmed' : existing.status,
    paymentDetails,
    receiptNumber
  });

  // Admin In-App Notification (Strictly Scoped with companyId)
  const notifId = 'notif-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
  const detectedPaymentComp = resolveNotificationCompany({
    companyId: existing.companyId,
    brandId: existing.brandId,
    title: existing.planName,
    message: `${existing.planName} ${existing.speed}`
  });
  const notifPaymentTitle = detectedPaymentComp === 'am-distributors'
    ? 'A.M. Depot Payment Confirmed'
    : detectedPaymentComp === 'nexalus-innovations'
    ? 'Tech & Security Payment Confirmed'
    : 'Broadband Payment Confirmed';

  const adminNotif: AdminNotification = {
    id: notifId,
    type: 'payment_collected',
    title: notifPaymentTitle,
    message: `₹${paymentData.amount} received for Order #${orderId} by ${adminUser.name || adminUser.email} (${paymentData.method.toUpperCase()}). Receipt: ${receiptNumber}`,
    orderId,
    companyId: detectedPaymentComp,
    brandId: existing.brandId,
    read: false,
    createdAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'admin_notifications', notifId), adminNotif), 4000);
    } catch {}
  }

  const existingNotifs = getLocalItem<AdminNotification[]>(STORAGE_KEYS.ADMIN_NOTIFICATIONS, []);
  setLocalItem(STORAGE_KEYS.ADMIN_NOTIFICATIONS, [adminNotif, ...existingNotifs]);
  window.dispatchEvent(new CustomEvent('nexalus_admin_notifications_updated', { detail: [adminNotif, ...existingNotifs] }));

  await addAuditLog(
    'PLAN_ORDER_PAYMENT_COLLECTED',
    `Payment of ₹${paymentData.amount} collected for order #${orderId}. Receipt: ${receiptNumber}. Collector: ${adminUser.email}`,
    existing.brandId === 'one-broadband' ? 'one-broadband' : undefined,
    adminUser.email
  );

  return { success: true, order: updated, receiptNumber };
}

export async function updatePlanOrderStatus(
  orderId: string,
  status: OrderInstallationStatus,
  notes?: string,
  assignedEngineer?: string
): Promise<PlanOrder | null> {
  return updatePlanOrder(orderId, {
    status,
    ...(notes !== undefined ? { notes } : {}),
    ...(assignedEngineer !== undefined ? { assignedEngineer } : {})
  });
}

export async function deletePlanOrder(orderId: string): Promise<boolean> {
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(deleteDoc(doc(db, 'plan_orders', orderId)), 4000);
    } catch (e) {
      console.warn('Firestore deletePlanOrder error:', e);
    }
  }

  const orders = getCachedPlanOrders();
  const filtered = orders.filter(o => o.id !== orderId);
  setLocalItem(STORAGE_KEYS.PLAN_ORDERS, filtered);
  window.dispatchEvent(new CustomEvent('nexalus_plan_orders_updated', { detail: filtered }));

  await addAuditLog('PLAN_ORDER_DELETED', `Deleted broadband plan order #${orderId}`);
  return true;
}

// ----------------------------------------------------
// ADMIN NOTIFICATION SERVICES
// ----------------------------------------------------
export function resolveNotificationCompany(n: Partial<AdminNotification>): 'am-distributors' | 'nexalus-innovations' | 'nexalus-llp' {
  // 1. Check explicit fields
  const comp = (n.companyId || n.brandId || '').toLowerCase();
  if (comp === 'am-distributors' || comp === 'am') return 'am-distributors';
  if (comp === 'nexalus-innovations' || comp === 'ni' || comp === 'innovations') return 'nexalus-innovations';

  // 2. Deep keyword check in title, message, plan/order info
  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();
  
  if (
    text.includes('ice cream') ||
    text.includes('mineral water') ||
    text.includes('water bottle') ||
    text.includes('milk') ||
    text.includes('butter') ||
    text.includes('dairy') ||
    text.includes('depot') ||
    text.includes('fmcg') ||
    text.includes('cold-chain') ||
    text.includes('cold chain') ||
    text.includes('chiplun') ||
    text.includes('a.m. distributor') ||
    text.includes('am distributor') ||
    text.includes('am depot') ||
    text.includes('crazy ice') ||
    text.includes('fssai')
  ) {
    return 'am-distributors';
  }

  if (
    text.includes('cctv') ||
    text.includes('surveillance') ||
    text.includes('camera') ||
    text.includes('poe') ||
    text.includes('switch') ||
    text.includes('nvr') ||
    text.includes('dvr') ||
    text.includes('biometric') ||
    text.includes('smart security') ||
    text.includes('tech & security') ||
    text.includes('tech order') ||
    text.includes('networking')
  ) {
    return 'nexalus-innovations';
  }

  return 'nexalus-llp';
}

export function getCachedAdminNotifications(): AdminNotification[] {
  return getLocalItem<AdminNotification[]>(STORAGE_KEYS.ADMIN_NOTIFICATIONS, []);
}

export function subscribeToAdminNotifications(callback: (notifications: AdminNotification[]) => void): () => void {
  callback(getCachedAdminNotifications());

  let unsubFirestore: (() => void) | null = null;

  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'admin_notifications'), orderBy('createdAt', 'desc'));
      unsubFirestore = onSnapshot(
        q,
        (snap) => {
          const list: AdminNotification[] = [];
          snap.forEach(d => list.push(d.data() as AdminNotification));
          setLocalItem(STORAGE_KEYS.ADMIN_NOTIFICATIONS, list);
          callback(list);
        },
        (err) => {
          console.warn('Firestore admin_notifications subscription error:', err);
        }
      );
    } catch (err) {
      console.warn('Failed to attach admin_notifications onSnapshot:', err);
    }
  }

  const handleCustomEvent = (e: any) => {
    callback(Array.isArray(e.detail) ? e.detail : getCachedAdminNotifications());
  };
  window.addEventListener('nexalus_admin_notifications_updated', handleCustomEvent);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_admin_notifications_updated', handleCustomEvent);
  };
}

export async function createAdminNotification(input: {
  type: AdminNotification['type'];
  title: string;
  message: string;
  orderId: string;
  companyId?: string;
  brandId?: string;
}): Promise<void> {
  const notifId = 'notif-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
  const now = new Date().toISOString();
  const adminNotif: AdminNotification = {
    id: notifId,
    type: input.type,
    title: input.title,
    message: input.message,
    orderId: input.orderId,
    companyId: input.companyId || resolveNotificationCompany({
      companyId: input.companyId,
      brandId: input.brandId,
      title: input.title,
      message: input.message
    }),
    brandId: input.brandId,
    read: false,
    createdAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'admin_notifications', notifId), adminNotif), 4000);
    } catch (e) {
      console.warn('Firestore admin notification error:', e);
    }
  }

  const existingNotifs = getLocalItem<AdminNotification[]>(STORAGE_KEYS.ADMIN_NOTIFICATIONS, []);
  setLocalItem(STORAGE_KEYS.ADMIN_NOTIFICATIONS, [adminNotif, ...existingNotifs]);
  window.dispatchEvent(new CustomEvent('nexalus_admin_notifications_updated', { detail: [adminNotif, ...existingNotifs] }));
}

export async function markAdminNotificationRead(notificationId: string): Promise<void> {
  const notifs = getCachedAdminNotifications();
  const updated = notifs.map(n => n.id === notificationId ? { ...n, read: true, readAt: new Date().toISOString() } : n);
  setLocalItem(STORAGE_KEYS.ADMIN_NOTIFICATIONS, updated);
  window.dispatchEvent(new CustomEvent('nexalus_admin_notifications_updated', { detail: updated }));

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(updateDoc(doc(db, 'admin_notifications', notificationId), { read: true, readAt: new Date().toISOString() }), 3000);
    } catch (e) {
      console.warn('Firestore markAdminNotificationRead error:', e);
    }
  }
}

export async function clearAllAdminNotifications(scopedCompanyId?: string): Promise<void> {
  const notifs = getCachedAdminNotifications().map(n => {
    if (!scopedCompanyId) return { ...n, read: true };
    const comp = resolveNotificationCompany(n);
    return comp === scopedCompanyId ? { ...n, read: true } : n;
  });
  setLocalItem(STORAGE_KEYS.ADMIN_NOTIFICATIONS, notifs);
  window.dispatchEvent(new CustomEvent('nexalus_admin_notifications_updated', { detail: notifs }));
}

// Helper to get active user ID for user-scoped shopping cart
export function getActiveCartUserId(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem('nexalus_active_user_session_v3');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.uid) return parsed.uid;
      if (parsed?.email) return parsed.email.toLowerCase().trim();
    }
  } catch {}
  return null;
}

export function getPlanCart(explicitUserId?: string): CartPlanItem[] {
  // Purge obsolete un-scoped shared cart to prevent cross-account pollution
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('nexalus_plan_cart');
    }
  } catch {}

  const uid = explicitUserId || getActiveCartUserId();
  if (!uid) return [];
  return getLocalItem<CartPlanItem[]>(`nexalus_plan_cart_${uid}`, []);
}

export function addToPlanCart(item: Omit<CartPlanItem, 'id' | 'addedAt'>, explicitUserId?: string): CartPlanItem {
  const uid = explicitUserId || getActiveCartUserId();
  const cartKey = uid ? `nexalus_plan_cart_${uid}` : 'nexalus_plan_cart_guest';
  const current = uid ? getLocalItem<CartPlanItem[]>(cartKey, []) : [];

  const qtyToAdd = Math.max(1, item.quantity || 1);
  const rawPrice = typeof item.price === 'number' ? item.price : parseFloat(String(item.price)) || 0;
  const unitPrice = typeof item.unitPrice === 'number' && item.unitPrice > 0 ? item.unitPrice : rawPrice;

  // Check if item already exists in cart (by planId)
  const existingIndex = current.findIndex(i => (i.planId && item.planId && i.planId === item.planId));

  let updated: CartPlanItem[];
  let returnedItem: CartPlanItem;

  if (existingIndex >= 0) {
    const existing = current[existingIndex];
    const newQty = (existing.quantity || 1) + qtyToAdd;
    const existingUnitPrice = existing.unitPrice || unitPrice;
    const updatedItem: CartPlanItem = {
      ...existing,
      quantity: newQty,
      unitPrice: existingUnitPrice,
      price: existingUnitPrice * newQty
    };
    updated = [...current];
    updated[existingIndex] = updatedItem;
    returnedItem = updatedItem;
  } else {
    const newItem: CartPlanItem = {
      ...item,
      id: 'cart-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      quantity: qtyToAdd,
      unitPrice: unitPrice,
      price: unitPrice * qtyToAdd,
      addedAt: new Date().toISOString()
    };
    updated = [newItem, ...current];
    returnedItem = newItem;
  }

  setLocalItem(cartKey, updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nexalus_plan_cart_updated', { detail: updated }));
  }
  return returnedItem;
}

export function updateCartItemQuantity(cartItemId: string, newQuantity: number, explicitUserId?: string): CartPlanItem[] {
  const uid = explicitUserId || getActiveCartUserId();
  const cartKey = uid ? `nexalus_plan_cart_${uid}` : 'nexalus_plan_cart_guest';
  const current = uid ? getLocalItem<CartPlanItem[]>(cartKey, []) : [];

  if (newQuantity <= 0) {
    return removeFromPlanCart(cartItemId, explicitUserId);
  }

  const updated = current.map(item => {
    if (item.id === cartItemId || item.planId === cartItemId) {
      const currentQty = item.quantity || 1;
      const uPrice = item.unitPrice || (typeof item.price === 'number' ? item.price / currentQty : (parseFloat(String(item.price)) / currentQty) || 0);
      return {
        ...item,
        quantity: newQuantity,
        unitPrice: uPrice,
        price: uPrice * newQuantity
      };
    }
    return item;
  });

  setLocalItem(cartKey, updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nexalus_plan_cart_updated', { detail: updated }));
  }
  return updated;
}

export function removeFromPlanCart(cartItemId: string, explicitUserId?: string): CartPlanItem[] {
  const uid = explicitUserId || getActiveCartUserId();
  const cartKey = uid ? `nexalus_plan_cart_${uid}` : 'nexalus_plan_cart_guest';
  const current = uid ? getLocalItem<CartPlanItem[]>(cartKey, []) : [];
  const updated = current.filter(i => i.id !== cartItemId);
  setLocalItem(cartKey, updated);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('nexalus_plan_cart_updated', { detail: updated }));
  }
  return updated;
}

export function isCartItemBelongingToCompany(item: CartPlanItem, companyId: string): boolean {
  const itemComp = (item.companyId || (item as any).brandId || '').toLowerCase().trim();
  const planId = (item.planId || '').toLowerCase().trim();

  if (companyId === 'am-distributors' || companyId === 'am') {
    return itemComp === 'am' || itemComp === 'am-distributors' || planId.startsWith('prod-am');
  }

  if (companyId === 'nexalus-innovations') {
    return (
      itemComp === 'nexalus-innovations' ||
      planId.startsWith('prod-ni') ||
      (planId.startsWith('prod-nexalus-') && !planId.includes('llp'))
    );
  }

  // Parent company (Nexalus Innovations LLP / Broadband / Telecom)
  return (
    (itemComp === 'nexalus-llp' ||
      itemComp === 'nexalus-telecom' ||
      (!itemComp.includes('am') && !itemComp.includes('innovations'))) &&
    !planId.startsWith('prod-am') &&
    !(planId.startsWith('prod-nexalus-') && !planId.includes('llp')) &&
    !planId.startsWith('prod-ni')
  );
}

export function getScopedPlanCart(companyId: string, explicitUserId?: string): CartPlanItem[] {
  const allItems = getPlanCart(explicitUserId);
  return allItems.filter(item => isCartItemBelongingToCompany(item, companyId));
}

export function clearPlanCart(companyId?: string, explicitUserId?: string | any): void {
  const uid = typeof explicitUserId === 'string' ? explicitUserId : getActiveCartUserId();
  const cartKey = uid ? `nexalus_plan_cart_${uid}` : 'nexalus_plan_cart_guest';

  if (companyId && typeof companyId === 'string') {
    const current = getLocalItem<CartPlanItem[]>(cartKey, []);
    const remaining = current.filter(item => !isCartItemBelongingToCompany(item, companyId));
    setLocalItem(cartKey, remaining);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexalus_plan_cart_updated', { detail: remaining }));
    }
  } else {
    if (uid) {
      setLocalItem(cartKey, []);
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('nexalus_plan_cart');
      }
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexalus_plan_cart_updated', { detail: [] }));
    }
  }
}

export async function updateEnquiryStatus(
  current: Enquiry,
  status: EnquiryStatus,
  internalNotes?: string,
  assignedTo?: string,
  linkedOrderId?: string
): Promise<Enquiry> {
  const changes = {
    status,
    ...(internalNotes !== undefined && { internalNotes }),
    ...(assignedTo !== undefined && { assignedTo }),
    ...(linkedOrderId !== undefined && { linkedOrderId }),
    updatedAt: new Date().toISOString()
  };
  const updated = { ...current, ...changes };

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'enquiries', current.id), cleanFirestoreData(changes));
    } catch (e) {
      console.warn('Firestore updateEnquiryStatus warning:', e);
    }
  }

  const enquiries = getLocalItem<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, initialEnquiries);
  setLocalItem(STORAGE_KEYS.ENQUIRIES, enquiries.map(entry => entry.id === current.id ? { ...entry, ...changes } : entry));
  try {
    window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: STORAGE_KEYS.ENQUIRIES } }));
  } catch {}
  void addAuditLog(
    'UPDATE_ENQUIRY',
    `Updated enquiry #${current.id} status to '${status}'`,
    updated.brandId === 'general' ? undefined : updated.brandId
  );
  return updated;
}

export async function promoteEnquiryToOrder(
  enquiry: Enquiry,
  targetStatus: 'processing' | 'dispatched' | 'delivered',
  companyScope: 'nexalus-innovations' | 'am-distributors',
  remark?: string
): Promise<{ order: PlanOrder; enquiry: Enquiry }> {
  const existingOrders = getCachedPlanOrders();
  const existingOrder =
    (enquiry.linkedOrderId && existingOrders.find(o => o.id === enquiry.linkedOrderId)) ||
    existingOrders.find(o => o.enquiryId === enquiry.id);

  if (existingOrder) {
    const updatedOrder = await updatePlanOrder(existingOrder.id, {
      status: targetStatus,
      ...(remark !== undefined ? { adminRemarks: remark } : {})
    });
    const updatedEnq = await updateEnquiryStatus(
      enquiry,
      targetStatus,
      remark,
      enquiry.assignedTo,
      existingOrder.id
    );
    return { order: updatedOrder || existingOrder, enquiry: updatedEnq };
  }

  // Try matching product price from catalog if productOrServiceName matches
  const allProds = getCachedProducts();
  const targetName = (enquiry.productOrServiceName || '').trim().toLowerCase();
  const matchedProd = targetName
    ? allProds.find(p => p.name.trim().toLowerCase() === targetName || targetName.includes(p.name.trim().toLowerCase()))
    : undefined;

  const id = 'ORD-PLN-' + Math.floor(100000 + Math.random() * 900000);
  const now = new Date().toISOString();
  const isAm = companyScope === 'am-distributors';
  const newOrder: PlanOrder = {
    id,
    enquiryId: enquiry.id,
    planId: enquiry.productOrServiceId || matchedProd?.id || 'prod-enquiry',
    planName: enquiry.productOrServiceName || 'Enquiry Order',
    providerName: isAm ? 'A.M. Distributors' : 'Nexalus Innovations',
    speed: matchedProd?.categoryName || (isAm ? 'Wholesale Supply' : 'Commercial Hardware / Service'),
    price: matchedProd?.price || 0,
    quantity: 1,
    unitPrice: matchedProd?.price || 0,
    billingPeriod: 'Standard Order',
    brandId: companyScope,
    companyId: companyScope,
    customerName: enquiry.customerName,
    phone: enquiry.phone,
    email: enquiry.email,
    address: enquiry.location || (isAm ? 'Chiplun' : 'Sangli'),
    city: enquiry.location || (isAm ? 'Chiplun' : 'Sangli'),
    pincode: enquiry.pincode || (isAm ? '415605' : '416416'),
    preferredSlot: isAm ? 'Direct Depot Dispatch' : 'Next Working Day Delivery',
    paymentMethod: 'pay_on_installation',
    paymentStatus: 'pending',
    status: targetStatus,
    adminRemarks: remark || enquiry.internalNotes || '',
    statusHistory: [
      { status: 'new', remark: 'Enquiry received', updatedAt: enquiry.createdAt || now },
      { status: targetStatus, remark: remark || 'Moved to order processing', updatedAt: now }
    ],
    notes: enquiry.message,
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'plan_orders', id), cleanFirestoreData(newOrder)), 5000);
    } catch (e) {
      console.warn('Firestore promoteEnquiryToOrder warning:', e);
    }
  }

  const updatedOrders = [newOrder, ...existingOrders];
  setLocalItem(STORAGE_KEYS.PLAN_ORDERS, updatedOrders);
  window.dispatchEvent(new CustomEvent('nexalus_plan_orders_updated', { detail: updatedOrders }));

  const updatedEnq = await updateEnquiryStatus(
    enquiry,
    targetStatus,
    remark ?? enquiry.internalNotes,
    enquiry.assignedTo,
    id
  );

  return { order: newOrder, enquiry: updatedEnq };
}

export async function deleteEnquiry(target: Enquiry): Promise<void> {
  if (isFirebaseConfigured) {
    if (!db) throw new Error('Firestore is unavailable.');
    await deleteDoc(doc(db, 'enquiries', target.id));
  }

  const enquiries = getLocalItem<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, initialEnquiries);
  setLocalItem(STORAGE_KEYS.ENQUIRIES, enquiries.filter(entry => entry.id !== target.id));
  void addAuditLog('DELETE_ENQUIRY', `Removed enquiry record #${target.id}`, target.brandId);
}

// ----------------------------------------------------
// SERVICE AREAS (One Broadband Coverage Check)
// ----------------------------------------------------
export async function getServiceAreas(): Promise<ServiceArea[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'service_areas')), 1800);
      if (!snap.empty) {
        const firestoreList: ServiceArea[] = [];
        snap.forEach(d => firestoreList.push(d.data() as ServiceArea));
        const merged = mergeWithInitialServiceAreas(firestoreList);
        setLocalItem(STORAGE_KEYS.SERVICE_AREAS, merged);

        // Sync any baseline cities that are not yet in Firestore
        initialServiceAreas.forEach(baseArea => {
          const exists = firestoreList.some(f => f.city.toLowerCase().trim() === baseArea.city.toLowerCase().trim());
          if (!exists && db) {
            setDoc(doc(db, 'service_areas', baseArea.id), baseArea).catch(() => {});
          }
        });

        return merged;
      }
    } catch (e) {
      console.warn('Firestore getServiceAreas error, using local fallback:', e);
    }
  }
  const localList = getLocalItem<ServiceArea[]>(STORAGE_KEYS.SERVICE_AREAS, initialServiceAreas);
  return mergeWithInitialServiceAreas(localList);
}

export async function syncAllStandardServiceAreas(): Promise<ServiceArea[]> {
  const allMerged = mergeWithInitialServiceAreas(getLocalItem<ServiceArea[]>(STORAGE_KEYS.SERVICE_AREAS, initialServiceAreas));
  setLocalItem(STORAGE_KEYS.SERVICE_AREAS, allMerged);

  if (isFirebaseConfigured && db) {
    for (const area of allMerged) {
      try {
        await withTimeout(setDoc(doc(db, 'service_areas', area.id), area), 2000);
      } catch (e) {
        console.warn('Error syncing service area to Firestore:', area.city, e);
      }
    }
  }
  return allMerged;
}

export function subscribeToServiceAreas(callback: (areas: ServiceArea[]) => void): () => void {
  callback(getCachedServiceAreas());

  if (isFirebaseConfigured && db) {
    try {
      const q = collection(db, 'service_areas');
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const firestoreList: ServiceArea[] = [];
          snapshot.forEach(doc => firestoreList.push(doc.data() as ServiceArea));
          const merged = mergeWithInitialServiceAreas(firestoreList);
          setLocalItem(STORAGE_KEYS.SERVICE_AREAS, merged);
          callback(merged);
        } else {
          callback(mergeWithInitialServiceAreas([]));
        }
      }, (err: any) => {
        if (err?.code !== 'permission-denied') {
          console.warn('Service areas subscription error:', err);
        }
      });
      return unsubscribe;
    } catch (e) {
      console.warn('Could not attach Firestore onSnapshot for service_areas:', e);
    }
  }

  const handleUpdate = (e: any) => {
    if (!e.detail?.key || e.detail.key.includes('service_areas')) {
      callback(getCachedServiceAreas());
    }
  };
  window.addEventListener('nexalus_data_update', handleUpdate);
  return () => window.removeEventListener('nexalus_data_update', handleUpdate);
}

export async function checkCoverage(queryStr: string, brandFilter?: string): Promise<{
  isServiceable: boolean;
  status?: 'fully_operational' | 'expanding_soon' | 'planned';
  matchedArea?: ServiceArea;
  matchedAreas?: ServiceArea[];
  services?: string[];
  message: string;
}> {
  const clean = queryStr.trim().toLowerCase();
  let areas = await getServiceAreas();
  if (brandFilter && brandFilter !== 'all') {
    areas = areas.filter(a => a.brandId === brandFilter || a.brandId === 'all');
  }

  const matching = areas.filter(a =>
    a.pincode === clean ||
    a.locality.toLowerCase().includes(clean) ||
    a.city.toLowerCase().includes(clean)
  );

  if (matching.length > 0) {
    const found = matching[0];
    const allServices = Array.from(new Set(matching.flatMap(a => a.services || [])));
    if (found.status === 'fully_operational') {
      return {
        isServiceable: true,
        status: 'fully_operational',
        matchedArea: found,
        matchedAreas: matching,
        services: allServices,
        message: `Service coverage is fully operational in ${found.city} (${found.locality}, ${found.pincode}). Direct operations and deployment active!`
      };
    } else if (found.status === 'expanding_soon') {
      return {
        isServiceable: true,
        status: 'expanding_soon',
        matchedArea: found,
        matchedAreas: matching,
        services: allServices,
        message: `Service operations are currently expanding in ${found.city} (${found.locality}). Accepting advance survey & booking requests!`
      };
    }
  }

  return {
    isServiceable: false,
    services: [],
    message: `We currently do not have confirmed presence at '${queryStr}'. Submit an inquiry and our regional operations team will check coverage availability!`
  };
}

export async function createServiceArea(area: Omit<ServiceArea, 'id' | 'updatedAt'>): Promise<ServiceArea> {
  const newArea: ServiceArea = {
    ...area,
    id: 'sa-' + Date.now(),
    updatedAt: new Date().toISOString()
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'service_areas', newArea.id), newArea), 3000);
    } catch (e) {
      console.warn('Firestore createServiceArea error:', e);
    }
  }

  const areas = getLocalItem<ServiceArea[]>(STORAGE_KEYS.SERVICE_AREAS, initialServiceAreas);
  setLocalItem(STORAGE_KEYS.SERVICE_AREAS, [...areas, newArea]);
  await addAuditLog('CREATE_SERVICE_AREA', `Added coverage zone: ${newArea.city} - ${newArea.locality} (${newArea.pincode})`, newArea.brandId === 'am-distributors' ? 'am-distributors' : 'general');
  return newArea;
}

export async function updateServiceArea(id: string, updates: Partial<ServiceArea>): Promise<ServiceArea | null> {
  const areas = getLocalItem<ServiceArea[]>(STORAGE_KEYS.SERVICE_AREAS, initialServiceAreas);
  const index = areas.findIndex(a => a.id === id);
  if (index === -1) return null;

  const updated: ServiceArea = {
    ...areas[index],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(updateDoc(doc(db, 'service_areas', id), { ...updates, updatedAt: updated.updatedAt }), 3000);
    } catch (e) {
      console.warn('Firestore updateServiceArea error:', e);
    }
  }

  areas[index] = updated;
  setLocalItem(STORAGE_KEYS.SERVICE_AREAS, areas);
  await addAuditLog('UPDATE_SERVICE_AREA', `Updated coverage zone: ${updated.city} - ${updated.locality}`, updated.brandId === 'am-distributors' ? 'am-distributors' : 'general');
  return updated;
}

export async function deleteServiceArea(id: string): Promise<boolean> {
  const areas = getLocalItem<ServiceArea[]>(STORAGE_KEYS.SERVICE_AREAS, initialServiceAreas);
  const target = areas.find(a => a.id === id);
  if (!target) return false;

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(deleteDoc(doc(db, 'service_areas', id)), 3000);
    } catch (e) {
      console.warn('Firestore deleteServiceArea error:', e);
    }
  }

  const updated = areas.filter(a => a.id !== id);
  setLocalItem(STORAGE_KEYS.SERVICE_AREAS, updated);
  await addAuditLog('DELETE_SERVICE_AREA', `Deleted coverage zone: ${target.city} - ${target.locality}`, target.brandId === 'am-distributors' ? 'am-distributors' : 'general');
  return true;
}

// ----------------------------------------------------
// FAQS
// ----------------------------------------------------
export async function getFaqs(brandId?: BrandId | 'nexalus' | 'corporate' | 'all', publishedOnly = false): Promise<FAQ[]> {
  let faqs = getLocalItem<FAQ[]>(STORAGE_KEYS.FAQS, initialFaqs);
  if (brandId && brandId !== 'all') {
    if (brandId === 'nexalus-innovations') {
      faqs = faqs.filter(f =>
        f.brandId === 'nexalus-innovations' ||
        f.brandId === 'cp-plus' ||
        f.brandId === 'one-broadband' ||
        f.brandId === 'itti-networking'
      );
    } else if (brandId === 'corporate' || (brandId as any) === 'nexalus') {
      faqs = faqs.filter(f => f.brandId === 'nexalus');
    } else {
      faqs = faqs.filter(f => f.brandId === brandId);
    }
  }
  if (publishedOnly) {
    faqs = faqs.filter(f => f.published);
  }
  return faqs.sort((a, b) => a.order - b.order);
}

export async function createFaq(faq: Omit<FAQ, 'id'>): Promise<FAQ> {
  const newFaq: FAQ = {
    ...faq,
    id: 'faq-' + Date.now()
  };
  const faqs = getLocalItem<FAQ[]>(STORAGE_KEYS.FAQS, initialFaqs);
  setLocalItem(STORAGE_KEYS.FAQS, [...faqs, newFaq]);
  await addAuditLog('CREATE_FAQ', `Added FAQ: ${newFaq.question.substring(0, 40)}...`, newFaq.brandId === 'nexalus' ? 'general' : newFaq.brandId);
  return newFaq;
}

export async function updateFaq(id: string, updates: Partial<FAQ>): Promise<FAQ | null> {
  const faqs = getLocalItem<FAQ[]>(STORAGE_KEYS.FAQS, initialFaqs);
  const index = faqs.findIndex(f => f.id === id);
  if (index === -1) return null;

  const updated = { ...faqs[index], ...updates };
  faqs[index] = updated;
  setLocalItem(STORAGE_KEYS.FAQS, faqs);
  return updated;
}

export async function deleteFaq(id: string): Promise<boolean> {
  const faqs = getLocalItem<FAQ[]>(STORAGE_KEYS.FAQS, initialFaqs);
  const updated = faqs.filter(f => f.id !== id);
  setLocalItem(STORAGE_KEYS.FAQS, updated);
  return true;
}

// ----------------------------------------------------
// BANNERS
// ----------------------------------------------------
export async function getBanners(brandId?: BrandId | 'nexalus'): Promise<SiteBanner[]> {
  let localList = getLocalItem<SiteBanner[]>(STORAGE_KEYS.BANNERS, initialBanners);

  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await withTimeout(getDocs(collection(db, 'banners')), 1500);
      if (!snapshot.empty) {
        const firestoreMap = new Map<string, SiteBanner>();
        snapshot.docs.forEach(d => {
          firestoreMap.set(d.id, { id: d.id, ...d.data() } as SiteBanner);
        });

        // Merge initial, local, and firestore safely by ID so defaults/slides are never lost.
        // If local banner has a newer or equal updatedAt than Firestore, keep local banner!
        const bannerMap = new Map<string, SiteBanner>();
        initialBanners.forEach(b => bannerMap.set(b.id, b));
        localList.forEach(b => bannerMap.set(b.id, { ...(bannerMap.get(b.id) || {}), ...b }));
        
        firestoreMap.forEach((remoteBanner, id) => {
          const localBanner = bannerMap.get(id);
          if (!localBanner) {
            bannerMap.set(id, remoteBanner);
          } else {
            const localTime = localBanner.updatedAt ? new Date(localBanner.updatedAt).getTime() : 0;
            const remoteTime = remoteBanner.updatedAt ? new Date(remoteBanner.updatedAt).getTime() : 0;
            if (remoteTime > localTime) {
              bannerMap.set(id, { ...localBanner, ...remoteBanner });
            } else {
              // Local edit is newer or equal: preserve local!
              bannerMap.set(id, localBanner);
            }
          }
        });

        localList = Array.from(bannerMap.values());
        setLocalItem(STORAGE_KEYS.BANNERS, localList);
      }
    } catch (e) {
      console.warn('Firestore getBanners error:', e);
    }
  }

  if (brandId) {
    return localList.filter(b => {
      if (brandId === 'nexalus' || (brandId as any) === 'corporate') {
        return b.brandId === 'nexalus' || b.id === 'ban-parent';
      }
      if (brandId === 'nexalus-innovations') {
        return b.brandId === 'nexalus-innovations' || b.id === 'ban-innovations';
      }
      if (brandId === 'am-distributors') {
        return b.brandId === 'am-distributors' || b.id === 'ban-am';
      }
      return b.brandId === brandId;
    });
  }
  return localList;
}

export async function updateBanner(id: string, updates: Partial<SiteBanner>): Promise<SiteBanner | null> {
  const allBanners = getLocalItem<SiteBanner[]>(STORAGE_KEYS.BANNERS, initialBanners);
  const index = allBanners.findIndex(b => b.id === id);
  const now = new Date().toISOString();
  const updated: SiteBanner = index >= 0
    ? { ...allBanners[index], ...updates, id, updatedAt: now }
    : ({ id, active: true, title: '', subtitle: '', ctaText: '', ctaLink: '', brandId: 'nexalus', ...updates, updatedAt: now } as SiteBanner);

  // 1. Immediately persist to localStorage and broadcast cross-tab
  const nextList = index >= 0
    ? allBanners.map(b => b.id === id ? updated : b)
    : [...allBanners, updated];
  setLocalItem(STORAGE_KEYS.BANNERS, nextList);

  // 2. Persist to Firestore in background without blocking local sync
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'banners', id), sanitizeForFirestore(updated), { merge: true }), 3000);
    } catch (e) {
      console.warn('Firestore updateBanner sync warning:', e);
    }
  }

  await addAuditLog('UPDATE_BANNER', `Updated website content banner: ${updated.title}`, updated.brandId as any);
  return updated;
}

export function subscribeToBanners(
  callback: (banners: SiteBanner[]) => void,
  brandId?: BrandId | 'nexalus'
): () => void {
  let unsubFirestore: (() => void) | null = null;

  // Emit current cached banners immediately
  const emitCached = () => {
    try {
      let localBanners = getLocalItem<SiteBanner[]>(STORAGE_KEYS.BANNERS, initialBanners);
      if (brandId) {
        localBanners = localBanners.filter(b => {
          if (brandId === 'nexalus' || (brandId as any) === 'corporate') {
            return b.brandId === 'nexalus' || b.id === 'ban-parent';
          }
          if (brandId === 'nexalus-innovations') {
            return b.brandId === 'nexalus-innovations' || b.id === 'ban-innovations';
          }
          if (brandId === 'am-distributors') {
            return b.brandId === 'am-distributors' || b.id === 'ban-am';
          }
          return b.brandId === brandId;
        });
      }
      callback(localBanners);
    } catch (err) {
      console.warn('Initial banner emit warning:', err);
    }
  };

  emitCached();

  const emitBanners = async () => {
    try {
      const data = await getBanners(brandId);
      callback(data);
    } catch (e) {
      console.warn('Error fetching banners in subscriber:', e);
    }
  };

  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, 'banners');
      unsubFirestore = onSnapshot(colRef, (snapshot) => {
        let results = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SiteBanner));
        
        // Merge with initial and local banners so nothing is lost
        const mergedMap = new Map<string, SiteBanner>();
        initialBanners.forEach(b => mergedMap.set(b.id, b));
        const local = getLocalItem<SiteBanner[]>(STORAGE_KEYS.BANNERS, initialBanners);
        local.forEach(b => mergedMap.set(b.id, { ...(mergedMap.get(b.id) || {}), ...b }));
        
        results.forEach(remoteBanner => {
          const localBanner = mergedMap.get(remoteBanner.id);
          if (!localBanner) {
            mergedMap.set(remoteBanner.id, remoteBanner);
          } else {
            const localTime = localBanner.updatedAt ? new Date(localBanner.updatedAt).getTime() : 0;
            const remoteTime = remoteBanner.updatedAt ? new Date(remoteBanner.updatedAt).getTime() : 0;
            if (remoteTime > localTime) {
              mergedMap.set(remoteBanner.id, { ...localBanner, ...remoteBanner });
            } else {
              // Local is newer or equal: preserve local!
              mergedMap.set(remoteBanner.id, localBanner);
            }
          }
        });
        const mergedList = Array.from(mergedMap.values());
        setLocalItem(STORAGE_KEYS.BANNERS, mergedList, false);
        
        let filtered = mergedList;
        if (brandId) {
          filtered = mergedList.filter(b => {
            if (brandId === 'nexalus' || (brandId as any) === 'corporate') {
              return b.brandId === 'nexalus' || b.id === 'ban-parent';
            }
            if (brandId === 'nexalus-innovations') {
              return b.brandId === 'nexalus-innovations' || b.id === 'ban-innovations';
            }
            if (brandId === 'am-distributors') {
              return b.brandId === 'am-distributors' || b.id === 'ban-am';
            }
            return b.brandId === brandId;
          });
        }
        callback(filtered);
      }, (err) => {
        console.warn('Firestore onSnapshot error for banners, falling back to local updates:', err);
        emitBanners();
      });
    } catch (e) {
      console.warn('Could not attach Firestore onSnapshot for banners:', e);
      emitBanners();
    }
  } else {
    emitBanners();
  }

  const handleUpdate = (e: any) => {
    if (e.detail?.key === STORAGE_KEYS.BANNERS || e.detail?.key === 'nexalus_site_banners') {
      emitCached();
    }
  };

  window.addEventListener('nexalus_data_update', handleUpdate);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
  };
}


// ----------------------------------------------------
// USERS & ROLES
// ----------------------------------------------------
export async function getUsers(): Promise<AdminUser[]> {
  // If Firestore is available, fetch the verified administrative user list
  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await withTimeout(getDocs(collection(db, 'users')), 4000);
      if (!snapshot.empty) {
        const firestoreUsers: AdminUser[] = [];
        snapshot.forEach(d => {
          const data = d.data() as any;
          if (data && data.email && data.role) {
            // Strip any legacy plaintext password field
            const { password: _purged, ...sanitized } = data;
            firestoreUsers.push({
              uid: data.uid || d.id,
              displayName: sanitized.displayName || sanitized.email,
              email: sanitized.email,
              role: sanitized.role,
              phone: sanitized.phone,
              deliveryAddress: sanitized.deliveryAddress,
              assignedBrandId: sanitized.assignedBrandId,
              active: sanitized.active !== false,
              primaryCompany: sanitized.primaryCompany || 'nexalus-llp',
              associatedCompanies: sanitized.associatedCompanies || (sanitized.primaryCompany ? [sanitized.primaryCompany] : ['nexalus-llp']),
              companyProfiles: sanitized.companyProfiles || {},
              createdAt: sanitized.createdAt || new Date().toISOString(),
              lastLogin: sanitized.lastLogin,
              accountType: sanitized.accountType,
              retailerStatus: sanitized.retailerStatus,
              businessName: sanitized.businessName,
              gstin: sanitized.gstin,
              city: sanitized.city,
              createdPassword: sanitized.createdPassword
            });
          }
        });

        // Deduplicate strictly by email address so multiple docs for the same admin never duplicate
        const uniqueByEmail = new Map<string, AdminUser>();
        firestoreUsers.forEach(u => {
          const key = u.email.toLowerCase();
          if (!uniqueByEmail.has(key)) {
            uniqueByEmail.set(key, u);
          } else {
            const existing = uniqueByEmail.get(key)!;
            // Prefer genuine Firebase Auth UIDs (standard length > 20) over legacy placeholder strings
            if (u.uid.length > 20 && existing.uid.length <= 20) {
              uniqueByEmail.set(key, u);
            }
          }
        });

        const deduplicatedUsers = Array.from(uniqueByEmail.values());
        deduplicatedUsers.sort((a, b) => {
          const timeA = new Date(a.createdAt || a.lastLogin || 0).getTime();
          const timeB = new Date(b.createdAt || b.lastLogin || 0).getTime();
          return timeB - timeA;
        });
        if (deduplicatedUsers.length > 0) {
          setLocalItem(STORAGE_KEYS.USERS, deduplicatedUsers);
          return deduplicatedUsers;
        }
      }
    } catch (e) {
      console.warn('Firestore getUsers error; falling back to local store:', e);
    }
  }

  // Resilient fallback with legacy password purging and email deduplication
  let users = getLocalItem<AdminUser[]>(STORAGE_KEYS.USERS, initialUsers);
  let hasUpdates = false;

  // Purge any legacy passwords that might have been saved in localStorage
  users = users.map(u => {
    const raw = u as any;
    if (raw.password) {
      hasUpdates = true;
      const { password: _purged, ...sanitized } = raw;
      return sanitized as AdminUser;
    }
    return u;
  });

  // Ensure initial seed users exist if store is clean
  const existingEmails = new Set(users.map(u => u.email.toLowerCase()));
  for (const init of initialUsers) {
    if (!existingEmails.has(init.email.toLowerCase())) {
      users.push(init);
      hasUpdates = true;
    }
  }

  // Remove legacy cpplus placeholder if present in storage
  if (users.some(u => u.email === 'cpplus.admin@nexalusinnovations.com')) {
    users = users.filter(u => u.email !== 'cpplus.admin@nexalusinnovations.com');
    hasUpdates = true;
  }

  // Strict email deduplication for fallback store
  const uniqueFallback = new Map<string, AdminUser>();
  users.forEach(u => {
    const key = u.email.toLowerCase();
    if (!uniqueFallback.has(key)) {
      uniqueFallback.set(key, u);
    } else {
      const existing = uniqueFallback.get(key)!;
      if (u.uid.length > 20 && existing.uid.length <= 20) {
        uniqueFallback.set(key, u);
      }
    }
  });

  const finalUsers = Array.from(uniqueFallback.values());
  finalUsers.sort((a, b) => {
    const timeA = new Date(a.createdAt || a.lastLogin || 0).getTime();
    const timeB = new Date(b.createdAt || b.lastLogin || 0).getTime();
    return timeB - timeA;
  });
  if (hasUpdates || finalUsers.length !== users.length) {
    setLocalItem(STORAGE_KEYS.USERS, finalUsers);
  }
  return finalUsers;
}

export async function updateUser(uid: string, updates: Partial<AdminUser>): Promise<AdminUser | null> {
  const users = await getUsers();
  const index = users.findIndex(u => u.uid === uid);
  if (index === -1) return null;

  const updated: AdminUser = {
    ...users[index],
    ...updates
  };

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'users', uid), {
        ...updates,
        updatedAt: new Date().toISOString()
      });
    } catch (e) {
      console.warn('Firestore updateUser error:', e);
    }
  }

  users[index] = updated;
  setLocalItem(STORAGE_KEYS.USERS, users);
  await addAuditLog('UPDATE_USER', `Updated user role/status for: ${updated.email}`);
  return updated;
}

export async function createUser(user: Omit<AdminUser, 'uid' | 'createdAt'>): Promise<AdminUser> {
  const uid = 'usr-' + Date.now();
  const newUser: AdminUser = {
    ...user,
    uid,
    createdAt: new Date().toISOString()
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'users', uid), {
        ...newUser,
        updatedAt: new Date().toISOString()
      });
    } catch (e) {
      console.warn('Firestore createUser error:', e);
    }
  }

  const users = await getUsers();
  setLocalItem(STORAGE_KEYS.USERS, [...users, newUser]);
  await addAuditLog('CREATE_USER', `Created admin account: ${newUser.email} (${newUser.role})`);
  return newUser;
}
export async function deleteUser(uid: string): Promise<boolean> {
  const users = await getUsers();
  const target = users.find(u => u.uid === uid);
  if (!target) return false;

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'users', uid));
    } catch (e: any) {
      console.error('Firestore deleteUser error:', e);
      throw new Error(`Failed to delete user in Cloud Firestore: ${e.message || e}`);
    }
  }

  const updated = users.filter(u => u.uid !== uid);
  setLocalItem(STORAGE_KEYS.USERS, updated);
  await addAuditLog('DELETE_USER', `Deleted admin account: ${target.email}`);
  return true;
}

export async function provisionAdminAccount(data: {
  displayName: string;
  email: string;
  role: UserRole;
  password?: string;
  assignedBrandId?: BrandId | 'all';
  companyScope?: CompanyScopeId;
  active?: boolean;
  sendResetEmail?: boolean;
  phone?: string;
  deliveryAddress?: { address: string; city: string; state: string; postcode: string; country?: string };
}): Promise<{ user: AdminUser; resetEmailSent: boolean }> {
  const cleanEmail = data.email.trim().toLowerCase();
  const displayName = data.displayName.trim();
  const role = data.role;
  const assignedBrandId = data.assignedBrandId || (role === 'am_admin' ? 'am-distributors' : role === 'super_admin' ? 'all' : 'nexalus-innovations');
  const active = data.active !== false;
  const now = new Date().toISOString();

  const compScope: CompanyScopeId = data.companyScope || (
    role === 'am_admin' || assignedBrandId === 'am-distributors'
      ? 'am-distributors'
      : role === 'innovations_admin' || assignedBrandId === 'nexalus-innovations'
      ? 'nexalus-innovations'
      : 'nexalus-llp'
  );
  const compPrefix = compScope === 'am-distributors' ? 'AM-DEPOT-' : compScope === 'nexalus-innovations' ? 'TECH-' : 'SUB-';
  const subscriberId = compPrefix + Math.floor(100000 + Math.random() * 900000);

  const deliveryAddrObj: CustomerDeliveryAddress = {
    address: data.deliveryAddress?.address || '',
    city: data.deliveryAddress?.city || (compScope === 'am-distributors' ? 'Chiplun' : 'Sangli'),
    state: data.deliveryAddress?.state || 'Maharashtra',
    postcode: data.deliveryAddress?.postcode || (compScope === 'am-distributors' ? '415605' : '416415'),
    country: data.deliveryAddress?.country || 'India'
  };

  let authUid = '';
  let resetEmailSent = false;

  if (isFirebaseConfigured && auth && db) {
    const secondaryAppName = `ProvisionApp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const secondaryApp = initSecondaryApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getSecondaryAuth(secondaryApp);

    try {
      // 1. Use the password provided by the super-admin (or generate secure temporary password)
      const initialPassword = data.password && data.password.trim().length >= 6
        ? data.password.trim()
        : 'Nx!' + Math.random().toString(36).slice(2) + Math.random().toString(36).toUpperCase().slice(2) + '@' + Date.now();

      try {
        const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, initialPassword);
        authUid = cred.user.uid;
      } catch (authErr: any) {
        if (authErr.code === 'auth/email-already-in-use') {
          console.info(`Email ${cleanEmail} already registered in Firebase Auth. Linking profile to existing Auth record.`);
          const q = query(collection(db, 'users'), where('email', '==', cleanEmail));
          const snap = await withTimeout(getDocs(q), 1200);
          if (!snap.empty) {
            authUid = snap.docs[0].id;
          } else {
            authUid = 'auth-' + cleanEmail.replace(/[^a-z0-9]/g, '-');
          }
        } else {
          throw authErr;
        }
      }

      // 2. Save administrative document in Firestore under exact Auth UID
      const adminDoc: AdminUser = {
        uid: authUid,
        displayName,
        email: cleanEmail,
        role,
        assignedBrandId,
        primaryCompany: compScope,
        associatedCompanies: [compScope],
        subscriberId,
        companyProfiles: {
          [compScope]: {
            companyScope: compScope,
            companyName: getCompanyFriendlyName(compScope),
            joinedAt: now,
            subscriberId,
            deliveryAddress: deliveryAddrObj
          }
        },
        active,
        createdAt: now,
        ...(data.phone ? { phone: data.phone } : {}),
        deliveryAddress: deliveryAddrObj
      };

      await setDoc(doc(db, 'users', authUid), {
        ...adminDoc,
        updatedAt: now
      }, { merge: true });

      // 3. Dispatch official Firebase password reset/setup link if requested or if no password provided
      if (data.sendResetEmail === true || !data.password) {
        try {
          await sendPasswordResetEmail(auth, cleanEmail);
          resetEmailSent = true;
        } catch (mailErr) {
          console.warn('Password reset email notification warning:', mailErr);
        }
      }

      await addAuditLog(
        'CREATE_USER',
        `Provisioned ${role} account via Firebase Auth: ${cleanEmail} for ${getCompanyFriendlyName(compScope)}`,
        undefined
      );

      const currentUsers = await getUsers();
      const existingIdx = currentUsers.findIndex(u => u.uid === authUid || u.email.toLowerCase() === cleanEmail);
      const updatedUsers = existingIdx >= 0
        ? currentUsers.map(u => (u.uid === authUid ? adminDoc : u))
        : [...currentUsers, adminDoc];
      setLocalItem(STORAGE_KEYS.USERS, updatedUsers);

      return { user: adminDoc, resetEmailSent };
    } finally {
      try {
        await deleteSecondaryApp(secondaryApp);
      } catch {}
    }
  }

  // Fallback for offline or unconfigured environment
  const fallbackUid = 'usr-' + Date.now();
  const fallbackUser: AdminUser = {
    uid: fallbackUid,
    displayName,
    email: cleanEmail,
    role,
    assignedBrandId,
    primaryCompany: compScope,
    associatedCompanies: [compScope],
    subscriberId,
    companyProfiles: {
      [compScope]: {
        companyScope: compScope,
        companyName: getCompanyFriendlyName(compScope),
        joinedAt: now,
        subscriberId,
        deliveryAddress: deliveryAddrObj
      }
    },
    active,
    createdAt: now,
    ...(data.phone ? { phone: data.phone } : {}),
    deliveryAddress: deliveryAddrObj
  };
  const users = await getUsers();
  setLocalItem(STORAGE_KEYS.USERS, [...users, fallbackUser]);
  await addAuditLog('CREATE_USER', `Created offline ${fallbackUser.role} record: ${fallbackUser.email} for ${getCompanyFriendlyName(compScope)}`);
  return { user: fallbackUser, resetEmailSent: false };
}

// ----------------------------------------------------
// REAL-TIME BROADBAND PLANS REACTIVITY
// ----------------------------------------------------
export function subscribeToBroadbandPlans(
  callback: (plans: BroadbandPlan[], usingReferencePlans?: boolean) => void,
  options?: { providerId?: string; publishedOnly?: boolean; city?: string; includeReferencePlansOnError?: boolean }
): () => void {
  let unsubFirestore: (() => void) | null = null;
  let useReferencePlans = false;

  const emitCached = (useAdminCache = false) => {
    try {
      let plans = options?.publishedOnly && !useAdminCache
        ? getCachedPublishedBroadbandPlans(options.providerId)
        : getCachedBroadbandPlans(options?.providerId);
      if (options?.publishedOnly && useAdminCache) {
        plans = plans.filter(plan => plan.published === true);
        setLocalItem(PUBLISHED_BROADBAND_CACHE, plans, false);
      }
      const cachedProviders = new Set(plans.map(plan => plan.providerId));
      const referencePlans = useReferencePlans && options?.publishedOnly && options.includeReferencePlansOnError
        ? initialBroadbandPlans.filter(plan =>
            plan.published === true &&
            !cachedProviders.has(plan.providerId) &&
            (!options.providerId || plan.providerId === options.providerId)
          )
        : [];
      plans = [...plans, ...referencePlans.map(alignPlanSpeedWithDetails)];
      if (options?.city) {
        const cityQuery = options.city.toLowerCase();
        plans = plans.filter(p =>
          !p.city ||
          p.city.toLowerCase() === 'all' ||
          p.city.toLowerCase().includes(cityQuery) ||
          (p.cities && p.cities.some((c: string) => c.toLowerCase().includes(cityQuery)))
        );
      }
      callback(plans, referencePlans.length > 0);
    } catch (e) {
      console.warn('Error reading cached broadband plans in subscriber:', e);
    }
  };

  // 1. Immediately emit cached plans synchronously for zero-lag UI
  emitCached();

  if (isFirebaseConfigured && db) {
    try {
      const constraints: any[] = [];
      if (options?.providerId) {
        constraints.push(where('providerId', '==', options.providerId));
      }
      if (options?.publishedOnly) {
        constraints.push(where('published', '==', true));
      }
      const q = constraints.length > 0
        ? query(collection(db, 'broadbandPlans'), ...constraints)
        : collection(db, 'broadbandPlans');

      unsubFirestore = onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
        if (snapshot.metadata.fromCache && snapshot.empty) return;
        let results = snapshot.docs.map(d => alignPlanSpeedWithDetails(d.data() as BroadbandPlan));
        if (options?.city) {
          const cityQuery = options.city.toLowerCase();
          results = results.filter(p =>
            !p.city ||
            p.city.toLowerCase() === 'all' ||
            p.city.toLowerCase().includes(cityQuery) ||
            (p.cities && p.cities.some((c: string) => c.toLowerCase().includes(cityQuery)))
          );
        }
        results.sort((a, b) => {
          if (a.displayOrder !== b.displayOrder) {
            return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
          }
          return (a.speedNumeric ?? 0) - (b.speedNumeric ?? 0);
        });
        if (!snapshot.metadata.fromCache && !options?.city && !options?.providerId) {
          const cacheKey = options?.publishedOnly ? PUBLISHED_BROADBAND_CACHE : STORAGE_KEYS.BROADBAND_PLANS;
          setLocalItem(cacheKey, results, false);
        }
        callback(results);
      }, (err) => {
        console.warn('Firestore onSnapshot error, falling back to local updates:', err);
        useReferencePlans = true;
        emitCached();
      });
    } catch (e) {
      console.warn('Could not attach Firestore onSnapshot for broadbandPlans:', e);
      useReferencePlans = true;
      emitCached();
    }
  } else {
    useReferencePlans = true;
    emitCached();
  }

  const handleUpdate = (e: any) => {
    if (e.detail?.key === STORAGE_KEYS.BROADBAND_PLANS) {
      emitCached(!options?.providerId && !options?.city);
    }
  };

  window.addEventListener('nexalus_data_update', handleUpdate);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
  };
}

export function subscribeToInternetPlans(
  callback: (plans: InternetPlan[]) => void,
  publishedOnly = false
): () => void {
  let unsubFirestore: (() => void) | null = null;

  const getLocalPlans = (): InternetPlan[] => {
    let plans = getCachedInternetPlans();
    const needsSync = !plans.some(p => p.id === 'plan-60') || plans.some(p => !p.originalPrice);
    if (needsSync) {
      plans = initialInternetPlans;
      setLocalItem(STORAGE_KEYS.PLANS, initialInternetPlans);
    }
    const filtered = publishedOnly ? plans.filter(p => p.published) : [...plans];
    return filtered.sort((a, b) => (a.speedNumeric ?? 0) - (b.speedNumeric ?? 0));
  };

  // Emit cached/fallback plans immediately so UI paints without waiting for Firestore
  callback(getLocalPlans());

  if (isFirebaseConfigured && db) {
    try {
      const q = publishedOnly
        ? query(collection(db, 'plans'), where('published', '==', true))
        : collection(db, 'plans');

      unsubFirestore = onSnapshot(q, (snapshot) => {
        if (snapshot.empty) {
          callback(getLocalPlans());
          return;
        }
        const results = snapshot.docs.map(d => d.data() as InternetPlan);
        results.sort((a, b) => (a.speedNumeric ?? 0) - (b.speedNumeric ?? 0));
        if (!publishedOnly && results.length > 0) {
          setLocalItem(STORAGE_KEYS.PLANS, results);
        }
        callback(results);
      }, (err) => {
        console.warn('Firestore onSnapshot error for plans, falling back to local updates:', err);
        callback(getLocalPlans());
      });
    } catch (e) {
      console.warn('Could not attach Firestore onSnapshot for plans:', e);
      callback(getLocalPlans());
    }
  }

  const handleUpdate = (e: any) => {
    if (e.detail?.key === STORAGE_KEYS.PLANS) {
      callback(getLocalPlans());
    }
  };

  window.addEventListener('nexalus_data_update', handleUpdate);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
  };
}




// ----------------------------------------------------
// SEO SETTINGS
// ----------------------------------------------------
export async function getSeoSettings(): Promise<SeoSettings> {
  return getLocalItem<SeoSettings>(STORAGE_KEYS.SEO, initialSeoSettings);
}

export async function updateSeoSettings(updates: Partial<SeoSettings>): Promise<SeoSettings> {
  const current = getLocalItem<SeoSettings>(STORAGE_KEYS.SEO, initialSeoSettings);
  const updated = { ...current, ...updates };
  setLocalItem(STORAGE_KEYS.SEO, updated);
  await addAuditLog('UPDATE_SEO', 'Updated website SEO configuration & metadata');
  return updated;
}

// ----------------------------------------------------
// IMAGE UPLOAD (Instant Client Data URI for Spark / Firebase Storage for Blaze)
// ----------------------------------------------------
export async function uploadImageFile(file: File, folder = 'products'): Promise<string> {
  // Only attempt Firebase Cloud Storage if explicitly enabled with Blaze plan.
  // On Spark (free tier) or local development, Firebase Storage throws CORS errors and hangs on preflight.
  const isStorageEnabled = import.meta.env.VITE_ENABLE_FIREBASE_STORAGE === 'true';

  if (isStorageEnabled && isFirebaseConfigured && storage) {
    try {
      const storageRef = ref(storage, `${folder}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(uploadResult.ref);
      return downloadUrl;
    } catch (e) {
      console.warn('Firebase Storage upload failed or blocked by CORS, falling back to instant client data URI:', e);
    }
  }

  // Instant client-side conversion (0 network requests, no CORS, no Blaze requirement)
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // If image is over 300KB, downscale client-side to keep Firestore & localStorage fast and lightweight
      if (file.size > 300 * 1024 && file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1200;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
            return;
          }
          resolve(result);
        };
        img.onerror = () => resolve(result);
        img.src = result;
      } else {
        resolve(result);
      }
    };
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

// ----------------------------------------------------
// CUSTOMER IDENTITY & ACCOUNT SERVICES
// ----------------------------------------------------
// ----------------------------------------------------
// CUSTOMER AUTH & MULTI-COMPANY LINKING
// ----------------------------------------------------
export function getCompanyFriendlyName(scope?: string): string {
  if (scope === 'am-distributors') return 'A.M. Distributors Chiplun';
  if (scope === 'nexalus-innovations') return 'Nexalus Innovations';
  return 'Nexalus Innovations LLP';
}

export function isCustomerLinkedToCompany(user?: AdminUser | null, scope?: CompanyScopeId): boolean {
  if (!user) return false;
  const target: CompanyScopeId = scope || 'nexalus-llp';

  // 1. Array of associated companies (standard modern format)
  if (Array.isArray(user.associatedCompanies) && user.associatedCompanies.length > 0) {
    return user.associatedCompanies.includes(target);
  }

  // 2. Explicit primaryCompany tag
  if (user.primaryCompany) {
    return user.primaryCompany === target;
  }

  // 3. Company profiles map
  if (user.companyProfiles && user.companyProfiles[target]) {
    return true;
  }

  // 4. Assigned brand (for staff or admin users)
  if (user.assignedBrandId) {
    if (target === 'am-distributors' && user.assignedBrandId === 'am-distributors') return true;
    if (target === 'nexalus-innovations' && user.assignedBrandId === 'nexalus-innovations') return true;
    if (target === 'nexalus-llp' && (user.assignedBrandId === 'all' || user.assignedBrandId === 'nexalus' || user.assignedBrandId === 'one-broadband')) return true;
  }

  // 5. Intelligent legacy resolution for mock / seed records without modern tags
  const subId = (user.subscriberId || '').toUpperCase();
  const city = (user.deliveryAddress?.city || '').toLowerCase();
  const plan = ((user.planName || '') + ' ' + (user.associatedLco || '')).toLowerCase();

  if (target === 'am-distributors') {
    return (
      subId.startsWith('AM-') ||
      city === 'chiplun' ||
      plan.includes('mineral water') ||
      plan.includes('ice cream') ||
      plan.includes('depot') ||
      plan.includes('dairy')
    );
  }

  if (target === 'nexalus-innovations') {
    return (
      subId.startsWith('TECH-') ||
      subId.startsWith('CCTV-') ||
      plan.includes('cctv') ||
      plan.includes('surveillance') ||
      plan.includes('camera') ||
      plan.includes('security')
    );
  }

  if (target === 'nexalus-llp') {
    return (
      subId.startsWith('SUB-') ||
      subId.startsWith('CUST-') ||
      plan.includes('broadband') ||
      plan.includes('fiber') ||
      plan.includes('one broadband') ||
      plan.includes('airtel') ||
      plan.includes('bsnl') ||
      (!subId.startsWith('AM-') && !subId.startsWith('TECH-') && city !== 'chiplun')
    );
  }

  return false;
}

export async function linkCustomerToCompany(
  uid: string,
  targetCompany: CompanyScopeId,
  customAddress?: CustomerDeliveryAddress,
  baseUser?: AdminUser
): Promise<AdminUser> {
  const cachedUsers = getCachedUsers();
  let user = baseUser || cachedUsers.find(u => u.uid === uid || ((u as any).id === uid));
  if ((!user || !user.email) && isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'users', uid)), 1200);
      if (snap.exists()) {
        user = { ...(user || {}), ...snap.data(), uid } as AdminUser;
      }
    } catch (err) {
      console.warn('Could not read user doc during linkCustomerToCompany:', err);
    }
  }
  const now = new Date().toISOString();
  const compName = getCompanyFriendlyName(targetCompany);
  const compPrefix = targetCompany === 'am-distributors' ? 'AM-DEPOT-' : targetCompany === 'nexalus-innovations' ? 'TECH-' : 'CUST-';
  const scopedSubscriberId = compPrefix + Math.floor(100000 + Math.random() * 900000);

  const existingCompanies: CompanyScopeId[] = Array.isArray(user?.associatedCompanies)
    ? [...user.associatedCompanies]
    : [user?.primaryCompany || 'nexalus-llp'];

  if (!existingCompanies.includes(targetCompany)) {
    existingCompanies.push(targetCompany);
  }

  // When linking, a new company profile starts fresh with only customAddress if provided
  const deliveryAddr: CustomerDeliveryAddress = customAddress && customAddress.address ? customAddress : {
    address: '',
    city: targetCompany === 'am-distributors' ? 'Chiplun' : 'Sangli',
    state: 'Maharashtra',
    postcode: targetCompany === 'am-distributors' ? '415605' : '416416',
    country: 'India'
  };

  const existingProfiles = user?.companyProfiles || {};
  const updatedProfiles: Record<string, CustomerCompanyProfile> = {
    ...existingProfiles,
    [targetCompany]: {
      companyScope: targetCompany,
      companyName: compName,
      joinedAt: now,
      deliveryAddress: deliveryAddr,
      subscriberId: scopedSubscriberId
    }
  };

  const updatedUser: AdminUser = {
    ...(user || {
      uid,
      displayName: 'Customer',
      email: '',
      role: 'customer',
      active: true,
      createdAt: now
    }),
    associatedCompanies: existingCompanies,
    companyProfiles: updatedProfiles,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'users', uid), {
        associatedCompanies: existingCompanies,
        companyProfiles: updatedProfiles,
        updatedAt: now
      });
      await addAuditLog('CUSTOMER_LINK_COMPANY', `Linked customer ${user?.displayName || uid} to ${compName}`, undefined, user?.email);
    } catch (e) {
      console.warn('Firestore linkCustomerToCompany error:', e);
    }
  }

  // Update local storage cache
  let matched = false;
  const updatedUsers = cachedUsers.map(u => {
    if (u.uid === uid || (u as any).id === uid || (user?.email && u.email?.toLowerCase() === user.email?.toLowerCase())) {
      matched = true;
      return updatedUser;
    }
    return u;
  });
  if (!matched) {
    updatedUsers.push(updatedUser);
  }
  setLocalItem(STORAGE_KEYS.USERS, updatedUsers);
  try {
    localStorage.setItem('nexalus_active_user_session_v3', JSON.stringify(updatedUser));
  } catch {}
  try {
    window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: 'v10_nexalus_store_users' } }));
  } catch {}

  return updatedUser;
}

export async function deductProductStock(productId: string, quantityToDeduct: number = 1): Promise<void> {
  const products = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
  const prod = products.find(p => p.id === productId || p.slug === productId);
  if (!prod) return;

  const current = prod.stockQuantity !== undefined ? prod.stockQuantity : 25;
  const newQty = Math.max(0, current - quantityToDeduct);
  const newAvailability = newQty === 0 ? 'out_of_stock' : prod.availability;

  await updateProduct(prod.id, {
    stockQuantity: newQty,
    availability: newAvailability
  });
}

export async function restoreProductStock(productId: string, quantityToRestore: number = 1): Promise<void> {
  const products = getLocalItem<Product[]>(STORAGE_KEYS.PRODUCTS, initialProducts);
  const prod = products.find(p => p.id === productId || p.slug === productId);
  if (!prod) return;

  const current = prod.stockQuantity !== undefined ? prod.stockQuantity : 0;
  const newQty = current + quantityToRestore;
  const newAvailability = newQty > 0 && prod.availability === 'out_of_stock' ? 'in_stock' : prod.availability;

  await updateProduct(prod.id, {
    stockQuantity: newQty,
    availability: newAvailability
  });
}

export async function registerCustomer(data: CustomerRegistrationData): Promise<{ user: AdminUser }> {
  const cleanEmail = data.email.trim().toLowerCase();
  const displayName = data.displayName.trim() || `${data.firstName || ''} ${data.lastName || ''}`.trim();
  const firstName = data.firstName?.trim() || displayName.split(' ')[0] || '';
  const lastName = data.lastName?.trim() || displayName.split(' ').slice(1).join(' ') || '';
  const dateOfBirth = data.dateOfBirth?.trim() || '';
  const phone = data.phone.trim();
  const now = new Date().toISOString();
  const subscriberId = 'SUB-' + Math.floor(100000 + Math.random() * 900000);
  const compScope: CompanyScopeId = data.companyScope || 'nexalus-llp';
  const compName = getCompanyFriendlyName(compScope);

  let uid = '';

  if (isFirebaseConfigured && auth && db) {
    // 1. Create authenticated credentials in Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, data.password);
    uid = userCredential.user.uid;

    try {
      await updateProfile(userCredential.user, { displayName });
    } catch (profileErr) {
      console.warn('Could not update Firebase Auth user profile displayName:', profileErr);
    }

    // 2. Persist comprehensive customer profile to Firestore
    const customerUser: AdminUser = {
      uid,
      displayName,
      firstName,
      lastName,
      dateOfBirth,
      subscriberId,
      email: cleanEmail,
      role: 'customer',
      phone,
      ...(data.accountType ? { accountType: data.accountType } : {}),
      ...(data.retailerStatus ? { retailerStatus: data.retailerStatus } : {}),
      ...(data.businessName ? { businessName: data.businessName.trim() } : {}),
      ...(data.gstin ? { gstin: data.gstin.trim() } : {}),
      ...(data.city ? { city: data.city.trim() } : {}),
      primaryCompany: compScope,
      associatedCompanies: [compScope],
      companyProfiles: {
        [compScope]: {
          companyScope: compScope,
          companyName: compName,
          joinedAt: now,
          deliveryAddress: {
            address: data.deliveryAddress.address.trim(),
            city: data.deliveryAddress.city.trim(),
            state: data.deliveryAddress.state.trim() || 'Maharashtra',
            postcode: data.deliveryAddress.postcode.trim(),
            country: data.deliveryAddress.country.trim() || 'India',
            additionalDeliveryInfo: data.deliveryAddress.additionalDeliveryInfo?.trim() || ''
          },
          subscriberId
        }
      },
      deliveryAddress: {
        address: data.deliveryAddress.address.trim(),
        city: data.deliveryAddress.city.trim(),
        state: data.deliveryAddress.state.trim() || 'Maharashtra',
        postcode: data.deliveryAddress.postcode.trim(),
        country: data.deliveryAddress.country.trim() || 'India',
        additionalDeliveryInfo: data.deliveryAddress.additionalDeliveryInfo?.trim() || ''
      },
      planName: compScope === 'am-distributors' ? 'Packaged Mineral Water Depot Delivery' : 'One Broadband Fiber Ultra 100Mbps',
      planFee: 470.82,
      subscriptionStatus: 'Active',
      associatedLco: 'Nexalus Innovations LLP_Sangli',
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      lastRenewal: now.split('T')[0],
      termPlanValidity: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      active: true,
      createdAt: now,
      lastLogin: now,
      updatedAt: now
    };

    await setDoc(doc(db, 'users', uid), customerUser, { merge: true });

    try {
      await addAuditLog('CUSTOMER_REGISTER', `New customer registered: ${displayName} (${cleanEmail}) at ${compName}`, undefined, cleanEmail);
    } catch (logErr) {
      console.warn('Could not record customer registration audit log:', logErr);
    }

    // Sync to local state
    const currentUsers = await getUsers();
    const existingIdx = currentUsers.findIndex(u => u.uid === uid || u.email.toLowerCase() === cleanEmail);
    const updatedUsers = existingIdx >= 0
      ? currentUsers.map(u => (u.uid === uid ? customerUser : u))
      : [...currentUsers, customerUser];
    setLocalItem(STORAGE_KEYS.USERS, updatedUsers);
    try {
      window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: 'v10_nexalus_store_users' } }));
    } catch {}

    return { user: customerUser };
  }

  // Fallback for offline or local development
  uid = 'cust-' + Date.now();
  const fallbackCustomer: AdminUser = {
    uid,
    displayName,
    firstName,
    lastName,
    dateOfBirth,
    subscriberId,
    email: cleanEmail,
    role: 'customer',
    phone,
    primaryCompany: compScope,
    associatedCompanies: [compScope],
    companyProfiles: {
      [compScope]: {
        companyScope: compScope,
        companyName: compName,
        joinedAt: now,
        deliveryAddress: {
          address: data.deliveryAddress.address.trim(),
          city: data.deliveryAddress.city.trim(),
          state: data.deliveryAddress.state.trim() || 'Maharashtra',
          postcode: data.deliveryAddress.postcode.trim(),
          country: data.deliveryAddress.country.trim() || 'India',
          additionalDeliveryInfo: data.deliveryAddress.additionalDeliveryInfo?.trim() || ''
        },
        subscriberId
      }
    },
    deliveryAddress: {
      address: data.deliveryAddress.address.trim(),
      city: data.deliveryAddress.city.trim(),
      state: data.deliveryAddress.state.trim() || 'Maharashtra',
      postcode: data.deliveryAddress.postcode.trim(),
      country: data.deliveryAddress.country.trim() || 'India',
      additionalDeliveryInfo: data.deliveryAddress.additionalDeliveryInfo?.trim() || ''
    },
    planName: compScope === 'am-distributors' ? 'Packaged Mineral Water Depot Delivery' : 'One Broadband Fiber Ultra 100Mbps',
    planFee: 470.82,
    subscriptionStatus: 'Active',
    associatedLco: 'Nexalus Innovations LLP_Sangli',
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    lastRenewal: now.split('T')[0],
    termPlanValidity: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    active: true,
    createdAt: now,
    lastLogin: now,
    updatedAt: now
  };
  const users = await getUsers();
  setLocalItem(STORAGE_KEYS.USERS, [...users, fallbackCustomer]);
  return { user: fallbackCustomer };
}

export async function updateCustomerProfile(
  uid: string,
  updates: {
    displayName?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: string;
    phone?: string;
    deliveryAddress?: CustomerDeliveryAddress;
    companyScope?: CompanyScopeId;
    businessName?: string;
    gstin?: string;
    city?: string;
  }
): Promise<AdminUser | null> {
  const now = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    try {
      const userDocRef = doc(db, 'users', uid);
      const snap = await getDoc(userDocRef);
      if (snap.exists()) {
        const currentData = snap.data() as AdminUser;
        const compScope = updates.companyScope;
        let updatedCompanyProfiles = currentData.companyProfiles;
        if (compScope) {
          const existingProfiles = currentData.companyProfiles || {};
          const compPrefix = compScope === 'am-distributors' ? 'AM-' : compScope === 'nexalus-innovations' ? 'TECH-' : 'SUB-';
          const existingSub = existingProfiles[compScope]?.subscriberId;
          const isInvalidSub = compScope !== 'nexalus-llp' && (!existingSub || existingSub.startsWith('SUB-'));
          const cleanSubId = (!isInvalidSub && existingSub)
            ? existingSub
            : (compScope === 'nexalus-llp'
                ? (currentData.subscriberId || ('SUB-' + Math.floor(100000 + Math.random() * 900000)))
                : (compPrefix + Math.floor(100000 + Math.random() * 900000)));

          const currentProfile = existingProfiles[compScope] || {
            companyScope: compScope,
            companyName: getCompanyFriendlyName(compScope),
            joinedAt: now,
            subscriberId: cleanSubId
          };
          updatedCompanyProfiles = {
            ...existingProfiles,
            [compScope]: {
              ...currentProfile,
              subscriberId: cleanSubId,
              businessName: updates.businessName !== undefined ? updates.businessName.trim() : (currentProfile as any).businessName,
              deliveryAddress: updates.deliveryAddress ? {
                address: updates.deliveryAddress.address.trim(),
                city: updates.deliveryAddress.city.trim(),
                state: updates.deliveryAddress.state.trim(),
                postcode: updates.deliveryAddress.postcode.trim(),
                country: updates.deliveryAddress.country.trim() || 'India',
                additionalDeliveryInfo: updates.deliveryAddress.additionalDeliveryInfo?.trim() || ''
              } : currentProfile.deliveryAddress
            }
          };
        }

        const merged: AdminUser = {
          ...currentData,
          displayName: updates.displayName?.trim() || currentData.displayName,
          firstName: updates.firstName !== undefined ? updates.firstName.trim() : currentData.firstName,
          lastName: updates.lastName !== undefined ? updates.lastName.trim() : currentData.lastName,
          dateOfBirth: updates.dateOfBirth !== undefined ? updates.dateOfBirth.trim() : currentData.dateOfBirth,
          phone: updates.phone !== undefined ? updates.phone.trim() : currentData.phone,
          deliveryAddress: updates.deliveryAddress ? {
            address: updates.deliveryAddress.address.trim(),
            city: updates.deliveryAddress.city.trim(),
            state: updates.deliveryAddress.state.trim(),
            postcode: updates.deliveryAddress.postcode.trim(),
            country: updates.deliveryAddress.country.trim() || 'India',
            additionalDeliveryInfo: updates.deliveryAddress.additionalDeliveryInfo?.trim() || ''
          } : currentData.deliveryAddress,
          companyProfiles: updatedCompanyProfiles || currentData.companyProfiles,
          updatedAt: now
        };

        await updateDoc(userDocRef, {
          ...(updates.displayName ? { displayName: updates.displayName.trim() } : {}),
          ...(updates.firstName !== undefined ? { firstName: updates.firstName.trim() } : {}),
          ...(updates.lastName !== undefined ? { lastName: updates.lastName.trim() } : {}),
          ...(updates.dateOfBirth !== undefined ? { dateOfBirth: updates.dateOfBirth.trim() } : {}),
          ...(updates.phone !== undefined ? { phone: updates.phone.trim() } : {}),
          ...(updates.deliveryAddress ? { deliveryAddress: merged.deliveryAddress } : {}),
          ...(updatedCompanyProfiles ? { companyProfiles: updatedCompanyProfiles } : {}),
          updatedAt: now
        });

        const users = await getUsers();
        setLocalItem(STORAGE_KEYS.USERS, users.map(u => (u.uid === uid ? merged : u)));
        return merged;
      }
    } catch (err) {
      console.warn('Failed to update customer profile in Firestore:', err);
    }
  }

  // Offline / fallback
  const users = await getUsers();
  const index = users.findIndex(u => u.uid === uid);
  if (index !== -1) {
    const updatedUser: AdminUser = {
      ...users[index],
      displayName: updates.displayName?.trim() || users[index].displayName,
      phone: updates.phone !== undefined ? updates.phone.trim() : users[index].phone,
      deliveryAddress: updates.deliveryAddress ? { ...updates.deliveryAddress } : users[index].deliveryAddress,
      updatedAt: now
    };
    users[index] = updatedUser;
    setLocalItem(STORAGE_KEYS.USERS, users);
    return updatedUser;
  }
  return null;
}

export async function getCustomerEnquiries(email: string): Promise<Enquiry[]> {
  const cleanEmail = email.trim().toLowerCase();
  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'enquiries'), where('email', '==', cleanEmail));
      const snap = await withTimeout(getDocs(q), 1200);
      const items = snap.docs.map(d => ({ ...d.data(), id: d.id } as Enquiry));
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return items;
    } catch (e) {
      console.warn('Error fetching customer enquiries from Firestore:', e);
    }
  }
  const all = getLocalItem<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, initialEnquiries);
  return all
    .filter(e => e.email.toLowerCase() === cleanEmail)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ----------------------------------------------------
// TEAM MEMBERS (Firestore / Resilient Local Storage)
// ----------------------------------------------------
export async function getTeamMembers(division?: string): Promise<TeamMember[]> {
  let members = getLocalItem<TeamMember[]>(STORAGE_KEYS.TEAM, initialTeamMembers);

  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'team_members'), orderBy('createdAt', 'desc'));
      const snapshot = await withTimeout(getDocs(q), 1200);
      if (!snapshot.empty) {
        members = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as TeamMember));
        setLocalItem(STORAGE_KEYS.TEAM, members);
      }
    } catch (e) {
      console.warn('Firestore getTeamMembers error, using local fallback:', e);
    }
  }

  if (division && division !== 'all') {
    return members.filter(m => !m.division || m.division === 'all' || m.division === division);
  }
  return members;
}

export async function createTeamMember(
  memberData: Omit<TeamMember, 'id' | 'createdAt' | 'updatedAt'>,
  companyScope?: CompanyScopeId
): Promise<TeamMember> {
  const compId: CompanyScopeId = companyScope || memberData.companyId || (
    memberData.division === 'am-distributors'
      ? 'am-distributors'
      : (memberData.division === 'nexalus-innovations' ? 'nexalus-innovations' : 'nexalus-llp')
  );

  const prefix = compId === 'am-distributors'
    ? 'team-am-'
    : compId === 'nexalus-llp'
    ? 'team-llp-'
    : 'team-nex-';

  const current = getLocalItem<TeamMember[]>(STORAGE_KEYS.TEAM, initialTeamMembers);
  let maxSeq = 0;
  for (const m of current) {
    if (m.id && m.id.startsWith(prefix)) {
      const num = parseInt(m.id.slice(prefix.length), 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  // Also query Firestore to avoid sequence collisions
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'team_members')), 1200);
      if (!snap.empty) {
        snap.forEach(d => {
          if (d.id.startsWith(prefix)) {
            const num = parseInt(d.id.slice(prefix.length), 10);
            if (!isNaN(num) && num > maxSeq) {
              maxSeq = num;
            }
          }
        });
      }
    } catch {}
  }

  const newId = `${prefix}${maxSeq + 1}`;
  const now = new Date().toISOString();
  const companyName = compId === 'am-distributors'
    ? 'A.M. Distributors Chiplun'
    : compId === 'nexalus-innovations'
    ? 'Nexalus Innovations'
    : 'Nexalus Innovations LLP';

  const newMember: TeamMember = {
    ...memberData,
    id: newId,
    companyId: compId,
    companyName,
    createdAt: now,
    updatedAt: now,
  };

  const updated = [newMember, ...current];
  setLocalItem(STORAGE_KEYS.TEAM, updated);

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'team_members', newId), newMember), 2500);
    } catch (e) {
      console.warn('Firestore createTeamMember error:', e);
    }
  }

  await addAuditLog('CREATE_TEAM_MEMBER', `Added new team member: ${newMember.name} (${newMember.role})`);
  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: 'team' } }));
  return newMember;
}

export async function updateTeamMember(id: string, updates: Partial<TeamMember>): Promise<TeamMember> {
  const current = getLocalItem<TeamMember[]>(STORAGE_KEYS.TEAM, initialTeamMembers);
  const idx = current.findIndex(m => m.id === id);
  if (idx === -1) throw new Error('Team member not found');

  const updatedMember: TeamMember = {
    ...current[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  current[idx] = updatedMember;
  setLocalItem(STORAGE_KEYS.TEAM, current);

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(updateDoc(doc(db, 'team_members', id), updates), 2500);
    } catch (e) {
      console.warn('Firestore updateTeamMember error:', e);
    }
  }

  await addAuditLog('UPDATE_TEAM_MEMBER', `Updated team member: ${updatedMember.name}`);
  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: 'team' } }));
  return updatedMember;
}

export async function deleteTeamMember(id: string): Promise<boolean> {
  const current = getLocalItem<TeamMember[]>(STORAGE_KEYS.TEAM, initialTeamMembers);
  const member = current.find(m => m.id === id);
  const updated = current.filter(m => m.id !== id);
  setLocalItem(STORAGE_KEYS.TEAM, updated);

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(deleteDoc(doc(db, 'team_members', id)), 2500);
    } catch (e) {
      console.warn('Firestore deleteTeamMember error:', e);
    }
  }

  await addAuditLog('DELETE_TEAM_MEMBER', `Deleted team member: ${member?.name || id}`);
  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: 'team' } }));
  return true;
}

export function subscribeToTeamMembers(
  callback: (members: TeamMember[]) => void,
  division?: string
): () => void {
  let unsubFirestore: (() => void) | null = null;

  const emitMembers = () => {
    try {
      const cached = getCachedTeamMembers(division);
      callback(cached);
    } catch (err) {
      console.warn('Error reading cached team members:', err);
    }
  };

  // 1. Immediately emit cached members synchronously for zero-lag UI
  emitMembers();

  // 2. Asynchronously fetch fresh members
  const syncFresh = async () => {
    try {
      const data = await getTeamMembers(division);
      callback(data);
    } catch (e) {
      console.warn('Error fetching fresh team members in subscriber:', e);
    }
  };
  syncFresh();

  // 3. Real-time Firestore onSnapshot listener
  if (isFirebaseConfigured && db) {
    try {
      const colRef = collection(db, 'team_members');
      unsubFirestore = onSnapshot(colRef, (snapshot) => {
        if (!snapshot.empty) {
          const fresh = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as TeamMember));
          setLocalItem(STORAGE_KEYS.TEAM, fresh);
          let filtered = fresh;
          if (division && division !== 'all') {
            filtered = fresh.filter(m => !m.division || m.division === 'all' || m.division === division);
          }
          callback(filtered);
        }
      }, (err) => {
        console.warn('Firestore onSnapshot error for team_members:', err);
      });
    } catch (e) {
      console.warn('Could not attach Firestore onSnapshot for team_members:', e);
    }
  }

  // 4. Same-tab live update listener
  const handleUpdate = (e: any) => {
    if (e.detail?.key === 'team' || e.detail?.key === STORAGE_KEYS.TEAM) {
      emitMembers();
      syncFresh();
    }
  };

  // 5. Window focus listener (Fires immediately when user switches to tab)
  const handleFocus = () => {
    emitMembers();
    syncFresh();
  };

  window.addEventListener('nexalus_data_update', handleUpdate);
  window.addEventListener('focus', handleFocus);

  return () => {
    if (unsubFirestore) unsubFirestore();
    window.removeEventListener('nexalus_data_update', handleUpdate);
    window.removeEventListener('focus', handleFocus);
  };
}

// ----------------------------------------------------
// RECEIPT & INVOICE TEMPLATE SETTINGS
// ----------------------------------------------------
export const DEFAULT_RECEIPT_SETTINGS: ReceiptSettings = {
  companyName: 'Nexalus Innovations LLP',
  tagline: '',
  showTagline: false, // Default hidden per design instruction
  address: 'Shop No.5, Sankalp Enclave Chowk, 100 Feet Rd, near Dhamani Road, opposite Kokitkar Garden, Vishrambag',
  city: 'Sangli-Miraj-Kupwad',
  state: 'Maharashtra',
  pincode: '416415',
  phone: '+91 9158886444',
  email: 'innovations@nexalusinnovations.com',
  website: 'https://nexalusinnovations.com',
  signatoryName: 'Authorized Signatory',
  signatoryTitle: 'Authorized Signatory',
  signatorySubtitle: 'Nexalus Innovations LLP Operations Desk',
  signatureImageUrl: '',
  showSignatory: false, // Default hidden per design instruction
  bookingSlipNotice: 'This document confirms broadband reservation and technician scheduling. Payment is due upon physical drop line testing and activation. An official PAID PAYMENT RECEIPT will be issued immediately upon payment confirmation.',
  paidReceiptNotice: 'Nexalus Innovations LLP confirms that payment has been received in full. Physical installation and account activation are proceeding on schedule. This receipt confirms active provisioning.',
  footerNote: 'Thank you for choosing Nexalus Innovations LLP.',
  showInstallationPremises: true,
  showPaymentInfo: true,
  showOfficialNotice: true,
  showGstRow: true,
  gstRate: 18,
  gstNumber: '',
  gstInclusive: true,
  customTerms: [
    'Line activation is subject to standard physical fiber path feasibility.',
    'Broadband speed is delivered on symmetrical FTTH optical ports.',
    'Customer care support available 24/7 at +91 9158886444.'
  ]
};

export const DEFAULT_RECEIPT_SETTINGS_AM: ReceiptSettings = {
  companyName: 'A.M. Distributors Chiplun',
  tagline: 'Packaged Mineral Water, Dairy Products & Cold-Chain Logistics Hub',
  showTagline: true,
  address: 'Chiplun Regional Cold-Chain Depot & Logistics Hub, MIDC Kherdi',
  city: 'Chiplun',
  state: 'Maharashtra',
  pincode: '415605',
  phone: '+91 9158886444',
  email: 'depot@amdistributors.com',
  website: 'https://nexalusinnovations.com/brands/am-distributors',
  signatoryName: 'Authorized Depot Manager',
  signatoryTitle: 'Depot Logistics & Dispatch Desk',
  signatorySubtitle: 'A.M. Distributors Chiplun Cold-Chain Hub',
  signatureImageUrl: '',
  showSignatory: false,
  bookingSlipNotice: 'This document confirms wholesale depot order dispatch scheduling. Payment and quantity reconciliation take place upon delivery. Official B2B DELIVERY CHALLAN & INVOICE issued with dispatch.',
  paidReceiptNotice: 'A.M. Distributors Chiplun confirms receipt of wholesale payment. Delivery challan and tax compliance are documented on record.',
  footerNote: 'FSSAI & GST Compliant Depot • A.M. Distributors Chiplun.',
  showInstallationPremises: true,
  showPaymentInfo: true,
  showOfficialNotice: true,
  showGstRow: true,
  gstRate: 5,
  gstNumber: '27AAACN0000A1Z5',
  gstInclusive: true,
  customTerms: [
    'All commercial dairy products, pasteurized milk, butter, and ice cream are transported strictly under -18°C cold-chain.',
    'Packaged 20L natural mineral water dispenser jars are reusable food-grade assets and subject to returnable container deposit cycle.',
    'Wholesale delivery challans are FSSAI and GST compliant.'
  ]
};

export const DEFAULT_RECEIPT_SETTINGS_NI: ReceiptSettings = {
  companyName: 'Nexalus Innovations',
  tagline: 'AI CCTV Surveillance, Enterprise Networking & Smart Security Solutions',
  showTagline: true,
  address: 'Shop No.5, Sankalp Enclave Chowk, 100 Feet Rd, Vishrambag',
  city: 'Sangli',
  state: 'Maharashtra',
  pincode: '416415',
  phone: '+91 9158886444',
  email: 'cctv@nexalusinnovations.com',
  website: 'https://nexalusinnovations.com/brands/nexalus-innovations',
  signatoryName: 'Technical Operations Head',
  signatoryTitle: 'Enterprise Hardware & Optical Desk',
  signatorySubtitle: 'Nexalus Innovations Technical Support Desk',
  signatureImageUrl: '',
  showSignatory: false,
  bookingSlipNotice: 'This document confirms commercial procurement of AI CCTV cameras, enterprise switches, and networking hardware. On-site engineer testing and physical deployment will proceed on schedule.',
  paidReceiptNotice: 'Nexalus Innovations confirms receipt of hardware procurement payment in full. Warranty and service terms are active from receipt date.',
  footerNote: 'Official Enterprise Technology Partner • Nexalus Innovations.',
  showInstallationPremises: true,
  showPaymentInfo: true,
  showOfficialNotice: true,
  showGstRow: true,
  gstRate: 18,
  gstNumber: '27AABCN8888B1Z2',
  gstInclusive: true,
  customTerms: [
    'Commercial CCTV cameras and networking hardware are covered under manufacturer warranty.',
    'On-site installation, optical testing, and configuration performed by certified engineers.',
    'Payment terms: 100% on delivery and installation verification.'
  ]
};

export function getDefaultReceiptSettings(companyId?: string): ReceiptSettings {
  if (companyId === 'am-distributors' || companyId === 'am') return DEFAULT_RECEIPT_SETTINGS_AM;
  if (companyId === 'nexalus-innovations') return DEFAULT_RECEIPT_SETTINGS_NI;
  return DEFAULT_RECEIPT_SETTINGS;
}

export function getReceiptSettingsKeys(companyId?: string): { storageKey: string; docName: string } {
  if (companyId === 'am-distributors' || companyId === 'am') {
    return { storageKey: STORAGE_KEYS.RECEIPT_SETTINGS + '_am', docName: 'receiptSettings_am' };
  }
  if (companyId === 'nexalus-innovations') {
    return { storageKey: STORAGE_KEYS.RECEIPT_SETTINGS + '_ni', docName: 'receiptSettings_ni' };
  }
  return { storageKey: STORAGE_KEYS.RECEIPT_SETTINGS, docName: 'receiptSettings' };
}

export function getCachedReceiptSettings(companyId?: string): ReceiptSettings {
  const { storageKey } = getReceiptSettingsKeys(companyId);
  const def = getDefaultReceiptSettings(companyId);
  const cached = getLocalItem<ReceiptSettings>(storageKey, def);
  if (cached.showSignatory === undefined) cached.showSignatory = false;
  if (cached.showTagline === undefined) cached.showTagline = def.showTagline;
  if (!cached.signatoryName) cached.signatoryName = def.signatoryName;
  if (!cached.signatoryTitle) cached.signatoryTitle = def.signatoryTitle;
  if (!cached.signatorySubtitle) cached.signatorySubtitle = def.signatorySubtitle;
  if (!cached.companyName) cached.companyName = def.companyName;
  if (!cached.address) cached.address = def.address;
  return cached;
}

export async function getReceiptSettings(companyId?: string): Promise<ReceiptSettings> {
  const { storageKey, docName } = getReceiptSettingsKeys(companyId);
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'systemSettings', docName);
      const snap = await withTimeout(getDoc(docRef), 1200);
      if (snap.exists()) {
        const data = snap.data() as ReceiptSettings;
        setLocalItem(storageKey, data, false);
        return data;
      }
    } catch (e) {
      console.warn('Firestore getReceiptSettings error:', e);
    }
  }
  return getCachedReceiptSettings(companyId);
}

/**
 * Real-time subscription to receipt settings scoped by company across all tabs and Firestore
 */
export function subscribeReceiptSettings(
  callback: (settings: ReceiptSettings) => void,
  companyId?: string
): () => void {
  const { storageKey, docName } = getReceiptSettingsKeys(companyId);
  let lastDispatchedJson = JSON.stringify(getCachedReceiptSettings(companyId));
  callback(getCachedReceiptSettings(companyId));

  const handleLocalUpdate = (e?: any) => {
    // Only react if event is relevant to receipt settings or this specific storageKey
    const evtKey = e?.detail?.key;
    if (evtKey && evtKey !== storageKey && evtKey !== 'receipt_settings' && evtKey !== 'systemSettings') {
      return;
    }
    const fresh = getCachedReceiptSettings(companyId);
    const freshJson = JSON.stringify(fresh);
    if (freshJson !== lastDispatchedJson) {
      lastDispatchedJson = freshJson;
      callback(fresh);
    }
  };
  window.addEventListener('nexalus_data_update', handleLocalUpdate);

  let unsubFirestore: (() => void) | null = null;
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'systemSettings', docName);
      unsubFirestore = onSnapshot(docRef, (snap) => {
        if (snap.exists()) {
          const data = snap.data() as ReceiptSettings;
          setLocalItem(storageKey, data, false);
          callback(data);
        }
      }, (err) => {
        console.warn('subscribeReceiptSettings onSnapshot error:', err);
      });
    } catch (e) {
      console.warn('subscribeReceiptSettings error:', e);
    }
  }

  return () => {
    window.removeEventListener('nexalus_data_update', handleLocalUpdate);
    if (unsubFirestore) {
      unsubFirestore();
    }
  };
}

export async function updateReceiptSettings(
  updates: Partial<ReceiptSettings>,
  companyId?: string
): Promise<ReceiptSettings> {
  const { storageKey, docName } = getReceiptSettingsKeys(companyId);
  const current = getCachedReceiptSettings(companyId);
  const updated: ReceiptSettings = {
    ...current,
    ...updates
  };

  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'systemSettings', docName);
      await setDoc(docRef, { ...updated, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (e: any) {
      console.warn('Firestore updateReceiptSettings warning:', e);
    }
  }

  setLocalItem(storageKey, updated);
  await addAuditLog('UPDATE_SETTINGS', `Updated official receipt and booking slip template contents (${companyId || 'nexalus-llp'})`, (companyId === 'am-distributors' || companyId === 'am' ? 'am-distributors' : 'nexalus-innovations'));
  window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: 'receipt_settings', companyId } }));
  return updated;
}

// ==========================================
// VYAPAR-STYLE PURCHASES & STOCK-IN (DEPARTMENT SCOPED)
// ==========================================
export function getCachedPurchases(companyId?: CompanyScopeId): PurchaseRecord[] {
  const all = getLocalItem<PurchaseRecord[]>(STORAGE_KEYS.PURCHASES, []);
  const list = Array.isArray(all) ? all : [];
  const sorted = [...list].sort(
    (a, b) => new Date(b.purchaseDate || b.createdAt).getTime() - new Date(a.purchaseDate || a.createdAt).getTime()
  );
  return companyId ? sorted.filter(p => p.companyId === companyId) : sorted;
}

export async function getPurchases(companyId?: CompanyScopeId): Promise<PurchaseRecord[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await withTimeout(getDocs(collection(db, 'purchases')), 3500);
      const remote: PurchaseRecord[] = [];
      snap.forEach(d => remote.push({ ...(d.data() as PurchaseRecord), id: d.id }));
      const local = getCachedPurchases();
      const map = new Map<string, PurchaseRecord>();
      local.forEach(p => map.set(p.id, p));
      remote.forEach(p => map.set(p.id, p));
      const merged = Array.from(map.values()).sort(
        (a, b) => new Date(b.purchaseDate || b.createdAt).getTime() - new Date(a.purchaseDate || a.createdAt).getTime()
      );
      setLocalItem(STORAGE_KEYS.PURCHASES, merged, false);
      return companyId ? merged.filter(p => p.companyId === companyId) : merged;
    } catch (e) {
      console.warn('Firestore getPurchases fallback to cache:', e);
    }
  }
  return getCachedPurchases(companyId);
}

export function subscribeToPurchases(
  callback: (purchases: PurchaseRecord[]) => void,
  companyId?: CompanyScopeId
): () => void {
  callback(getCachedPurchases(companyId));

  const handleUpdate = (e?: any) => {
    const key = e?.detail?.key;
    if (!key || key === STORAGE_KEYS.PURCHASES) {
      callback(getCachedPurchases(companyId));
    }
  };
  window.addEventListener('nexalus_data_update', handleUpdate);

  let unsubFirestore: (() => void) | null = null;
  if (isFirebaseConfigured && db) {
    try {
      unsubFirestore = onSnapshot(
        collection(db, 'purchases'),
        snap => {
          const remote: PurchaseRecord[] = [];
          snap.forEach(d => remote.push({ ...(d.data() as PurchaseRecord), id: d.id }));
          const local = getCachedPurchases();
          const map = new Map<string, PurchaseRecord>();
          local.forEach(p => map.set(p.id, p));
          remote.forEach(p => map.set(p.id, p));
          const merged = Array.from(map.values()).sort(
            (a, b) => new Date(b.purchaseDate || b.createdAt).getTime() - new Date(a.purchaseDate || a.createdAt).getTime()
          );
          setLocalItem(STORAGE_KEYS.PURCHASES, merged, false);
          callback(companyId ? merged.filter(p => p.companyId === companyId) : merged);
        },
        err => console.warn('Firestore purchases onSnapshot warning:', err)
      );
    } catch {}
  }

  return () => {
    window.removeEventListener('nexalus_data_update', handleUpdate);
    if (unsubFirestore) unsubFirestore();
  };
}

export async function createPurchase(
  data: Omit<PurchaseRecord, 'id' | 'createdAt' | 'updatedAt' | 'stockUpdated'>
): Promise<{ purchase: PurchaseRecord; updatedProductsCount: number }> {
  const nowMs = Date.now();
  const recentDuplicate = getCachedPurchases(data.companyId).find(p => {
    const createdMs = new Date(p.createdAt || 0).getTime();
    return (
      nowMs - createdMs < 15000 &&
      p.billNumber.trim().toLowerCase() === data.billNumber.trim().toLowerCase() &&
      p.supplierName.trim().toLowerCase() === data.supplierName.trim().toLowerCase() &&
      Math.abs((Number(p.totalAmount) || 0) - (Number(data.totalAmount) || 0)) < 0.01
    );
  });
  if (recentDuplicate) {
    return { purchase: recentDuplicate, updatedProductsCount: 0 };
  }

  const id = 'PUR-' + Math.floor(100000 + Math.random() * 900000);
  const now = new Date().toISOString();

  // Auto-increment stock for matching products in the target department
  let updatedProductsCount = 0;
  try {
    const allProducts = await getProducts(undefined, false);
    const scopeProds = allProducts.filter(p => {
      if (data.companyId === 'am-distributors') {
        return p.id.startsWith('prod-am') || p.brandId === 'am-distributors' || p.companyId === 'am' || p.companyId === 'am-distributors';
      }
      if (data.companyId === 'nexalus-innovations') {
        return (p.id.startsWith('prod-nexalus-') && !p.id.includes('llp')) || p.brandId === 'nexalus-innovations' || p.companyId === 'nexalus-innovations';
      }
      return p.id.includes('nexalus-llp') || p.companyId === 'nexalus-llp';
    });

    for (const item of data.items) {
      const qtyToAdd = Math.max(0, Number(item.quantity) || 0);
      if (qtyToAdd <= 0) continue;

      const itemNameLower = (item.itemName || '').trim().toLowerCase();
      const itemSkuLower = (item.sku || '').trim().toLowerCase();
      const matched =
        (item.productId && scopeProds.find(p => p.id === item.productId)) ||
        scopeProds.find(p => itemSkuLower && (p.modelNumber || '').trim().toLowerCase() === itemSkuLower) ||
        scopeProds.find(p => itemNameLower && p.name.trim().toLowerCase() === itemNameLower) ||
        scopeProds.find(p => itemNameLower && p.name.trim().toLowerCase().includes(itemNameLower));

      if (matched) {
        const curQty = matched.stockQuantity !== undefined ? matched.stockQuantity : 25;
        const nextQty = curQty + qtyToAdd;
        await updateProduct(matched.id, {
          stockQuantity: nextQty,
          availability: nextQty > 0 && matched.availability === 'out_of_stock' ? 'in_stock' : matched.availability
        });
        item.productId = matched.id;
        updatedProductsCount++;
      }
    }
  } catch (stockErr) {
    console.warn('Auto stock-in warning during createPurchase:', stockErr);
  }

  const purchase: PurchaseRecord = {
    ...data,
    id,
    stockUpdated: updatedProductsCount > 0,
    createdAt: now,
    updatedAt: now
  };

  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(setDoc(doc(db, 'purchases', id), cleanFirestoreData(purchase)), 5000);
    } catch (e) {
      console.warn('Firestore createPurchase warning, saved locally:', e);
    }
  }

  const existing = getCachedPurchases().filter(p => p.id !== purchase.id);
  setLocalItem(STORAGE_KEYS.PURCHASES, [purchase, ...existing]);
  try {
    window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: STORAGE_KEYS.PURCHASES } }));
  } catch {}

  await addAuditLog(
    'PURCHASE_RECORDED',
    `Recorded purchase bill #${purchase.billNumber} from ${purchase.supplierName} (₹${purchase.totalAmount}) — ${updatedProductsCount} product stock(s) updated.`,
    data.companyId === 'am-distributors' ? 'am-distributors' : data.companyId === 'nexalus-innovations' ? 'nexalus-innovations' : 'general'
  );

  return { purchase, updatedProductsCount };
}

export async function deletePurchase(purchaseId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    try {
      await withTimeout(deleteDoc(doc(db, 'purchases', purchaseId)), 4000);
    } catch (e) {
      console.warn('Firestore deletePurchase warning:', e);
    }
  }
  const existing = getCachedPurchases().filter(p => p.id !== purchaseId);
  setLocalItem(STORAGE_KEYS.PURCHASES, existing);
  try {
    window.dispatchEvent(new CustomEvent('nexalus_data_update', { detail: { key: STORAGE_KEYS.PURCHASES } }));
  } catch {}
}
