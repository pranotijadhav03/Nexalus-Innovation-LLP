
export const DEFAULT_OUR_BRANDS_CARDS = [
  {
    id: 'brand-card-nexalus-innovations',
    name: 'Nexalus Innovations',
    category: 'Technology, CCTV & Fiber Internet',
    categoryTagline: 'CP-PLUS, One Broadband & ITTI Networking',
    tagline: 'CP-PLUS, One Broadband & ITTI Networking',
    description: 'Specialized enterprise technology division delivering certified 4K AI video surveillance, high-speed optical fiber infrastructure, and managed enterprise network deployments across Maharashtra.',
    image: '/images/brands/nexalus-tech.jpg',
    imageUrl: '/images/brands/nexalus-tech.jpg',
    destinationPath: '/brands/nexalus-innovations',
    route: '/brands/nexalus-innovations',
    highlights: [
      '4K AI Commercial CCTV Video Surveillance & Access Control',
      'High-Speed FTTH & Symmetrical Leased Line Optical Fiber',
      'Managed Layer 2/3 Gigabit PoE Switches & Server Racks'
    ],
    visible: true,
    order: 1
  },
  {
    id: 'brand-card-am-distributors',
    name: 'A.M. Distributors Chiplun',
    category: 'Packaged Drinking Water & Cold Chain Logistics Depot',
    categoryTagline: 'Wholesale Mineral Water, Dairy & Frozen Ice Cream Hub',
    tagline: 'Wholesale Mineral Water, Dairy & Frozen Ice Cream Hub',
    description: 'Regional FMCG distribution depot managing automated packaged drinking water supply, -18°C eutectic ice cream reefers, and dairy cold-chain distribution across Konkan.',
    image: '/images/brands/am-distributors.jpg',
    imageUrl: '/images/brands/am-distributors.jpg',
    destinationPath: '/brands/am-distributors',
    route: '/brands/am-distributors',
    highlights: [
      'Automated 20L Food-Grade Water Jars & Commercial Bottles',
      '-18°C Deep-Freeze Ice Cream Cold Storage & Reefer Fleet',
      'Daily 4:00 AM Fresh Dairy & Pasteurized Milk Supply Runs'
    ],
    visible: true,
    order: 2
  }
];

export const DEFAULT_PARENT_SECTIONS = [
  { id: 'sec-hero', name: 'Hero Section Headline & Slides', order: 1, visible: true },
  { id: 'sec-brands', name: 'Our Brands / Operating Divisions (P3)', order: 2, visible: true },
  { id: 'sec-infrastructure', name: 'What We Offer', order: 3, visible: true },
  { id: 'sec-search', name: 'Service Area Coverage Search', order: 4, visible: true },
  { id: 'sec-projects', name: 'Project Gallery & Deployments', order: 5, visible: true },
  { id: 'sec-cctv', name: 'CCTV Surveillance Showcase (P8)', order: 7, visible: true },
  { id: 'sec-fiber', name: 'Fiber Internet & Connectivity Showcase (P9)', order: 8, visible: true },
  { id: 'sec-networking', name: 'Enterprise IT Networking Showcase (P10)', order: 9, visible: true },
  { id: 'sec-broadband', name: 'High-Speed Broadband Infrastructure & Tariffs', order: 4.5, visible: true },
  { id: 'sec-where-used', name: 'Where We Provide Services (P12)', order: 11, visible: true },
  { id: 'sec-why-choose', name: 'Why Organizations Choose Nexalus', order: 12, visible: true },
  { id: 'sec-consultation', name: 'Free Engineering Consultation Callout', order: 13, visible: true },
  { id: 'sec-faq', name: 'Frequently Asked Questions', order: 14, visible: true }
];

export function getParentSections(saved?: SiteBanner['sectionsOrder'] | null) {
  if (!saved?.length) return DEFAULT_PARENT_SECTIONS;

  const savedIds = new Set(saved.map(section => section.id));
  const sections = [
    ...saved.filter(section => section.id !== 'sec-team'),
    ...DEFAULT_PARENT_SECTIONS.filter(section => !savedIds.has(section.id)),
  ].sort((a, b) => a.order - b.order);

  const offerIndex = sections.findIndex(section => section.id === 'sec-infrastructure');
  const offer = sections[offerIndex];
  if (offer.name === 'What We Offer' && savedIds.has(offer.id)) return sections;

  // Move the legacy section once and retain any later ordering saved by the admin.
  sections.splice(offerIndex, 1);
  const brandIndex = sections.findIndex(section => section.id === 'sec-brands');
  sections.splice(brandIndex + 1, 0, { ...offer, name: 'What We Offer' });
  return sections.map((section, index) => ({ ...section, order: index + 1 }));
}

export const DEFAULT_INNOVATIONS_SECTIONS = [
  { id: 'sec-inno-hero', name: 'Division Hero & Turnkey Badges (N2)', order: 1, visible: true },
  { id: 'sec-inno-sla', name: 'Engineering SLA Metrics Bar', order: 2, visible: true },
  { id: 'sec-inno-team', name: 'Nexalus Innovations Technical Team', order: 3, visible: true },
  { id: 'sec-inno-projects', name: 'Featured Commercial Deployments', order: 4, visible: true },
  { id: 'sec-inno-category-showcase', name: 'Products by Category Showcase (1 Per Category)', order: 5, visible: true },
  { id: 'sec-inno-cctv', name: 'CP-PLUS 4K AI CCTV Surveillance Solutions (N3)', order: 6, visible: false },
  { id: 'sec-inno-fiber', name: 'One Broadband Optical Fiber Connectivity (N4)', order: 7, visible: false },
  { id: 'sec-inno-networking', name: 'ITTI Enterprise IT Networking & Server Fabrics (N5)', order: 8, visible: false },
  { id: 'sec-inno-contact', name: 'Technical Operations & Site Survey Desk (N11)', order: 9, visible: true }
];

export const DEFAULT_AM_SECTIONS = [
  { id: 'sec-am-hero', name: 'Depot Hero & Morning Logistics Schedule', order: 1, visible: true },
  { id: 'sec-am-team', name: 'Chiplun Distribution & Logistics Team', order: 2, visible: true },
  { id: 'sec-am-projects', name: 'Chiplun Supply Route & Depot Projects', order: 3, visible: true },
  { id: 'sec-am-verticals', name: '4 Core Distribution Pillars (A5)', order: 4, visible: true },
  { id: 'sec-am-catalog', name: 'Chiplun Depot Products & Supplies Catalog', order: 5, visible: true },
  { id: 'sec-am-facility', name: 'Cold-Room Storage & Fleet Facility Spotlight', order: 6, visible: true },
  { id: 'sec-am-coverage', name: 'Areas Covered & Route Availability Checker', order: 7, visible: true }
];

import {
  Brand,
  ProductCategory,
  Product,
  InternetPlan,
  BroadbandProvider,
  BroadbandPlan,
  Service,
  Project,
  Enquiry,
  ServiceArea,
  FAQ,
  AdminUser,
  SiteBanner,
  HeroSlide,
  SeoSettings,
  TeamMember,
  SolutionRequirement
} from '../types';

export const initialBrands: Brand[] = [
  {
    id: 'nexalus-innovations',
    name: 'Nexalus Innovations',
    tagline: 'Turnkey CCTV Surveillance, High-Speed Optical Fiber Internet & Enterprise Networking',
    shortDescription: 'Premier technology and enterprise infrastructure provider under Nexalus Innovations LLP, delivering certified CCTV security systems, high-speed optical fiber internet, and enterprise networking hardware.',
    fullDescription: 'Nexalus Innovations operates as a premier multi-sector technology and enterprise infrastructure provider under Nexalus Innovations LLP. Our technical portfolio encompasses high-performance AI CCTV surveillance systems, high-speed Gigabit optical fiber broadband, and enterprise IT networking infrastructure.',
    slug: 'nexalus-innovations',
    primaryColor: '#0284c7', // Sky / Navy
    accentColor: '#0369a1',
    contactEmail: 'innovations@nexalusinnovations.com',
    contactPhone: '+91 9158886444 / +91 (0) 80 4123 4567',
    websitePath: '/brands/nexalus-innovations',
    published: true,
    features: [
      '4K AI CCTV Surveillance Systems & NVR Storage',
      'High-Speed Gigabit Optical Fiber Internet (FTTH)',
      'Enterprise Managed Switches & UTM Firewalls',
      'Server Racks & Structured Cat6/Fiber Cabling',
      '24/7 Technical Support & Onsite Engineering SLA'
    ],
    updatedAt: new Date().toISOString()
  },
  {
    id: 'am-distributors',
    name: 'A.M. Distributors Chiplun',
    tagline: 'Packaged Mineral Water, Commercial Ice Cream & Complete Dairy Distribution in Chiplun',
    shortDescription: 'Dedicated regional cold-chain and commercial distributor based in Chiplun. Managing temperature-controlled logistics for packaged mineral water, commercial ice cream, and all dairy products including milk and butter.',
    fullDescription: 'A.M. Distributors Chiplun serves as the dedicated regional distribution powerhouse under Nexalus Innovations LLP. Operating from Chiplun, Maharashtra, the division commands specialized refrigerated fleets, cold-room storage, and reliable daily delivery routes for pure packaged mineral water, commercial ice cream brands, farm-fresh milk, butter, and complete dairy lines.',
    slug: 'am-distributors',
    primaryColor: '#0d9488',
    accentColor: '#0f766e',
    contactEmail: 'amdistributors.chiplun@nexalusinnovations.com',
    contactPhone: '+91 9822334455 / +91 2355 252500',
    websitePath: '/brands/am-distributors',
    published: true,
    features: [
      'Packaged Mineral Water Distribution (20L Jars & Retail Bottles)',
      'Ice Cream Distributor (Refrigerated Fleet)',
      'Milk, Butter & All Dairy Products Distribution',
      'Chiplun Regional Cold-Chain Warehouse & Logistics Hub',
      'Daily Doorstep & Institutional Supply SLA'
    ],
    updatedAt: new Date().toISOString()
  }
];

export const initialCategories: ProductCategory[] = [
  {
    "id": "cat-nexalus-llp-cctv-surveillance",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "AI CCTV & Surveillance Systems",
    "slug": "cctv-surveillance",
    "description": "Commercial 4K AI CCTV cameras, Starlight night vision domes, PTZ speed domes, and 32-channel network video recorders."
  },
  {
    "id": "cat-nexalus-llp-fiber-internet",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "High-Speed Fiber Internet & Routers",
    "slug": "fiber-internet",
    "description": "Gigabit GPON/XPON ONT optical terminals, Wi-Fi 6 mesh routers, and multi-gig home gateways."
  },
  {
    "id": "cat-nexalus-llp-enterprise-networking",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Enterprise Networking & Switches",
    "slug": "enterprise-networking",
    "description": "Managed PoE+ switches, core fiber routing hardware, server cabinets, and next-gen firewalls."
  },
  {
    "id": "cat-nexalus-llp-turnkey-infrastructure",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Structured Cabling & Hardware",
    "slug": "structured-cabling",
    "description": "Solid copper Cat6A shielded cable drums, optical LIUs, patch cords, and fiber termination kits."
  },
  {
    "id": "cat-nexalus-llp-lan",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "LAN",
    "slug": "lan",
    "description": "Local Area Network infrastructure, patch panels, Gigabit switches, and structured LAN hardware."
  },
  {
    "id": "cat-nexalus-cctv",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "AI CCTV & Surveillance Systems",
    "slug": "cctv-cameras",
    "description": "Commercial 4K AI CCTV cameras, Starlight night vision domes, PTZ speed domes, and 32-channel network video recorders."
  },
  {
    "id": "cat-nexalus-internet",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "High-Speed Fiber Internet & Routers",
    "slug": "fiber-routers",
    "description": "Gigabit GPON/XPON ONT optical terminals, Wi-Fi 6 mesh routers, and multi-gig home gateways."
  },
  {
    "id": "cat-nexalus-networking",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Enterprise Networking & Switches",
    "slug": "networking-switches",
    "description": "Managed PoE+ switches, core fiber routing hardware, server cabinets, and next-gen firewalls."
  },
  {
    "id": "cat-nexalus-electronics",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Structured Cabling & Hardware",
    "slug": "cabling-hardware",
    "description": "Solid copper Cat6A shielded cable drums, optical LIUs, patch cords, and fiber termination kits."
  },
  {
    "id": "cat-nexalus-wan",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus-innovations",
    "name": "WAN",
    "slug": "wan",
    "description": "Wide Area Network infrastructure, leased line routers, and long-range connectivity hardware."
  },
  {
    "id": "cat-am-water",
    "brandId": "am-distributors",
    "companyId": "am",
    "name": "Packaged Mineral Water (Chiplun)",
    "slug": "mineral-water",
    "description": "Pure, microbiologically tested 20-Litre dispenser water jars and premium retail packaged drinking water."
  },
  {
    "id": "cat-am-icecream",
    "brandId": "am-distributors",
    "companyId": "am",
    "name": "Ice Cream Distribution",
    "slug": "ice-cream",
    "description": "Commercial cold-chain distributed bulk ice cream tubs, premium waffle cones, and chocobars."
  },
  {
    "id": "cat-am-dairy",
    "brandId": "am-distributors",
    "companyId": "am",
    "name": "Milk, Butter & All Dairy Products",
    "slug": "dairy-products",
    "description": "Pasteurized daily fresh milk crates, pure churned butter blocks, and fresh dairy wholesale supplies."
  },
  {
    "id": "cat-am-butter",
    "brandId": "am-distributors",
    "companyId": "am-distributors",
    "name": "BUTTER",
    "slug": "butter",
    "description": "Pure churned butter wholesale blocks and premium dairy supplies."
  }
];

