export type BrandId = 'nexalus' | 'nexalus-innovations' | 'am-distributors' | 'cp-plus' | 'one-broadband' | 'itti-networking';

export interface Brand {
  id: BrandId;
  name: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  slug: string;
  logoUrl?: string;
  primaryColor: string; // e.g. '#0284c7' or '#dc2626'
  accentColor: string;
  contactEmail: string;
  contactPhone: string;
  websitePath: string;
  published: boolean;
  features: string[];
  updatedAt: string;
}

export type CompanyScopeId = 'nexalus-llp' | 'nexalus-innovations' | 'am-distributors' | 'nexalus' | 'am';

export interface ProductCategory {
  id: string;
  brandId: BrandId;
  companyId?: CompanyScopeId;
  companyName?: string;
  name: string;
  slug: string;
  description?: string;
  sourceNote?: string;
  itemCount?: number;
}

export interface Product {
  id: string;
  brandId: BrandId;
  companyId?: CompanyScopeId;
  companyName?: string;
  name: string;
  slug: string;
  modelNumber?: string;
  categoryId: string;
  categoryName: string;
  description: string;
  sourceNote?: string;
  specifications: Record<string, string>;
  images: string[];
  price?: number;
  mrp?: number;
  hsnCode?: string;
  gstPercent?: number;
  batchNo?: string;
  mfgExpDate?: string;
  currency?: string;
  availability: 'in_stock' | 'out_of_stock' | 'pre_order' | 'contact_for_price';
  stockQuantity?: number;
  lowStockThreshold?: number;
  storageLocation?: StorageLocationRef;
  featured: boolean;
  published: boolean;
  parentShowcase?: 'cctv' | 'fiber' | 'networking' | 'none';
  parentShowcaseOrder?: number;
  divisionShowcase?: 'cctv' | 'fiber' | 'networking' | 'none';
  divisionShowcaseOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus = 'pending' | 'partial' | 'paid' | 'failed' | 'refunded';
export type OrderInstallationStatus =
  | 'new'
  | 'confirmed'
  | 'processing'
  | 'site_survey'
  | 'installation_scheduled'
  | 'dispatched'
  | 'delivered'
  | 'activated'
  | 'converted'
  | 'cancelled';

export interface PlanOrderPaymentDetails {
  collectedAt: string;
  collectedBy: {
    uid: string;
    email: string;
    name?: string;
  };
  method: 'cash' | 'upi_technician' | 'card_pos' | 'bank_transfer' | 'online_gateway';
  amount: number;
  reference?: string;
  receiptNumber: string;
  notes?: string;
}

export interface PlanSnapshot {
  id: string;
  name: string;
  providerId: string;
  providerName: string;
  speed: string;
  speedNumeric?: number;
  price: number;
  currency: string;
  billingPeriod: string;
  dataAllowance?: string;
  features?: string[];
  category?: string;
  gstIncluded?: boolean;
}

export interface PlanOrder {
  id: string;
  authUid?: string;
  planId?: string;
  planName: string;
  providerId?: string;
  providerName: string;
  speed: string;
  price: number | string;
  quantity?: number;
  unitPrice?: number;
  currency?: string;
  billingPeriod: string;
  brandId?: BrandId | string;
  companyId?: CompanyScopeId | string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
  preferredSlot?: string;
  paymentMethod: 'pay_on_installation' | 'online_upi' | 'corporate_invoice';
  paymentStatus: PaymentStatus;
  status: OrderInstallationStatus;
  items?: Array<{
    planId?: string;
    planName: string;
    providerName?: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  planSnapshot?: PlanSnapshot;
  paymentDetails?: PlanOrderPaymentDetails;
  paidAmount?: number;
  balanceDue?: number;
  paymentHistory?: Array<{
    id: string;
    amount: number;
    method: PlanOrderPaymentDetails['method'];
    reference?: string;
    notes?: string;
    collectedAt: string;
    collectedBy: string;
    paymentType: 'full' | 'partial';
  }>;
  receiptNumber?: string;
  notes?: string;
  adminRemarks?: string;
  statusHistory?: Array<{
    status: OrderInstallationStatus;
    remark?: string;
    updatedAt: string;
    updatedBy?: string;
  }>;
  assignedEngineer?: string;
  assignedRouteId?: string;
  assignedRouteName?: string;
  assignedVehicleId?: string;
  assignedVehicleNumber?: string;
  assignedSalesPersonId?: string;
  assignedSalesPersonName?: string;
  assignedSalesPersonPhone?: string;
  assignedDeliveryBoyId?: string;
  assignedDeliveryBoyName?: string;
  assignedDeliveryBoyPhone?: string;
  stockDeducted?: boolean;
  enquiryId?: string;
  rechargeDate?: string;
  expiryDate?: string;
  renewalDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotification {
  id: string;
  type: 'order_created' | 'payment_collected' | 'order_status_changed' | 'support_ticket';
  title: string;
  message: string;
  orderId: string;
  companyId?: string;
  brandId?: string;
  read: boolean;
  createdAt: string;
  readAt?: string;
  readBy?: string;
}

export interface CartPlanItem {
  id: string;
  planId?: string;
  planName: string;
  providerName: string;
  speed: string;
  price: number | string;
  billingPeriod: string;
  brandId?: BrandId | 'one-broadband' | 'nexalus-innovations';
  companyId?: string;
  quantity?: number;
  unitPrice?: number;
  addedAt: string;
}

export interface InternetPlan {
  id: string;
  brandId: BrandId | 'nexalus' | 'one-broadband' | 'am-distributors' | 'all';
  services?: string[];
  name: string;
  slug: string;
  speed: string; // e.g. "100 Mbps", "300 Mbps", "1 Gbps"
  speedNumeric: number; // for sorting
  price: number;
  originalPrice?: number; // e.g. 850, 1200, 1700
  image?: string; // card header image e.g. /images/internet-plan-cable.jpg
  billingPeriod: 'monthly' | 'quarterly' | 'annually';
  dataAllowance: string; // e.g. "Truly Unlimited"
  includedFeatures: string[];
  availability: 'active' | 'inactive';
  popular?: boolean;
  featured: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------
// MULTI-PROVIDER BROADBAND PLANS (Phase 2 Data Model)
// ----------------------------------------------------
export type BroadbandProviderId = 'airtel' | 'bsnl' | 'railwire' | (string & {});

export interface BroadbandProvider {
  id: string; // Stable provider identifier: 'airtel' | 'bsnl' | 'railwire'
  name: string; // Display name: 'Airtel', 'BSNL', 'RailWire'
  slug: string;
  description?: string;
  logoUrl?: string;
  enabled: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type BroadbandBillingPeriod =
  | 'monthly'
  | 'quarterly'
  | 'semi-annually'
  | 'annually'
  | 'custom';

export type CanonicalBillingPeriod = 'monthly' | 'quarterly' | 'semi-annually' | 'annually' | 'custom';

export function normalizeBillingPeriod(val?: string): CanonicalBillingPeriod {
  if (!val) return 'monthly';
  const v = val.toLowerCase().trim().replace(/_/g, '-');
  if (v === 'monthly' || v === 'month' || v === '1-month' || v === '1m') return 'monthly';
  if (v === 'quarterly' || v === 'quarter' || v === '3-months' || v === '3m') return 'quarterly';
  if (v === 'semi-annually' || v === 'semi-annual' || v === 'half-yearly' || v === '6-months' || v === '6m') return 'semi-annually';
  if (v === 'annually' || v === 'annual' || v === 'yearly' || v === '12-months' || v === '12m' || v === '1y') return 'annually';
  return 'custom';
}

export function formatBillingPeriodLabel(period?: string): string {
  const normalized = normalizeBillingPeriod(period);
  switch (normalized) {
    case 'monthly': return 'Monthly (1 Month)';
    case 'quarterly': return 'Quarterly (3 Months)';
    case 'semi-annually': return 'Semi-Annually (6 Months)';
    case 'annually': return 'Annually (12 Months)';
    default: return 'Custom Cycle';
  }
}

export type BroadbandPlanAvailability = 'active' | 'inactive' | 'coming_soon';

export interface BroadbandPlan {
  id: string; // Stable plan identifier e.g. 'airtel-basic-40mbps'
  providerId: string; // References BroadbandProvider.id ('airtel' | 'bsnl' | 'railwire')
  name: string; // Plan display name
  slug: string;
  speed: string; // e.g. '40 Mbps', '100 Mbps'
  speedNumeric: number; // Numeric Mbps for sorting/filtering
  price: number; // Numeric tariff price with explicit currency handling
  currency: string; // e.g. 'INR'
  originalPrice?: number; // Numeric original/strikethrough price
  billingPeriod: BroadbandBillingPeriod; // Validity or billing period
  validityDays?: number; // Explicit validity in days (e.g. 30, 90, 365)
  dataAllowance?: string; // e.g. 'Truly Unlimited'
  description?: string;
  features: string[]; // Plan features and perks
  city?: string; // City or regional availability constraint (e.g. 'Chiplun' or 'All')
  cities?: string[]; // Optional specific list of supported cities
  availability: BroadbandPlanAvailability;
  published: boolean; // Published/enabled status
  displayOrder: number; // For ordering within provider or public listings
  popular?: boolean;
  featured?: boolean;
  companyScope?: string;
  offerDescription?: string;
  offerHeadline?: string;
  installationCharge?: number | string;
  category?: string;
  categoryLabel?: string;
  providerName?: string;
  isUnlimited?: boolean;
  notes?: string;
  ottTokens?: string[] | number;
  createdAt: string;
  updatedAt: string;
}

export interface PlanValidationError {
  field: string;
  message: string;
}

export function validateBroadbandPlan(plan: Partial<BroadbandPlan>): {
  isValid: boolean;
  errors: PlanValidationError[];
} {
  const errors: PlanValidationError[] = [];

  if (!plan.name || plan.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Plan name is required.' });
  }

  if (!plan.providerId || plan.providerId.trim().length === 0) {
    errors.push({ field: 'providerId', message: 'Provider identifier is required.' });
  }

  if (!plan.speed || plan.speed.trim().length === 0) {
    errors.push({ field: 'speed', message: 'Plan speed is required (e.g. 100 Mbps).' });
  }

  if (typeof plan.price !== 'number' || isNaN(plan.price) || plan.price < 0) {
    errors.push({ field: 'price', message: 'Price must be a valid non-negative number.' });
  }

  if (
    plan.originalPrice !== undefined &&
    (typeof plan.originalPrice !== 'number' || isNaN(plan.originalPrice) || plan.originalPrice < 0)
  ) {
    errors.push({ field: 'originalPrice', message: 'Original price must be a valid non-negative number if provided.' });
  }

  if (!plan.currency || plan.currency.trim().length === 0) {
    errors.push({ field: 'currency', message: 'Currency code is required (e.g. INR).' });
  }

  if (
    plan.displayOrder !== undefined &&
    (typeof plan.displayOrder !== 'number' || isNaN(plan.displayOrder))
  ) {
    errors.push({ field: 'displayOrder', message: 'Display order must be a valid number.' });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateBroadbandProvider(provider: Partial<BroadbandProvider>): {
  isValid: boolean;
  errors: PlanValidationError[];
} {
  const errors: PlanValidationError[] = [];

  if (!provider.id || provider.id.trim().length === 0) {
    errors.push({ field: 'id', message: 'Provider ID is required.' });
  }

  if (!provider.name || provider.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Provider name is required.' });
  }

  if (
    provider.displayOrder !== undefined &&
    (typeof provider.displayOrder !== 'number' || isNaN(provider.displayOrder))
  ) {
    errors.push({ field: 'displayOrder', message: 'Display order must be a valid number.' });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export interface ServiceEnquiryField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'tel' | 'select' | 'textarea';
  placeholder?: string;
  required?: boolean;
  options?: string[];
}

export interface Service {
  id: string;
  brandId: BrandId | 'nexalus';
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  iconName: string;
  features: string[];
  targetAudience: string[]; // e.g. ['Residential', 'Commercial', 'Enterprise']
  featured: boolean;
  published: boolean;
  imageUrl?: string;
  enquiryEnabled?: boolean;
  enquiryButtonLabel?: string;
  enquiryFormTitle?: string;
  enquiryFormSubtitle?: string;
  enquiryPlaceholder?: string;
  enquiryFields?: ServiceEnquiryField[];
  createdAt: string;
  updatedAt: string;
}

export interface SolutionRequirement {
  id: string;
  label: string;
  value: string;
  brandId: BrandId | 'general' | 'all';
  description?: string;
  order?: number;
  published: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Project {
  id: string;
  brandId: BrandId | 'nexalus';
  title: string;
  slug: string;
  category?: string;
  clientType: 'Enterprise' | 'Commercial' | 'Residential' | 'Government' | 'Retail' | 'Logistics' | 'Industrial' | 'Wholesale';
  location: string;
  description: string;
  solutionProvided: string;
  scope: string[];
  images: string[];
  featured: boolean;
  published: boolean;
  completionDate: string;
  createdAt: string;
  updatedAt: string;
}

export type EnquiryStatus = 'new' | 'contacted' | 'in_progress' | 'quotation_sent' | 'processing' | 'dispatched' | 'delivered' | 'converted' | 'closed';

export interface Enquiry {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  brandId: BrandId | 'general';
  websiteId?: 'corporate' | 'nexalus-innovations' | 'am-distributors' | string;
  websiteName?: string;
  sourcePage?: string;
  enquiryType: 'product' | 'service' | 'plan' | 'quote' | 'coverage' | 'general' | 'order';
  productOrServiceId?: string;
  productOrServiceName?: string;
  location: string;
  pincode?: string;
  message: string;
  status: EnquiryStatus;
  assignedTo?: string;
  internalNotes?: string;
  linkedOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceArea {
  id: string;
  brandId: BrandId | 'nexalus' | 'one-broadband' | 'am-distributors' | 'all';
  services?: string[];
  locality: string;
  city: string;
  state: string;
  pincode: string;
  status: 'fully_operational' | 'expanding_soon' | 'planned';
  notes?: string;
  godowns?: AmGodownLocation[];
  isDefaultBranch?: boolean;
  updatedAt: string;
}

export interface FAQ {
  id: string;
  brandId: BrandId | 'nexalus';
  category: string;
  question: string;
  answer: string;
  order: number;
  published: boolean;
}

export type UserRole =
  | 'super_admin'
  | 'innovations_admin'
  | 'am_admin'
  | 'cp_plus_admin'
  | 'one_broadband_admin'
  | 'networking_admin'
  | 'ca'
  | 'sales_person'
  | 'delivery_boy'
  | 'customer';

export interface CustomerDeliveryAddress {
  address: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  additionalDeliveryInfo?: string;
}

export interface CustomerCompanyProfile {
  companyScope: CompanyScopeId;
  companyName: string;
  businessName?: string;
  joinedAt: string;
  deliveryAddress?: CustomerDeliveryAddress;
  planName?: string;
  subscriptionStatus?: 'Active' | 'Pending' | 'Expired';
  subscriberId?: string;
  notes?: string;
}

export interface CustomerRegistrationData {
  displayName: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  email: string;
  phone: string;
  password: string;
  deliveryAddress: CustomerDeliveryAddress;
  companyScope?: CompanyScopeId;
  accountType?: 'customer' | 'retailer';
  retailerStatus?: 'pending' | 'approved' | 'rejected';
  businessName?: string;
  gstin?: string;
  city?: string;
  createdPassword?: string;
}

export interface AdminUser {
  uid: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  subscriberId?: string;
  email: string;
  role: UserRole;
  assignedBrandId?: BrandId | 'all';
  phone?: string;
  deliveryAddress?: CustomerDeliveryAddress;
  associatedCompanies?: CompanyScopeId[];
  primaryCompany?: CompanyScopeId;
  companyProfiles?: Record<string, CustomerCompanyProfile>;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
  updatedAt?: string;
  planName?: string;
  planFee?: string | number;
  subscriptionStatus?: 'Active' | 'Pending' | 'Expired';
  associatedLco?: string;
  expiryDate?: string;
  lastRenewal?: string;
  termPlanValidity?: string;
  accountType?: 'customer' | 'retailer';
  retailerStatus?: 'pending' | 'approved' | 'rejected';
  businessName?: string;
  gstin?: string;
  city?: string;
  createdPassword?: string;
}

export interface AmRoute {
  id: string;
  companyId?: CompanyScopeId | string;
  name: string;
  areas: string;
  scheduleDays: string;
  active: boolean;
  createdAt: string;
}

export interface AmVehicle {
  id: string;
  vehicleNumber: string;
  driverName: string;
  driverPhone?: string;
  capacity?: string;
  assignedRouteId?: string;
  assignedRouteName?: string;
  status: 'active' | 'maintenance';
  createdAt: string;
}

export interface AmSalesPerson {
  id: string;
  name: string;
  phone?: string;
  assignedRouteId?: string;
  assignedRouteName?: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface AmFridgeLocation {
  id: string;
  name: string;
  temperature?: string;
}

export interface AmGodownLocation {
  id: string;
  name: string;
  fridges: AmFridgeLocation[];
}

export interface AmAreaLocation {
  id: string;
  name: string;
  godowns: AmGodownLocation[];
}

export interface AmCityStorage {
  id: string;
  city: string;
  areas: AmAreaLocation[];
  updatedAt: string;
}

export interface StorageLocationRef {
  city: string;
  area: string;
  godown: string;
  fridge: string;
}

export interface AmSupportTicketMessage {
  id: string;
  sender: 'admin' | 'retailer';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface AmSupportTicketStatusLog {
  status: 'open' | 'in_progress' | 'resolved';
  timestamp: string;
  by?: string;
  note?: string;
}

export interface AmSupportTicket {
  id: string;
  userId: string;
  businessName: string;
  type: 'freezer_repair' | 'damaged_stock' | 'custom';
  customIssueType?: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  retailerUnread?: boolean;
  statusHistory?: AmSupportTicketStatusLog[];
  messages?: AmSupportTicketMessage[];
}

export type UserProfile = AdminUser;

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  action: string; // e.g. 'CREATE_PRODUCT', 'UPDATE_ENQUIRY', 'DELETE_PLAN'
  details: string;
  brandId?: BrandId | 'general';
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
  badge?: string;
  primaryCtaText?: string;
  primaryCtaLink?: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  order?: number;
}

export interface CustomSection {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  badge?: string;
  imageUrl?: string;
  ctaText?: string;
  ctaLink?: string;
  active: boolean;
  order: number;
}

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  visible: boolean;
  order: number;
}

export interface NavbarSettings {
  logoUrl?: string;
  brandName?: string;
  tagline?: string;
  topBannerText?: string;
  topBannerPhone?: string;
  topBannerLinkText?: string;
  topBannerLinkPath?: string;
  showTopBanner?: boolean;
  navLinks?: NavItemConfig[];
  portalButtonLabel?: string;
  showPortalButton?: boolean;
  quoteButtonLabel?: string;
  showQuoteButton?: boolean;
}

export interface BrandDivisionCard {
  id: string;
  name: string;
  categoryTagline: string;
  description: string;
  image: string;
  highlights: string[];
  destinationPath: string;
  visible: boolean;
  order: number;
}

export interface EnvironmentCategory {
  id: string;
  label: string;
  title: string;
  tagline?: string;
  description: string;
  image: string;
  highlights: Array<{ title: string; subtitle: string }>;
  scopeSummary: string;
  visible: boolean;
  order: number;
}

export interface WhereServicesUsedSettings {
  badge?: string;
  title?: string;
  description?: string;
  environments?: EnvironmentCategory[];
}

export interface DistributionVertical {
  id: string;
  name: string;
  description: string;
  image?: string;
  iconName?: string;
  highlights: string[];
  visible: boolean;
  order: number;
}

export interface FooterSettings {
  phone?: string;
  email?: string;
  address?: string;
  workingHours?: string;
  dispatchSchedule?: string;
  description?: string;
  socials?: Record<string, string>;
  visible?: boolean;
}

export interface SiteBanner {
  customSections?: CustomSection[];
  id: string;
  brandId: BrandId | 'nexalus';
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  badge?: string;
  active: boolean;
  imageUrl?: string;
  supportPhone?: string;
  supportEmail?: string;
  officeAddress?: string;
  workingHours?: string;
  showHero?: boolean;
  showTeam?: boolean;
  showFaqs?: boolean;
  showContact?: boolean;
  slides?: HeroSlide[];
  navbarSettings?: NavbarSettings;
  ourBrandsCards?: BrandDivisionCard[];
  whereServicesUsed?: WhereServicesUsedSettings;
  distributionVerticals?: DistributionVertical[];
  footerSettings?: FooterSettings;
  showcaseProductIds?: {
    cctv?: string[];
    fiber?: string[];
    networking?: string[];
  };
  sectionsOrder?: Array<{
    id: string;
    name: string;
    order: number;
    visible: boolean;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface SeoSettings {
  siteTitle: string;
  siteDescription: string;
  keywords: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  socials: {
    linkedin?: string;
    twitter?: string;
    facebook?: string;
    instagram?: string;
  };
}


export interface TeamMember {
  id: string;
  name: string;
  role: string;
  department: string;
  deptType: 'tech' | 'logistics' | 'leadership' | 'operations';
  division?: 'all' | 'corporate' | 'nexalus-innovations' | 'am-distributors';
  companyId?: CompanyScopeId;
  companyName?: string;
  image: string;
  specialty: string;
  tag: string;
  circleBorder: string;
  circleShadow: string;
  circleHoverShadow: string;
  badgeBg: string;
  loginEmail?: string;
  loginPassword?: string;
  phone?: string;
  portalUid?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReceiptSettings {
  companyName: string;
  tagline: string;
  showTagline?: boolean;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website: string;
  receiptPrefix?: string;
  receiptTitle?: string;
  bookingTitle?: string;
  signatoryName: string;
  signatoryTitle: string;
  signatorySubtitle: string;
  signatureImageUrl?: string;
  showSignatory?: boolean;
  bookingSlipNotice: string;
  paidReceiptNotice: string;
  footerNote: string;
  customTerms: string[];
  // Section controls & GST
  showInstallationPremises?: boolean;
  showPaymentInfo?: boolean;
  showOfficialNotice?: boolean;
  showGstRow?: boolean;
  gstRate?: number;
  gstNumber?: string;
  gstInclusive?: boolean;
  // Optional Bank Details for Tally-style Tax Invoice
  bankName?: string;
  bankBranch?: string;
  bankAccountNo?: string;
  bankIfsc?: string;
}

export interface PurchaseItem {
  productId?: string;
  itemName: string;
  sku?: string;
  hsnCode?: string;
  mrp?: number;
  batchNo?: string;
  mfgExpDate?: string;
  quantity: number;
  unitLabel?: string;
  unitCost: number;
  taxPercent?: number;
  totalCost: number;
  categoryName?: string;
  storageLocation?: StorageLocationRef;
}

export interface PurchaseRecord {
  id: string;
  companyId: CompanyScopeId;
  billNumber: string;
  supplierName: string;
  supplierPhone?: string;
  supplierGstin?: string;
  purchaseDate: string;
  items: PurchaseItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: 'paid' | 'pending' | 'partial';
  paymentMode?: 'cash' | 'bank_transfer' | 'upi' | 'credit';
  sourceFormat: 'manual' | 'excel' | 'pdf';
  attachmentName?: string;
  attachmentDataUrl?: string;
  notes?: string;
  stockUpdated: boolean;
  createdAt: string;
  updatedAt: string;
}
