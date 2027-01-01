import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Wifi,
  Server,
  ArrowRight,
  Award,
  Users,
  ChevronLeft,
  ChevronRight,
  Building2,
  Sparkles,
  Check,
  Layers,
  Cpu,
  CheckCircle2,
  Activity,
  Wrench,
  Truck,
  Zap,
  Clock,
  PhoneCall,
  ShoppingCart,
  Trash2,
  Lock,
  ChevronDown,
  Mail,
  MapPin
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ProjectGallerySection } from '../../components/common/ProjectGallerySection';
import { AreasCoveredSection } from '../../components/common/AreasCoveredSection';
import { BlurZoomReveal } from '../../components/common/BlurZoomReveal';
import { QuoteModal } from '../../components/common/QuoteModal';
import { ServiceCard } from '../../components/brand/ServiceCard';
import { CustomSectionsRenderer } from '../../components/common/CustomSectionsRenderer';
import { TypewriterHeading } from '../../components/common/TypewriterHeading';
import { ServiceEnvironmentsSection } from '../../components/common/ServiceEnvironmentsSection';
import { WhatWeOfferSection } from '../../components/common/WhatWeOfferSection';
import { Service, BroadbandPlan, BroadbandProvider, InternetPlan, SiteBanner, CartPlanItem, Product, ProductCategory, FAQ } from '../../types';
import {
  subscribeToBroadbandPlans,
  subscribeToBroadbandProviders,
  getCachedBroadbandProviders,
  subscribeToInternetPlans,
  formatBroadbandPrice,
  subscribeToBanners,
  addToPlanCart,
  getPlanCart,
  clearPlanCart,
  getCachedPublishedBroadbandPlans,
  getCachedInternetPlans,
  getCachedBanners,
  getCachedFaqs,
  getCachedProducts,
  getProducts,
  subscribeToProducts,
  getCachedCategories,
  subscribeToCategories
} from '../../firebase/services';
import { initialBanners, DEFAULT_NEXALUS_SLIDES, getParentSections } from '../../data/initialData';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