export const initialProducts: Product[] = [
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-turnkey-optical-fiber-backbone",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Turnkey Optical Fiber Backbone & Campus Network Architecture",
    "slug": "turnkey-optical-fiber-backbone-campus",
    "modelNumber": "NEX-CORP-FTTH-BB",
    "categoryId": "cat-nexalus-llp-turnkey-infrastructure",
    "categoryName": "Turnkey IT & Security Infrastructure",
    "description": "Enterprise turnkey fiber optical backbone installation with 10G optical uplinks, fusion splicing, and centralized patch room distribution.",
    "specifications": {
      "Optical Core": "12/24-Core Single Mode Outdoor Armored Fiber",
      "Bandwidth": "Up to 10 Gbps SFP+ Non-Blocking Backplane",
      "Deployment": "Commercial Complexes, Industrial Parks & Campuses",
      "SLA Support": "24/7 Dedicated Network Operation Center (NOC)"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 65000
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-enterprise-surveillance-command-center",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Enterprise Integrated Surveillance & Security Command Center Fabric",
    "slug": "enterprise-surveillance-command-center-fabric",
    "modelNumber": "NEX-CORP-SEC-CMD",
    "categoryId": "cat-nexalus-llp-turnkey-infrastructure",
    "categoryName": "Turnkey IT & Security Infrastructure",
    "description": "High-availability unified security fabric connecting multi-facility 4K CCTV surveillance feeds to a centralized monitoring and AI analytics hub.",
    "specifications": {
      "Capacity": "64 to 128 Channels 4K Real-Time Stream Ingestion",
      "Redundancy": "Dual Hot-Swappable Enterprise Power Supplies & RAID-6",
      "Analytics": "Perimeter Intrusion, License Plate Recognition & Facial AI",
      "Integration": "Unified Cloud Mobile + On-Premises Monitoring Console"
    },
    "images": [
      "/images/products/cp-nvr.jpg"
    ],
    "price": 115000
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-high-density-cat6a-cabling-system",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "High-Density Structured Cat6A Pure Copper Cabling System",
    "slug": "high-density-structured-cat6a-cabling-system",
    "modelNumber": "NEX-CORP-CAT6A-HD",
    "categoryId": "cat-nexalus-llp-turnkey-infrastructure",
    "categoryName": "Turnkey IT & Security Infrastructure",
    "description": "100% solid oxygen-free copper 10-Gigabit certified Cat6A cabling infrastructure with industrial keystones, 48-port patch panels, and Fluke channel certification.",
    "specifications": {
      "Rating": "TIA/EIA 568-C.2 Cat6A 10G Standard (500 MHz)",
      "Jacket": "Low Smoke Zero Halogen (LSZH) Fire Retardant",
      "Warranty": "25-Year Performance & Component Warranty"
    },
    "images": [
      "/images/products/cat6-cable.jpg"
    ],
    "price": 24500
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-unc-ta41zl4-4mp-bullet",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-UNC-TA41ZL4-MDS 4MP Smart IR Network Bullet Camera",
    "slug": "cp-unc-ta41zl4-mds-4mp-bullet",
    "modelNumber": "CP-UNC-TA41ZL4-MDS",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "High-performance 4 Megapixel outdoor network bullet camera featuring motorized varifocal lens, Starlight low-light sensitivity, and AI perimeter intrusion detection.",
    "specifications": {
      "Resolution": "4 Megapixel (2560 × 1440) @ 30fps",
      "Lens": "2.7mm–13.5mm Motorized Varifocal",
      "IR Distance": "Up to 60 Meters Smart IR",
      "Ingress Protection": "IP67 Weatherproof rating",
      "Smart Features": "Tripwire, Intrusion, Human & Vehicle filtering"
    },
    "images": [
      "/images/products/cp-bullet.jpg"
    ],
    "price": 6850,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 1
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-unc-da41l3-4mp-dome",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-UNC-DA41L3 4MP Full-Color Starlight Fixed Dome Camera",
    "slug": "cp-unc-da41l3-4mp-dome",
    "modelNumber": "CP-UNC-DA41L3",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "24/7 Full-Color dome surveillance camera with warm white LED supplemental lighting, built-in microphone for synchronized audio, and vandal-proof dome casing.",
    "specifications": {
      "Resolution": "4 MP (2688 × 1520)",
      "Lens": "2.8mm Fixed Aperture F1.0",
      "Night Vision": "Full Color 24/7 up to 30 Meters",
      "Audio": "Built-in High Sensitivity Microphone",
      "Protection": "IK10 Vandal-Resistant & IP67"
    },
    "images": [
      "/images/products/cp-dome.jpg"
    ],
    "price": 4950,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 2
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-unr-416t2-16ch-nvr",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-UNR-416T2-V2 16-Channel 4K Network Video Recorder (NVR)",
    "slug": "cp-unr-416t2-v2-16ch-nvr",
    "modelNumber": "CP-UNR-416T2-V2",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "16-Channel 4K Ultra HD H.265+ network video recorder supporting dual SATA drives up to 20TB, HDMI 4K output, and smart search playback.",
    "specifications": {
      "Channels": "16 IP Channels up to 8MP/4K resolution",
      "Storage": "2 SATA III ports (up to 20TB total)",
      "Incoming Bandwidth": "160 Mbps non-blocking",
      "Display Output": "1x HDMI (4K 3840×2160) + 1x VGA"
    },
    "images": [
      "/images/products/cp-nvr.jpg"
    ],
    "price": 14200,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 3
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-v34g-4g-pan-tilt-camera",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-V34G 4G Smart Wireless Pan-Tilt Cloud Camera",
    "slug": "cp-v34g-4g-pan-tilt-camera",
    "modelNumber": "CP-V34G",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "Standalone cellular 4G LTE PTZ camera for remote construction sites, agricultural fields, and warehouses without broadband connectivity.",
    "specifications": {
      "Connectivity": "4G LTE SIM Card Slot (Works with all Indian Telcos)",
      "Movement": "355° Horizontal Pan & 90° Vertical Tilt",
      "Night Vision": "Dual Light Mode (IR + White Spotlight)",
      "Audio": "Two-Way Intercom Audio Communication"
    },
    "images": [
      "/images/products/cp-ptz.jpg"
    ],
    "price": 3850,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 4
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-unp-e3321l20-32x-ptz",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-UNP-E3321L20-MS 32x 4K Ultra-HD Network IR PTZ Speed Dome Camera",
    "slug": "cp-unp-e3321l20-ms-32x-ptz",
    "modelNumber": "CP-UNP-E3321L20-MS",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "Heavy-duty industrial PTZ camera featuring 32x optical zoom, 200-meter laser IR night vision, and auto-tracking for highway and perimeter surveillance.",
    "specifications": {
      "Optical Zoom": "32x Optical Zoom (4.8mm–154mm)",
      "IR Distance": "Up to 200 Meters Intelligent Laser IR",
      "Speed": "Pan 300°/s & Tilt 200°/s High Speed",
      "Auto Tracking": "Deep Learning AI Object Auto-Tracking"
    },
    "images": [
      "/images/products/cp-ptz.jpg"
    ],
    "price": 42500,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 5
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-vpa-tc741-door-phone",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-VPA-TC741 7-inch Smart IP Video Door Phone & Access Terminal",
    "slug": "cp-vpa-tc741-ip-video-door-phone",
    "modelNumber": "CP-VPA-TC741",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "Modern capacitive touchscreen indoor monitor with IP doorbell integration, RFID keyfob access control, and mobile app call forwarding.",
    "specifications": {
      "Screen": "7-inch Capacitive Color Touchscreen (1024×600)",
      "Integration": "Supports up to 8 IP Cameras & 2 Door Stations",
      "Access Control": "RFID 13.56MHz Card / Keyfob Unlocking",
      "Power": "Standard PoE (802.3af) / 12V DC"
    },
    "images": [
      "/images/products/cp-dome.jpg"
    ],
    "price": 11900,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 6
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-unr-432t4-32ch-enterprise-nvr",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-UNR-432T4-V2 32-Channel 4K Enterprise AI Network Video Recorder",
    "slug": "cp-unr-432t4-v2-32ch-enterprise-nvr",
    "modelNumber": "CP-UNR-432T4-V2",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "Carrier-grade 32-channel AI network video recorder featuring 4 SATA bays up to 64TB, dual Gigabit LAN, and hardware face recognition analytics.",
    "specifications": {
      "Channels": "32 IP Channels up to 12MP resolution",
      "Storage": "4 SATA III Ports (up to 64TB total capacity)",
      "AI Processing": "Real-Time Facial Recognition & ANPR License Plate Ingestion",
      "Bandwidth": "384 Mbps Incoming Recording Throughput"
    },
    "images": [
      "/images/products/cp-nvr.jpg"
    ],
    "price": 32500,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 7
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-cp-e25a-2mp-wifi-camera",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "CP-E25A 2MP Smart Wi-Fi 360° Pan-Tilt Home Security Camera",
    "slug": "cp-e25a-2mp-wifi-camera",
    "modelNumber": "CP-E25A",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "Compact 360° coverage wireless indoor camera with human motion detection, privacy mode, SD card recording, and cloud backup.",
    "specifications": {
      "Resolution": "2 Megapixel Full HD 1080p",
      "Field of View": "360° Horizontal Pan & 90° Tilt",
      "Wireless": "2.4 GHz Wi-Fi (802.11b/g/n)",
      "Audio": "Built-in Mic & Speaker for Two-Way Audio"
    },
    "images": [
      "/images/products/cp-bullet.jpg"
    ],
    "price": 2150,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 8
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-nexfiber-ax3000-gigabit-ont",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "NexFiber Wi-Fi 6 AX3000 Dual-Band Gigabit ONT Router",
    "slug": "nexfiber-wifi6-ax3000-gigabit-ont",
    "modelNumber": "NEX-ONT-AX3000-PRO",
    "categoryId": "cat-nexalus-llp-fiber-internet",
    "categoryName": "Fiber Internet & Connectivity",
    "description": "Next-generation optical network terminal featuring dual-band Wi-Fi 6, 4 Gigabit Ethernet ports, and VoIP telephony for enterprise & home fiber broadband.",
    "specifications": {
      "Wireless": "Wi-Fi 6 AX3000 (2402 Mbps @ 5GHz + 574 Mbps @ 2.4GHz)",
      "Optical Interface": "GPON / EPON Auto-Sensing SC/APC Class B+",
      "LAN Ports": "4x 10/100/1000 Mbps Gigabit RJ45 Ports",
      "Voice": "1x RJ11 FXS VoIP Telephone Port"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 3650,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 1
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-nexmesh-ax3000-mesh-system",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "NexMesh AX3000 Whole-Home Tri-Band Wi-Fi 6 Mesh System (3-Pack)",
    "slug": "nexmesh-ax3000-mesh-system",
    "modelNumber": "NEX-MESH-AX3000",
    "categoryId": "cat-nexalus-llp-fiber-internet",
    "categoryName": "Fiber Internet & Connectivity",
    "description": "Seamless whole-property mesh Wi-Fi system covering up to 6,000 sq ft with unified SSID, 802.11k/v/r fast roaming, and parental control app.",
    "specifications": {
      "Coverage": "Up to 6,000 Sq. Ft. (550 m²)",
      "Capacity": "Up to 150+ Concurrent Connected Devices",
      "Backhaul": "Dedicated 5GHz High-Throughput Wireless & Ethernet Backhaul",
      "Security": "WPA3 Enterprise Encryption & Built-In Firewall"
    },
    "images": [
      "/images/products/wifi6-router.jpg"
    ],
    "price": 12400,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 2
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-nexfiber-xpon-gpon-modem",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "NexFiber Gigabit XPON / GPON Optical Fiber Bridge Modem (ONU)",
    "slug": "nexfiber-gigabit-xpon-gpon-modem",
    "modelNumber": "NEX-ONU-1GE",
    "categoryId": "cat-nexalus-llp-fiber-internet",
    "categoryName": "Fiber Internet & Connectivity",
    "description": "Compact ultra-reliable 1-Port Gigabit optical network unit (ONU) in bridge mode for seamless interconnection with third-party enterprise routers.",
    "specifications": {
      "Interface": "1x SC/UPC Fiber Port + 1x Gigabit Ethernet LAN",
      "Compatibility": "Olt Compatibility: Huawei, ZTE, Fiberhome, Syrotech",
      "Throughput": "1.25 Gbps Upstream / 2.5 Gbps Downstream GPON",
      "Power Consumption": "Ultra-Low < 3.5 Watts Energy Consumption"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 1150,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 3
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-nexfiber-ac1200-smart-router",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "NexFiber AC1200 Dual-Band Smart FTTH Home Wi-Fi Router",
    "slug": "nexfiber-ac1200-smart-ftth-router",
    "modelNumber": "NEX-RT-AC1200",
    "categoryId": "cat-nexalus-llp-fiber-internet",
    "categoryName": "Fiber Internet & Connectivity",
    "description": "Affordable high-performance dual-band wireless router with 4 high-gain 5dBi omnidirectional antennas and Beamforming technology.",
    "specifications": {
      "Speed": "AC1200 (867 Mbps @ 5GHz + 300 Mbps @ 2.4GHz)",
      "Antennas": "4x 5dBi External High-Gain Omni Antennas",
      "Modes": "Router Mode, Access Point (AP) Mode, Repeater Mode",
      "Management": "Web GUI & Cloud Mobile App Management"
    },
    "images": [
      "/images/products/wifi6-router.jpg"
    ],
    "price": 1850,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 4
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-nexboost-gigabit-extender",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "NexBoost Gigabit Dual-Band Wi-Fi 6 Range Extender & Repeater",
    "slug": "nexboost-gigabit-wifi6-range-extender",
    "modelNumber": "NEX-EXT-AX1800",
    "categoryId": "cat-nexalus-llp-fiber-internet",
    "categoryName": "Fiber Internet & Connectivity",
    "description": "Wall-plug Wi-Fi 6 range booster with Gigabit Ethernet port to eliminate signal dead zones in multi-story houses and corporate offices.",
    "specifications": {
      "Speed": "Dual-Band AX1800 (1201 Mbps @ 5GHz + 574 Mbps @ 2.4GHz)",
      "Port": "1x Gigabit RJ45 Port for Game Consoles & Smart TVs",
      "Indicator": "Smart Signal Strength LED Indicator for Optimal Placement",
      "Setup": "One-Touch WPS Pairing Setup Button"
    },
    "images": [
      "/images/products/wifi6-router.jpg"
    ],
    "price": 2650,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 5
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-nexfiber-ultra-25g-gateway",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "NexFiber Ultra-Gigabit 2.5G Wi-Fi 6 Multi-Gig Home Gateway",
    "slug": "nexfiber-ultra-25g-gateway",
    "modelNumber": "NEX-GW-2.5G-AX6000",
    "categoryId": "cat-nexalus-llp-fiber-internet",
    "categoryName": "Fiber Internet & Connectivity",
    "description": "Flagship multi-gig optical gateway with 2.5 Gbps WAN/LAN port, 6000 Mbps Wi-Fi 6 throughput, and 8 streams for high-speed fiber internet.",
    "specifications": {
      "Multi-Gig": "1x 2.5 Gbps Port + 4x 1 Gbps Gigabit Ports",
      "Speed": "AX6000 (4804 Mbps @ 5GHz + 1148 Mbps @ 2.4GHz)",
      "Streams": "8 Simultaneous Spatial Streams with 160MHz Channel Width",
      "Processor": "Quad-Core 2.0 GHz 64-Bit Enterprise Network Processor"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 8900,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 6
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-sophos-xgs-2100-firewall",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Sophos XGS 2100 Next-Gen Hardware Firewall & UTM Security Gateway",
    "slug": "sophos-xgs-2100-firewall",
    "modelNumber": "SOPHOS-XGS-2100",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "Dual-processor enterprise firewall appliance with dedicated Xstream Flow Processor, deep packet inspection, and SSL/TLS decryption.",
    "specifications": {
      "Firewall Throughput": "30,000 Mbps Raw Packet Processing",
      "Threat Protection": "1,250 Mbps Full Next-Gen Threat Inspection",
      "Interfaces": "8x GbE Copper + 2x SFP Fiber + 2x SFP+ 10GbE Slots",
      "Form Factor": "1U Standard 19-inch Rackmount Chassis"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 94000,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 1
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-itti-48p-l3-core-switch",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "ITTI 48-Port Gigabit Layer-3 Managed Core Switch with 4x 10G SFP+ Uplinks",
    "slug": "itti-48p-l3-core-switch",
    "modelNumber": "ITTI-SW-48G-4XG",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "Enterprise aggregation and campus core switch delivering wire-speed Layer-3 static routing, OSPF, BGP, and dual redundant hot-swap power supplies.",
    "specifications": {
      "Ports": "48x 10/100/1000Base-T Gigabit RJ45 Ports",
      "Uplinks": "4x 10G SFP+ Optical Uplinks (10 Gbps per slot)",
      "Switching Capacity": "176 Gbps Non-Blocking Wire Speed",
      "Redundancy": "1+1 Dual AC Hot-Swappable Power Supply Bays"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 48500,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 2
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-itti-24p-fiber-liu-panel",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "ITTI 24-Port 19-inch Rackmount Fiber Optic LIU Patch Panel (SC Duplex)",
    "slug": "itti-24p-fiber-liu-panel",
    "modelNumber": "ITTI-LIU-24P-SC",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "1U slide-out rackmount optical distribution enclosure with splice trays, pigtail management rings, and interchangeable adapter faceplates.",
    "specifications": {
      "Port Density": "24-Port SC Duplex (Supports up to 48 Fiber Cores)",
      "Material": "High-Grade Cold Rolled Steel with Powder Coating",
      "Splice Trays": "2x Integrated 24-Fiber Heat-Shrink Splice Trays",
      "Mounting": "19-inch Standard Server Rackmount 1U Height"
    },
    "images": [
      "/images/products/server-rack.jpg"
    ],
    "price": 3450,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 3
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-itti-24u-server-cabinet",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "ITTI 24U Floor Standing Enterprise Server Rack Cabinet (600x800mm)",
    "slug": "itti-24u-server-cabinet",
    "modelNumber": "ITTI-RC-24U-6080",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "Heavy-duty welded steel server rack enclosure with perforated mesh doors, key-locking side panels, dual high-flow cooling fans, and 800kg load rating.",
    "specifications": {
      "Dimensions": "600mm Width × 800mm Depth × 24U Height (approx 1200mm)",
      "Load Capacity": "Up to 800 kg Static Equipment Weight Capacity",
      "Cooling": "Top Roof Integrated Dual High-CFM Exhaust Fans",
      "Security": "Key-Locking Front Toughened Glass/Mesh Door & Side Panels"
    },
    "images": [
      "/images/products/server-rack.jpg"
    ],
    "price": 19800,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 4
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-itti-305m-cat6a-cable-drum",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "ITTI 305-Meter 10Gbps Shielded Cat6A STP Pure Copper Network Cable Drum",
    "slug": "itti-305m-cat6a-cable-drum",
    "modelNumber": "ITTI-CBL-CAT6A-305M",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "100% Solid electrolytic bare copper 23 AWG 4-pair shielded cable certified for 10 Gigabit Ethernet data transmissions up to 500 MHz.",
    "specifications": {
      "Conductor": "23 AWG Solid Bare Oxygen-Free Copper (OFC)",
      "Shielding": "Individual Aluminum Foil Shielding + Drain Wire (F/UTP)",
      "Bandwidth": "500 MHz Frequency Tested up to 10 Gbps Ethernet",
      "Jacket": "LSZH Low Smoke Zero Halogen Flame Retardant"
    },
    "images": [
      "/images/products/cat6-cable.jpg"
    ],
    "price": 8900,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 5
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-itti-nexgate-24p-poe-switch",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "ITTI NexGate 24-Port Gigabit Smart Managed PoE+ Switch",
    "slug": "itti-nexgate-24p-poe-switch",
    "modelNumber": "ITTI-NX-24P-POE",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "24-Port Gigabit PoE+ switch delivering up to 30W per port with 370W total power budget, 2 SFP optical uplinks, and VLAN port isolation.",
    "specifications": {
      "PoE Ports": "24x 10/100/1000 Mbps 802.3at/af PoE+ RJ45 Ports",
      "Total Budget": "370 Watts Total Intelligent Power Budget",
      "Uplinks": "2x 1.25G Gigabit SFP Optical Fiber Slots",
      "Surge Protection": "6kV Lightning & Power Surge Protection"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 16800,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 6
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-itti-nexrack-9u-cabinet",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "ITTI NexRack 9U Wall Mount Enterprise Networking Server Cabinet",
    "slug": "itti-nexrack-9u-cabinet",
    "modelNumber": "ITTI-RC-9U-5545",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "Sturdy wall-mounted equipment enclosure for branch offices, floor distribution points, and CCTV NVR recording installations.",
    "specifications": {
      "Dimensions": "550mm Width × 450mm Depth × 9U Height",
      "Construction": "Toughened Smoked Glass Front Door with Lock",
      "Load Capacity": "Up to 60 kg Wall-Mounted Equipment Capacity",
      "Accessories": "Includes 1x Top Exhaust Fan & 1x PDU Mounting Bracket"
    },
    "images": [
      "/images/products/server-rack.jpg"
    ],
    "price": 4850,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 7
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-itti-nexoptic-10g-transceiver",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "ITTI NexOptic 10G SFP+ Optical Transceiver & Media Module",
    "slug": "itti-nexoptic-10g-transceiver",
    "modelNumber": "ITTI-SFP-10G-LR",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "Hot-pluggable single-mode 10 Gigabit fiber optical transceiver module for high-throughput enterprise backbone campus links up to 10 kilometers.",
    "specifications": {
      "Data Rate": "10 Gbps (10GBASE-LR)",
      "Wavelength": "1310nm Single-Mode Fiber",
      "Distance": "Up to 10 km reach",
      "Compatibility": "MSA Compliant, Cisco / Mikrotik / Ubiquiti supported"
    },
    "images": [
      "/images/products/sfp-transceiver.jpg"
    ],
    "price": 2450,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 8
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-ai-4k-surveillance-dome",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Nexalus 4K Ultra-HD AI Network CCTV Surveillance Dome Camera",
    "slug": "nex-4k-ai-cctv-dome",
    "modelNumber": "NEX-CCTV-4K-DOME",
    "categoryId": "cat-nexalus-llp-cctv-surveillance",
    "categoryName": "CCTV Surveillance",
    "description": "Commercial 4K Ultra-HD surveillance dome camera with Starlight full-color night vision, AI tripwire perimeter detection, built-in mic, and motorized optical zoom.",
    "specifications": {
      "Resolution": "4K Ultra-HD (3840 × 2160) @ 30fps",
      "Night Vision": "Starlight Full Color up to 40m",
      "Protection": "IP67 Weatherproof & IK10 Vandal-Proof"
    },
    "images": [
      "/images/products/cp-dome.jpg"
    ],
    "price": 5400
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-24p-gigabit-managed-poe-switch",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Nexalus Enterprise 24-Port Gigabit Managed PoE+ Switch & Router",
    "slug": "nex-24p-gigabit-poe-switch",
    "modelNumber": "NEX-NET-24POE-L3",
    "categoryId": "cat-nexalus-llp-enterprise-networking",
    "categoryName": "Enterprise IT Networking",
    "description": "High-bandwidth 24-Port Gigabit Managed Layer-3 PoE+ switch with 4x 10G SFP+ uplinks, 370W total PoE budget, and enterprise VLAN routing for CCTV & IT networks.",
    "specifications": {
      "Ports": "24x 10/100/1000 Mbps RJ45 PoE+ ports",
      "Uplinks": "4x 10G SFP+ optical fiber uplink slots",
      "PoE Power Budget": "370 Watts total high-capacity power"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 18500
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-llp-industrial-cat6a-splicing-hardware",
    "brandId": "nexalus",
    "companyId": "nexalus-llp",
    "name": "Nexalus Industrial Electronics Material & Cat6A Splicing Hardware Drum",
    "slug": "nex-electronics-material-cat6a",
    "modelNumber": "NEX-ELEC-CAT6A-305M",
    "categoryId": "cat-nexalus-llp-turnkey-infrastructure",
    "categoryName": "Turnkey IT & Security Infrastructure",
    "description": "Pure oxygen-free copper 305m Cat6A shielded twisted pair cable drum with industrial termination accessories, RJ45 modular jacks, and installation splicing kits.",
    "specifications": {
      "Material": "100% Solid Bare Electrolytic Copper (23 AWG)",
      "Bandwidth": "500 MHz certified up to 10 Gbps",
      "Length": "305 Meters (1000 ft) pull-box drum"
    },
    "images": [
      "/images/products/cat6-cable.jpg"
    ],
    "price": 8900
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-turnkey-optical-fiber-backbone",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Turnkey Optical Fiber Backbone & Campus Network Architecture",
    "slug": "turnkey-optical-fiber-backbone-campus",
    "modelNumber": "NEX-CORP-FTTH-BB",
    "categoryId": "cat-nexalus-electronics",
    "categoryName": "Structured Cabling & Hardware",
    "description": "Enterprise turnkey fiber optical backbone installation with 10G optical uplinks, fusion splicing, and centralized patch room distribution.",
    "specifications": {
      "Optical Core": "12/24-Core Single Mode Outdoor Armored Fiber",
      "Bandwidth": "Up to 10 Gbps SFP+ Non-Blocking Backplane",
      "Deployment": "Commercial Complexes, Industrial Parks & Campuses",
      "SLA Support": "24/7 Dedicated Network Operation Center (NOC)"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 65000,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-enterprise-surveillance-command-center",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Enterprise Integrated Surveillance & Security Command Center Fabric",
    "slug": "enterprise-surveillance-command-center-fabric",
    "modelNumber": "NEX-CORP-SEC-CMD",
    "categoryId": "cat-nexalus-electronics",
    "categoryName": "Structured Cabling & Hardware",
    "description": "High-availability unified security fabric connecting multi-facility 4K CCTV surveillance feeds to a centralized monitoring and AI analytics hub.",
    "specifications": {
      "Capacity": "64 to 128 Channels 4K Real-Time Stream Ingestion",
      "Redundancy": "Dual Hot-Swappable Enterprise Power Supplies & RAID-6",
      "Analytics": "Perimeter Intrusion, License Plate Recognition & Facial AI",
      "Integration": "Unified Cloud Mobile + On-Premises Monitoring Console"
    },
    "images": [
      "/images/products/cp-nvr.jpg"
    ],
    "price": 115000,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-high-density-cat6a-cabling-system",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "High-Density Structured Cat6A Pure Copper Cabling System",
    "slug": "high-density-structured-cat6a-cabling-system",
    "modelNumber": "NEX-CORP-CAT6A-HD",
    "categoryId": "cat-nexalus-electronics",
    "categoryName": "Structured Cabling & Hardware",
    "description": "100% solid oxygen-free copper 10-Gigabit certified Cat6A cabling infrastructure with industrial keystones, 48-port patch panels, and Fluke channel certification.",
    "specifications": {
      "Rating": "TIA/EIA 568-C.2 Cat6A 10G Standard (500 MHz)",
      "Jacket": "Low Smoke Zero Halogen (LSZH) Fire Retardant",
      "Warranty": "25-Year Performance & Component Warranty"
    },
    "images": [
      "/images/products/cat6-cable.jpg"
    ],
    "price": 24500,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-unc-ta41zl4-4mp-bullet",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-UNC-TA41ZL4-MDS 4MP Smart IR Network Bullet Camera",
    "slug": "cp-unc-ta41zl4-mds-4mp-bullet",
    "modelNumber": "CP-UNC-TA41ZL4-MDS",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "High-performance 4 Megapixel outdoor network bullet camera featuring motorized varifocal lens, Starlight low-light sensitivity, and AI perimeter intrusion detection.",
    "specifications": {
      "Resolution": "4 Megapixel (2560 × 1440) @ 30fps",
      "Lens": "2.7mm–13.5mm Motorized Varifocal",
      "IR Distance": "Up to 60 Meters Smart IR",
      "Ingress Protection": "IP67 Weatherproof rating",
      "Smart Features": "Tripwire, Intrusion, Human & Vehicle filtering"
    },
    "images": [
      "/images/products/cp-bullet.jpg"
    ],
    "price": 6850,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 1,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-unc-da41l3-4mp-dome",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-UNC-DA41L3 4MP Full-Color Starlight Fixed Dome Camera",
    "slug": "cp-unc-da41l3-4mp-dome",
    "modelNumber": "CP-UNC-DA41L3",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "24/7 Full-Color dome surveillance camera with warm white LED supplemental lighting, built-in microphone for synchronized audio, and vandal-proof dome casing.",
    "specifications": {
      "Resolution": "4 MP (2688 × 1520)",
      "Lens": "2.8mm Fixed Aperture F1.0",
      "Night Vision": "Full Color 24/7 up to 30 Meters",
      "Audio": "Built-in High Sensitivity Microphone",
      "Protection": "IK10 Vandal-Resistant & IP67"
    },
    "images": [
      "/images/products/cp-dome.jpg"
    ],
    "price": 4950,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 2,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-unr-416t2-16ch-nvr",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-UNR-416T2-V2 16-Channel 4K Network Video Recorder (NVR)",
    "slug": "cp-unr-416t2-v2-16ch-nvr",
    "modelNumber": "CP-UNR-416T2-V2",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "16-Channel 4K Ultra HD H.265+ network video recorder supporting dual SATA drives up to 20TB, HDMI 4K output, and smart search playback.",
    "specifications": {
      "Channels": "16 IP Channels up to 8MP/4K resolution",
      "Storage": "2 SATA III ports (up to 20TB total)",
      "Incoming Bandwidth": "160 Mbps non-blocking",
      "Display Output": "1x HDMI (4K 3840×2160) + 1x VGA"
    },
    "images": [
      "/images/products/cp-nvr.jpg"
    ],
    "price": 14200,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 3,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-v34g-4g-pan-tilt-camera",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-V34G 4G Smart Wireless Pan-Tilt Cloud Camera",
    "slug": "cp-v34g-4g-pan-tilt-camera",
    "modelNumber": "CP-V34G",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "Standalone cellular 4G LTE PTZ camera for remote construction sites, agricultural fields, and warehouses without broadband connectivity.",
    "specifications": {
      "Connectivity": "4G LTE SIM Card Slot (Works with all Indian Telcos)",
      "Movement": "355° Horizontal Pan & 90° Vertical Tilt",
      "Night Vision": "Dual Light Mode (IR + White Spotlight)",
      "Audio": "Two-Way Intercom Audio Communication"
    },
    "images": [
      "/images/products/cp-ptz.jpg"
    ],
    "price": 3850,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 4,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-unp-e3321l20-32x-ptz",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-UNP-E3321L20-MS 32x 4K Ultra-HD Network IR PTZ Speed Dome Camera",
    "slug": "cp-unp-e3321l20-ms-32x-ptz",
    "modelNumber": "CP-UNP-E3321L20-MS",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "Heavy-duty industrial PTZ camera featuring 32x optical zoom, 200-meter laser IR night vision, and auto-tracking for highway and perimeter surveillance.",
    "specifications": {
      "Optical Zoom": "32x Optical Zoom (4.8mm–154mm)",
      "IR Distance": "Up to 200 Meters Intelligent Laser IR",
      "Speed": "Pan 300°/s & Tilt 200°/s High Speed",
      "Auto Tracking": "Deep Learning AI Object Auto-Tracking"
    },
    "images": [
      "/images/products/cp-ptz.jpg"
    ],
    "price": 42500,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 5,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-vpa-tc741-door-phone",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-VPA-TC741 7-inch Smart IP Video Door Phone & Access Terminal",
    "slug": "cp-vpa-tc741-ip-video-door-phone",
    "modelNumber": "CP-VPA-TC741",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "Modern capacitive touchscreen indoor monitor with IP doorbell integration, RFID keyfob access control, and mobile app call forwarding.",
    "specifications": {
      "Screen": "7-inch Capacitive Color Touchscreen (1024×600)",
      "Integration": "Supports up to 8 IP Cameras & 2 Door Stations",
      "Access Control": "RFID 13.56MHz Card / Keyfob Unlocking",
      "Power": "Standard PoE (802.3af) / 12V DC"
    },
    "images": [
      "/images/products/cp-dome.jpg"
    ],
    "price": 11900,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 6,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-unr-432t4-32ch-enterprise-nvr",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-UNR-432T4-V2 32-Channel 4K Enterprise AI Network Video Recorder",
    "slug": "cp-unr-432t4-v2-32ch-enterprise-nvr",
    "modelNumber": "CP-UNR-432T4-V2",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "Carrier-grade 32-channel AI network video recorder featuring 4 SATA bays up to 64TB, dual Gigabit LAN, and hardware face recognition analytics.",
    "specifications": {
      "Channels": "32 IP Channels up to 12MP resolution",
      "Storage": "4 SATA III Ports (up to 64TB total capacity)",
      "AI Processing": "Real-Time Facial Recognition & ANPR License Plate Ingestion",
      "Bandwidth": "384 Mbps Incoming Recording Throughput"
    },
    "images": [
      "/images/products/cp-nvr.jpg"
    ],
    "price": 32500,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 7,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-cp-e25a-2mp-wifi-camera",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "CP-E25A 2MP Smart Wi-Fi 360° Pan-Tilt Home Security Camera",
    "slug": "cp-e25a-2mp-wifi-camera",
    "modelNumber": "CP-E25A",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "Compact 360° coverage wireless indoor camera with human motion detection, privacy mode, SD card recording, and cloud backup.",
    "specifications": {
      "Resolution": "2 Megapixel Full HD 1080p",
      "Field of View": "360° Horizontal Pan & 90° Tilt",
      "Wireless": "2.4 GHz Wi-Fi (802.11b/g/n)",
      "Audio": "Built-in Mic & Speaker for Two-Way Audio"
    },
    "images": [
      "/images/products/cp-bullet.jpg"
    ],
    "price": 2150,
    "parentShowcase": "cctv",
    "parentShowcaseOrder": 8,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-nexfiber-ax3000-gigabit-ont",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "NexFiber Wi-Fi 6 AX3000 Dual-Band Gigabit ONT Router",
    "slug": "nexfiber-wifi6-ax3000-gigabit-ont",
    "modelNumber": "NEX-ONT-AX3000-PRO",
    "categoryId": "cat-nexalus-internet",
    "categoryName": "High-Speed Fiber Internet & Routers",
    "description": "Next-generation optical network terminal featuring dual-band Wi-Fi 6, 4 Gigabit Ethernet ports, and VoIP telephony for enterprise & home fiber broadband.",
    "specifications": {
      "Wireless": "Wi-Fi 6 AX3000 (2402 Mbps @ 5GHz + 574 Mbps @ 2.4GHz)",
      "Optical Interface": "GPON / EPON Auto-Sensing SC/APC Class B+",
      "LAN Ports": "4x 10/100/1000 Mbps Gigabit RJ45 Ports",
      "Voice": "1x RJ11 FXS VoIP Telephone Port"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 3650,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 1,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-nexmesh-ax3000-mesh-system",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "NexMesh AX3000 Whole-Home Tri-Band Wi-Fi 6 Mesh System (3-Pack)",
    "slug": "nexmesh-ax3000-mesh-system",
    "modelNumber": "NEX-MESH-AX3000",
    "categoryId": "cat-nexalus-internet",
    "categoryName": "High-Speed Fiber Internet & Routers",
    "description": "Seamless whole-property mesh Wi-Fi system covering up to 6,000 sq ft with unified SSID, 802.11k/v/r fast roaming, and parental control app.",
    "specifications": {
      "Coverage": "Up to 6,000 Sq. Ft. (550 m²)",
      "Capacity": "Up to 150+ Concurrent Connected Devices",
      "Backhaul": "Dedicated 5GHz High-Throughput Wireless & Ethernet Backhaul",
      "Security": "WPA3 Enterprise Encryption & Built-In Firewall"
    },
    "images": [
      "/images/products/wifi6-router.jpg"
    ],
    "price": 12400,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 2,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-nexfiber-xpon-gpon-modem",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "NexFiber Gigabit XPON / GPON Optical Fiber Bridge Modem (ONU)",
    "slug": "nexfiber-gigabit-xpon-gpon-modem",
    "modelNumber": "NEX-ONU-1GE",
    "categoryId": "cat-nexalus-internet",
    "categoryName": "High-Speed Fiber Internet & Routers",
    "description": "Compact ultra-reliable 1-Port Gigabit optical network unit (ONU) in bridge mode for seamless interconnection with third-party enterprise routers.",
    "specifications": {
      "Interface": "1x SC/UPC Fiber Port + 1x Gigabit Ethernet LAN",
      "Compatibility": "Olt Compatibility: Huawei, ZTE, Fiberhome, Syrotech",
      "Throughput": "1.25 Gbps Upstream / 2.5 Gbps Downstream GPON",
      "Power Consumption": "Ultra-Low < 3.5 Watts Energy Consumption"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 1150,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 3,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-nexfiber-ac1200-smart-router",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "NexFiber AC1200 Dual-Band Smart FTTH Home Wi-Fi Router",
    "slug": "nexfiber-ac1200-smart-ftth-router",
    "modelNumber": "NEX-RT-AC1200",
    "categoryId": "cat-nexalus-internet",
    "categoryName": "High-Speed Fiber Internet & Routers",
    "description": "Affordable high-performance dual-band wireless router with 4 high-gain 5dBi omnidirectional antennas and Beamforming technology.",
    "specifications": {
      "Speed": "AC1200 (867 Mbps @ 5GHz + 300 Mbps @ 2.4GHz)",
      "Antennas": "4x 5dBi External High-Gain Omni Antennas",
      "Modes": "Router Mode, Access Point (AP) Mode, Repeater Mode",
      "Management": "Web GUI & Cloud Mobile App Management"
    },
    "images": [
      "/images/products/wifi6-router.jpg"
    ],
    "price": 1850,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 4,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-nexboost-gigabit-extender",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "NexBoost Gigabit Dual-Band Wi-Fi 6 Range Extender & Repeater",
    "slug": "nexboost-gigabit-wifi6-range-extender",
    "modelNumber": "NEX-EXT-AX1800",
    "categoryId": "cat-nexalus-internet",
    "categoryName": "High-Speed Fiber Internet & Routers",
    "description": "Wall-plug Wi-Fi 6 range booster with Gigabit Ethernet port to eliminate signal dead zones in multi-story houses and corporate offices.",
    "specifications": {
      "Speed": "Dual-Band AX1800 (1201 Mbps @ 5GHz + 574 Mbps @ 2.4GHz)",
      "Port": "1x Gigabit RJ45 Port for Game Consoles & Smart TVs",
      "Indicator": "Smart Signal Strength LED Indicator for Optimal Placement",
      "Setup": "One-Touch WPS Pairing Setup Button"
    },
    "images": [
      "/images/products/wifi6-router.jpg"
    ],
    "price": 2650,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 5,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-nexfiber-ultra-25g-gateway",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "NexFiber Ultra-Gigabit 2.5G Wi-Fi 6 Multi-Gig Home Gateway",
    "slug": "nexfiber-ultra-25g-gateway",
    "modelNumber": "NEX-GW-2.5G-AX6000",
    "categoryId": "cat-nexalus-internet",
    "categoryName": "High-Speed Fiber Internet & Routers",
    "description": "Flagship multi-gig optical gateway with 2.5 Gbps WAN/LAN port, 6000 Mbps Wi-Fi 6 throughput, and 8 streams for high-speed fiber internet.",
    "specifications": {
      "Multi-Gig": "1x 2.5 Gbps Port + 4x 1 Gbps Gigabit Ports",
      "Speed": "AX6000 (4804 Mbps @ 5GHz + 1148 Mbps @ 2.4GHz)",
      "Streams": "8 Simultaneous Spatial Streams with 160MHz Channel Width",
      "Processor": "Quad-Core 2.0 GHz 64-Bit Enterprise Network Processor"
    },
    "images": [
      "/images/products/fiber-ont.jpg"
    ],
    "price": 8900,
    "parentShowcase": "fiber",
    "parentShowcaseOrder": 6,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-sophos-xgs-2100-firewall",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Sophos XGS 2100 Next-Gen Hardware Firewall & UTM Security Gateway",
    "slug": "sophos-xgs-2100-firewall",
    "modelNumber": "SOPHOS-XGS-2100",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "Dual-processor enterprise firewall appliance with dedicated Xstream Flow Processor, deep packet inspection, and SSL/TLS decryption.",
    "specifications": {
      "Firewall Throughput": "30,000 Mbps Raw Packet Processing",
      "Threat Protection": "1,250 Mbps Full Next-Gen Threat Inspection",
      "Interfaces": "8x GbE Copper + 2x SFP Fiber + 2x SFP+ 10GbE Slots",
      "Form Factor": "1U Standard 19-inch Rackmount Chassis"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 94000,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 1,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-itti-48p-l3-core-switch",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "ITTI 48-Port Gigabit Layer-3 Managed Core Switch with 4x 10G SFP+ Uplinks",
    "slug": "itti-48p-l3-core-switch",
    "modelNumber": "ITTI-SW-48G-4XG",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "Enterprise aggregation and campus core switch delivering wire-speed Layer-3 static routing, OSPF, BGP, and dual redundant hot-swap power supplies.",
    "specifications": {
      "Ports": "48x 10/100/1000Base-T Gigabit RJ45 Ports",
      "Uplinks": "4x 10G SFP+ Optical Uplinks (10 Gbps per slot)",
      "Switching Capacity": "176 Gbps Non-Blocking Wire Speed",
      "Redundancy": "1+1 Dual AC Hot-Swappable Power Supply Bays"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 48500,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 2,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-itti-24p-fiber-liu-panel",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "ITTI 24-Port 19-inch Rackmount Fiber Optic LIU Patch Panel (SC Duplex)",
    "slug": "itti-24p-fiber-liu-panel",
    "modelNumber": "ITTI-LIU-24P-SC",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "1U slide-out rackmount optical distribution enclosure with splice trays, pigtail management rings, and interchangeable adapter faceplates.",
    "specifications": {
      "Port Density": "24-Port SC Duplex (Supports up to 48 Fiber Cores)",
      "Material": "High-Grade Cold Rolled Steel with Powder Coating",
      "Splice Trays": "2x Integrated 24-Fiber Heat-Shrink Splice Trays",
      "Mounting": "19-inch Standard Server Rackmount 1U Height"
    },
    "images": [
      "/images/products/server-rack.jpg"
    ],
    "price": 3450,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 3,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-itti-24u-server-cabinet",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "ITTI 24U Floor Standing Enterprise Server Rack Cabinet (600x800mm)",
    "slug": "itti-24u-server-cabinet",
    "modelNumber": "ITTI-RC-24U-6080",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "Heavy-duty welded steel server rack enclosure with perforated mesh doors, key-locking side panels, dual high-flow cooling fans, and 800kg load rating.",
    "specifications": {
      "Dimensions": "600mm Width × 800mm Depth × 24U Height (approx 1200mm)",
      "Load Capacity": "Up to 800 kg Static Equipment Weight Capacity",
      "Cooling": "Top Roof Integrated Dual High-CFM Exhaust Fans",
      "Security": "Key-Locking Front Toughened Glass/Mesh Door & Side Panels"
    },
    "images": [
      "/images/products/server-rack.jpg"
    ],
    "price": 19800,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 4,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-itti-305m-cat6a-cable-drum",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "ITTI 305-Meter 10Gbps Shielded Cat6A STP Pure Copper Network Cable Drum",
    "slug": "itti-305m-cat6a-cable-drum",
    "modelNumber": "ITTI-CBL-CAT6A-305M",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "100% Solid electrolytic bare copper 23 AWG 4-pair shielded cable certified for 10 Gigabit Ethernet data transmissions up to 500 MHz.",
    "specifications": {
      "Conductor": "23 AWG Solid Bare Oxygen-Free Copper (OFC)",
      "Shielding": "Individual Aluminum Foil Shielding + Drain Wire (F/UTP)",
      "Bandwidth": "500 MHz Frequency Tested up to 10 Gbps Ethernet",
      "Jacket": "LSZH Low Smoke Zero Halogen Flame Retardant"
    },
    "images": [
      "/images/products/cat6-cable.jpg"
    ],
    "price": 8900,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 5,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-itti-nexgate-24p-poe-switch",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "ITTI NexGate 24-Port Gigabit Smart Managed PoE+ Switch",
    "slug": "itti-nexgate-24p-poe-switch",
    "modelNumber": "ITTI-NX-24P-POE",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "24-Port Gigabit PoE+ switch delivering up to 30W per port with 370W total power budget, 2 SFP optical uplinks, and VLAN port isolation.",
    "specifications": {
      "PoE Ports": "24x 10/100/1000 Mbps 802.3at/af PoE+ RJ45 Ports",
      "Total Budget": "370 Watts Total Intelligent Power Budget",
      "Uplinks": "2x 1.25G Gigabit SFP Optical Fiber Slots",
      "Surge Protection": "6kV Lightning & Power Surge Protection"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 16800,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 6,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-itti-nexrack-9u-cabinet",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "ITTI NexRack 9U Wall Mount Enterprise Networking Server Cabinet",
    "slug": "itti-nexrack-9u-cabinet",
    "modelNumber": "ITTI-RC-9U-5545",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "Sturdy wall-mounted equipment enclosure for branch offices, floor distribution points, and CCTV NVR recording installations.",
    "specifications": {
      "Dimensions": "550mm Width × 450mm Depth × 9U Height",
      "Construction": "Toughened Smoked Glass Front Door with Lock",
      "Load Capacity": "Up to 60 kg Wall-Mounted Equipment Capacity",
      "Accessories": "Includes 1x Top Exhaust Fan & 1x PDU Mounting Bracket"
    },
    "images": [
      "/images/products/server-rack.jpg"
    ],
    "price": 4850,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 7,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-itti-nexoptic-10g-transceiver",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "ITTI NexOptic 10G SFP+ Optical Transceiver & Media Module",
    "slug": "itti-nexoptic-10g-transceiver",
    "modelNumber": "ITTI-SFP-10G-LR",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "Hot-pluggable single-mode 10 Gigabit fiber optical transceiver module for high-throughput enterprise backbone campus links up to 10 kilometers.",
    "specifications": {
      "Data Rate": "10 Gbps (10GBASE-LR)",
      "Wavelength": "1310nm Single-Mode Fiber",
      "Distance": "Up to 10 km reach",
      "Compatibility": "MSA Compliant, Cisco / Mikrotik / Ubiquiti supported"
    },
    "images": [
      "/images/products/sfp-transceiver.jpg"
    ],
    "price": 2450,
    "parentShowcase": "networking",
    "parentShowcaseOrder": 8,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-ai-4k-surveillance-dome",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Nexalus 4K Ultra-HD AI Network CCTV Surveillance Dome Camera",
    "slug": "nex-4k-ai-cctv-dome",
    "modelNumber": "NEX-CCTV-4K-DOME",
    "categoryId": "cat-nexalus-cctv",
    "categoryName": "AI CCTV & Surveillance Systems",
    "description": "Commercial 4K Ultra-HD surveillance dome camera with Starlight full-color night vision, AI tripwire perimeter detection, built-in mic, and motorized optical zoom.",
    "specifications": {
      "Resolution": "4K Ultra-HD (3840 × 2160) @ 30fps",
      "Night Vision": "Starlight Full Color up to 40m",
      "Protection": "IP67 Weatherproof & IK10 Vandal-Proof"
    },
    "images": [
      "/images/products/cp-dome.jpg"
    ],
    "price": 5400,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-24p-gigabit-managed-poe-switch",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Nexalus Enterprise 24-Port Gigabit Managed PoE+ Switch & Router",
    "slug": "nex-24p-gigabit-poe-switch",
    "modelNumber": "NEX-NET-24POE-L3",
    "categoryId": "cat-nexalus-networking",
    "categoryName": "Enterprise Networking & Switches",
    "description": "High-bandwidth 24-Port Gigabit Managed Layer-3 PoE+ switch with 4x 10G SFP+ uplinks, 370W total PoE budget, and enterprise VLAN routing for CCTV & IT networks.",
    "specifications": {
      "Ports": "24x 10/100/1000 Mbps RJ45 PoE+ ports",
      "Uplinks": "4x 10G SFP+ optical fiber uplink slots",
      "PoE Power Budget": "370 Watts total high-capacity power"
    },
    "images": [
      "/images/products/poe-switch.jpg"
    ],
    "price": 18500,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": false,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-nexalus-industrial-cat6a-splicing-hardware",
    "brandId": "nexalus-innovations",
    "companyId": "nexalus",
    "name": "Nexalus Industrial Electronics Material & Cat6A Splicing Hardware Drum",
    "slug": "nex-electronics-material-cat6a",
    "modelNumber": "NEX-ELEC-CAT6A-305M",
    "categoryId": "cat-nexalus-electronics",
    "categoryName": "Structured Cabling & Hardware",
    "description": "Pure oxygen-free copper 305m Cat6A shielded twisted pair cable drum with industrial termination accessories, RJ45 modular jacks, and installation splicing kits.",
    "specifications": {
      "Material": "100% Solid Bare Electrolytic Copper (23 AWG)",
      "Bandwidth": "500 MHz certified up to 10 Gbps",
      "Length": "305 Meters (1000 ft) pull-box drum"
    },
    "images": [
      "/images/products/cat6-cable.jpg"
    ],
    "price": 8900,
    "companyName": "Nexalus Innovations"
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-am-packaged-water-20l-jar",
    "brandId": "am-distributors",
    "companyId": "am",
    "name": "Packaged Mineral Water 20-Litre Hermetic Dispenser Jar",
    "slug": "am-packaged-water-20l-jar",
    "modelNumber": "AM-WATER-20L-CAN",
    "categoryId": "cat-am-water",
    "categoryName": "Packaged Mineral Water (Chiplun)",
    "description": "Hygienically bottled 20-litre natural mineral water dispenser jar with tamper-evident seal. Daily morning doorstep route delivery across Chiplun city and surrounding industrial areas.",
    "specifications": {
      "Volume": "20 Litre Heavy-Duty Food Grade Jar",
      "Quality": "Bacteriologically Tested, Pure Mineral Balance",
      "Doorstep Routes": "Chiplun Town, Khed, Guhagar & Industrial Zones",
      "Cleaning Cycle": "Automated High-Pressure Steam Washed"
    },
    "images": [
      "/images/products/am-water-jar-20l.jpg",
      "/images/products/am-water-bottles-retail.jpg"
    ],
    "price": 85
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-am-ice-cream-commercial-assortment",
    "brandId": "am-distributors",
    "companyId": "am",
    "name": "Commercial Ice Cream Assortment (Bulk Tubs, Cones & Bars)",
    "slug": "am-ice-cream-commercial-assortment",
    "modelNumber": "AM-ICECREAM-COLD-CHAIN",
    "categoryId": "cat-am-icecream",
    "categoryName": "Ice Cream Distribution",
    "description": "Complete commercial ice cream range distributed via certified -18°C refrigerated trucks. Supplies retail freezer cabinets, banquet halls, hotels, and restaurants in Chiplun.",
    "specifications": {
      "Cold Chain": "-18°C Insulated & Refrigerated Fleet",
      "Product Types": "Bulk 5L Tubs, Premium Waffle Cones, Chocobars",
      "Coverage": "Chiplun, Ratnagiri District & Konkan Belt"
    },
    "images": [
      "/images/products/am-icecream-tub.jpg",
      "/images/products/am-icecream-cones.jpg"
    ],
    "price": 360
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-am-pasteurized-fresh-milk-crates",
    "brandId": "am-distributors",
    "companyId": "am",
    "name": "Farm-Fresh Pasteurized Milk (500ml / 1L Daily Supply Crates)",
    "slug": "am-pasteurized-fresh-milk-crates",
    "modelNumber": "AM-DAIRY-MILK-CRATE",
    "categoryId": "cat-am-dairy",
    "categoryName": "Milk, Butter & All Dairy Products",
    "description": "Nutrient-rich, lab-tested pasteurized standardized cow and buffalo milk pouches packed in distribution crates. Daily 4:00 AM distribution fleet supply across Chiplun.",
    "specifications": {
      "Packs": "500ml & 1000ml Heat-Sealed Pouches (12/24 units per crate)",
      "Fat / SNF Content": "Standardized Fat 4.5%, SNF 8.5%",
      "Distribution Slot": "Daily Early Morning 4:00 AM – 7:00 AM"
    },
    "images": [
      "/images/products/am-fresh-milk-dairy.jpg",
      "/images/projects/real-warehouse-distribution.jpg"
    ],
    "price": 34
  },
  {
    "currency": "INR",
    "availability": "in_stock",
    "published": true,
    "featured": true,
    "createdAt": "2026-03-01T00:00:00.000Z",
    "updatedAt": "2026-03-01T00:00:00.000Z",
    "id": "prod-am-pure-butter-cheese-dairy-pack",
    "brandId": "am-distributors",
    "companyId": "am",
    "name": "Pure Churned Table Butter, Ghee & Processed Cheese Blocks",
    "slug": "am-pure-butter-cheese-dairy-pack",
    "modelNumber": "AM-DAIRY-BUTTER-CHEESE",
    "categoryId": "cat-am-dairy",
    "categoryName": "Milk, Butter & All Dairy Products",
    "description": "Golden table butter, pure cow ghee, and cheddar cheese blocks for institutional caterers, bakeries, cafes, and supermarkets throughout Chiplun and Konkan.",
    "specifications": {
      "Varieties": "Salted Table Butter (100g, 500g), Pure Desi Cow Ghee (1L)",
      "Cheese Blocks": "1kg & 2.5kg Processed Block Cheese",
      "Chilling Standard": "Maintained at 0°C to 4°C in Chiplun Cold Depot"
    },
    "images": [
      "/images/products/am-butter-block.jpg",
      "/images/products/am-cheese-block.jpg"
    ],
    "price": 275
  }
];

export const initialInternetPlans: InternetPlan[] = [
  {
    id: 'plan-60',
    brandId: 'one-broadband',
    name: '60 MBPS UNLIMITED DATA',
    slug: '60-mbps-unlimited-data',
    speed: '60 Mbps',
    speedNumeric: 60,
    originalPrice: 850,
    price: 600,
    billingPeriod: 'monthly',
    dataAllowance: 'Truly Unlimited',
    image: '/images/internet-plan-cable.jpg',
    includedFeatures: [
      '60 Mbps Symmetrical Download & Upload',
      'Truly Unlimited Data with Zero FUP Limit',
      'Dual-Band Wi-Fi Router Included',
      'Buffer-Free 1080p FHD Video Streaming',
      '24/7 Rapid Helpdesk Support'
    ],
    availability: 'active',
    popular: false,
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'plan-100',
    brandId: 'one-broadband',
    name: '100 MBPS UNLIMITED DATA',
    slug: '100-mbps-unlimited-data',
    speed: '100 Mbps',
    speedNumeric: 100,
    originalPrice: 1200,
    price: 1100,
    billingPeriod: 'monthly',
    dataAllowance: 'Truly Unlimited',
    image: '/images/internet-plan-cable.jpg',
    includedFeatures: [
      '100 Mbps Symmetrical Pure Optical Fiber',
      'Truly Unlimited Data with Zero FUP Limit',
      'High-Power Gigabit Wi-Fi Router Included',
      'Smooth 4K OTT Streaming on Multiple Devices',
      'Optimized for Work From Home & Video Calls'
    ],
    availability: 'active',
    popular: true,
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'plan-150',
    brandId: 'one-broadband',
    name: '150 MBPS UNLIMITED DATA',
    slug: '150-mbps-unlimited-data',
    speed: '150 Mbps',
    speedNumeric: 150,
    originalPrice: 1700,
    price: 1500,
    billingPeriod: 'monthly',
    dataAllowance: 'Truly Unlimited',
    image: '/images/internet-plan-cable.jpg',
    includedFeatures: [
      '150 Mbps Symmetrical High-Throughput Fiber',
      'Truly Unlimited Data with Zero FUP Limit',
      'Dual-Band Gigabit Wi-Fi Router Included',
      'Simultaneous Multi-User Ultra-HD Streaming',
      'Priority Network Fault Resolution SLA'
    ],
    availability: 'active',
    popular: false,
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'plan-200',
    brandId: 'one-broadband',
    name: '200 MBPS UNLIMITED DATA',
    slug: '200-mbps-unlimited-data',
    speed: '200 Mbps',
    speedNumeric: 200,
    originalPrice: 2300,
    price: 2000,
    billingPeriod: 'monthly',
    dataAllowance: 'Truly Unlimited',
    image: '/images/internet-plan-cable.jpg',
    includedFeatures: [
      '200 Mbps Blazing Fast Symmetrical Speed',
      'Truly Unlimited Data with Zero FUP Limit',
      'Next-Gen AC/AX Wi-Fi Router Included',
      'Low Ping for Online Gaming & Cloud Sync',
      'Zero Throttling During Peak Evening Hours'
    ],
    availability: 'active',
    popular: false,
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'plan-300',
    brandId: 'one-broadband',
    name: '300 MBPS UNLIMITED DATA',
    slug: '300-mbps-unlimited-data',
    speed: '300 Mbps',
    speedNumeric: 300,
    originalPrice: 3300,
    price: 3000,
    billingPeriod: 'monthly',
    dataAllowance: 'Truly Unlimited',
    image: '/images/internet-plan-cable.jpg',
    includedFeatures: [
      '300 Mbps Ultra-High Bandwidth Symmetrical Fiber',
      'Truly Unlimited Data with Zero FUP Limit',
      'Premium Wi-Fi 6 Router Included',
      'Ultra-Low Latency Peering for Gaming & Creators',
      'Dedicated 4-Hour Response SLA'
    ],
    availability: 'active',
    popular: true,
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'plan-500',
    brandId: 'one-broadband',
    name: '500 MBPS UNLIMITED DATA',
    slug: '500-mbps-unlimited-data',
    speed: '500 Mbps',
    speedNumeric: 500,
    originalPrice: 5500,
    price: 5000,
    billingPeriod: 'monthly',
    dataAllowance: 'Truly Unlimited',
    image: '/images/internet-plan-cable.jpg',
    includedFeatures: [
      '500 Mbps Enterprise-Class Fiber Throughput',
      'Truly Unlimited Data with Zero FUP Limit',
      'Dual-Band Wi-Fi 6 Mesh Hardware Included',
      'Ideal for Tech Studios, Villas & Heavy File Uploads',
      'Dedicated Priority Account Support Desk'
    ],
    availability: 'active',
    popular: false,
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'plan-1000',
    brandId: 'one-broadband',
    name: '1 GBPS UNLIMITED DATA',
    slug: '1-gbps-unlimited-data',
    speed: '1 Gbps (1000 Mbps)',
    speedNumeric: 1000,
    originalPrice: 16000,
    price: 12000,
    billingPeriod: 'monthly',
    dataAllowance: 'Enterprise Truly Unlimited',
    image: '/images/internet-plan-cable.jpg',
    includedFeatures: [
      '1000 Mbps Pure Optical Dedicated Gigabit Pipe',
      'Enterprise SLA Guarantee with 99.9% Uptime',
      'Enterprise Optical Terminal & Dual-WAN Hardware',
      'Static Public IPv4 Address Included',
      '24/7/365 Direct VIP NOC Desk Support'
    ],
    availability: 'active',
    popular: false,
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const initialBroadbandProviders: BroadbandProvider[] = [
  {
    id: 'airtel',
    name: 'Airtel',
    slug: 'airtel',
    description: 'Airtel Xstream Fiber broadband services offering high-speed connectivity and entertainment benefits.',
    enabled: true,
    displayOrder: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'bsnl',
    name: 'BSNL',
    slug: 'bsnl',
    description: 'BSNL Bharat Fiber broadband services delivering dependable nationwide optical fiber coverage.',
    enabled: true,
    displayOrder: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'railwire',
    name: 'RailWire',
    slug: 'railwire',
    description: 'RailWire broadband services powered by RailTel Corporation of India with expansive regional connectivity.',
    enabled: true,
    displayOrder: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const initialBroadbandPlans: BroadbandPlan[] = [
  {
    "id": "airtel-30mbps-6m",
    "companyScope": "nexalus",
    "providerName": "Airtel",
    "categoryLabel": "Airtel Long-Term Fiber",
    "isUnlimited": true,
    "currency": "INR",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "displayOrder": 1,
    "availability": "active",
    "description": "30 Mbps unlimited high-speed fiber broadband for 6 months with GST included.",
    "installationCharge": "Standard Installation",
    "billingPeriod": "semi-annually",
    "validityDays": 180,
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "category": "standard",
    "slug": "airtel-30mbps-6m",
    "features": [
      "30 Mbps Symmetrical Speed",
      "6 Months Unlimited Data",
      "GST Included (18%)",
      "Free Router Setup"
    ],
    "dataAllowance": "Truly Unlimited",
    "speed": "30 Mbps",
    "published": true,
    "providerId": "airtel",
    "notes": "Rates include GST. 6-month upfront tariff.",
    "price": 3000,
    "name": "Airtel 30 Mbps (6 Months)",
    "speedNumeric": 30
  },
  {
    "id": "airtel-30mbps-12m",
    "speedNumeric": 30,
    "currency": "INR",
    "speed": "30 Mbps",
    "offerDescription": "Zero installation charges with annual recharge subscription.",
    "published": true,
    "offerHeadline": "Free Installation Included",
    "dataAllowance": "Truly Unlimited",
    "price": 5000,
    "popular": true,
    "category": "standard",
    "notes": "Free installation on yearly recharge. Rates include GST.",
    "validityDays": 365,
    "features": [
      "30 Mbps Symmetrical Speed",
      "12 Months Unlimited Data",
      "Free Installation on Yearly Recharge",
      "GST Included (18%)"
    ],
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "installationCharge": "Free Installation on Yearly Recharge",
    "providerId": "airtel",
    "billingPeriod": "annually",
    "description": "30 Mbps unlimited high-speed fiber broadband for 12 months with free installation.",
    "availability": "active",
    "name": "Airtel 30 Mbps (12 Months)",
    "categoryLabel": "Airtel Long-Term Fiber",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "displayOrder": 2,
    "slug": "airtel-30mbps-12m",
    "providerName": "Airtel",
    "companyScope": "nexalus",
    "isUnlimited": true
  },
  {
    "id": "airtel-50mbps-6m",
    "category": "standard",
    "categoryLabel": "Airtel Long-Term Fiber",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "speedNumeric": 50,
    "speed": "50 Mbps",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "price": 4200,
    "notes": "Rates include GST. 6-month upfront tariff.",
    "billingPeriod": "semi-annually",
    "currency": "INR",
    "providerId": "airtel",
    "installationCharge": "Standard Installation",
    "published": true,
    "description": "50 Mbps high-speed fiber broadband for 6 months with GST included.",
    "availability": "active",
    "dataAllowance": "Truly Unlimited",
    "slug": "airtel-50mbps-6m",
    "validityDays": 180,
    "isUnlimited": true,
    "companyScope": "nexalus",
    "providerName": "Airtel",
    "features": [
      "50 Mbps High-Speed Fiber",
      "6 Months Unlimited Data",
      "GST Included (18%)",
      "Consistent Low Latency"
    ],
    "name": "Airtel 50 Mbps (6 Months)",
    "displayOrder": 3
  },
  {
    "id": "airtel-50mbps-12m",
    "availability": "active",
    "providerId": "airtel",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "categoryLabel": "Airtel Long-Term Fiber",
    "validityDays": 365,
    "offerDescription": "Save on installation costs with an annual commitment.",
    "popular": true,
    "isUnlimited": true,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "providerName": "Airtel",
    "companyScope": "nexalus",
    "billingPeriod": "annually",
    "installationCharge": "Free Installation on Yearly Recharge",
    "features": [
      "50 Mbps High-Speed Fiber",
      "12 Months Unlimited Data",
      "Free Installation on Yearly Recharge",
      "GST Included (18%)"
    ],
    "displayOrder": 4,
    "description": "50 Mbps high-speed fiber broadband for 12 months with free installation.",
    "offerHeadline": "Free Installation on Yearly Recharge",
    "dataAllowance": "Truly Unlimited",
    "slug": "airtel-50mbps-12m",
    "speed": "50 Mbps",
    "speedNumeric": 50,
    "category": "standard",
    "notes": "Free installation on yearly recharge. Rates include GST.",
    "price": 7400,
    "name": "Airtel 50 Mbps (12 Months)",
    "published": true,
    "currency": "INR"
  },
  {
    "id": "airtel-100mbps-6m",
    "displayOrder": 5,
    "billingPeriod": "semi-annually",
    "currency": "INR",
    "slug": "airtel-100mbps-6m",
    "providerName": "Airtel",
    "companyScope": "nexalus",
    "category": "standard",
    "published": true,
    "validityDays": 180,
    "name": "Airtel 100 Mbps (6 Months)",
    "categoryLabel": "Airtel Long-Term Fiber",
    "availability": "active",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "speed": "100 Mbps",
    "features": [
      "100 Mbps Gigabit Optical Speed",
      "6 Months Unlimited Data",
      "GST Included (18%)",
      "Seamless 4K Streaming & Gaming"
    ],
    "providerId": "airtel",
    "isUnlimited": true,
    "installationCharge": "Standard Installation",
    "speedNumeric": 100,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "dataAllowance": "Truly Unlimited",
    "description": "100 Mbps gigabit optical speed for 6 months with GST included.",
    "notes": "Rates include GST. 6-month upfront tariff.",
    "price": 6000
  },
  {
    "id": "airtel-100mbps-12m",
    "availability": "active",
    "providerId": "airtel",
    "published": true,
    "offerDescription": "100 Mbps unlimited optical broadband with free installation for 12 months.",
    "category": "standard",
    "validityDays": 365,
    "dataAllowance": "Truly Unlimited",
    "offerHeadline": "Most Popular Annual Plan",
    "providerName": "Airtel",
    "companyScope": "nexalus",
    "currency": "INR",
    "displayOrder": 6,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "price": 11000,
    "categoryLabel": "Airtel Long-Term Fiber",
    "notes": "Free installation on yearly recharge. Rates include GST.",
    "description": "100 Mbps gigabit optical speed for 12 months with free installation.",
    "speedNumeric": 100,
    "name": "Airtel 100 Mbps (12 Months)",
    "popular": true,
    "features": [
      "100 Mbps Gigabit Optical Speed",
      "12 Months Unlimited Data",
      "Free Installation on Yearly Recharge",
      "GST Included (18%)"
    ],
    "installationCharge": "Free Installation on Yearly Recharge",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "isUnlimited": true,
    "slug": "airtel-100mbps-12m",
    "featured": true,
    "billingPeriod": "annually",
    "speed": "100 Mbps"
  },
  {
    "id": "airtel-200mbps-6m",
    "features": [
      "200 Mbps Ultra-Fast Fiber",
      "6 Months Unlimited Data",
      "GST Included (18%)",
      "Multi-Device Simultaneous 4K"
    ],
    "published": true,
    "speed": "200 Mbps",
    "isUnlimited": true,
    "slug": "airtel-200mbps-6m",
    "description": "200 Mbps ultra-fast optical broadband for 6 months with GST included.",
    "providerId": "airtel",
    "dataAllowance": "Truly Unlimited",
    "name": "Airtel 200 Mbps (6 Months)",
    "notes": "Rates include GST. 6-month upfront tariff.",
    "price": 9000,
    "speedNumeric": 200,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "providerName": "Airtel",
    "companyScope": "nexalus",
    "currency": "INR",
    "billingPeriod": "semi-annually",
    "displayOrder": 7,
    "installationCharge": "Standard Installation",
    "availability": "active",
    "categoryLabel": "Airtel Long-Term Fiber",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "validityDays": 180,
    "category": "standard"
  },
  {
    "id": "airtel-200mbps-12m",
    "displayOrder": 8,
    "billingPeriod": "annually",
    "currency": "INR",
    "notes": "Free installation on yearly recharge. Rates include GST.",
    "companyScope": "nexalus",
    "providerName": "Airtel",
    "price": 17000,
    "isUnlimited": true,
    "speed": "200 Mbps",
    "validityDays": 365,
    "published": true,
    "description": "200 Mbps ultra-fast optical broadband for 12 months with free installation.",
    "availability": "active",
    "category": "standard",
    "categoryLabel": "Airtel Long-Term Fiber",
    "offerDescription": "200 Mbps high-capacity fiber with free installation on annual recharge.",
    "slug": "airtel-200mbps-12m",
    "features": [
      "200 Mbps Ultra-Fast Fiber",
      "12 Months Unlimited Data",
      "Free Installation on Yearly Recharge",
      "GST Included (18%)"
    ],
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "installationCharge": "Free Installation on Yearly Recharge",
    "featured": true,
    "name": "Airtel 200 Mbps (12 Months)",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "providerId": "airtel",
    "speedNumeric": 200,
    "dataAllowance": "Truly Unlimited",
    "offerHeadline": "Free Installation Included"
  },
  {
    "id": "airtel-300mbps-6m",
    "providerName": "Airtel",
    "companyScope": "nexalus",
    "slug": "airtel-300mbps-6m",
    "published": true,
    "isUnlimited": true,
    "category": "standard",
    "displayOrder": 9,
    "billingPeriod": "semi-annually",
    "availability": "active",
    "description": "300 Mbps enterprise-grade optical fiber connection for 6 months with GST included.",
    "name": "Airtel 300 Mbps (6 Months)",
    "categoryLabel": "Airtel Long-Term Fiber",
    "validityDays": 180,
    "currency": "INR",
    "price": 12000,
    "notes": "Rates include GST. 6-month upfront tariff.",
    "providerId": "airtel",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "speed": "300 Mbps",
    "installationCharge": "Standard Installation",
    "speedNumeric": 300,
    "dataAllowance": "Truly Unlimited",
    "features": [
      "300 Mbps Enterprise Speed",
      "6 Months Unlimited Data",
      "GST Included (18%)",
      "Symmetrical Gigabit Uplink"
    ]
  },
  {
    "id": "airtel-300mbps-12m",
    "providerName": "Airtel",
    "companyScope": "nexalus",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "displayOrder": 10,
    "providerId": "airtel",
    "billingPeriod": "annually",
    "category": "standard",
    "availability": "active",
    "offerDescription": "Maximum performance tier with free installation and priority SLA.",
    "currency": "INR",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "categoryLabel": "Airtel Long-Term Fiber",
    "validityDays": 365,
    "price": 23000,
    "notes": "Free installation on yearly recharge. Rates include GST.",
    "description": "300 Mbps enterprise-grade optical fiber connection for 12 months with free installation.",
    "published": true,
    "name": "Airtel 300 Mbps (12 Months)",
    "installationCharge": "Free Installation on Yearly Recharge",
    "isUnlimited": true,
    "slug": "airtel-300mbps-12m",
    "features": [
      "300 Mbps Enterprise Speed",
      "12 Months Unlimited Data",
      "Free Installation on Yearly Recharge",
      "GST Included (18%)"
    ],
    "speed": "300 Mbps",
    "dataAllowance": "Truly Unlimited",
    "featured": true,
    "speedNumeric": 300,
    "offerHeadline": "Flagship 300 Mbps Enterprise Tier"
  },
  {
    "id": "bsnl-rural-entry-259",
    "notes": "Fibre Rural Entry Plan (with OTT Token group). FMC ₹259/month.",
    "currency": "INR",
    "categoryLabel": "Rural Entry & Home Wi-Fi",
    "price": 259,
    "features": [
      "25 Mbps Speed",
      "700 GB Data Allowance",
      "FMC ₹259/month",
      "Fibre Rural Entry Tier"
    ],
    "displayOrder": 1,
    "published": true,
    "name": "Rural Entry (BNU+Rural)",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "dataAllowance": "700 GB",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "speedNumeric": 25,
    "validityDays": 30,
    "providerId": "bsnl",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "description": "25 Mbps rural entry fiber plan with 700 GB data allowance and OTT token eligibility.",
    "slug": "bsnl-rural-entry-259",
    "speed": "25 Mbps",
    "billingPeriod": "monthly",
    "availability": "active",
    "category": "rural"
  },
  {
    "id": "bsnl-fibre-entry-quarterly-999",
    "providerId": "bsnl",
    "displayOrder": 2,
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "billingPeriod": "quarterly",
    "features": [
      "25 Mbps Speed",
      "1300 GB × 3 Months Data",
      "Quarterly Charge ₹999",
      "Fibre Entry Tier"
    ],
    "description": "25 Mbps quarterly rural entry plan providing 1300 GB monthly for 3 billing cycles.",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "currency": "INR",
    "notes": "Quarterly billing: ₹999 for 3 months with 1300 GB/month data allowance.",
    "price": 999,
    "slug": "bsnl-fibre-entry-quarterly-999",
    "category": "rural",
    "validityDays": 90,
    "createdAt": "2026-09-26T00:00:00.000Z",
    "dataAllowance": "1300 GB × 3",
    "speedNumeric": 25,
    "speed": "25 Mbps",
    "published": true,
    "availability": "active",
    "name": "Fibre Entry Quarterly",
    "categoryLabel": "Rural Entry & Home Wi-Fi"
  },
  {
    "id": "bsnl-fibre-entry-half-yearly-1999",
    "features": [
      "25 Mbps Speed",
      "1300 GB × 6 Months Data",
      "Half Yearly Charge ₹1,999",
      "Fibre Entry Tier"
    ],
    "billingPeriod": "semi-annually",
    "currency": "INR",
    "price": 1999,
    "availability": "active",
    "description": "25 Mbps 6-month rural entry plan providing 1300 GB monthly for 6 billing cycles.",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "notes": "Half-yearly billing: ₹1,999 for 6 months with 1300 GB/month data allowance.",
    "speedNumeric": 25,
    "name": "Fibre Entry Half Yearly",
    "validityDays": 180,
    "createdAt": "2026-09-26T00:00:00.000Z",
    "dataAllowance": "1300 GB × 6",
    "providerId": "bsnl",
    "published": true,
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "categoryLabel": "Rural Entry & Home Wi-Fi",
    "category": "rural",
    "slug": "bsnl-fibre-entry-half-yearly-1999",
    "speed": "25 Mbps",
    "displayOrder": 3
  },
  {
    "id": "bsnl-rural-monthly-399",
    "displayOrder": 4,
    "name": "Rural (Monthly) — Ghar Ka WiFi",
    "billingPeriod": "monthly",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "categoryLabel": "Rural Entry & Home Wi-Fi",
    "description": "40 Mbps Ghar Ka WiFi home broadband with 1400 GB data allowance.",
    "slug": "bsnl-rural-monthly-399",
    "popular": true,
    "validityDays": 30,
    "features": [
      "40 Mbps Speed",
      "1400 GB Data Allowance",
      "FMC ₹399/month",
      "Ghar Ka WiFi / Home WiFi"
    ],
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "availability": "active",
    "offerDescription": "Affordable 40 Mbps high-capacity home wireless broadband.",
    "providerId": "bsnl",
    "category": "home_wifi",
    "price": 399,
    "published": true,
    "notes": "Llabeled under Ghar Ka WiFi / Home WiFi. FMC ₹399/month.",
    "speed": "40 Mbps",
    "speedNumeric": 40,
    "offerHeadline": "Ghar Ka WiFi / Home WiFi",
    "dataAllowance": "1400 GB",
    "currency": "INR"
  },
  {
    "id": "bsnl-fibre-basic-plus-499",
    "price": 499,
    "billingPeriod": "monthly",
    "availability": "active",
    "notes": "FMC ₹499/month. Distinct from ₹599 tier.",
    "features": [
      "60 Mbps Symmetrical Speed",
      "3300 GB High FUP Data",
      "FMC ₹499/month",
      "Unlimited Local/STD Calls"
    ],
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "currency": "INR",
    "name": "Fibre Basic Plus (60 Mbps)",
    "popular": true,
    "validityDays": 30,
    "speedNumeric": 60,
    "description": "60 Mbps high-speed fiber broadband with generous 3300 GB FUP data.",
    "dataAllowance": "3300 GB",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "slug": "bsnl-fibre-basic-plus-499",
    "providerId": "bsnl",
    "published": true,
    "displayOrder": 5,
    "speed": "60 Mbps",
    "categoryLabel": "Plans without OTT",
    "category": "standard"
  },
  {
    "id": "bsnl-fibre-basic-plus-599",
    "dataAllowance": "4000 GB",
    "price": 599,
    "published": true,
    "notes": "FMC ₹599/month. Kept as distinct plan from ₹499 tier as speed and price differ.",
    "slug": "bsnl-fibre-basic-plus-599",
    "category": "standard",
    "currency": "INR",
    "providerId": "bsnl",
    "speedNumeric": 100,
    "speed": "100 Mbps",
    "name": "Fibre Basic Plus (100 Mbps)",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "categoryLabel": "Plans without OTT",
    "displayOrder": 6,
    "description": "100 Mbps fiber broadband with 4000 GB data allowance at ₹599/month.",
    "billingPeriod": "monthly",
    "features": [
      "100 Mbps High Speed",
      "4000 GB Massive FUP Data",
      "FMC ₹599/month",
      "Distinct 100 Mbps Tier"
    ],
    "availability": "active",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "popular": true,
    "validityDays": 30,
    "featured": true
  },
  {
    "id": "bsnl-fibre-value-advance-899",
    "published": true,
    "billingPeriod": "monthly",
    "providerId": "bsnl",
    "notes": "FMC ₹899/month. 200 Mbps with 5000 GB FUP.",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "price": 899,
    "category": "standard",
    "slug": "bsnl-fibre-value-advance-899",
    "displayOrder": 7,
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "dataAllowance": "5000 GB",
    "availability": "active",
    "name": "Fibre Value Advance",
    "categoryLabel": "Plans without OTT",
    "speedNumeric": 200,
    "description": "200 Mbps ultra-fast broadband with 5000 GB high-capacity FUP data.",
    "currency": "INR",
    "validityDays": 30,
    "speed": "200 Mbps",
    "features": [
      "200 Mbps Blazing Speed",
      "5000 GB Ultra FUP Data",
      "FMC ₹899/month",
      "High-Performance Fiber"
    ]
  },
  {
    "id": "bsnl-fibre-premium-plus-1299",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "price": 1299,
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "notes": "FMC ₹1,299/month. 300 Mbps with 6000 GB FUP.",
    "category": "standard",
    "displayOrder": 8,
    "billingPeriod": "monthly",
    "name": "Fibre Premium Plus",
    "providerId": "bsnl",
    "features": [
      "300 Mbps Top-Tier Speed",
      "6000 GB Colossal FUP Data",
      "FMC ₹1,299/month",
      "Heavy Data & Power Users"
    ],
    "availability": "active",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "currency": "INR",
    "description": "300 Mbps enterprise-grade bandwidth with 6000 GB colossal monthly data.",
    "published": true,
    "categoryLabel": "Plans without OTT",
    "validityDays": 30,
    "slug": "bsnl-fibre-premium-plus-1299",
    "dataAllowance": "6000 GB",
    "speed": "300 Mbps",
    "speedNumeric": 300
  },
  {
    "id": "bsnl-sulabh-150",
    "notes": "Restricted strictly to copper landline to FTTH conversion only. FMC ₹150/month.",
    "price": 150,
    "billingPeriod": "monthly",
    "availability": "active",
    "slug": "bsnl-sulabh-150",
    "description": "25 Mbps entry migration tier for existing copper landline customers converting to optical fiber.",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "speedNumeric": 25,
    "validityDays": 30,
    "published": true,
    "category": "conversion_only",
    "dataAllowance": "1 GB",
    "name": "Sulabh (Conversion Only)",
    "providerId": "bsnl",
    "features": [
      "25 Mbps Speed",
      "1 GB Data Allowance",
      "FMC ₹150/month",
      "Restricted to Landline Migration"
    ],
    "currency": "INR",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "categoryLabel": "Copper Landline to FTTH Conversion Only",
    "speed": "25 Mbps",
    "displayOrder": 9,
    "updatedAt": "2026-10-23T09:20:43.907Z"
  },
  {
    "id": "bsnl-basic-value-199",
    "currency": "INR",
    "slug": "bsnl-basic-value-199",
    "price": 199,
    "notes": "Restricted strictly to copper landline to FTTH conversion only. FMC ₹199/month.",
    "features": [
      "25 Mbps Speed",
      "1 GB Data Allowance",
      "FMC ₹199/month",
      "Restricted to Landline Migration"
    ],
    "availability": "active",
    "billingPeriod": "monthly",
    "speedNumeric": 25,
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "providerId": "bsnl",
    "validityDays": 30,
    "categoryLabel": "Copper Landline to FTTH Conversion Only",
    "name": "Basic Value (Conversion Only)",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "speed": "25 Mbps",
    "description": "25 Mbps basic migration tier for existing copper landline customers converting to optical fiber.",
    "dataAllowance": "1 GB",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "category": "conversion_only",
    "published": true,
    "displayOrder": 10
  },
  {
    "id": "bsnl-ll-ftth-rural-249",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "billingPeriod": "monthly",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "published": true,
    "speed": "25 Mbps",
    "currency": "INR",
    "features": [
      "25 Mbps Speed",
      "10 GB Data Allowance",
      "FMC ₹249/month",
      "Rural Landline Migration Only"
    ],
    "slug": "bsnl-ll-ftth-rural-249",
    "displayOrder": 11,
    "dataAllowance": "10 GB",
    "availability": "active",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "categoryLabel": "Copper Landline to FTTH Conversion Only",
    "speedNumeric": 25,
    "providerId": "bsnl",
    "price": 249,
    "description": "25 Mbps rural migration plan with 10 GB data for rural landline accounts upgrading to fiber.",
    "category": "conversion_only",
    "validityDays": 30,
    "name": "LL - FTTH (Rural Conversion Only)",
    "notes": "Restricted strictly to copper landline to FTTH conversion only (Rural). FMC ₹249/month."
  },
  {
    "id": "bsnl-ll-ftth-urban-rural-299",
    "speed": "25 Mbps",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "dataAllowance": "20 GB",
    "name": "LL - FTTH (Urban/Rural Conversion Only)",
    "category": "conversion_only",
    "categoryLabel": "Copper Landline to FTTH Conversion Only",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "displayOrder": 12,
    "providerId": "bsnl",
    "published": true,
    "features": [
      "25 Mbps Speed",
      "20 GB Data Allowance",
      "FMC ₹299/month",
      "Urban/Rural Migration Only"
    ],
    "slug": "bsnl-ll-ftth-urban-rural-299",
    "availability": "active",
    "billingPeriod": "monthly",
    "currency": "INR",
    "validityDays": 30,
    "price": 299,
    "notes": "Restricted strictly to copper landline to FTTH conversion only (Urban/Rural). FMC ₹299/month.",
    "description": "25 Mbps urban/rural migration plan with 20 GB data for landline accounts upgrading to fiber.",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "speedNumeric": 25
  },
  {
    "id": "bsnl-fibre-rural-ott-459",
    "availability": "active",
    "speed": "25 Mbps",
    "billingPeriod": "monthly",
    "name": "Fibre Rural OTT (Rural+BNU)",
    "published": true,
    "ottTokens": 20,
    "validityDays": 30,
    "speedNumeric": 25,
    "createdAt": "2026-09-26T00:00:00.000Z",
    "category": "ott",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "slug": "bsnl-fibre-rural-ott-459",
    "dataAllowance": "700 GB",
    "providerId": "bsnl",
    "currency": "INR",
    "features": [
      "25 Mbps Speed",
      "700 GB Data Allowance",
      "20 OTT Tokens Included",
      "FMC ₹459/month"
    ],
    "categoryLabel": "FTTH Plans with OTT",
    "price": 459,
    "displayOrder": 13,
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "notes": "Includes 20 OTT tokens. FMC ₹459/month.",
    "description": "25 Mbps rural fiber plan bundled with 20 Cineplus OTT tokens and 700 GB data."
  },
  {
    "id": "bsnl-fibre-lite-ott-549",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "name": "Fibre Lite OTT",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "categoryLabel": "FTTH Plans with OTT",
    "providerId": "bsnl",
    "notes": "Includes 4 OTT tokens. FMC ₹549/month.",
    "displayOrder": 14,
    "currency": "INR",
    "dataAllowance": "4000 GB",
    "features": [
      "60 Mbps Speed",
      "4000 GB Data Allowance",
      "4 OTT Tokens Included",
      "FMC ₹549/month"
    ],
    "price": 549,
    "availability": "active",
    "category": "ott",
    "published": true,
    "speed": "60 Mbps",
    "ottTokens": 4,
    "slug": "bsnl-fibre-lite-ott-549",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "billingPeriod": "monthly",
    "validityDays": 30,
    "speedNumeric": 60,
    "description": "60 Mbps optical fiber with 4000 GB data and 4 Cineplus OTT tokens."
  },
  {
    "id": "bsnl-fibre-smart-ott-699",
    "availability": "active",
    "providerId": "bsnl",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "categoryLabel": "FTTH Plans with OTT",
    "validityDays": 30,
    "popular": true,
    "offerDescription": "100 Mbps fiber speed with 10 OTT tokens for premium apps.",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "billingPeriod": "monthly",
    "features": [
      "100 Mbps Speed",
      "4000 GB Data Allowance",
      "10 OTT Tokens Included",
      "FMC ₹699/month"
    ],
    "displayOrder": 15,
    "description": "100 Mbps high-speed fiber broadband with 4000 GB data and 10 OTT tokens.",
    "offerHeadline": "Smart Entertainment Bundle",
    "dataAllowance": "4000 GB",
    "slug": "bsnl-fibre-smart-ott-699",
    "speed": "100 Mbps",
    "speedNumeric": 100,
    "category": "ott",
    "notes": "Includes 10 OTT tokens. FMC ₹699/month.",
    "name": "Fibre Smart OTT",
    "price": 699,
    "published": true,
    "currency": "INR",
    "ottTokens": 10
  },
  {
    "id": "bsnl-fibre-prime-ott-799",
    "features": [
      "150 Mbps Speed",
      "4000 GB Data Allowance",
      "10 OTT Tokens Included",
      "FMC ₹799/month"
    ],
    "billingPeriod": "monthly",
    "currency": "INR",
    "price": 799,
    "availability": "active",
    "notes": "Includes 10 OTT tokens. FMC ₹799/month.",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "description": "150 Mbps optical fiber with 4000 GB data and 10 Cineplus OTT tokens.",
    "speedNumeric": 150,
    "name": "Fibre Prime OTT",
    "validityDays": 30,
    "createdAt": "2026-09-26T00:00:00.000Z",
    "dataAllowance": "4000 GB",
    "ottTokens": 10,
    "providerId": "bsnl",
    "published": true,
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "categoryLabel": "FTTH Plans with OTT",
    "category": "ott",
    "slug": "bsnl-fibre-prime-ott-799",
    "displayOrder": 16,
    "speed": "150 Mbps"
  },
  {
    "id": "bsnl-fibre-max-ott-999",
    "validityDays": 30,
    "category": "ott",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "availability": "active",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "displayOrder": 17,
    "dataAllowance": "5000 GB",
    "offerHeadline": "High-Speed 200 Mbps + OTT",
    "description": "200 Mbps high-speed fiber broadband with 5000 GB data and 10 OTT tokens.",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "currency": "INR",
    "billingPeriod": "monthly",
    "published": true,
    "ottTokens": 10,
    "notes": "Includes 10 OTT tokens. FMC ₹999/month.",
    "popular": true,
    "speedNumeric": 200,
    "price": 999,
    "providerId": "bsnl",
    "name": "Fibre Max OTT",
    "offerDescription": "200 Mbps fiber speed with 5000 GB data and 10 OTT tokens.",
    "categoryLabel": "FTTH Plans with OTT",
    "features": [
      "200 Mbps Speed",
      "5000 GB Data Allowance",
      "10 OTT Tokens Included",
      "FMC ₹999/month"
    ],
    "slug": "bsnl-fibre-max-ott-999",
    "speed": "200 Mbps"
  },
  {
    "id": "bsnl-fibre-super-max-ott-1199",
    "billingPeriod": "monthly",
    "slug": "bsnl-fibre-super-max-ott-1199",
    "category": "ott",
    "speedNumeric": 200,
    "providerId": "bsnl",
    "offerDescription": "200 Mbps fiber speed with 30 OTT tokens for extensive streaming suites.",
    "name": "Fibre Super Max OTT",
    "ottTokens": 30,
    "published": true,
    "categoryLabel": "FTTH Plans with OTT",
    "currency": "INR",
    "speed": "200 Mbps",
    "availability": "active",
    "description": "200 Mbps high-speed fiber broadband with 5000 GB data and 30 OTT tokens.",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "validityDays": 30,
    "dataAllowance": "5000 GB",
    "offerHeadline": "Heavy OTT Suite (30 Tokens)",
    "companyScope": "nexalus",
    "providerName": "BSNL Bharat Fibre",
    "featured": true,
    "price": 1199,
    "notes": "Includes 30 OTT tokens. FMC ₹1,199/month.",
    "features": [
      "200 Mbps Speed",
      "5000 GB Data Allowance",
      "30 OTT Tokens (Heavy OTT)",
      "FMC ₹1,199/month"
    ],
    "createdAt": "2026-09-26T00:00:00.000Z",
    "displayOrder": 18
  },
  {
    "id": "bsnl-fibre-elite-ott-1399",
    "description": "300 Mbps ultra-fast optical fiber broadband with 6000 GB data and 10 OTT tokens.",
    "name": "Fibre Elite OTT",
    "category": "ott",
    "billingPeriod": "monthly",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "ottTokens": 10,
    "published": true,
    "speed": "300 Mbps",
    "createdAt": "2026-09-26T00:00:00.000Z",
    "displayOrder": 19,
    "notes": "Includes 10 OTT tokens. FMC ₹1,399/month.",
    "price": 1399,
    "slug": "bsnl-fibre-elite-ott-1399",
    "dataAllowance": "6000 GB",
    "availability": "active",
    "providerId": "bsnl",
    "features": [
      "300 Mbps Ultra Speed",
      "6000 GB Data Allowance",
      "10 OTT Tokens Included",
      "FMC ₹1,399/month"
    ],
    "currency": "INR",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "speedNumeric": 300,
    "validityDays": 30,
    "categoryLabel": "FTTH Plans with OTT"
  },
  {
    "id": "bsnl-fibre-zenith-ott-1549",
    "name": "Fibre Zenith OTT",
    "providerName": "BSNL Bharat Fibre",
    "companyScope": "nexalus",
    "dataAllowance": "6000 GB",
    "offerHeadline": "Zenith 300 Mbps + 30 Tokens",
    "featured": true,
    "speed": "300 Mbps",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "displayOrder": 20,
    "features": [
      "300 Mbps Ultra Speed",
      "6000 GB Data Allowance",
      "30 OTT Tokens (Maximum OTT Suite)",
      "FMC ₹1,549/month"
    ],
    "notes": "Includes 30 OTT tokens. FMC ₹1,549/month.",
    "availability": "active",
    "price": 1549,
    "slug": "bsnl-fibre-zenith-ott-1549",
    "validityDays": 30,
    "createdAt": "2026-09-26T00:00:00.000Z",
    "providerId": "bsnl",
    "offerDescription": "Top-tier 300 Mbps fiber speed with 30 OTT tokens for full-house streaming.",
    "currency": "INR",
    "categoryLabel": "FTTH Plans with OTT",
    "category": "ott",
    "billingPeriod": "monthly",
    "ottTokens": 30,
    "published": true,
    "description": "300 Mbps flagship optical fiber broadband with 6000 GB data and 30 OTT tokens.",
    "speedNumeric": 300
  },
  {
    "id": "railwire-40mbps-monthly",
    "isUnlimited": true,
    "categoryLabel": "RailWire Unlimited Monthly",
    "slug": "railwire-40mbps-monthly",
    "availability": "active",
    "notes": "No hidden costs. GST and service charges included.",
    "speedNumeric": 40,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "price": 699,
    "published": true,
    "category": "standard",
    "validityDays": 30,
    "providerId": "railwire",
    "dataAllowance": "Unlimited, as advertised",
    "name": "RailWire 40 Mbps",
    "speed": "40 Mbps",
    "currency": "INR",
    "companyScope": "nexalus",
    "providerName": "RailWire",
    "features": [
      "40 Mbps Symmetrical Speed",
      "Unlimited Data Allowance",
      "GST & Service Charges Included",
      "No Hidden Costs"
    ],
    "description": "40 Mbps unlimited monthly broadband with GST and service charges included.",
    "displayOrder": 1,
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "billingPeriod": "monthly"
  },
  {
    "id": "railwire-60mbps-monthly",
    "categoryLabel": "RailWire Unlimited Monthly",
    "validityDays": 30,
    "speedNumeric": 60,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "availability": "active",
    "dataAllowance": "Unlimited, as advertised",
    "speed": "60 Mbps",
    "features": [
      "60 Mbps Symmetrical Speed",
      "Unlimited Data Allowance",
      "GST & Service Charges Included",
      "No Hidden Costs"
    ],
    "published": true,
    "name": "RailWire 60 Mbps",
    "currency": "INR",
    "description": "60 Mbps unlimited monthly broadband with GST and service charges included.",
    "displayOrder": 2,
    "price": 849,
    "category": "standard",
    "notes": "No hidden costs. GST and service charges included.",
    "billingPeriod": "monthly",
    "slug": "railwire-60mbps-monthly",
    "companyScope": "nexalus",
    "providerName": "RailWire",
    "isUnlimited": true,
    "providerId": "railwire",
    "updatedAt": "2026-10-23T09:20:43.907Z"
  },
  {
    "id": "railwire-80mbps-monthly",
    "dataAllowance": "Unlimited, as advertised",
    "popular": true,
    "availability": "active",
    "currency": "INR",
    "slug": "railwire-80mbps-monthly",
    "validityDays": 30,
    "description": "80 Mbps fast fiber broadband with GST and service charges included.",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "category": "standard",
    "companyScope": "nexalus",
    "providerName": "RailWire",
    "name": "RailWire 80 Mbps",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "isUnlimited": true,
    "displayOrder": 3,
    "notes": "No hidden costs. GST and service charges included.",
    "price": 949,
    "categoryLabel": "RailWire Unlimited Monthly",
    "speedNumeric": 80,
    "published": true,
    "features": [
      "80 Mbps Fast Fiber Speed",
      "Unlimited Data Allowance",
      "GST & Service Charges Included",
      "No Hidden Costs"
    ],
    "providerId": "railwire",
    "billingPeriod": "monthly",
    "speed": "80 Mbps"
  },
  {
    "id": "railwire-100mbps-monthly",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "features": [
      "100 Mbps Gigabit Optical Fiber",
      "Unlimited Data Allowance",
      "GST & Service Charges Included",
      "No Hidden Costs"
    ],
    "validityDays": 30,
    "providerId": "railwire",
    "featured": true,
    "billingPeriod": "monthly",
    "availability": "active",
    "offerDescription": "100 Mbps unlimited fiber internet powered by RailTel.",
    "categoryLabel": "RailWire Unlimited Monthly",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "displayOrder": 4,
    "providerName": "RailWire",
    "companyScope": "nexalus",
    "speedNumeric": 100,
    "published": true,
    "slug": "railwire-100mbps-monthly",
    "currency": "INR",
    "notes": "No hidden costs. GST and service charges included.",
    "description": "100 Mbps gigabit optical fiber broadband with GST and service charges included.",
    "price": 1099,
    "popular": true,
    "speed": "100 Mbps",
    "name": "RailWire 100 Mbps",
    "offerHeadline": "Most Popular RailWire Plan",
    "category": "standard",
    "dataAllowance": "Unlimited, as advertised",
    "isUnlimited": true
  },
  {
    "id": "railwire-150mbps-monthly",
    "category": "standard",
    "isUnlimited": true,
    "availability": "active",
    "speed": "150 Mbps",
    "speedNumeric": 150,
    "name": "RailWire 150 Mbps",
    "billingPeriod": "monthly",
    "published": true,
    "validityDays": 30,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "categoryLabel": "RailWire Unlimited Monthly",
    "providerId": "railwire",
    "description": "150 Mbps high-bandwidth fiber connection with GST and service charges included.",
    "companyScope": "nexalus",
    "providerName": "RailWire",
    "features": [
      "150 Mbps High-Bandwidth Fiber",
      "Unlimited Data Allowance",
      "GST & Service Charges Included",
      "Buffer-Free Streaming"
    ],
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "dataAllowance": "Unlimited, as advertised",
    "currency": "INR",
    "notes": "No hidden costs. GST and service charges included.",
    "slug": "railwire-150mbps-monthly",
    "displayOrder": 5,
    "price": 1399
  },
  {
    "id": "railwire-200mbps-monthly",
    "displayOrder": 6,
    "billingPeriod": "monthly",
    "currency": "INR",
    "providerName": "RailWire",
    "companyScope": "nexalus",
    "notes": "No hidden costs. GST and service charges included.",
    "price": 1599,
    "isUnlimited": true,
    "validityDays": 30,
    "speed": "200 Mbps",
    "published": true,
    "availability": "active",
    "description": "200 Mbps ultra-high-speed broadband with GST and service charges included.",
    "category": "standard",
    "categoryLabel": "RailWire Unlimited Monthly",
    "offerDescription": "200 Mbps ultra-fast broadband with no data throttling.",
    "slug": "railwire-200mbps-monthly",
    "updatedAt": "2026-10-23T09:20:43.907Z",
    "features": [
      "200 Mbps Ultra-High-Speed",
      "Unlimited Data Allowance",
      "GST & Service Charges Included",
      "Best for Gaming & Downloads"
    ],
    "featured": true,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "name": "RailWire 200 Mbps",
    "providerId": "railwire",
    "speedNumeric": 200,
    "dataAllowance": "Unlimited, as advertised",
    "offerHeadline": "Top-Tier RailWire Speed"
  }
];

export const initialServices: Service[] = [
  // Nexalus Integrated Solutions
  {
    id: 'srv-nex-1',
    brandId: 'nexalus',
    title: 'Integrated Enterprise IT & Security Infrastructure',
    slug: 'integrated-it-security-infrastructure',
    shortDescription: 'Unified deployment combining high-speed fiber backbone networks with smart CCTV monitoring for complete facility oversight.',
    fullDescription: 'Nexalus Innovations LLP architects turnkey IT and security infrastructure. Rather than managing separate vendors for CCTV surveillance and internet connectivity, our engineers design a cohesive structured cabling, switching, and monitoring ecosystem with single-window service and accountability.',
    iconName: 'Building2',
    features: [
      'Single-Contract Structured Cabling & Networking',
      'Optimized Bandwidth Allocation for Security Video Streams',
      'Unified Power Backup (UPS) & Equipment Racks',
      'Centralized Monitoring Operations Control Center',
      'Comprehensive Annual Maintenance Contracts (AMC)'
    ],
    targetAudience: ['Commercial Offices', 'Industrial Parks', 'Warehouses', 'Educational Campuses'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },

  {
    id: 'srv-nex-2',
    brandId: 'nexalus',
    title: 'Enterprise Campus Optical Fiber Backbone Deployments',
    slug: 'enterprise-campus-optical-fiber-backbone',
    shortDescription: 'High-speed symmetrical fiber ring backbones, underground conduit civil work, and multi-gigabit core routing for corporate headquarters.',
    fullDescription: 'Nexalus Innovations LLP delivers end-to-end optical fiber campus networks engineered for high throughput, minimal latency, and zero single-point failure. Our certified fiber engineers handle optical loss budget planning, subterranean conduit installation, precision fusion splicing, and OTDR trace certification.',
    iconName: 'Wifi',
    features: [
      'Multi-Gigabit Symmetrical Leased Line Engineering',
      'Dual-Ring Fault-Tolerant Optical Backbone',
      'Underground & Aerial Fiber Splicing & Testing',
      'SLA-Backed 99.9% Uptime Guarantee',
      'Core Routing & Switching Infrastructure'
    ],
    targetAudience: ['Corporate Headquarters', 'Industrial Corridors', 'IT Parks', 'Manufacturing Facilities'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-nex-3',
    brandId: 'nexalus',
    title: 'Turnkey Multi-Facility Command Centers & AMC Support',
    slug: 'turnkey-command-centers-amc-support',
    shortDescription: 'Centralized security operations control rooms, video walls, automated health monitoring, and comprehensive enterprise AMC maintenance.',
    fullDescription: 'Nexalus builds integrated command and control facilities integrating physical video matrix walls, smart incident dashboards, and proactive device health telemetry. Backed by tiered Annual Maintenance Contracts with guaranteed 4-hour MTTR response times across Maharashtra.',
    iconName: 'ShieldCheck',
    features: [
      'Central Control Room & Video Wall Engineering',
      'Automated Line & Hardware Health Monitoring',
      '24/7 Rapid Response On-Call Field Engineers',
      'Periodic Preventative Maintenance & Sensor Tuning',
      'Guaranteed Spare Part Availability & Hot Spares'
    ],
    targetAudience: ['Gated Communities', 'Commercial Towers', 'Logistics Hubs', 'Hospitals'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-nex-4',
    brandId: 'nexalus',
    title: 'Industrial Automation & Data-Center Structured Cabling',
    slug: 'industrial-automation-structured-cabling',
    shortDescription: 'High-density fiber optic and Cat6A structured cabling, server rack management, and climate-controlled communication enclosures.',
    fullDescription: 'Certified TIA/EIA compliant enterprise structured cabling services for industrial plants, automation hubs, and multi-tenant commercial towers. We supply certified Cat6A LSZH cabling, enterprise patch panels, cable management raceways, and temperature-controlled server cabinets.',
    iconName: 'Server',
    features: [
      'TIA/EIA Compliant Structured Cabling Architecture',
      'Server Rack & Patch Panel Cable Dressing',
      'Power Distribution & Smart Environmental Monitoring',
      'Fluke Certification & OTDR Insertion Loss Reports',
      'Lifetime Cabling System Warranty Support'
    ],
    targetAudience: ['Data Centers', 'Pharmaceutical Units', 'Cold Chains', 'Financial Institutions'],
    featured: false,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },

  // CP PLUS Services
  {
    id: 'srv-cp-1',
    brandId: 'cp-plus',
    title: 'Turnkey CCTV Installation & Configuration',
    slug: 'turnkey-cctv-installation',
    shortDescription: 'Professional site survey, camera positioning, high-grade cabling, and multi-display control room configuration.',
    fullDescription: 'Our certified CP PLUS security engineers conduct physical site assessments to determine optimal focal points, eliminate blind spots, and install indoor/outdoor surveillance cameras using ISI-marked fire-retardant cabling and secure mounting hardware.',
    iconName: 'ShieldCheck',
    features: [
      'Comprehensive Site Vulnerability Assessment',
      'Neat Concealed Conduit & Weatherproof Wiring',
      'NVR Storage Optimization & Motion Scheduling',
      'Mobile App Configuration for Anywhere Viewing',
      'Onsite Handover & Staff Operation Training'
    ],
    targetAudience: ['Residential Villas', 'Retail Showrooms', 'Apartment Societies', 'Factories'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-cp-2',
    brandId: 'cp-plus',
    title: 'Surveillance Maintenance & AMC Support',
    slug: 'surveillance-maintenance-amc',
    shortDescription: 'Proactive quarterly health audits, lens cleaning, storage integrity checks, and rapid repair dispatch.',
    fullDescription: 'Never let critical security cameras go offline unnoticed. Our preventive maintenance contracts cover scheduled camera diagnostics, power supply testing, firmware security updates, and urgent onsite breakdown replacement.',
    iconName: 'Wrench',
    features: [
      'Scheduled Quarterly Physical & Digital Audits',
      'Standby Equipment Provision During Major Repairs',
      '24-Hour Emergency Dispatch SLA',
      'Hard Disk Health & Recording Integrity Verification',
      'Transparent Logbooks & Maintenance Reports'
    ],
    targetAudience: ['Enterprises', 'Hospitals', 'Hotels', 'Residential Associations'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-cp-3',
    brandId: 'cp-plus',
    title: 'Industrial & AI Video Analytics Setup',
    slug: 'industrial-ai-video-analytics',
    shortDescription: 'Smart automated surveillance featuring license plate recognition (ANPR), perimeter breach alerts, and facial verification.',
    fullDescription: 'Elevate passive recording to active prevention. We deploy edge-computing AI surveillance solutions that instantly trigger alarms upon detecting unauthorized entry, fire hazard indicators, vehicle registration matches, and queue congestion.',
    iconName: 'Cpu',
    features: [
      'Automatic Number Plate Recognition (ANPR)',
      'Perimeter Virtual Tripwire & Heatmap Analysis',
      'Facial Recognition for Access Control Gates',
      'Real-Time Push Alerts to Mobile & Control Center',
      'Integration with Fire Alarm & Access Doors'
    ],
    targetAudience: ['Toll Plazas', 'Manufacturing Units', 'Gated Communities', 'IT Parks'],
    featured: false,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },

  // One Broadband Services
  {
    id: 'srv-ob-1',
    brandId: 'one-broadband',
    title: 'High-Speed Fiber Broadband Installation',
    slug: 'fiber-broadband-installation',
    shortDescription: 'Zero-downtime optical fiber deployment straight to your premises with gigabit-capable Wi-Fi routers.',
    fullDescription: 'Experience true fiber-optic performance with One Broadband. Our field technicians utilize precision fusion splicing to terminate low-loss optical fiber at your home or workplace, ensuring maximum signal throughput and lightning-fast web responsiveness.',
    iconName: 'Wifi',
    features: [
      'Fast 24-to-48 Hour Onsite Connection Turnaround',
      'Precision Fiber Optic Fusion Splicing',
      'Optimal Dual-Band Wi-Fi Coverage Calibration',
      'Zero Buffer Video Conferencing & 4K Streaming',
      'No Speed Drops during Peak Evening Hours'
    ],
    targetAudience: ['Homes', 'Work-from-Home Professionals', 'Small Offices'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-ob-2',
    brandId: 'one-broadband',
    title: 'Enterprise Leased Line & Dedicated Bandwidth',
    slug: 'enterprise-leased-line',
    shortDescription: '1:1 symmetrical uncontended bandwidth with 99.9% uptime SLA and round-the-clock proactive network monitoring.',
    fullDescription: 'For businesses that cannot afford a second of downtime. We deliver dedicated, uncontended internet leased circuits over redundant fiber rings, backed by stringent Service Level Agreements (SLA), multiple static IP addresses, and direct BGP routing.',
    iconName: 'Network',
    features: [
      '1:1 Dedicated Symmetrical Bandwidth (Unshared)',
      '99.9% Network Uptime Guarantee with SLA Rebates',
      'Multiple Usable Static IPv4 / IPv6 Addresses',
      'Dual-Path Ring Redundancy for Failover Protection',
      'Dedicated 24/7 Enterprise Network Operations Center'
    ],
    targetAudience: ['Corporates', 'Data Centers', 'Financial Institutions', 'BPOs'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-ob-3',
    brandId: 'one-broadband',
    title: 'Structured LAN & Whole-Campus Wi-Fi Solutions',
    slug: 'structured-lan-campus-wifi',
    shortDescription: 'End-to-end office networking, managed switches, server rack integration, and seamless roaming Wi-Fi access points.',
    fullDescription: 'Eliminate dead zones and network bottlenecks. We design and implement clean structured CAT6/fiber cabling, managed PoE distribution racks, and enterprise cloud-managed wireless access points providing seamless client roaming across multi-story buildings.',
    iconName: 'Server',
    features: [
      'Certified CAT6/CAT6A Structured Patch Cabling',
      'Seamless Roaming Multi-AP Wireless Controller Setup',
      'VLAN Segmentation for Guest, Staff & Security Networks',
      'Clean Server Rack Dressing & Cable Labeling',
      'Bandwidth Management & Firewall Security Rules'
    ],
    targetAudience: ['Offices', 'Hotels & Resorts', 'Educational Institutes', 'Retail Hubs'],
    featured: false,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },

  // A.M. Distributors Chiplun Services
  {
    id: 'srv-am-1',
    brandId: 'am-distributors',
    title: 'Bulk Packaged Mineral Water & Institutional Supply',
    slug: 'bulk-packaged-mineral-water-distribution',
    shortDescription: 'Reliable route distribution of 20L sanitized bubble top jars, 500ml & 1L bottled water to commercial, retail, and event partners.',
    fullDescription: 'A.M. Distributors operates dedicated daily delivery routes across Chiplun and surrounding Konkan areas. We supply certified ISI packaged mineral water in tamper-evident sealed packaging to retail grocers, hospitality establishments, corporate canteens, and construction worksites with scheduled refill frequency.',
    iconName: 'Building2',
    features: [
      'Scheduled 20L Bubble Top Jar Route Delivery',
      'Carton & Case Supply for 500ml & 1L Bottles',
      'Dispenser Stand & Tap Hardware Support',
      'Guaranteed Batch Purity & Tamper-Proof Seals',
      'Flexible Credit & Invoicing for Bulk Institutional Clients'
    ],
    targetAudience: ['Retail Grocers', 'Hotels & Restaurants', 'Offices & Banks', 'Event Venues'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-am-2',
    brandId: 'am-distributors',
    title: 'Cold-Chain Dairy & Commercial Ice Cream Logistics',
    slug: 'cold-chain-dairy-ice-cream-logistics',
    shortDescription: 'Temperature-monitored refrigerated transit and 4:00 AM dispatch ensuring uninterrupted fresh dairy and -18°C ice cream supply.',
    fullDescription: 'Preserving freshness through strict cold-chain compliance. A.M. Distributors manages temperature-controlled delivery vehicles and insulated transport for daily fresh milk pouches, butter crates, dairy products, and commercial ice cream tubs, ensuring zero thermal abuse from central depot to neighborhood retail freezers.',
    iconName: 'Server',
    features: [
      'Daily 4:00 AM Morning Route Dispatch',
      '-18°C Deep Freeze Transit for Commercial Ice Creams',
      'Chilled Storage Compliance for Milk, Butter & Paneer',
      'Deep Freezer Maintenance & Replacement Assistance',
      'Real-Time Route Tracking & Delivery Confirmation'
    ],
    targetAudience: ['Supermarkets & Kiranas', 'Ice Cream Parlors', 'Bakeries & Sweet Marts', 'Hospitality Hubs'],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const initialProjects: Project[] = [
  {
    id: 'proj-1',
    brandId: 'nexalus',
    title: 'Apex Tech Park — Integrated Campus Infrastructure',
    slug: 'apex-tech-park-infrastructure',
    clientType: 'Enterprise',
    location: 'Electronic City, Bengaluru',
    description: 'Turnkey deployment of redundant 1 Gbps fiber leased connectivity paired with an enterprise 128-camera CP PLUS 4K surveillance grid across 4 interconnected office towers.',
    solutionProvided: 'Nexalus engineered a dual-ring fiber backbone, deployed 24-port PoE switching arrays, and installed AI-enabled perimeter dome and bullet cameras tied into a central security command center.',
    scope: [
      '128 × CP PLUS 4MP & 4K AI Cameras',
      'Redundant 1 Gbps Symmetrical Leased Line by One Broadband',
      '4 × 32-Channel Enterprise NVRs with 80TB RAID Storage',
      'Whole-Campus Managed Wi-Fi with 45 Cloud APs',
      'Central Operations Video Wall Setup'
    ],
    images: [
      '/images/projects/tech-park-real.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2025-11-15',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-2',
    brandId: 'nexalus',
    title: 'Ratnagiri Waterfront Resort & Commercial Security Grid',
    slug: 'ratnagiri-waterfront-resort-security',
    clientType: 'Commercial',
    location: 'Mirjole Coastal Strip, Ratnagiri, Maharashtra',
    description: 'Full perimeter defense and gigabit optical fiber deployment across an 18-acre waterfront resort with 4K Starlight color night-vision cameras and central security NOC.',
    solutionProvided: 'Installed marine-grade IP67 vandal-proof dome cameras along high-corrosion beach zones and wired high-speed fiber backhauls with uninterrupted guest Wi-Fi roaming.',
    scope: [
      '48 × CP PLUS 4K Starlight Color Night-Vision Domes',
      'Dedicated Symmetrical Optical Fiber Leased Line',
      'Whole-Property Wi-Fi 6 Mesh Roaming',
      'Gate ANPR Vehicle Tracking & Visitor Intercom'
    ],
    images: [
      '/images/projects/ratnagiri-resort-real.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-01-20',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-am-water-1',
    brandId: 'am-distributors',
    title: 'Chiplun MIDC Packaged 20L Mineral Water Bottling & Distribution',
    slug: 'chiplun-packaged-20l-mineral-water-distribution',
    clientType: 'Commercial',
    location: 'Kherdi MIDC, Chiplun 415605, Maharashtra',
    description: 'Automated sanitization and bulk dispatch hub supplying 3,500+ daily hermetically sealed 20-litre natural mineral water dispenser jars to commercial offices, industrial plants, and residential societies.',
    solutionProvided: 'Installed multi-stage reverse osmosis, ozonization, and automated steam-rinsing docks ensuring 100% bacterial sterility and scheduled daily doorstep van delivery across Chiplun and Khed.',
    scope: [
      '3,500+ Daily 20L Hermetically Sealed Dispenser Jars',
      'Automated 5-Stage Steam Sanitization & Rinsing Docks',
      'Dedicated Doorstep Delivery to 220+ Offices & Homes',
      'Regular BIS & FSSAI Lab Testing Certification'
    ],
    images: [
      '/images/products/am-water-jar-20l.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2025-10-01',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-am-water-2',
    brandId: 'am-distributors',
    title: 'Konkan Hospitality & Retail Bottled Mineral Water Distribution',
    slug: 'konkan-hospitality-bottled-water-distribution',
    clientType: 'Wholesale',
    location: 'Chiplun, Guhagar Coastal Belt & Ratnagiri Highway',
    description: 'Wholesale packaged drinking water distribution supplying 500ml and 1-litre retail shrink-wrapped bottle crates to hotels, resorts, wedding banquets, and highway travel hubs.',
    solutionProvided: 'Built palletized crate dispatch infrastructure with guaranteed same-day replenishment for hospitality banquets, roadside convenience stores, and Konkan tourist corridors.',
    scope: [
      '500ml & 1L Packaged Drinking Water Crates Wholesale',
      'Bulk Dispatch to 85+ Konkan Hotels, Resorts & Banquets',
      'Shrink-Wrapped Heavy-Duty Pallets with Punctual Delivery',
      'Doorstep Reorder & Same-Day Emergency Delivery'
    ],
    images: [
      '/images/products/am-water-bottles-retail.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2025-11-20',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-am-icecream-1',
    brandId: 'am-distributors',
    title: 'Sub-Zero (-18°C) Commercial Bulk Ice Cream Cold-Chain Depot',
    slug: 'sub-zero-commercial-ice-cream-cold-chain',
    clientType: 'Logistics',
    location: 'Chiplun Central Deep-Freeze Cold Room Depot',
    description: 'Dedicated -18°C deep-freeze cold storage and temperature-controlled reefer fleet supplying commercial 5-litre bulk ice cream tubs to parlor chains, resorts, and wedding caterers.',
    solutionProvided: 'Operates unbroken cold-chain corridors with real-time digital temperature data logging, preventing crystal formation and ensuring rich, creamy un-melted delivery from depot to freezer cabinet.',
    scope: [
      'Bulk 5L Commercial Tubs (Amul, Vadilal & Regional Flavors)',
      '-18°C Insulated Reefer Vans with Live GPS Temperature Log',
      'Zero-Melting Assurance from Central Depot to Freezer Cabinet',
      'Priority Summer & Festival Stock Replenishment Routes'
    ],
    images: [
      '/images/products/am-icecream-tub.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2025-12-15',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-am-icecream-2',
    brandId: 'am-distributors',
    title: 'Retail Freezer Display Cabinets & Ice Cream Novelty Restocking',
    slug: 'retail-freezer-ice-cream-novelty-restocking',
    clientType: 'Retail',
    location: 'Chiplun, Khed, Dapoli & Mahad Retail Outlets',
    description: 'Scheduled cold-chain restocking of over 150 retail display freezer cabinets with premium waffle cones, chocobars, kulfis, and family novelty ice cream packs.',
    solutionProvided: 'Refrigerated van routes operating on strict daily timetables with direct-to-freezer loading, minimizing temperature fluctuation and preserving texture.',
    scope: [
      'Premium Cones, Chocobars, Kulfis & Family Novelty Packs',
      'Supplying 150+ Retail Display Freezer Cabinets',
      'Weekly Scheduled Restocking & Expiry Management',
      'FSSAI Certified Deep-Freeze Cold-Room Staging'
    ],
    images: [
      '/images/products/am-icecream-cones.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-01-10',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-am-dairy-1',
    brandId: 'am-distributors',
    title: 'Daily 4:00 AM Fresh Pasteurized Milk Pouch Distribution Network',
    slug: 'daily-4am-fresh-pasteurized-milk-network',
    clientType: 'Logistics',
    location: 'Chiplun, Khed & Guhagar Morning Dairy Routes',
    description: 'Early morning 4:00 AM dispatch network delivering chilled standardized pasteurized milk pouches in sterilized food-grade crates to dairy booths and residential housing societies.',
    solutionProvided: 'Direct farm-to-depot chilled routing within 2 hours of pasteurization, ensuring pure, unadulterated freshness on breakfast tables across Chiplun by 6:30 AM.',
    scope: [
      'Standardized 4.5% Fat & 8.5% SNF Fresh Pasteurized Cow Milk',
      'Chilled Crates Dispatched Daily at 4:00 AM Before Sunrise',
      'Unbroken 2°C–4°C Insulated Chilled Vehicle Network',
      'Supplying 140+ Dairy Counters Across Chiplun Taluka'
    ],
    images: [
      '/images/products/am-fresh-milk-dairy.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-02-01',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-am-dairy-2',
    brandId: 'am-distributors',
    title: 'Institutional Pure Table Butter, Cow Ghee & Dairy Block Wholesale',
    slug: 'institutional-pure-butter-cow-ghee-cheese',
    clientType: 'Wholesale',
    location: 'Chiplun Commercial Bakery & Hotel Supply Hub',
    description: 'Wholesale dairy distribution supplying commercial bakeries, sweet marts, and restaurants with pure table butter blocks, Agmark certified desi cow ghee, and cheese.',
    solutionProvided: 'Temperature-controlled cold-room storage for bulk dairy fats, butter slabs, and mozzarella cheese blocks with scheduled institutional invoicing and volume discounts.',
    scope: [
      'Pure Salted Table Butter (100g, 500g & 5kg Bulk Blocks)',
      'Agmark Certified Desi Cow Ghee Tins (15kg Catering Tins)',
      'Fresh Malai Paneer & Mozzarella Pizza Cheese Blocks',
      'Daily Morning Delivery Direct to Professional Kitchens'
    ],
    images: [
      '/images/products/am-butter-block.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-02-28',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-am-hub',
    brandId: 'am-distributors',
    title: 'A.M. Distributors Chiplun Central Logistics & Cold-Storage Depot',
    slug: 'am-distributors-chiplun-central-depot',
    clientType: 'Logistics',
    location: 'Kherdi MIDC, Chiplun 415605, Maharashtra',
    description: 'State-of-the-art multi-chamber cold storage facility and dedicated fleet headquarters coordinating mineral water bottling docks, sub-zero ice cream chambers, and daily morning dairy distribution.',
    solutionProvided: 'Engineered central depot with insulated loading bays, 24/7 backup refrigeration generators, automated 20L bottle steam docks, and GPS-monitored distribution vehicles.',
    scope: [
      'Multi-Chamber Cold Room Storage (-18°C Deep-Freeze to 4°C Chilled)',
      'Dedicated Fleet of Insulated Temperature-Controlled Delivery Vans',
      'Automated Loading Docks for Mineral Water Jars & Dairy Crates',
      'Konkan Industrial Corridor Strategic Wholesale Distribution Hub'
    ],
    images: [
      '/images/am-warehouse-depot.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2025-10-01',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-4',
    brandId: 'nexalus',
    title: 'Sangli-Kolhapur Industrial Corridor Manufacturing Plant',
    slug: 'sangli-kolhapur-industrial-manufacturing',
    clientType: 'Industrial',
    location: 'Kupwad MIDC, Sangli, Maharashtra',
    description: 'Heavy industrial facility deployment with 45,000 sq.ft. structured Cat6A pure copper cabling, 10G optical uplinks, and AI motion tracking PTZ cameras.',
    solutionProvided: 'Nexalus engineered an industrial switch fabric with hardware firewalls, organized 42U server cabinets, and centralized monitoring with remote live view.',
    scope: [
      '32 × CP PLUS High-Bay PTZ Domes with Auto-Tracking',
      'Organized 42U Server Cabinets & 10G SFP+ Uplinks',
      'Fluke-Certified Pure Copper Cat6A Structured Cabling',
      '40TB RAID NVR Storage with 90-Day Archival SLA'
    ],
    images: [
      '/images/projects/industrial-plant-real.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-02-18',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-6',
    brandId: 'cp-plus',
    title: 'Grand Horizon Luxury Residency Surveillance Upgrade',
    slug: 'grand-horizon-surveillance',
    clientType: 'Residential',
    location: 'Indiranagar & Electronic City Corridor',
    description: 'Modernization of perimeter, parking basement, and lobby security for an upscale 240-unit residential gated community.',
    solutionProvided: 'Replaced legacy analog cameras with 64 CP PLUS Starlight full-color IP cameras and established ANPR barrier gate tracking for resident and visitor vehicles.',
    scope: [
      '64 × CP PLUS Full-Color Night Vision IP Cameras',
      'ANPR Vehicle License Plate Automatic Barrier Sync',
      'High-Speed Basement Wi-Fi Backhaul by One Broadband',
      'Resident Security Guard Intercom & Control Station'
    ],
    images: [
      '/images/projects/luxury-residency-real.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-02-10',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-7',
    brandId: 'one-broadband',
    title: 'Chiplun Urban GPON Metro Optical Fiber Backbone Network',
    slug: 'chiplun-urban-gpon-metro-fiber',
    clientType: 'Enterprise',
    location: 'Chiplun Commercial Hub & City Corridor, Maharashtra',
    description: 'Underground and aerial 24-core single-mode optical fiber ring deployment delivering high-speed symmetrical FTTH internet to commercial parks and residential complexes.',
    solutionProvided: 'Engineered high-density optical distribution frames (ODF), fusion-spliced zero-loss junctions, and 10G OLT core switching ensuring 99.9% uptime with dual-ring failover.',
    scope: [
      '28 km Armored 24-Core Single-Mode Fiber Ring',
      'High-Capacity 10G GPON OLT Core Station',
      'Sub-15ms Low-Latency Bandwidth Delivery',
      '24/7 Redundant Fiber Ring Failover Architecture'
    ],
    images: [
      '/images/fiber-technician.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-01-15',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'proj-8',
    brandId: 'cp-plus',
    title: 'Konkan Highway Smart Traffic & ANPR Surveillance Grid',
    slug: 'konkan-highway-smart-traffic-anpr',
    clientType: 'Government',
    location: 'NH-66 Highway Gateway & Chiplun Toll Sector, Maharashtra',
    description: 'Turnkey public safety video surveillance installation equipped with ultra-low light AI automated license plate recognition (ANPR) and 360-degree PTZ speed dome cameras.',
    solutionProvided: 'Integrated 4K optical zoom speed domes with an edge-AI central command control room, industrial PoE+ switches, and solar-backed uninterruptible power supply arrays.',
    scope: [
      '36 × CP PLUS AI Starlight 4K Speed Dome PTZs',
      'Dual-Lane Automated License Plate Recognition (ANPR)',
      'Solar-Backed 48V Off-Grid Industrial UPS Arrays',
      'Direct Encrypted Feed to Municipal Command Center'
    ],
    images: [
      '/images/cctv-control-room.jpg'
    ],
    featured: true,
    published: true,
    completionDate: '2026-03-12',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const initialServiceAreas: ServiceArea[] = [
  {
    id: 'sa-chiplun',
    brandId: 'am-distributors',
    locality: 'Kherdi MIDC, Chiplun Central & Bazaar Road',
    city: 'Chiplun',
    state: 'Maharashtra',
    pincode: '415605',
    status: 'fully_operational',
    services: [
      '20-Litre Packaged Mineral Water Jars',
      'Bottled Drinking Water Cases (500ml/1L)',
      'Commercial Bulk Ice Cream Tubs (Amul / Vadilal)',
      'Daily Farm-Fresh Milk Pouches & Dairy',
      'Cold-Chain Refrigerated Logistics Fleet',
      'Chiplun Depot Wholesale Booking'
    ],
    notes: 'Central Depot Hub — Daily 4:00 AM morning route dispatch across Chiplun & surrounding MIDC',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-ratnagiri',
    brandId: 'all',
    locality: 'Mirjole MIDC, Port Road, Coastal Strip & City Center',
    city: 'Ratnagiri',
    state: 'Maharashtra',
    pincode: '415612',
    status: 'fully_operational',
    services: [
      'Commercial 4K CCTV Video Surveillance',
      'High-Speed Optical Fiber Internet',
      'Enterprise Switching & Managed Wi-Fi',
      'Cold-Chain Logistics Supply',
      '20L Mineral Water Delivery',
      'Same-Day Onsite Technical Survey'
    ],
    notes: 'Full active regional coverage with local technicians and refrigerated depot supply lines',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-sangli',
    brandId: 'nexalus',
    locality: 'Kupwad MIDC, Vishrambag, Market Yard & City Core',
    city: 'Sangli',
    state: 'Maharashtra',
    pincode: '416416',
    status: 'fully_operational',
    services: [
      'Commercial 4K CCTV Surveillance Systems',
      'Symmetrical Gigabit Optical Fiber Leased Line',
      'Enterprise IT Racks & PoE+ Switching',
      'Fluke-Certified Pure Copper Cat6A Cabling',
      'CCTV AMC & Field Maintenance SLA'
    ],
    notes: 'Dedicated on-site technician team in Sangli with 45-minute emergency restoration SLA',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-kolhapur',
    brandId: 'nexalus',
    locality: 'Shiroli MIDC, Gokul Shirgaon Industrial & Tarabai Park',
    city: 'Kolhapur',
    state: 'Maharashtra',
    pincode: '416001',
    status: 'fully_operational',
    services: [
      'Commercial 4K CCTV Video Surveillance',
      'Gigabit Optical Fiber FTTH Broadband',
      'Managed Wi-Fi 6 Routers & Whole-Premises Mesh',
      'Pure Copper Cat6A Structured Office Cabling',
      'Hardware Firewall Installation'
    ],
    notes: 'Direct authorized OEM integrations with authentic serial number warranties',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-pune',
    brandId: 'nexalus',
    locality: 'Hinjewadi IT Park, Shivajinagar, Baner & Hadapsar',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    status: 'fully_operational',
    services: [
      'Enterprise Layer-2/3 Managed PoE+ Switching',
      'Security Command Center 4K Video Wall Integration',
      '10G SFP+ Optical Leased Line Backhaul',
      '24/7 Operations NOC SLA Monitoring',
      'Door Access Terminals & Smart Intercoms'
    ],
    notes: 'Corporate infrastructure consulting with certified network & security engineers',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-mumbai',
    brandId: 'nexalus',
    locality: 'BKC, Andheri East Industrial & Navi Mumbai MIDC',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    status: 'fully_operational',
    services: [
      'Turnkey Commercial CCTV Surveillance Grids',
      'Enterprise Structured Cabling Cat6A & Fiber',
      'Dedicated Symmetrical Business Leased Line',
      'High-Bay Warehouse Camera Installations'
    ],
    notes: 'Enterprise project delivery with Fluke-certified testing and multi-node switch fabrics',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-khed',
    brandId: 'am-distributors',
    locality: 'Khed Bazaar, MIDC Zone & Guhagar Coastal Road',
    city: 'Khed',
    state: 'Maharashtra',
    pincode: '415703',
    status: 'fully_operational',
    services: [
      '20-Litre Packaged Mineral Water Jars',
      'Commercial Ice Cream Wholesale (Amul / Vadilal)',
      'Daily 4:00 AM Farm-Fresh Milk Pouches',
      'Doorstep Delivery SLA for Retailers & Resorts'
    ],
    notes: 'Daily scheduled refrigerated van runs departing from Chiplun depot at 4:00 AM',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-satara',
    brandId: 'nexalus',
    locality: 'Satara MIDC, Satara City Center & Highway Corridor',
    city: 'Satara',
    state: 'Maharashtra',
    pincode: '415001',
    status: 'expanding_soon',
    services: [
      'Commercial 4K CCTV Video Surveillance',
      'High-Speed Optical Fiber Internet',
      'Office Networking & Managed Switches',
      'Advance Project Site Surveys'
    ],
    notes: 'Currently accepting advance site survey bookings; weekly dedicated installation slots',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-karad',
    brandId: 'all',
    locality: 'Karad MIDC, Malkapur, Vidyanagar & Karad City Core',
    city: 'Karad',
    state: 'Maharashtra',
    pincode: '415110',
    status: 'fully_operational',
    services: [
      'Commercial 4K CCTV Video Surveillance',
      'High-Speed Optical Fiber Internet',
      'Enterprise Networking & Managed Switches',
      '20-Litre Packaged Mineral Water Jars',
      'Commercial Bulk Ice Cream Wholesale',
      'Advance Project Site Surveys'
    ],
    notes: 'Direct operational hub and route coverage across Karad MIDC, Malkapur and central Karad',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sa-jaysingpur',
    brandId: 'all',
    locality: 'Jaysingpur MIDC',
    city: 'Jaysinghpur',
    state: 'Maharashtra',
    pincode: '416103',
    status: 'fully_operational',
    services: [
      '20-Litre Packaged Drinking Water',
      'Premium Bulk Ice Cream Delivery',
      'Farm Fresh Cow & Buffalo Milk',
      'Cold-Chain Logistics & Transport',
      '4K CCTV Surveillance',
      'Enterprise Networking & Switching',
      'Annual Maintenance Contract (AMC)',
      'Structured Cabling & Rack Setup',
      'Optical Fiber Internet'
    ],
    notes: 'Operational delivery and technical support hub active across Jaysingpur MIDC and commercial corridors.',
    updatedAt: new Date().toISOString()
  }
];

export const initialFaqs: FAQ[] = [
  // Nexalus Parent FAQs
  {
    id: 'faq-1',
    brandId: 'nexalus',
    category: 'General',
    question: 'What is the relationship between Nexalus Innovations LLP, CP PLUS, and One Broadband?',
    answer: 'Nexalus Innovations LLP is the parent technology and infrastructure company. We operate and deliver two dedicated business divisions: CP PLUS (providing authorized surveillance, CCTV equipment, and security installations) and One Broadband (delivering high-speed fiber internet and enterprise networking). This unified structure allows clients to access both critical services through a single, accountable corporate partner.',
    order: 1,
    published: true
  },
  {
    id: 'faq-2',
    brandId: 'nexalus',
    category: 'Solutions',
    question: 'Can I get a combined package for both internet connectivity and CCTV surveillance?',
    answer: 'Yes! Our Integrated Infrastructure packages are specifically designed for businesses, apartment societies, and modern homes that need high-speed internet and security surveillance installed simultaneously. Combining both minimizes cabling disruption and provides a consolidated billing and support contract.',
    order: 2,
    published: true
  },
  // CP PLUS FAQs
  {
    id: 'faq-3',
    brandId: 'cp-plus',
    category: 'Surveillance',
    question: 'Can I monitor my CP PLUS CCTV cameras remotely on my smartphone?',
    answer: 'Absolutely. All our modern CP PLUS IP cameras and DVR/NVR setups are configured with the secure CP PLUS mobile app (iOS and Android). You can view live streams, review historical recordings, receive push notifications on motion detection, and capture snapshots from anywhere with an active internet connection.',
    order: 3,
    published: true
  },
  {
    id: 'faq-4',
    brandId: 'cp-plus',
    category: 'Installation & Warranty',
    question: 'What warranty and after-sales support do you provide on CCTV systems?',
    answer: 'All CP PLUS hardware carries official manufacturer warranties (typically 1 to 2 years depending on the model). In addition, Nexalus Innovations LLP provides professional installation warranties and flexible Annual Maintenance Contracts (AMC) with dedicated engineer response times.',
    order: 4,
    published: true
  },
  // One Broadband FAQs
  {
    id: 'faq-5',
    brandId: 'one-broadband',
    category: 'Broadband',
    question: 'How fast is One Broadband installation once I place a connection request?',
    answer: 'In our fully operational service areas, standard residential connection installation takes between 24 and 48 hours following application verification. For enterprise leased line circuits requiring custom fiber trenching, timelines are tailored to site specifications.',
    order: 5,
    published: true
  },
  {
    id: 'faq-6',
    brandId: 'one-broadband',
    category: 'Plans & Speeds',
    question: 'Are One Broadband upload and download speeds symmetrical?',
    answer: 'Yes, our 100% optical fiber (FTTH) network delivers symmetrical speeds, meaning your upload speed matches your download speed. This is crucial for smooth video conferencing, cloud file backups, online streaming, and enterprise server syncing.',
    order: 6,
    published: true
  },
  // A.M. Distributors Chiplun FAQs
  {
    id: 'faq-am-1',
    brandId: 'am-distributors',
    category: 'Packaged Mineral Water',
    question: 'What are the minimum order quantities for daily 20-Litre packaged mineral water delivery in Chiplun?',
    answer: 'For commercial offices, institutions, banquet halls, and residential colonies across Chiplun, Kherdi MIDC, and Khed, our minimum doorstep delivery route order is 5 hermetic jars per delivery drop, or an active weekly subscription contract with scheduled route refills.',
    order: 7,
    published: true
  },
  {
    id: 'faq-am-2',
    brandId: 'am-distributors',
    category: 'Cold-Chain Ice Cream',
    question: 'How does A.M. Distributors guarantee the cold-chain temperature for commercial ice cream tubs?',
    answer: 'Our dedicated logistics fleet utilizes certified insulated reefer delivery vans equipped with active -18°C deep-freeze refrigeration units and digital temperature loggers. We guarantee zero melting or ice-crystal formation from our central Chiplun cold depot to your retail freezers.',
    order: 8,
    published: true
  },
  {
    id: 'faq-am-3',
    brandId: 'am-distributors',
    category: 'Fresh Milk & Dairy',
    question: 'What time are early morning fresh pasteurized milk and table butter deliveries dispatched?',
    answer: 'Our early morning dairy logistics routes begin dispatch at 4:00 AM daily. We deliver standardized 4.5% fat pasteurized cow and buffalo milk pouches in sanitized crates, table butter blocks, and pure cow ghee to retail grocers and institutional canteens before 6:30 AM.',
    order: 9,
    published: true
  },
  {
    id: 'faq-am-4',
    brandId: 'am-distributors',
    category: 'Wholesale B2B Terms',
    question: 'Can retail supermarkets and restaurants open wholesale credit distribution accounts?',
    answer: 'Yes. Verified grocers, hotel chains, bakery manufacturers, and caterers can apply for wholesale distribution accounts. After standard FSSAI and depot KYC verification, we offer structured 15-day or 30-day billing cycles with automated order replenishments.',
    order: 10,
    published: true
  },
  {
    id: 'faq-am-5',
    brandId: 'am-distributors',
    category: 'Route Coverage',
    question: 'Which areas and towns are covered by A.M. Distributors daily delivery routes?',
    answer: 'We operate daily route coverage across Chiplun Central, Kherdi MIDC, Bahadursheikh Naka, Mumbai-Goa Highway corridor, Khed Bazaar, and Guhagar Coastal Road, ensuring timely cold-chain supply across the Ratnagiri industrial belt.',
    order: 11,
    published: true
  }
];

export const DEFAULT_AM_SLIDES: HeroSlide[] = [
  {
    id: 'slide-am-1',
    title: 'A.M. Distributors Chiplun',
    subtitle: 'Packaged Mineral Water \u2022 Ice Cream Distributor \u2022 Milk, Butter & All Dairy Products',
    description: "Chiplun's cold-chain and commercial distribution hub operating under Nexalus Innovations LLP.",
    imageUrl: '/images/projects/real-warehouse-distribution.jpg',
    badge: 'Chiplun Regional Cold-Chain & Commercial Wholesale Logistics',
    primaryCtaText: 'Order Wholesale Supply',
    primaryCtaLink: '/brands/am-distributors/products',
    secondaryCtaText: 'Contact Chiplun Depot',
    secondaryCtaLink: '/contact',
    order: 1
  },
  {
    id: 'slide-am-2',
    title: 'Packaged Mineral Water Supply',
    subtitle: '20-Litre Hermetic Sealed Dispensers & 500ml / 1L Bottled Water Cases',
    description: 'Automated steam-sanitized hermetic bottles with scheduled doorstep delivery.',
    imageUrl: '/images/products/am-water-jar-20l.jpg',
    badge: 'Ozone-Treated & Automated Steam-Sanitized Jars',
    primaryCtaText: 'Book Water Route Subscription',
    primaryCtaLink: '/brands/am-distributors/products',
    secondaryCtaText: 'View Mineral Water Specs',
    secondaryCtaLink: '/brands/am-distributors/products',
    order: 2
  },
  {
    id: 'slide-am-3',
    title: 'Commercial Bulk Ice Cream Tubs',
    subtitle: 'Amul, Vadilal & Regional Gourmet Assortments for Parlors & Banquets',
    description: 'Certified -18\u00b0C refrigerated fleet guaranteeing crystal-free, un-melted texture.',
    imageUrl: '/images/products/am-icecream-tub.jpg',
    badge: 'Certified -18\u00b0C Deep-Freeze Transport Fleet',
    primaryCtaText: 'Inquire Ice Cream Wholesale',
    primaryCtaLink: '/brands/am-distributors/products',
    secondaryCtaText: 'Explore Flavor Portfolio',
    secondaryCtaLink: '/brands/am-distributors/products',
    order: 3
  },
  {
    id: 'slide-am-4',
    title: 'Farm-Fresh Milk & Pure Dairy',
    subtitle: 'Standardized 4.5% Fat Milk, Pure Cow Ghee & Table Butter Blocks',
    description: 'Chilled within 2 hours of milking with 4:00 AM morning delivery routes.',
    imageUrl: '/images/products/am-fresh-milk-dairy.jpg',
    badge: 'Daily 4:00 AM Direct Farm Sourcing',
    primaryCtaText: 'Join Morning Milk Route',
    primaryCtaLink: '/brands/am-distributors/products',
    secondaryCtaText: 'Dairy Price Breakdown',
    secondaryCtaLink: '/brands/am-distributors/products',
    order: 4
  }
];

export const DEFAULT_NEXALUS_SLIDES: HeroSlide[] = [
  {
    id: 'slide-nex-1',
    title: 'Connecting Businesses. Protecting What Matters.',
    subtitle: 'Tier-3 Datacenter Racks, Optical Backbones & Cloud Switching',
    description: 'High-availability server rack deployments, enterprise routing, and resilient digital infrastructure engineered for 99.99% uptime under Nexalus Innovations LLP.',
    imageUrl: '/images/fermilab-blue-racks-real.jpg',
    badge: 'Enterprise Server Infrastructure',
    primaryCtaText: 'Request Quotation',
    primaryCtaLink: '/quote',
    secondaryCtaText: 'Explore Solutions',
    secondaryCtaLink: '/brands/nexalus-innovations',
    order: 1
  },
  {
    id: 'slide-nex-2',
    title: 'Gigabit Optical Fiber Internet Connectivity',
    subtitle: 'Dedicated Leased Lines, Symmetric Bandwidth & Ultra-Low Latency',
    description: 'Direct fiber-to-the-business broadband with zero packet loss, burstable speeds, and 24/7 proactive network operations center monitoring.',
    imageUrl: '/images/fiber-optic-glowing.jpg',
    badge: 'Gigabit Optical Fiber',
    primaryCtaText: 'View Fiber Plans',
    primaryCtaLink: '/plans',
    secondaryCtaText: 'Check Coverage',
    secondaryCtaLink: '/coverage',
    order: 2
  },
  {
    id: 'slide-nex-3',
    title: 'Enterprise Managed Networking & Core Switching',
    subtitle: 'Layer-2/3 Managed Switches, Structured Cabling & Wi-Fi 6 Mesh',
    description: 'Robust enterprise switching fabrics, VLAN network segmentation, high-density office cabling, and high-throughput routing designed for zero downtime.',
    imageUrl: '/images/network-hero-banner.jpg',
    badge: 'Enterprise IT Networking',
    primaryCtaText: 'Network Consultation',
    primaryCtaLink: '/quote',
    secondaryCtaText: 'Explore Hardware',
    secondaryCtaLink: '/products',
    order: 3
  },
  {
    id: 'slide-nex-4',
    title: 'Commercial AI CCTV & Smart Surveillance Grids',
    subtitle: '4K Night Vision IP Cameras, Face Recognition & Cloud Remote Monitoring',
    description: 'Advanced video surveillance solutions featuring intelligent human/vehicle tracking, weather-resistant commercial dome cameras, and live mobile monitoring.',
    imageUrl: '/images/cctv-hero-banner.jpg',
    badge: 'AI Video Surveillance',
    primaryCtaText: 'Book Security Survey',
    primaryCtaLink: '/quote',
    secondaryCtaText: 'View Camera Systems',
    secondaryCtaLink: '/brands/nexalus-innovations',
    order: 4
  },
  {
    id: 'slide-nex-5',
    title: 'Modern Commercial Building & IT Campus Solutions',
    subtitle: 'Turnkey Enterprise Corporate Infrastructure & Multi-Facility Operations',
    description: 'Complete campus technology architecture combining high-speed fiber backbones, structured copper runs, wireless coverage, and centralized security control.',
    imageUrl: '/images/projects/tech-park-real.jpg',
    badge: 'Turnkey Enterprise Campus',
    primaryCtaText: 'Request Quotation',
    primaryCtaLink: '/quote',
    secondaryCtaText: 'Explore All Divisions',
    secondaryCtaLink: '/brands/nexalus-innovations',
    order: 5
  }
];

export const DEFAULT_INNOVATIONS_SLIDES: HeroSlide[] = [
  {
    id: 'slide-inno-1',
    title: 'Nexalus Innovations',
    subtitle: 'Commercial CCTV Surveillance • High-Speed Optical Fiber • Enterprise IT Networking',
    description: 'Certified 4K AI video surveillance, symmetrical enterprise fiber connectivity, and managed layer-2/3 network fabrics engineered for mission-critical operations.',
    imageUrl: '/images/tony-webster-server-room.jpg',
    badge: 'Enterprise Turnkey Engineering Division • Nexalus Innovations LLP',
    primaryCtaText: 'Request Commercial Proposal',
    primaryCtaLink: '/brands/nexalus-innovations/contact',
    secondaryCtaText: 'Contact Technology Desk',
    secondaryCtaLink: '/brands/nexalus-innovations/contact',
    order: 1
  },
  {
    id: 'slide-inno-2',
    title: '4K AI Video Surveillance & Command Centers',
    subtitle: 'Commercial CP-PLUS IP Domes, PTZ Speed Domes, NVRs & Centralized SOCs',
    description: 'State-of-the-art AI-powered video security monitoring with human/vehicle intrusion recognition and automated perimeter alerts.',
    imageUrl: '/images/products/cp-dome.jpg',
    badge: 'Certified Security Engineering & Command Center Deployment',
    primaryCtaText: 'Explore CCTV Solutions',
    primaryCtaLink: '/brands/nexalus-innovations/products',
    secondaryCtaText: 'Download Security Spec Sheet',
    secondaryCtaLink: '/brands/nexalus-innovations/contact',
    order: 2
  },
  {
    id: 'slide-inno-3',
    title: 'High-Speed Enterprise Optical Fiber',
    subtitle: 'Multi-Gigabit Dedicated Leased Lines & Symmetrical Campus Backbones',
    description: 'Zero-downtime optical fiber network integration with automated failover and 99.9% uptime SLA guarantee.',
    imageUrl: '/images/products/fiber-ont.jpg',
    badge: 'Carrier-Grade Optical Ring Infrastructure',
    primaryCtaText: 'View Fiber Tariffs',
    primaryCtaLink: '/brands/nexalus-innovations/services',
    secondaryCtaText: 'Schedule Fiber Feasibility',
    secondaryCtaLink: '/brands/nexalus-innovations/contact',
    order: 3
  },
  {
    id: 'slide-inno-4',
    title: 'Managed Layer 2/3 Switching & Cyber Security',
    subtitle: 'PoE+ Gigabit Network Switches, Hardware Firewalls & Certified Cat6A Racks',
    description: 'High-density structured cabling, enterprise server cabinets, and next-generation firewall security appliances.',
    imageUrl: '/images/products/poe-switch.jpg',
    badge: 'Industrial Structured Cabling & Switching Fabrics',
    primaryCtaText: 'Explore IT Hardware',
    primaryCtaLink: '/brands/nexalus-innovations/products',
    secondaryCtaText: 'Consult an IT Engineer',
    secondaryCtaLink: '/brands/nexalus-innovations/contact',
    order: 4
  }
];

export const initialBanners: SiteBanner[] = [
  {
    id: 'ban-parent',
    brandId: 'nexalus',
    title: 'Connecting Businesses. Protecting What Matters.',
    subtitle: 'Nexalus Innovations LLP delivers connectivity, security and networking solutions designed for homes, businesses and modern enterprises.',
    badge: 'Enterprise Networking & Multi-Company Solutions',
    ctaText: 'Explore Our Solutions',
    ctaLink: '/services',
    secondaryCtaText: 'Request Quotation',
    secondaryCtaLink: '/quote',
    active: true,
    imageUrl: '/images/hero-server.jpg',
    supportPhone: '+91 98765 43210',
    supportEmail: 'contact@nexalusinnovations.com',
    officeAddress: 'Chiplun Central Office, Maharashtra 415605',
    workingHours: 'Mon - Sat: 9:00 AM - 7:00 PM',
    showHero: true,
    showTeam: true,
    showFaqs: true,
    showContact: true,
    slides: DEFAULT_NEXALUS_SLIDES,
    ourBrandsCards: DEFAULT_OUR_BRANDS_CARDS,
    sectionsOrder: DEFAULT_PARENT_SECTIONS
  },
  {
    id: 'ban-innovations',
    brandId: 'nexalus-innovations',
    title: 'Nexalus Innovations',
    subtitle: 'The specialized engineering division of Nexalus Innovations LLP. We architect and deploy certified 4K CCTV surveillance grids, high-speed optical fiber connectivity, and managed enterprise networking across Maharashtra.',
    badge: 'Optical Fiber Broadband & CCTV Surveillance',
    ctaText: 'View Tech Products & Plans',
    ctaLink: '/brands/nexalus-innovations/products',
    secondaryCtaText: 'View Fiber Tariffs',
    secondaryCtaLink: '/plans',
    active: true,
    imageUrl: '/images/simple-cctv-camera.jpg',
    supportPhone: '+91 98765 43211',
    supportEmail: 'support@nexalusinnovations.com',
    officeAddress: 'Tech Engineering Depot, Chiplun 415605',
    workingHours: 'Mon - Sun: 8:00 AM - 8:00 PM',
    showHero: true,
    showTeam: true,
    showFaqs: true,
    showContact: true,
    slides: DEFAULT_INNOVATIONS_SLIDES,
    sectionsOrder: DEFAULT_INNOVATIONS_SECTIONS,
    navbarSettings: {
        logoUrl: '',
        brandName: 'NEXALUS INNOVATIONS',
        tagline: 'CCTV • Fiber Internet • Enterprise IT Networking',
        topBannerText: '24/7 Operations NOC SLA',
        topBannerLinkText: 'Tech Support Desk',
        topBannerLinkPath: '/brands/nexalus-innovations/contact',
        showTopBanner: true,
        navLinks: [
          { id: 'nav-inno-home', label: 'Home', path: '/brands/nexalus-innovations', visible: true, order: 1 },
          { id: 'nav-inno-about', label: 'About Us', path: '/brands/nexalus-innovations/about', visible: true, order: 2 },
          { id: 'nav-inno-products', label: 'Products', path: '/brands/nexalus-innovations/products', visible: true, order: 3 },
          { id: 'nav-inno-services', label: 'Services & AMC', path: '/brands/nexalus-innovations/services', visible: true, order: 4 },
          { id: 'nav-inno-contact', label: 'Contact & Sales', path: '/brands/nexalus-innovations/contact', visible: true, order: 5 }
        ],
        quoteButtonLabel: 'Request Commercial Proposal',
        showQuoteButton: true
      },
      footerSettings: {
        phone: '+91 9158886444',
        email: 'sales@nexalusinnovations.com',
        address: 'Nexalus Innovations Tech Center, Maharashtra 415605',
        workingHours: 'Mon - Sun: 8:00 AM - 8:00 PM',
        description: 'Operating as the dedicated technology division under Nexalus Innovations LLP. Authorized contractor for 4K CCTV surveillance grids, high-speed optical fiber internet, managed switching, and certified AMC maintenance.',
        visible: true
      },
      showcaseProductIds: {
        cctv: ['prod-cp-1', 'prod-cp-2', 'prod-cp-5', 'prod-cp-3', 'prod-cp-4', 'prod-cp-6'],
        fiber: ['prod-ob-1', 'prod-ob-2', 'prod-ob-6', 'prod-ob-3', 'prod-ob-4', 'prod-ob-5'],
        networking: ['prod-itti-6', 'prod-itti-1', 'prod-itti-2', 'prod-itti-4', 'prod-itti-5', 'prod-itti-3']
      }
  },
  {
    id: 'ban-am',
    brandId: 'am-distributors',
    title: 'A.M. Distributors Chiplun',
    subtitle: 'The dedicated regional cold-chain and commercial distribution hub for Chiplun and the Konkan region. Operating under Nexalus Innovations LLP, we manage temperature-controlled refrigerated logistics for packaged mineral water, commercial ice creams, farm-fresh milk, butter, and complete dairy supplies.',
    badge: 'Konkan Cold-Chain & Wholesale Distribution',
    ctaText: 'Order Wholesale Supply',
    ctaLink: '/brands/am-distributors/products',
    secondaryCtaText: 'Route Logistics',
    secondaryCtaLink: '/brands/am-distributors/services',
    active: true,
    imageUrl: '/images/products/amul-milk.jpg',
    supportPhone: '+91 98765 43212',
    supportEmail: 'depot@amdistributors.com',
    officeAddress: 'A.M. Distributors Depot, Chiplun Industrial Zone 415605',
    workingHours: 'Daily Route Dispatch: 4:00 AM - 8:00 PM',
    showHero: true,
    showTeam: true,
    showFaqs: true,
    showContact: true,
          slides: DEFAULT_AM_SLIDES,
      navbarSettings: {
        logoUrl: '',
        brandName: 'A.M. DISTRIBUTORS CHIPLUN',
        tagline: 'Mineral Water • Dairy Products • Cold-Chain Logistics Hub',
        topBannerText: 'Dispatch: Daily 4:00 AM Morning Route',
        topBannerPhone: '+91 9158886444',
        showTopBanner: true,
        navLinks: [
          { id: 'nav-am-home', label: 'Home', path: '/brands/am-distributors', visible: true, order: 1 },
          { id: 'nav-am-about', label: 'About Depot', path: '/brands/am-distributors/about', visible: true, order: 2 },
          { id: 'nav-am-products', label: 'Products & Supplies', path: '/brands/am-distributors/products', visible: true, order: 3 },
          { id: 'nav-am-services', label: 'Cold-Chain & Fleet', path: '/brands/am-distributors/services', visible: true, order: 4 },
          { id: 'nav-am-contact', label: 'Depot Contact & Wholesale', path: '/brands/am-distributors/contact', visible: true, order: 5 }
        ],
        quoteButtonLabel: 'Wholesale Supply Booking',
        showQuoteButton: true
      },
      distributionVerticals: [
        {
          id: 'vert-water',
          name: 'Packaged Mineral Water',
          description: 'Purified mineral water in heavy-duty 20-litre hermetic dispenser jars and retail bottle crates with automated steam sanitization.',
          iconName: 'Droplets',
          image: '/images/products/am-water-jar-20l.jpg',
          highlights: [
            '20-Litre Hermetic Dispenser Jars',
            '500ml & 1L Crates Available',
            'Daily Doorstep Office & Home Delivery'
          ],
          visible: true,
          order: 1
        },
        {
          id: 'vert-icecream',
          name: 'Ice Cream Distribution',
          description: 'Authorised distributor for premium branded ice cream sticks, cones, cups, family bulk tubs, and impulse packs with temperature guarantee.',
          iconName: 'IceCream',
          image: '/images/products/ice-cream-tub.jpg',
          highlights: [
            'Deep Freeze Sub-Zero Cold-Rooms',
            'Insulated Route Delivery Fleet',
            'Full Retail Range & Seasonal Packs'
          ],
          visible: true,
          order: 2
        },
        {
          id: 'vert-milk',
          name: 'Pasteurized Milk',
          description: 'Fresh morning pasteurized cow and buffalo milk pouches delivered under strict cold-chain dispatch for hotels, dairies, and grocers.',
          iconName: 'Milk',
          image: '/images/products/amul-milk.jpg',
          highlights: [
            'Cow & Buffalo Milk Daily Pouches',
            'Morning Route Dispatch Before 6 AM',
            'Zero Preservative Quality Assured'
          ],
          visible: true,
          order: 3
        },
        {
          id: 'vert-dairy',
          name: 'Butter & Dairy Products',
          description: 'Commercial wholesale supply of pasteurized salted and unsalted butter blocks, processed cheese, paneer, and fermented curd.',
          iconName: 'Sparkles',
          image: '/images/products/amul-butter.jpg',
          highlights: [
            '100g, 500g & Bulk Commercial Blocks',
            'Fresh Paneer & Curd Regular Stock',
            'Constant Refrigeration Guarantee'
          ],
          visible: true,
          order: 4
        }
      ],
      footerSettings: {
        phone: '+91 9158886444',
        email: 'depot@amdistributors.com',
        address: 'A.M. Distributors Depot, Chiplun Industrial Zone 415605',
        workingHours: 'Daily Route Dispatch: 4:00 AM - 8:00 PM',
        dispatchSchedule: 'Morning Dispatch Route 4:00 AM - 8:00 PM',
        description: 'Operating as the regional cold-chain and commercial distribution hub under Nexalus Innovations LLP. Authorized primary distributor for 20L hermetic mineral water jars, commercial ice creams, pasteurized milk, and refrigerated logistics across the Konkan belt.',
        visible: true
      }
  }
];

export const initialUsers: AdminUser[] = [
  {
    uid: 'admin-parent-01',
    displayName: 'Nexalus Corporate Master Admin',
    email: 'admin@nexalus.com',
    role: 'super_admin',
    assignedBrandId: 'all',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-parent-02',
    displayName: 'Nexalus Corporate Master Admin',
    email: 'admin@nexalusinnovations.com',
    role: 'super_admin',
    assignedBrandId: 'all',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-innovations-01',
    displayName: 'Nexalus Innovations Tech Manager (CCTV, Internet, Network)',
    email: 'innovations@nexalus.com',
    role: 'innovations_admin',
    assignedBrandId: 'nexalus-innovations',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-innovations-02',
    displayName: 'Nexalus Innovations Tech Manager (CCTV, Internet, Network)',
    email: 'innovations.admin@nexalusinnovations.com',
    role: 'innovations_admin',
    assignedBrandId: 'nexalus-innovations',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-innovations-03',
    displayName: 'Nexalus Innovations Admin',
    email: 'admin@innovations.com',
    role: 'innovations_admin',
    assignedBrandId: 'nexalus-innovations',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-am-01',
    displayName: 'A.M. Distributors Chiplun Depot Manager',
    email: 'am@nexalus.com',
    role: 'am_admin',
    assignedBrandId: 'am-distributors',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-am-02',
    displayName: 'A.M. Distributors Chiplun Depot Manager',
    email: 'am.admin@nexalusinnovations.com',
    role: 'am_admin',
    assignedBrandId: 'am-distributors',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-am-03',
    displayName: 'A.M. Distributors Admin',
    email: 'admin@amdistributors.com',
    role: 'am_admin',
    assignedBrandId: 'am-distributors',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  },
  {
    uid: 'admin-am-04',
    displayName: 'A.M. Distributors Admin',
    email: 'admin@am.com',
    role: 'am_admin',
    assignedBrandId: 'am-distributors',
    active: true,
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  }
];

export const initialEnquiries: Enquiry[] = [
  {
    id: 'enq-101',
    customerName: 'Vikramaditya Sharma',
    phone: '+91 98450 11223',
    email: 'vikram.sharma@techhorizon.in',
    brandId: 'nexalus-innovations',
    enquiryType: 'quote',
    productOrServiceName: '4K Commercial AI CCTV Surveillance Grid + 16CH NVR',
    location: 'Koramangala 4th Block, Bengaluru',
    pincode: '560034',
    message: 'We require a 12-camera CCTV upgrade for our software engineering office premises. Need quotation including installation and warranty.',
    status: 'in_progress',
    assignedTo: 'innovations.admin@nexalusinnovations.com',
    internalNotes: 'Initial site visit completed on Monday. Sent preliminary quotation. Awaiting confirmation from facility manager.',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'enq-102',
    customerName: 'Ananya Deshmukh',
    phone: '+91 99801 44556',
    email: 'ananya.deshmukh@gmail.com',
    brandId: 'nexalus-innovations',
    enquiryType: 'coverage',
    productOrServiceName: 'High-Speed 300 Mbps Optical Fiber Internet Plan',
    location: 'Indiranagar 100ft Road, Bengaluru',
    pincode: '560038',
    message: 'Checking if high-speed optical fiber internet is available at 12th Main Indiranagar. Looking to switch from existing copper connection.',
    status: 'contacted',
    assignedTo: 'innovations.admin@nexalusinnovations.com',
    internalNotes: 'Area verified active under node IND-04. Sent customer plan options. Technician visit scheduled for tomorrow morning.',
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 3).toISOString()
  },
  {
    id: 'enq-103',
    customerName: 'Sanjay Sawant',
    phone: '+91 94223 88112',
    email: 'sanjay.sawant@chiplunresorts.com',
    brandId: 'am-distributors',
    enquiryType: 'quote',
    productOrServiceName: '20L Packaged Mineral Water Bulk Supply (60 Cans/Week)',
    location: 'Bahadursheikh Naka, Chiplun',
    pincode: '415605',
    message: 'We require commercial daily delivery of 20L ISI certified chilled mineral water cans for our hotel and restaurant in Chiplun.',
    status: 'new',
    assignedTo: 'am.admin@nexalusinnovations.com',
    internalNotes: 'New hotel client contract inquiry. Route truck Chiplun-02 scheduled for quotation visit.',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString()
  },
  {
    id: 'enq-104',
    customerName: 'Manoj Kadam',
    phone: '+91 98221 44550',
    email: 'kadam.dairy@gmail.com',
    brandId: 'am-distributors',
    enquiryType: 'service',
    productOrServiceName: 'Commercial Ice Cream Bulk Tubs & Cold Storage Supply',
    location: 'Mumbai-Goa Highway Market, Chiplun',
    pincode: '415605',
    message: 'Looking for distributor partner for commercial 4L ice cream tubs and dairy cold-chain supply for upcoming festive banquet orders.',
    status: 'in_progress',
    assignedTo: 'am.admin@nexalusinnovations.com',
    internalNotes: 'Provided dealer price list for ice cream varieties and morning delivery logistics.',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
  }
];

export const initialSeoSettings: SeoSettings = {
  siteTitle: 'Nexalus Innovations LLP — Technology & Cold-Chain Distribution Solutions',
  siteDescription: 'Nexalus Innovations LLP governs two premier operating companies: Nexalus Innovations (CCTV Surveillance, High-Speed Optical Fiber Internet & Enterprise Networking) and A.M. Distributors Chiplun (Packaged Mineral Water, Commercial Ice Cream & Dairy Logistics Hub).',
  keywords: 'Nexalus Innovations LLP, Nexalus Innovations, A.M. Distributors Chiplun, commercial CCTV surveillance, gigabit optical fiber, enterprise networking, packaged mineral water, commercial ice cream Chiplun, fresh milk dairy distribution Maharashtra',
  contactEmail: 'contact@nexalusinnovations.com',
  contactPhone: '+91 9158886444 / +91 9822334455',
  address: 'Nexalus Innovations LLP, Corporate Operations, Maharashtra, India',
  socials: {
    linkedin: 'https://linkedin.com/company/nexalus-innovations-llp',
    twitter: 'https://twitter.com/nexalusinnovations',
    facebook: 'https://facebook.com/nexalusinnovations',
    instagram: 'https://instagram.com/nexalusinnovations'
  }
};

export const initialTeamMembers: TeamMember[] = [
  {
    id: 'team-1',
    name: 'Pranav More',
    role: 'Managing Partner & Director',
    department: 'Corporate Leadership',
    deptType: 'leadership',
    division: 'all',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
    specialty: 'Enterprise Strategy & Governance',
    tag: 'Executive Lead',
    circleBorder: 'border-amber-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(245,158,11,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(245,158,11,0.7)] group-hover:border-amber-500',
    badgeBg: 'bg-amber-500',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'team-2',
    name: 'Aniket Shinde',
    role: 'Lead Network Architect',
    department: 'Optical Fiber & Telecom',
    deptType: 'tech',
    division: 'nexalus-innovations',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
    specialty: 'FTTH Gigabit Backhaul & Switching',
    tag: 'Fiber Architect',
    circleBorder: 'border-blue-500',
    circleShadow: 'shadow-[0_10px_30px_rgba(59,130,246,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(59,130,246,0.7)] group-hover:border-blue-400',
    badgeBg: 'bg-blue-600',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'team-3',
    name: 'Pooja Deshmukh',
    role: 'Head of Electronic Security',
    department: 'CCTV Surveillance & IoT',
    deptType: 'tech',
    division: 'nexalus-innovations',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
    specialty: '4K Commercial Cameras & Control',
    tag: 'Security Lead',
    circleBorder: 'border-cyan-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(6,182,212,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(6,182,212,0.7)] group-hover:border-cyan-300',
    badgeBg: 'bg-cyan-600',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'team-4',
    name: 'Rahul Kadam',
    role: 'Cold-Chain Operations Head',
    department: 'A.M. Distributors Chiplun',
    deptType: 'logistics',
    division: 'am-distributors',
    image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80',
    specialty: 'Refrigerated Fleet & Chiplun Depot',
    tag: 'Logistics Head',
    circleBorder: 'border-teal-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(20,184,166,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(20,184,166,0.7)] group-hover:border-teal-300',
    badgeBg: 'bg-teal-600',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'team-5',
    name: 'Snehal Patil',
    role: 'Enterprise Systems Engineer',
    department: 'IT Networking & Hardware',
    deptType: 'tech',
    division: 'nexalus-innovations',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80',
    specialty: 'Managed PoE+ & Fluke Cat6A Cabling',
    tag: 'Systems Engineer',
    circleBorder: 'border-indigo-500',
    circleShadow: 'shadow-[0_10px_30px_rgba(99,102,241,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(99,102,241,0.7)] group-hover:border-indigo-400',
    badgeBg: 'bg-indigo-600',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'team-6',
    name: 'Sachin Pawar',
    role: 'QA & Compliance Lead',
    department: 'A.M. Distributors Chiplun',
    deptType: 'logistics',
    division: 'am-distributors',
    image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80',
    specialty: 'FSSAI Depot Compliance & Sanitization',
    tag: 'QA & Compliance',
    circleBorder: 'border-emerald-500',
    circleShadow: 'shadow-[0_10px_30px_rgba(16,185,129,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(16,185,129,0.7)] group-hover:border-emerald-400',
    badgeBg: 'bg-emerald-600',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'team-7',
    name: 'Tanvi Joshi',
    role: '24/7 NOC Support Lead',
    department: 'Technical Support Desk',
    deptType: 'tech',
    division: 'nexalus-innovations',
    image: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=600&q=80',
    specialty: 'Guaranteed SLA Uptime & Response',
    tag: 'NOC Lead',
    circleBorder: 'border-sky-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(56,189,248,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(56,189,248,0.7)] group-hover:border-sky-300',
    badgeBg: 'bg-sky-600',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'team-8',
    name: 'Vikram Salunkhe',
    role: 'Senior Telecom & Splicing Lead',
    department: 'Field Engineering & Maintenance',
    deptType: 'tech',
    division: 'nexalus-innovations',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    specialty: 'Fusion Splicing & Optical Link Testing',
    tag: 'Telecom Specialist',
    circleBorder: 'border-blue-400',
    circleShadow: 'shadow-[0_10px_30px_rgba(96,165,250,0.45)]',
    circleHoverShadow: 'group-hover:shadow-[0_16px_40px_rgba(96,165,250,0.7)] group-hover:border-blue-300',
    badgeBg: 'bg-blue-600',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const initialSolutionRequirements: SolutionRequirement[] = [
  {
    id: 'sol-general',
    label: 'Nexalus Innovations LLP (Turnkey Technology Solutions)',
    value: 'general',
    brandId: 'general',
    description: 'Complete corporate enterprise technology, infrastructure and turnkey deployment',
    order: 1,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sol-cctv',
    label: 'Commercial CCTV Surveillance & Security Setup',
    value: 'cctv',
    brandId: 'nexalus-innovations',
    description: 'High-definition AI IP CCTV surveillance, NVR security systems and remote cloud monitoring',
    order: 2,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sol-fiber',
    label: 'High-Speed Optical Fiber Internet',
    value: 'fiber',
    brandId: 'nexalus-innovations',
    description: 'Dedicated gigabit fiber broadband, enterprise lease lines and high-capacity FTTH tariffs',
    order: 3,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sol-networking',
    label: 'Enterprise IT Networking & Server Infrastructure',
    value: 'networking',
    brandId: 'nexalus-innovations',
    description: 'Structured Cat6/Fiber cabling, managed switches, router gateways and server rack commissioning',
    order: 4,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sol-water',
    label: 'Commercial Packaged Drinking Water Wholesale Supply (20L Cans & Cases)',
    value: 'am-water',
    brandId: 'am-distributors',
    description: 'Depot wholesale pure drinking water in 20L returnable jars, 500ml and 1L packaged cases',
    order: 5,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sol-icecream',
    label: 'Cold-Chain Ice Cream Wholesale & Deep Freeze Logistics (-18°C)',
    value: 'am-icecream',
    brandId: 'am-distributors',
    description: 'Sub-zero refrigerated delivery, party bulk tubs, impulse cones and commercial ice cream provisioning',
    order: 6,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'sol-dairy',
    label: 'Morning Pure Milk & Dairy Provisions Daily Delivery',
    value: 'am-dairy',
    brandId: 'am-distributors',
    description: 'Daily fresh milk pouches, cream, paneer, butter and dairy provisions on 4:00 AM route dispatch',
    order: 7,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];