// Simple, clear services for Nexalus Innovations LLP
const NEXALUS_CORE_SERVICES: Service[] = [
  {
    id: 'srv-nex-cctv',
    brandId: 'nexalus',
    title: 'CCTV Camera Installation & Setup',
    slug: 'cctv-camera-installation',
    shortDescription: 'Fitting security cameras for homes, shops, and offices with clear night vision and live view on mobile phone.',
    fullDescription: 'Professional CCTV security camera installation and setup by Nexalus Innovations LLP. We provide clear HD cameras, neat concealed wiring, smartphone live view, and free customer demo.',
    iconName: 'ShieldCheck',
    features: [
      'HD & Night Vision Cameras',
      'Live View on Mobile Phone',
      'Clean Concealed Wiring',
      'Free Setup & Customer Demo'
    ],
    targetAudience: [],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-nex-internet',
    brandId: 'nexalus',
    title: 'High-Speed Fiber Internet Setup',
    slug: 'high-speed-fiber-internet',
    shortDescription: 'Fast and reliable optical fiber broadband connection with Wi-Fi router for smooth browsing, video calls, and streaming.',
    fullDescription: 'Fast optical fiber internet connection installation by Nexalus Innovations LLP. High-speed broadband, dual-band Wi-Fi router setup, and quick local technical support.',
    iconName: 'Wifi',
    features: [
      'Direct Optical Fiber Line',
      'High-Speed Wi-Fi Router Setup',
      'Smooth Video Calls & Streaming',
      'Quick On-Site Installation'
    ],
    targetAudience: [],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'srv-nex-network',
    brandId: 'nexalus',
    title: 'Office Networking & Maintenance',
    slug: 'office-networking-maintenance',
    shortDescription: 'Complete office LAN cabling, Wi-Fi router setup, network switch configuration, and regular repair and maintenance service.',
    fullDescription: 'Office network cabling, Wi-Fi router setup, network switch configuration, and regular maintenance by Nexalus Innovations LLP.',
    iconName: 'Wrench',
    features: [
      'Office LAN Cable Fitting',
      'Wi-Fi & Network Switch Setup',
      'Quick Repair Visits',
      'Annual Maintenance (AMC) Support'
    ],
    targetAudience: [],
    featured: true,
    published: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const HomePage: React.FC = () => {
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  // Broadband Plans Section State (live-synced with Firestore providers & plans)
  const [homeProviders, setHomeProviders] = useState<BroadbandProvider[]>(() => getCachedBroadbandProviders());
  const isProviderVisible = (id: string) => {
    const p = homeProviders.find(pr => pr.id === id);
    return p ? p.enabled !== false : true;
  };
  const [homeProviderTab, setHomeProviderTab] = useState<string>(() => {
    const cached = getCachedBroadbandProviders();
    const enabled = cached.find(pr => pr.enabled !== false);
    return enabled?.id || 'one-broadband';
  });
  const [homeBroadbandPlans, setHomeBroadbandPlans] = useState<BroadbandPlan[]>(() =>
    getCachedPublishedBroadbandPlans()
  );
  const [homeOnePlans, setHomeOnePlans] = useState<InternetPlan[]>(() => getCachedInternetPlans());
  const [planQuoteItem, setPlanQuoteItem] = useState<{
    providerName: string;
    planName: string;
    speed: string;
    brandId: 'one-broadband' | 'nexalus-innovations';
  } | null>(null);
  const [isPlanQuoteOpen, setIsPlanQuoteOpen] = useState(false);
  const { success, info } = useToast();
  const { isAuthenticated } = useAuth();

  // Cart State
  const [cartItems, setCartItems] = useState<CartPlanItem[]>(() => getPlanCart());

  // Parent Company (Nexalus Innovations LLP) Products State: Strictly all 28 parent products
  const [parentProducts, setParentProducts] = useState<Product[]>(() => getCachedProducts('corporate'));
  const [parentCategories, setParentCategories] = useState<ProductCategory[]>(() => getCachedCategories('corporate'));

  const cctvCategory = React.useMemo(() => {
    return parentCategories.find(c => c.id.includes('cctv')) || null;
  }, [parentCategories]);

  const fiberCategory = React.useMemo(() => {
    return parentCategories.find(c => c.id.includes('fiber')) || null;
  }, [parentCategories]);

  const networkCategory = React.useMemo(() => {
    return parentCategories.find(c => c.id.includes('network')) || null;
  }, [parentCategories]);

  const cablingCategory = React.useMemo(() => {
    return parentCategories.find(c => c.id.includes('turnkey') || c.id.includes('infra') || c.id.includes('cabling')) || null;
  }, [parentCategories]);

  const parentCctvProducts = React.useMemo(() => {
    return parentProducts.filter(p => p.published !== false && (p.categoryId?.includes('cctv') || p.categoryName?.toLowerCase().includes('cctv'))).slice(0, 3);
  }, [parentProducts]);

  const parentFiberProducts = React.useMemo(() => {
    return parentProducts.filter(p => p.published !== false && (p.categoryId?.includes('fiber') || p.categoryName?.toLowerCase().includes('fiber'))).slice(0, 3);
  }, [parentProducts]);

  const parentNetworkProducts = React.useMemo(() => {
    return parentProducts.filter(p => 
      p.published !== false && (
        p.categoryId?.includes('network') || 
        p.categoryId?.includes('turnkey') || 
        p.categoryId?.includes('infra') || 
        p.categoryId?.includes('lan') ||
        p.categoryName?.toLowerCase().includes('network') || 
        p.categoryName?.toLowerCase().includes('cabling') ||
        p.categoryName?.toLowerCase().includes('hardware') ||
        p.categoryName?.toLowerCase().includes('lan')
      )
    ).slice(0, 3);
  }, [parentProducts]);

  const handleAddToCart = (plan: {
    planId: string;
    providerName: string;
    planName: string;
    speed: string;
    price: number;
    billingPeriod: string;
    brandId?: any;
  }) => {
    addToPlanCart(plan);
    success('Added to Cart', `${plan.providerName} - ${plan.planName} (${plan.speed}) added to broadband cart.`);
  };

  const handleBuyNow = (plan: {
    planId?: string;
    planName: string;
    providerName: string;
    speed: string;
    price: number | string;
    billingPeriod?: string;
    brandId?: any;
  }) => {
    if (!isAuthenticated) {
      try {
        sessionStorage.setItem('nexalus_pending_order_plan', JSON.stringify(plan));
      } catch {}
      info('Login Required', 'Please register or log in first to buy this plan.');
      window.dispatchEvent(
        new CustomEvent('open_customer_portal', {
          detail: {
            view: 'choice',
            context: 'buy_now',
            prompt: `Please register or log in to buy ${plan.providerName} - ${plan.planName} (${plan.speed}).`
          }
        })
      );
      return;
    }

    // Direct checkout: Trigger global PlanOrderModal
    window.dispatchEvent(
      new CustomEvent('open_plan_order_direct', { detail: plan })
    );
  };

  const [heroBanner, setHeroBanner] = useState<SiteBanner>(() => {
    const list = getCachedBanners('nexalus');
    const found = list.find(b => b.id === 'ban-parent' || b.brandId === 'nexalus');
    return found || initialBanners.find(b => b.id === 'ban-parent') || initialBanners[0];
  });

  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [parentFaqs, setParentFaqs] = useState<FAQ[]>(() => getCachedFaqs('corporate'));

  useEffect(() => {
    const unsubBB = subscribeToBroadbandPlans((plans) => {
      setHomeBroadbandPlans(plans);
    }, { publishedOnly: true });

    const unsubProviders = subscribeToBroadbandProviders((provList) => {
      setHomeProviders(provList);
    });

    const unsubLegacy = subscribeToInternetPlans((plans) => {
      setHomeOnePlans(plans);
    }, true);

    const unsubBanners = subscribeToBanners((banners) => {
      const b = banners.find(x => x.id === 'ban-parent' || x.brandId === 'nexalus');
      if (b) setHeroBanner(b);
    }, 'nexalus');

    const unsubCats = subscribeToCategories((cats) => {
      setParentCategories(cats);
    }, 'corporate');

    const unsubProds = subscribeToProducts((prods) => {
      if (prods && prods.length > 0) setParentProducts(prods);
    }, 'corporate');

    getProducts('corporate', true).then(prods => {
      if (prods && prods.length > 0) setParentProducts(prods);
    });

    const handleCartUpdate = (e: any) => {
      setCartItems(e.detail || getPlanCart());
    };
    window.addEventListener('nexalus_plan_cart_updated', handleCartUpdate);

    const handleDataUpdate = (e: any) => {
      const key = e.detail?.key;
      if (!key) return;
      if (key.includes('products') || key.includes('categories')) {
        const freshProds = getCachedProducts('corporate');
        const freshCats = getCachedCategories('corporate');
        if (freshProds && freshProds.length > 0) setParentProducts(freshProds);
        if (freshCats && freshCats.length > 0) setParentCategories(freshCats);
      }
      if (key.includes('plans') || key.includes('provider')) {
        setHomeOnePlans(getCachedInternetPlans());
        const order: Array<'airtel' | 'bsnl' | 'railwire' | 'one-broadband'> = ['airtel', 'bsnl', 'railwire', 'one-broadband'];
        setHomeProviderTab(curr => {
          if (isProviderVisible(curr)) return curr;
          return order.find(id => isProviderVisible(id)) || 'one-broadband';
        });
      }
      if (key === 'nexalus_site_banners' || key.includes('banners')) {
        const list = getCachedBanners('nexalus');
        const found = list.find(b => b.id === 'ban-parent' || b.brandId === 'nexalus');
        if (found) setHeroBanner(found);
      }
      if (key.includes('faqs')) {
        setParentFaqs(getCachedFaqs('corporate'));
      }
    };
    window.addEventListener('nexalus_data_update', handleDataUpdate);
    window.addEventListener('focus', handleDataUpdate);

    return () => {
      unsubBB();
      unsubProviders();
      unsubLegacy();
      unsubBanners();
      unsubCats();
      unsubProds();
      window.removeEventListener('nexalus_plan_cart_updated', handleCartUpdate);
      window.removeEventListener('nexalus_data_update', handleDataUpdate);
      window.removeEventListener('focus', handleDataUpdate);
    };
  }, []);

  // Auto-select first enabled provider that has published plans so landing page never gets stuck on a hidden/empty tab
  useEffect(() => {
    const isTabValidAndHasPlans = (tabId: string) => {
      if (tabId === 'one-broadband') {
        return isProviderVisible('one-broadband') && homeOnePlans.length > 0;
      }
      return isProviderVisible(tabId) && homeBroadbandPlans.some(p => p.providerId === tabId);
    };
    if (!isTabValidAndHasPlans(homeProviderTab)) {
      const firstWithPlans =
        homeProviders.find(pr => pr.enabled !== false && pr.id !== 'one-broadband' && homeBroadbandPlans.some(p => p.providerId === pr.id))?.id ||
        (isProviderVisible('one-broadband') && homeOnePlans.length > 0 ? 'one-broadband' : undefined) ||
        homeProviders.find(pr => pr.enabled !== false)?.id;
      if (firstWithPlans && firstWithPlans !== homeProviderTab) {
        setHomeProviderTab(firstWithPlans);
      }
    }
  }, [homeProviders, homeBroadbandPlans, homeOnePlans, homeProviderTab]);

  // =========================================================================
  // HERO FULL-WIDTH EDGE-TO-EDGE BANNER (OFFICIAL PARENT COMPANY HEADLINE)
  // =========================================================================
  // Dynamic Carousel Slides from Firestore / Admin Content Manager
  const heroSlides = React.useMemo(() => {
    return heroBanner?.slides && heroBanner.slides.length > 0 ? heroBanner.slides : [];
  }, [heroBanner?.slides]);

  const parentSections = React.useMemo(() => getParentSections(heroBanner?.sectionsOrder), [heroBanner?.sectionsOrder]);

  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  // Auto-play slideshow with smooth 3-second interval
  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setHeroSlideIdx(prev => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  // Clean fallback values
  const cleanHeroTitle = React.useMemo(() => {
    const raw = heroBanner?.title;
    if (!raw) return 'Connecting Businesses. Protecting What Matters.';
    const cleaned = raw.replace(/\.?a{3,}\b/gi, '').trim();
    return cleaned.length > 3 ? cleaned : 'Connecting Businesses. Protecting What Matters.';
  }, [heroBanner?.title]);

  const cleanHeroSubtitle = React.useMemo(() => {
    const raw = heroBanner?.subtitle;
    if (!raw) return 'Nexalus Innovations LLP delivers connectivity, security and networking solutions designed for homes, businesses and modern enterprises.';
    const cleaned = raw.replace(/\.?a{3,}\b/gi, '').trim();
    return cleaned.length > 5 ? cleaned : 'Nexalus Innovations LLP delivers connectivity, security and networking solutions designed for homes, businesses and modern enterprises.';
  }, [heroBanner?.subtitle]);

  const cleanCtaText = React.useMemo(() => {
    const raw = heroBanner?.ctaText;
    if (!raw) return 'Explore Our Solutions';
    const cleaned = raw.replace(/\.?a{3,}\b/gi, '').trim();
    return cleaned || 'Explore Our Solutions';
  }, [heroBanner?.ctaText]);

  const cleanSecondaryCtaText = React.useMemo(() => {
    const raw = heroBanner?.secondaryCtaText;
    if (!raw) return 'Request Quotation';
    const cleaned = raw.replace(/\.?a{3,}\b/gi, '').trim();
    return cleaned || 'Request Quotation';
  }, [heroBanner?.secondaryCtaText]);

  // Active slide properties
  const activeSlide = heroSlides.length > 0 ? (heroSlides[heroSlideIdx] || heroSlides[0]) : null;
  const currentHeroTitle = activeSlide?.title || cleanHeroTitle;
  const currentHeroSubtitle = activeSlide ? (activeSlide.subtitle || activeSlide.description) : cleanHeroSubtitle;
  const activeBadgeRaw = activeSlide?.badge || heroBanner?.badge || 'Enterprise Networking & Multi-Company Solutions';
  const activeBadgeTarget = React.useMemo(() => {
    const cleaned = activeBadgeRaw.replace(/\.?a{3,}\b/gi, '').trim();
    return cleaned.length > 2 ? cleaned : 'Enterprise Networking & Multi-Company Solutions';
  }, [activeBadgeRaw]);

  const currentPrimaryCta = activeSlide?.primaryCtaText || cleanCtaText;
  const currentPrimaryLink = activeSlide?.primaryCtaLink || null;
  const currentSecondaryCta = activeSlide?.secondaryCtaText || cleanSecondaryCtaText;
  const currentSecondaryLink = activeSlide?.secondaryCtaLink || (heroBanner?.secondaryCtaLink || '/products');

  const brandTarget = 'Nexalus Innovations LLP';

  const renderLandingSection = (secId: string) => {
    switch (secId) {
      case 'sec-hero':
        return (
          <React.Fragment key="sec-hero">
            <section className="relative w-full overflow-hidden bg-slate-950 border-b border-slate-800 select-none group/hero min-h-[540px] lg:min-h-[640px]">
        {/* Cinematic Multi-Layered Background Cross-Fade (Ultra-smooth 1000ms transition) */}
        <div className="absolute inset-0">
          {heroSlides.length > 0 ? (
            heroSlides.map((slide, idx) => {
              const isCur = idx === heroSlideIdx;
              const isVid = slide.mediaType === 'video' || (slide.videoUrl && slide.videoUrl.trim() !== '') || (slide.imageUrl && (slide.imageUrl.endsWith('.mp4') || slide.imageUrl.endsWith('.webm') || slide.imageUrl.startsWith('data:video')));
              const media = slide.videoUrl || slide.imageUrl || '/images/fermilab-blue-racks-real.jpg';

              return (
                <div
                  key={slide.id || idx}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                    isCur ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
                  }`}
                >
                  {isVid ? (
                    <video
                      src={media}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={media}
                      alt={slide.title || 'Nexalus Hero Infrastructure'}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/images/fermilab-blue-racks-real.jpg';
                      }}
                      className="w-full h-full object-cover object-[75%_center] lg:object-[82%_center]"
                    />
                  )}
                </div>
              );
            })
          ) : (
            <img
              src={heroBanner?.imageUrl || '/images/fermilab-blue-racks-real.jpg'}
              alt={cleanHeroTitle}
              className="w-full h-full object-cover object-[75%_center] lg:object-[82%_center]"
            />
          )}
        </div>

        {/* Decreased fade scrim: keeps text readable while letting background imagery remain visibly clear */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 via-50% to-slate-950/45 pointer-events-none z-1" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-slate-950/40 pointer-events-none z-1" />
        {/* Carousel Arrow Controls (Visible if multiple slides exist) */}
        {heroSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setHeroSlideIdx(prev => (prev - 1 + heroSlides.length) % heroSlides.length)}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-slate-950/60 hover:bg-blue-600 text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer backdrop-blur-xs opacity-70 group-hover/hero:opacity-100 shadow-lg"
              aria-label="Previous Hero Slide"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => setHeroSlideIdx(prev => (prev + 1) % heroSlides.length)}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-slate-950/60 hover:bg-blue-600 text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer backdrop-blur-xs opacity-70 group-hover/hero:opacity-100 shadow-lg"
              aria-label="Next Hero Slide"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Content strictly positioned on the left side with active slide cross-fade */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36 flex items-center min-h-[540px] lg:min-h-[640px]">
          <div className="max-w-4xl lg:max-w-5xl space-y-5 text-white mr-auto transition-all duration-700 ease-out" key={heroSlideIdx}>
            {/* Top Badges: Brand Name + Announcement Badge */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-600/35 border border-blue-400/50 text-blue-100 text-xs sm:text-sm font-bold tracking-wide backdrop-blur-xs shadow-md">
                <span>Nexalus Innovations LLP</span>
              </span>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs sm:text-sm font-semibold tracking-wide shadow-md backdrop-blur-xs min-h-[32px]">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{activeBadgeTarget}</span>
              </div>
            </div>

            {/* Main Headline with isolated fast typewriter */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] min-h-[1.2em]">
              <TypewriterHeading text={currentHeroTitle} />
            </h1>

            {/* Subtitle / Description */}
            <p className="text-sm sm:text-base lg:text-lg text-slate-200 leading-relaxed font-normal max-w-2xl pt-1 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] animate-in fade-in duration-700">
              {currentHeroSubtitle}
            </p>

            {/* CTA Action Buttons */}
            <div className="pt-3 flex flex-wrap items-center gap-4">
              {currentPrimaryLink ? (
                <Link to={currentPrimaryLink}>
                  <Button
                    variant="primary"
                    size="lg"
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-900/50 px-6 py-3.5 rounded-xl transition-all cursor-pointer transform hover:scale-[1.02] active:scale-95"
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    {currentPrimaryCta}
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-900/50 px-6 py-3.5 rounded-xl transition-all cursor-pointer transform hover:scale-[1.02] active:scale-95"
                  icon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => setIsQuoteModalOpen(true)}
                >
                  {currentPrimaryCta}
                </Button>
              )}

              <Link to={currentSecondaryLink}>
                <Button
                  variant="outline-white"
                  size="lg"
                  className="border-slate-700 hover:bg-white/10 text-white font-semibold px-6 py-3.5 rounded-xl shadow-lg backdrop-blur-xs"
                >
                  {currentSecondaryCta}
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Carousel Pagination Indicator Dots */}
        {heroSlides.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
            {heroSlides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setHeroSlideIdx(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === heroSlideIdx
                    ? 'w-8 bg-blue-500 shadow-md shadow-blue-500/50'
                    : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        )}
      </section>
          </React.Fragment>
        );
      case 'sec-brands':
        return (
          <React.Fragment key="sec-brands">
            {/* =========================================================================
          SLIDE 2: OUR BRANDS (WITH OUR BRANDS BACKGROUND IMAGE & ANIMATIONS)
          ========================================================================= */}
      <section className="relative w-full text-slate-900 py-16 sm:py-20 border-b border-slate-200/90 overflow-hidden isolate">
        {/* Our Brands Commercial Photography Background */}
        <div
          className="absolute inset-0 z-[-2] bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: `url('/images/our%20brands%20background.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center center'
          }}
          aria-hidden="true"
        />
        {/* Decreased fade overlay (0.54 Opacity so background imagery is visibly clear & vibrant) */}
        <div
          className="absolute inset-0 z-[-1] bg-white/54 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <BlurZoomReveal direction="up" delay={0}>
            <div className="text-center max-w-3xl mx-auto space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100 text-blue-800 text-xs font-black uppercase tracking-wider border border-blue-200">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Our Brands</span>
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
                Our Brands
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
                Under <strong>Nexalus Innovations LLP</strong>, we manage two specialized operational brands delivering engineering excellence and regional supply chain logistics.
              </p>
            </div>
          </BlurZoomReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Division 1: Nexalus Innovations */}
            <BlurZoomReveal direction="left" xOffset={-50} delay={0} duration={280} className="h-full flex flex-col">
              <div className="rounded-3xl bg-white border border-slate-200/90 shadow-md hover:shadow-2xl hover:border-blue-400 transition-all duration-300 overflow-hidden flex flex-col justify-between group h-full">
              <Link to="/brands/nexalus-innovations" className="block relative h-64 overflow-hidden bg-slate-100 cursor-pointer">
                <img
                  src="/images/server-racks-4508751.jpg"
                  alt="Nexalus Innovations Technology & Network Infrastructure Division"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </Link>

              <div className="p-7 sm:p-8 space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <Link to="/brands/nexalus-innovations" className="flex items-center gap-3 group/brand cursor-pointer">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center font-bold shrink-0 group-hover/brand:bg-blue-600 group-hover/brand:text-white transition-colors">
                      <Cpu className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 group-hover:text-blue-600 group-hover/brand:text-blue-600 transition-colors">
                        Nexalus Innovations
                      </h3>
                      <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                        CCTV Surveillance, Fiber &amp; IT Networking
                      </p>
                    </div>
                  </Link>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                    Turnkey enterprise technology solutions including certified 4K CCTV video surveillance, ultra-fast gigabit optical fiber leased lines, managed Layer-2/3 network switching, and structured office cabling.
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-700">
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>CCTV Surveillance</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Gigabit Optical Fiber</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Enterprise Switching</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>AMC Maintenance Support</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <Link to="/brands/nexalus-innovations" className="w-full">
                    <Button variant="primary" size="md" className="w-full justify-center font-bold shadow-md shadow-blue-500/20" icon={<ArrowRight className="w-4 h-4" />}>
                      Visit Nexalus Innovations
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            </BlurZoomReveal>

            {/* Division 2: A.M. Distributors Chiplun */}
            <BlurZoomReveal direction="right" xOffset={50} delay={120} duration={280} className="h-full flex flex-col">
              <div className="rounded-3xl bg-white border border-slate-200/90 shadow-md hover:shadow-2xl hover:border-teal-400 transition-all duration-300 overflow-hidden flex flex-col justify-between group h-full">
              <Link to="/brands/am-distributors" className="block relative h-64 overflow-hidden bg-slate-100 cursor-pointer">
                <img
                  src="/images/projects/real-warehouse-distribution.jpg"
                  alt="A.M. Distributors Chiplun Cold-Chain & FMCG Distribution Facility"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </Link>

              <div className="p-7 sm:p-8 space-y-5 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <Link to="/brands/am-distributors" className="flex items-center gap-3 group/brand cursor-pointer">
                    <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center font-bold shrink-0 group-hover/brand:bg-teal-600 group-hover/brand:text-white transition-colors">
                      <Truck className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 group-hover:text-teal-600 group-hover/brand:text-teal-600 transition-colors">
                        A.M. Distributors Chiplun
                      </h3>
                      <p className="text-xs font-bold text-teal-600 uppercase tracking-wider">
                        Beverage, Dairy &amp; Cold Storage Logistics
                      </p>
                    </div>
                  </Link>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
                    Authorised master distributor and logistics operator for premium 20L packaged drinking water jars, dairy milk, ice cream cold storage, and daily retail distribution across Chiplun and the Konkan belt.
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-700">
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>20L Mineral Water Cans</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>Dairy &amp; Milk Supply</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>-18°C Cold Storage</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>Daily Retail Delivery Fleet</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <Link to="/brands/am-distributors" className="w-full">
                    <Button variant="primary" size="md" className="w-full justify-center font-bold bg-teal-600 hover:bg-teal-500 shadow-md shadow-teal-500/20" icon={<ArrowRight className="w-4 h-4" />}>
                      Visit A.M. Distributors
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
            </BlurZoomReveal>
          </div>
        </div>
      </section>

          </React.Fragment>
        );
      case 'sec-search':
        return (
          <React.Fragment key="sec-search">
            
      <div id="service-coverage-area" className="w-full bg-white border-b border-slate-200/90 relative overflow-hidden">
        <div className="absolute top-1/4 -left-48 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <AreasCoveredSection
            division="corporate"
            theme="light"
            className="pb-8 sm:pb-12 pt-16 sm:pt-20"
          />
        </div>
      </div>
          </React.Fragment>
        );
      case 'sec-projects':
        return (
          <React.Fragment key="sec-projects">
            
      <div id="service-project-gallery" className="w-full bg-white border-b border-slate-200/90 relative overflow-hidden">
        <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <ProjectGallerySection
            division="corporate"
            theme="light"
            title="Project Gallery"
            className="pt-8 sm:pt-12 pb-16 sm:pb-24"
          />
        </div>
      </div>
          </React.Fragment>
        );
      case 'sec-infrastructure':
        return <WhatWeOfferSection />;
      case 'sec-cctv':
        return null;
      case 'sec-cctv_DISABLED':
        return (
          <React.Fragment key="sec-cctv">
            {/* 4.1: CCTV Surveillance (Subtle Faded Architectural CCTV Background) */}
      <section className="relative w-full text-slate-900 py-16 sm:py-20 border-b border-slate-200/90 overflow-hidden isolate">
        {/* CCTV Commercial Photography Background */}
        <div
          className="absolute inset-0 z-[-2] bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: `url('/images/cctv_background.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'left center'
          }}
          aria-hidden="true"
        />
        {/* Soft White Translucent Overlay (0.64 Opacity for Crisp Foreground Readability) */}
        <div
          className="absolute inset-0 z-[-1] bg-white/64 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <BlurZoomReveal direction="up" delay={0}>
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold tracking-wider border border-blue-200/60">
                <Shield className="w-3.5 h-3.5 text-blue-600" />
                <span>{cctvCategory?.name || 'AI CCTV & Surveillance Systems'}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
                {cctvCategory?.name || 'AI CCTV & Surveillance Systems'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {cctvCategory?.description || 'Explore commercial CCTV cameras and surveillance equipment for commercial, industrial, and institutional environments.'}
              </p>
            </div>
          </BlurZoomReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {parentCctvProducts.map((product, idx) => (
              <BlurZoomReveal key={`${product.id}-${idx}`} direction="up" delay={Math.min(idx * 35, 180)} duration={240} className="h-full flex flex-col">
                <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group h-full">
                  <div>
                    <div className="relative h-52 sm:h-56 bg-slate-50 overflow-hidden p-5 flex items-center justify-center border-b border-slate-100">
                      <img
                        src={product.images[0] || '/images/products/cp-dome.jpg'}
                        alt={product.name}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src !== '/images/products/cp-dome.jpg') {
                            target.src = '/images/products/cp-dome.jpg';
                          }
                        }}
                      />
                    </div>
                    <div className="p-5 sm:p-6 space-y-2.5">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                        {product.modelNumber ? `Nexalus • Model ${product.modelNumber}` : 'Nexalus Infrastructure'}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {product.description}
                      </p>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6 pt-0">
                    <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                      <Link to={`/products?category=${product.categoryId}`} className="block flex-1">
                        <Button variant="outline" size="sm" className="w-full justify-center font-bold group-hover:border-blue-600 group-hover:text-blue-600">
                          View Details
                        </Button>
                      </Link>
                      <Button
                        variant="primary"
                        size="sm"
                        className="font-bold bg-blue-600 hover:bg-blue-700 text-white"
                        onClick={() => setIsQuoteModalOpen(true)}
                      >
                        Enquire
                      </Button>
                    </div>
                  </div>
                </div>
              </BlurZoomReveal>
            ))}
          </div>

          <BlurZoomReveal direction="up" delay={150}>
            <div className="text-center pt-2 sm:pt-4">
              <Link to="/products?category=cat-nexalus-llp-cctv-surveillance">
                <Button
                  variant="outline"
                  size="md"
                  className="font-bold border-blue-600 text-blue-600 hover:bg-blue-50"
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  View All CCTV Surveillance ({parentCctvProducts.length} Models)
                </Button>
              </Link>
            </div>
          </BlurZoomReveal>
        </div>
      </section>
          </React.Fragment>
        );
      case 'sec-fiber':
        return null;
      case 'sec-fiber_DISABLED':
        return (
          <React.Fragment key="sec-fiber">
            {/* 4.2: Fiber Internet & Connectivity (RICH CORPORATE BLUE THEME) */}
      <section className="relative w-full bg-gradient-to-b from-[#0a1628] via-[#0f2444] to-[#0a1628] text-white py-16 sm:py-20 border-b border-blue-900/40 overflow-hidden isolate">
        {/* Swapped Background: Enterprise Networking Gear Blended into Navy Theme */}
        <div
          className="absolute inset-0 z-[-2] bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: `url('/images/Enterprise_IT_Networking_background.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'right center'
          }}
          aria-hidden="true"
        />
        {/* Rich Corporate Navy Overlay (0.65 Opacity Preserving Rich Navy Identity & Crisp Readability) */}
        <div
          className="absolute inset-0 z-[-1] bg-[#0a1628]/65 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <BlurZoomReveal direction="up" delay={0}>
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold tracking-wider border border-teal-400/30">
                <Wifi className="w-3.5 h-3.5 text-teal-400" />
                <span>{fiberCategory?.name || 'High-Speed Fiber Internet & Routers'}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
                {fiberCategory?.name || 'High-Speed Fiber Internet & Routers'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {fiberCategory?.description || 'Explore fiber connectivity equipment, ONT devices, Wi-Fi solutions, and related networking products.'}
              </p>
            </div>
          </BlurZoomReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {parentFiberProducts.map((product, idx) => (
              <BlurZoomReveal key={`${product.id}-${idx}`} direction="up" delay={Math.min(idx * 35, 180)} duration={240} className="h-full flex flex-col">
                <div className="rounded-2xl bg-[#0c1c38]/90 border border-teal-900/50 overflow-hidden shadow-xl hover:shadow-2xl hover:border-teal-400/60 transition-all duration-300 flex flex-col justify-between group h-full">
                  <div>
                    <div className="relative h-52 sm:h-56 bg-[#081222] overflow-hidden p-5 flex items-center justify-center border-b border-teal-900/40">
                      <img
                        src={product.images[0] || '/images/products/wifi6-router.jpg'}
                        alt={product.name}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src !== '/images/products/wifi6-router.jpg') {
                            target.src = '/images/products/wifi6-router.jpg';
                          }
                        }}
                      />
                    </div>
                    <div className="p-5 sm:p-6 space-y-2.5">
                      <span className="text-[11px] font-semibold text-teal-400 uppercase tracking-wider block">
                        {product.modelNumber ? `NexFiber • Model ${product.modelNumber}` : 'NexFiber Internet'}
                      </span>
                      <h3 className="text-base font-bold text-white group-hover:text-teal-300 transition-colors line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
                        {product.description}
                      </p>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6 pt-0">
                    <div className="pt-4 border-t border-teal-900/40 flex items-center gap-2">
                      <Link to={`/products?category=${product.categoryId}`} className="block flex-1">
                        <Button variant="teal" size="sm" className="w-full justify-center font-bold">
                          View Details
                        </Button>
                      </Link>
                      <Button
                        variant="outline-white"
                        size="sm"
                        className="font-bold border-teal-400/50 text-teal-300 hover:bg-teal-500/20"
                        onClick={() => setIsQuoteModalOpen(true)}
                      >
                        Enquire
                      </Button>
                    </div>
                  </div>
                </div>
              </BlurZoomReveal>
            ))}
          </div>

          <BlurZoomReveal direction="up" delay={150}>
            <div className="text-center pt-2 sm:pt-4">
              <Link to="/products?category=cat-nexalus-llp-fiber-internet">
                <Button
                  variant="primary"
                  size="md"
                  className="font-bold bg-teal-600 hover:bg-teal-500 text-white shadow-lg shadow-teal-900/40"
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  View All Internet Products ({parentFiberProducts.length} Models)
                </Button>
              </Link>
            </div>
          </BlurZoomReveal>
        </div>
      </section>
          </React.Fragment>
        );
      case 'sec-networking':
        return null;
      case 'sec-networking_DISABLED':
        return (
          <React.Fragment key="sec-networking">
            {/* 4.3: Enterprise IT Networking */}
      <section className="relative w-full bg-white text-slate-900 py-16 sm:py-20 border-b border-slate-200/90 overflow-hidden isolate">
        {/* Swapped Background: Fiber Internet Commercial Photography Background */}
        <div
          className="absolute inset-0 z-[-2] bg-no-repeat pointer-events-none"
          style={{
            backgroundImage: `url('/images/Fiber_Internet_background.png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'left center'
          }}
          aria-hidden="true"
        />
        {/* Soft White Translucent Overlay (0.64 Opacity for High Contrast Foreground) */}
        <div
          className="absolute inset-0 z-[-1] bg-white/64 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <BlurZoomReveal direction="up" delay={0}>
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold tracking-wider border border-indigo-200/60 shadow-2xs">
                <Server className="w-3.5 h-3.5 text-indigo-600" />
                <span>{networkCategory?.name || 'Enterprise Networking & Switches'}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
                {networkCategory?.name || 'Enterprise Networking & Switches'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl mx-auto">
                {networkCategory?.description || 'Explore networking hardware for business connectivity, structured infrastructure, and enterprise network deployments.'}
              </p>
            </div>
          </BlurZoomReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {parentNetworkProducts.map((product, idx) => (
              <BlurZoomReveal key={`${product.id}-${idx}`} direction="up" delay={Math.min(idx * 35, 180)} duration={240} className="h-full flex flex-col">
                <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-lg hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group h-full">
                  <div>
                    <div className="relative h-52 sm:h-56 bg-slate-50 overflow-hidden p-5 flex items-center justify-center border-b border-slate-100">
                      <img
                        src={product.images[0] || '/images/products/poe-switch.jpg'}
                        alt={product.name}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src !== '/images/products/poe-switch.jpg') {
                            target.src = '/images/products/poe-switch.jpg';
                          }
                        }}
                      />
                    </div>
                    <div className="p-5 sm:p-6 space-y-2.5">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                        {product.modelNumber ? `Nexalus • Model ${product.modelNumber}` : 'Nexalus Infrastructure'}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {product.description}
                      </p>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6 pt-0">
                    <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                      <Link to={`/products?category=${product.categoryId}`} className="block flex-1">
                        <Button variant="outline" size="sm" className="w-full justify-center font-bold group-hover:border-blue-600 group-hover:text-blue-600">
                          View Details
                        </Button>
                      </Link>
                      <Button
                        variant="primary"
                        size="sm"
                        className="font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
                        onClick={() => setIsQuoteModalOpen(true)}
                      >
                        Enquire
                      </Button>
                    </div>
                  </div>
                </div>
              </BlurZoomReveal>
            ))}
          </div>

          <BlurZoomReveal direction="up" delay={150}>
            <div className="text-center pt-2 sm:pt-4">
              <Link to="/products?category=cat-nexalus-llp-enterprise-networking">
                <Button
                  variant="outline"
                  size="md"
                  className="font-bold border-indigo-600 text-indigo-600 hover:bg-indigo-50"
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  View All Enterprise Networking ({parentNetworkProducts.length} Models)
                </Button>
              </Link>
            </div>
          </BlurZoomReveal>
        </div>
      </section>

{/* =========================================================================
          SECTION: BROADBAND PLANS & PRICING SHOWCASE (MULTI-PROVIDER)
          ========================================================================= */}
          </React.Fragment>
        );
      case 'sec-broadband':
        return (
          <React.Fragment key="sec-broadband">
            <section id="broadband-plans-section" className="w-full bg-slate-900 text-white py-16 sm:py-24 border-b border-slate-800 relative overflow-hidden">
        {/* Subtle Background Glow */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12 relative z-10">
          {/* Header */}
          <BlurZoomReveal direction="up" delay={0}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 text-cyan-300 text-xs font-black uppercase tracking-wider border border-blue-400/30">
                  <Wifi className="w-3.5 h-3.5 text-cyan-400" />
                  <span>HIGH-SPEED BROADBAND INFRASTRUCTURE</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
                  High-Speed Broadband Plans &amp; Tariffs
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Connect your business or home with symmetrical optical fiber internet powered by leading tier-1 providers with local installation and maintenance by Nexalus.
                </p>
              </div>

              <Link to="/plans">
                <Button
                  variant="outline"
                  size="md"
                  className="font-bold border-cyan-400 text-cyan-300 hover:bg-cyan-500/10 whitespace-nowrap cursor-pointer"
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  View Full Plans &amp; Comparison
                </Button>
              </Link>
            </div>
          </BlurZoomReveal>

          {/* Broadband Cart Saved Plans Banner */}
          {cartItems.length > 0 && (
            <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 border border-blue-500/40 shadow-2xl backdrop-blur-md text-white animate-in fade-in slide-in-from-top-4">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/30">
                    <ShoppingCart className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30">
                        Broadband Cart ({cartItems.length} Plan{cartItems.length > 1 ? 's' : ''} Saved)
                      </span>
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        Ready for Instant Activation &amp; Line Pulling
                      </span>
                    </div>
                    <h4 className="text-base sm:text-lg font-black text-white mt-1">
                      {cartItems[0].providerName} — {cartItems[0].planName} ({cartItems[0].speed})
                    </h4>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Tariff: <strong className="text-teal-400 font-extrabold text-sm">₹{cartItems[0].price}</strong>/{cartItems[0].billingPeriod || 'monthly'}
                      {cartItems.length > 1 && <span className="text-slate-400 ml-2">(and {cartItems.length - 1} other saved plan{cartItems.length > 2 ? 's' : ''})</span>}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full md:w-auto justify-end flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const first = cartItems[0];
                      if (!first) return;
                      handleBuyNow({
                        planId: first.planId,
                        planName: first.planName,
                        providerName: first.providerName,
                        speed: first.speed,
                        price: first.price,
                        billingPeriod: first.billingPeriod,
                        brandId: first.brandId
                      });
                    }}
                    className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all transform hover:scale-102 cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-current" />
                    <span>Proceed to Order (Buy Now)</span>
                  </button>
                  <Link
                    to="/plans"
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-colors whitespace-nowrap"
                  >
                    View All Plans &amp; Cart
                  </Link>
                  <button
                    type="button"
                    onClick={() => clearPlanCart()}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-white/5 transition-colors"
                    title="Clear Broadband Cart"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Provider Selector Tabs (Dynamic from Admin Plans & Pricing) */}
          <BlurZoomReveal direction="up" delay={80}>
            <div className="inline-flex flex-wrap p-1.5 bg-slate-800/90 rounded-2xl border border-slate-700/80 gap-1.5">
            {homeProviders
              .filter(pr => pr.enabled !== false && pr.id !== 'one-broadband')
              .map(pr => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => setHomeProviderTab(pr.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    homeProviderTab === pr.id
                      ? pr.id === 'airtel'
                        ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                        : pr.id === 'bsnl'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>{pr.name}</span>
                </button>
              ))}

            {isProviderVisible('one-broadband') && (
            <button
              type="button"
              onClick={() => setHomeProviderTab('one-broadband')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                homeProviderTab === 'one-broadband'
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>Nexalus Broadband</span>
            </button>
            )}
          </div>
          </BlurZoomReveal>

          {/* Plans Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {homeProviderTab === 'one-broadband' ? (
              // Legacy One Broadband Plans Preview
              homeOnePlans.slice(0, 3).map((plan, idx) => {
                const colPos = idx % 3;
                const direction = colPos === 0 ? 'left' : colPos === 1 ? 'center' : 'right';
                const xOffset = colPos === 0 ? -50 : colPos === 2 ? 50 : 0;
                const yOffset = colPos === 1 ? 30 : 0;
                const delay = colPos * 120;
                return (
                  <BlurZoomReveal
                    key={plan.id}
                    direction={direction}
                    xOffset={xOffset}
                    yOffset={yOffset}
                    delay={delay}
                    duration={280}
                    blur={10}
                    scale={0.94}
                    className="h-full flex flex-col"
                  >
                    <div
                      className="rounded-3xl bg-slate-800/80 border border-slate-700/80 hover:border-teal-500/60 transition-all duration-300 p-6 sm:p-8 flex flex-col justify-between shadow-xl group relative h-full"
                    >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-teal-500/20 text-teal-300 border border-teal-500/30">
                        {plan.speed}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Nexalus Broadband
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-white group-hover:text-teal-300 transition-colors">
                        {plan.name}
                      </h3>
                      <div className="mt-3 flex items-baseline gap-1.5">
                        <span className="text-3xl sm:text-4xl font-black text-white">
                          ₹{plan.price}
                        </span>
                        <span className="text-xs font-semibold text-slate-400">
                          /{plan.billingPeriod || 'month'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-700/60 space-y-2.5">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Included Features
                      </div>
                      <ul className="space-y-2 text-xs text-slate-300">
                        <li className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-teal-400 shrink-0" />
                          <span>{plan.dataAllowance || 'Truly Unlimited Data'}</span>
                        </li>
                        {plan.includedFeatures?.slice(0, 3).map((feat, idx) => (
                          <li key={idx} className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-teal-400 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-700/60">
                    <button
                      type="button"
                      onClick={() =>
                        handleBuyNow({
                          planId: plan.id,
                          providerName: 'Nexalus Broadband',
                          planName: plan.name,
                          speed: plan.speed,
                          price: plan.price,
                          billingPeriod: plan.billingPeriod || 'monthly',
                          brandId: 'one-broadband'
                        })
                      }
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white font-black text-sm tracking-wide transition-all flex items-center justify-center gap-2 shadow-md shadow-teal-500/20 cursor-pointer"
                    >
                      <Zap className="w-4 h-4 fill-current" />
                      <span>Apply Now</span>
                    </button>
                  </div>
                </div>
                  </BlurZoomReveal>
                );
              })
            ) : (
              // Multi-Provider (Airtel, BSNL, RailWire) Plans Preview
              (() => {
                const currentPlans = homeBroadbandPlans
                  .filter(p => p.providerId === homeProviderTab)
                  .slice(0, 3);

                if (currentPlans.length === 0) {
                  return (
                    <div className="col-span-full py-12 px-6 rounded-3xl bg-slate-800/40 border border-slate-700/60 text-center space-y-3">
                      <Wifi className="w-10 h-10 text-slate-500 mx-auto" />
                      <div className="text-base font-bold text-white">
                        {homeProviderTab.toUpperCase()} Broadband Plans
                      </div>
                      <p className="text-xs text-slate-400 max-w-md mx-auto">
                        High-speed fiber connectivity for {homeProviderTab.toUpperCase()} is available across service areas. Request a quote or coverage check to view custom speed tariffs.
                      </p>
                      <div className="pt-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setPlanQuoteItem({
                              providerName: homeProviderTab.toUpperCase(),
                              planName: 'Fiber Connection Enquiry',
                              speed: 'High-Speed Fiber',
                              brandId: 'nexalus-innovations'
                            });
                            setIsPlanQuoteOpen(true);
                          }}
                        >
                          Enquire for {homeProviderTab.toUpperCase()} Availability
                        </Button>
                      </div>
                    </div>
                  );
                }

                return currentPlans.map((plan, idx) => {
                  const colPos = idx % 3;
                  const direction = colPos === 0 ? 'left' : colPos === 1 ? 'center' : 'right';
                  const xOffset = colPos === 0 ? -50 : colPos === 2 ? 50 : 0;
                  const yOffset = colPos === 1 ? 30 : 0;
                  const delay = colPos * 120;
                  const providerTheme = {
                    airtel: { border: 'hover:border-rose-500/60', badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/30', btn: 'bg-rose-600 hover:bg-rose-500' },
                    bsnl: { border: 'hover:border-blue-500/60', badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/30', btn: 'bg-blue-600 hover:bg-blue-500' },
                    railwire: { border: 'hover:border-amber-500/60', badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30', btn: 'bg-amber-600 hover:bg-amber-500' }
                  }[homeProviderTab] || { border: 'hover:border-blue-500/60', badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/30', btn: 'bg-blue-600 hover:bg-blue-500' };

                  return (
                    <BlurZoomReveal
                      key={plan.id}
                      direction={direction}
                      xOffset={xOffset}
                      yOffset={yOffset}
                      delay={delay}
                      duration={280}
                      blur={10}
                      scale={0.94}
                      className="h-full flex flex-col"
                    >
                      <div
                        className={`rounded-3xl bg-slate-800/80 border border-slate-700/80 ${providerTheme.border} transition-all duration-300 p-6 sm:p-8 flex flex-col justify-between shadow-xl group relative h-full`}
                      >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${providerTheme.badgeBg} border`}>
                            {plan.speed}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            {plan.providerId.toUpperCase()} FIBER
                          </span>
                        </div>

                        <div>
                          <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                            {plan.name}
                          </h3>
                          <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-3xl sm:text-4xl font-black text-white">
                              {formatBroadbandPrice(plan.price, plan.currency)}
                            </span>
                            {plan.originalPrice && (
                              <span className="text-sm text-slate-500 line-through">
                                {formatBroadbandPrice(plan.originalPrice, plan.currency)}
                              </span>
                            )}
                            <span className="text-xs font-semibold text-slate-400">
                              /{plan.billingPeriod || 'month'}
                            </span>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-700/60 space-y-2.5">
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            Plan Highlights
                          </div>
                          <ul className="space-y-2 text-xs text-slate-300">
                            <li className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                              <span>{plan.dataAllowance || 'Truly Unlimited Data'}</span>
                            </li>
                            {plan.features?.slice(0, 3).map((feat, idx) => (
                              <li key={idx} className="flex items-center gap-2">
                                <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="pt-6 mt-6 border-t border-slate-700/60">
                        <button
                          type="button"
                          onClick={() =>
                            handleBuyNow({
                              planId: plan.id,
                              providerName: plan.providerId === 'airtel' ? 'Airtel Xstream' : plan.providerId === 'bsnl' ? 'BSNL Bharat Fiber' : 'RailWire',
                              planName: plan.name,
                              speed: plan.speed,
                              price: plan.price,
                              billingPeriod: plan.billingPeriod || 'monthly',
                              brandId: 'nexalus-innovations'
                            })
                          }
                          className={`w-full py-3 px-4 rounded-xl ${providerTheme.btn} text-white font-black text-sm tracking-wide transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer`}
                        >
                          <Zap className="w-4 h-4 fill-current" />
                          <span>Apply Now</span>
                        </button>
                      </div>
                    </div>
                    </BlurZoomReveal>
                  );
                });
              })()
            )}
          </div>

          <div className="flex justify-center pt-2">
            <Link
              to="/plans"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-600/80 hover:border-teal-400/60 transition-all shadow-lg"
            >
              <span>View More</span>
              <ArrowRight className="w-4 h-4 text-teal-400" />
            </Link>
          </div>
        </div>
      </section>
          </React.Fragment>
        );
      case 'sec-where-used':
        return <ServiceEnvironmentsSection />;
      case 'sec-why-choose':
        return (
          <React.Fragment key="sec-why-choose">
            {/* =========================================================================
          WHY CHOOSE NEXALUS - YOUBROADBAND INSPIRED CLEAN WHITE DESIGN
          ========================================================================= */}
      <section className="w-full border-b border-slate-200 bg-slate-100 bg-[linear-gradient(105deg,rgba(244,249,255,.95),rgba(231,242,255,.74)),url(/images/installations/field-team.webp)] bg-cover bg-center py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <BlurZoomReveal direction="up" delay={0}>
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-black uppercase tracking-wider border border-blue-100">
                <Wifi className="w-3.5 h-3.5 text-blue-600" />
                <span>Why Choose Us</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
                Why Choose Nexalus for Your Connectivity & Security?
              </h2>
              <p className="text-sm text-slate-500 max-w-2xl mx-auto leading-relaxed">
                Our services are trusted by hundreds of businesses and homes across Maharashtra who need consistent speed, uninterrupted connectivity, and reliable infrastructure. With professional local support, you get the best without delays or hassles.
              </p>
            </div>
          </BlurZoomReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            <BlurZoomReveal direction="up" delay={0} className="h-full">
              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:bg-white hover:border-blue-200 hover:shadow-md transition-all h-full group">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm group-hover:border-blue-300 transition-colors">
                  <Zap className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors">No Installation Charges</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Free on-site installation by our certified field engineers.</p>
                </div>
              </div>
            </BlurZoomReveal>

            <BlurZoomReveal direction="up" delay={60} className="h-full">
              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:bg-white hover:border-blue-200 hover:shadow-md transition-all h-full group">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm group-hover:border-blue-300 transition-colors">
                  <Activity className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors">Super Fast Internet</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Symmetrical gigabit fiber speeds with zero throttling guarantee.</p>
                </div>
              </div>
            </BlurZoomReveal>

            <BlurZoomReveal direction="up" delay={120} className="h-full">
              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:bg-white hover:border-blue-200 hover:shadow-md transition-all h-full group">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm group-hover:border-blue-300 transition-colors">
                  <Shield className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors">Unlimited Data</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Truly unlimited broadband with no FUP caps on select plans.</p>
                </div>
              </div>
            </BlurZoomReveal>

            <BlurZoomReveal direction="up" delay={180} className="h-full">
              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:bg-white hover:border-blue-200 hover:shadow-md transition-all h-full group">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm group-hover:border-blue-300 transition-colors">
                  <Award className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors">Affordable Plans</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Competitive pricing with monthly and annual broadband plan options.</p>
                </div>
              </div>
            </BlurZoomReveal>

            <BlurZoomReveal direction="up" delay={240} className="h-full">
              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:bg-white hover:border-blue-200 hover:shadow-md transition-all h-full group">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm group-hover:border-blue-300 transition-colors">
                  <Users className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors">OTT Bundled Plans</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Get Netflix, Amazon Prime & more bundled with select broadband plans.</p>
                </div>
              </div>
            </BlurZoomReveal>

            <BlurZoomReveal direction="up" delay={300} className="h-full">
              <div className="flex items-center gap-4 p-5 rounded-2xl bg-slate-50 border border-slate-200/90 hover:bg-white hover:border-blue-200 hover:shadow-md transition-all h-full group">
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm group-hover:border-blue-300 transition-colors">
                  <PhoneCall className="w-7 h-7 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors">24/7 Local Support</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">Dedicated regional NOC and rapid on-site technician dispatch.</p>
                </div>
              </div>
            </BlurZoomReveal>
          </div>
        </div>
      </section>

      {/* =========================================================================
          DYNAMIC CUSTOM SECTIONS (Configured via Admin Section Visibility)
          ========================================================================= */}
      <CustomSectionsRenderer sections={heroBanner?.customSections} brandId="nexalus" />

      
          </React.Fragment>
        );
      case 'sec-consultation':
        return (
          <React.Fragment key="sec-consultation">
            {/* =========================================================================
          SLIDE 8: BUSINESS ENQUIRY & SITE SURVEY CTA BANNER (RICH CORPORATE BLUE THEME)
          ========================================================================= */}
      <section className="w-full py-16 sm:py-24 bg-gradient-to-b from-[#0a1628] via-[#0f2444] to-[#0a1628] text-white border-b border-blue-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl bg-[#0c1c38]/90 text-white p-8 sm:p-14 shadow-2xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 border border-blue-700/50">
            <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] opacity-15 [background-size:20px_20px] pointer-events-none" />

            <BlurZoomReveal direction="left" xOffset={-40} delay={0} duration={280} blur={10} className="w-full md:w-auto">
              <div className="relative space-y-3 text-center md:text-left max-w-xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-900/60 text-sky-400 text-xs font-bold border border-blue-700/50 backdrop-blur-xs">
                  <span className="w-2 h-2 rounded-full bg-sky-400 inline-block animate-pulse" />
                  <span>Free Engineering Consultation</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                  Ready to Upgrade Your Connectivity &amp; Security?
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Request a free onsite site survey, custom optical bandwidth proposal, or CCTV Bill of Quantities (BoQ). Our certified engineering team responds promptly.
                </p>
              </div>
            </BlurZoomReveal>

            <BlurZoomReveal direction="right" xOffset={40} delay={120} duration={280} scale={0.95} className="shrink-0">
              <div className="relative flex flex-col sm:flex-row items-center gap-3 shrink-0">
                <Link to="/contact">
                  <Button
                    variant="white"
                    size="lg"
                    className="px-8 py-4 font-black shadow-xl shadow-blue-950/40 hover:scale-[1.03] active:scale-95 transition-all text-slate-950 bg-white hover:bg-sky-50"
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Contact Sales Desk
                  </Button>
                </Link>
              </div>
            </BlurZoomReveal>
          </div>
        </div>
      </section>
          </React.Fragment>
        );
      case 'sec-faq':
        return (
          <React.Fragment key="sec-faq">
            <section className="w-full py-16 sm:py-24 bg-slate-50 border-b border-slate-200">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <BlurZoomReveal direction="up" delay={0}>
                <div className="text-center space-y-3 mb-12">
                  <span className="text-xs font-black text-blue-600 uppercase tracking-widest px-3 py-1 bg-blue-50 border border-blue-200 rounded-full inline-block">
                    Got Questions?
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                    Frequently Asked Questions
                  </h2>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    Quick answers regarding enterprise broadband, CCTV installation SLAs, network infrastructure and billing.
                  </p>
                </div>
              </BlurZoomReveal>

                <BlurZoomReveal direction="up" delay={80}>
                  <div className="space-y-3">
                    {parentFaqs.map((faq) => {
                      const isOpen = openFaqId === faq.id;
                      return (
                        <div
                          key={faq.id}
                          className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all duration-200"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left font-bold text-slate-900 hover:text-blue-600 cursor-pointer"
                          >
                            <span className="text-sm sm:text-base">{faq.question}</span>
                            <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-5 sm:px-5 sm:pb-6 text-xs sm:text-sm text-slate-600 border-t border-slate-100 pt-3 leading-relaxed">
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </BlurZoomReveal>
              </div>
            </section>
          </React.Fragment>
        );
      case 'sec-contact':
        return null;
default:
        return null;
    }
  };

  return (
    <div className="flex flex-col w-full">
      {/* 
=========================================================================
          DYNAMIC LANDING PAGE SECTIONS (Live Admin Ordering & Visibility)
          ========================================================================= */}
      {(() => {
        const ordered = [...parentSections];
        const bbIdx = ordered.findIndex(s => s.id === 'sec-broadband');
        const projIdx = ordered.findIndex(s => s.id === 'sec-projects');
        if (bbIdx > -1 && projIdx > -1 && bbIdx > projIdx) {
          const [bb] = ordered.splice(bbIdx, 1);
          ordered.splice(projIdx, 0, bb);
        }
        return ordered;
      })().map((sec) => {
        if (sec.visible === false) return null;
        return (
          <div key={sec.id} id={sec.id} className="w-full relative scroll-mt-24">
            {sec.id === 'sec-hero' && <span id="hero" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-brands' && (
              <>
                <span id="our-brands" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="brands" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sec.id === 'sec-search' && (
              <>
                <span id="coverage" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="service-coverage-area" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sec.id === 'sec-projects' && <span id="projects" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-infrastructure' && (
              <>
                <span id="services" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="infrastructure" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sec.id === 'sec-cctv' && <span id="cctv" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-fiber' && <span id="fiber" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-networking' && <span id="networking" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-broadband' && (
              <>
                <span id="plans" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="broadband" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sec.id === 'sec-where-used' && <span id="where-used" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-why-choose' && <span id="why-choose" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-consultation' && <span id="consultation" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-faq' && <span id="faq" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {renderLandingSection(sec.id)}
          </div>
        );
      })}

      {/* 
=========================================================================
          DYNAMIC CUSTOM SECTIONS (Configured via Admin Section Visibility)
          ========================================================================= */}
      {/* =========================================================================
          DYNAMIC CUSTOM SECTIONS (Configured via Admin Section Visibility)
          ========================================================================= */}
      <CustomSectionsRenderer sections={heroBanner?.customSections} brandId="nexalus" />

      {/* Modals */}
      <QuoteModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        brandId="general"
        itemType="quote"
      />

      {/* Plan-Specific Quote Modal */}
      {planQuoteItem && (
        <QuoteModal
          isOpen={isPlanQuoteOpen}
          onClose={() => {
            setIsPlanQuoteOpen(false);
            setPlanQuoteItem(null);
          }}
          brandId={planQuoteItem.brandId}
          itemName={`${planQuoteItem.providerName}: ${planQuoteItem.planName} (${planQuoteItem.speed})`}
          itemType="plan"
          sourcePage="/"
        />
      )}
    </div>
  );
};

