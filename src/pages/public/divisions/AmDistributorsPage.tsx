import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  Droplets,
  IceCream,
  Milk,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  Award,
  Building2,
  Clock,
  ShieldCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { TypewriterHeading } from '../../../components/common/TypewriterHeading';
import { BlurZoomReveal } from '../../../components/common/BlurZoomReveal';
import { ProjectGallerySection } from '../../../components/common/ProjectGallerySection';
import { AreasCoveredSection } from '../../../components/common/AreasCoveredSection';
import { subscribeToBanners, getBanners, getProducts, subscribeToProducts, getCachedProducts, getCachedBanners } from '../../../firebase/services';
import { db } from '../../../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import { SiteBanner, Product } from '../../../types';
import { QuoteModal } from '../../../components/common/QuoteModal';
import { ProductCard } from '../../../components/brand/ProductCard';
import { CustomSectionsRenderer } from '../../../components/common/CustomSectionsRenderer';
import { initialProducts, DEFAULT_AM_SLIDES, DEFAULT_AM_SECTIONS } from '../../../data/initialData';

export const AmDistributorsPage: React.FC = () => {
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [heroBanner, setHeroBanner] = useState<SiteBanner | null>(() => {
    const list = getCachedBanners('am-distributors');
    const found = list.find(b => b.id === 'ban-am' || b.brandId === 'am-distributors');
    return found || null;
  });
  const [divisionProducts, setDivisionProducts] = useState<Product[]>(() =>
    getCachedProducts('am-distributors')
  );
  const [distributedBrands, setDistributedBrands] = useState<Array<{ id: string; name: string; logoUrl?: string }>>([]);
  const [customTestimonials, setCustomTestimonials] = useState<Array<{ quote: string; author: string; city: string; role: string }>>([]);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState(0);
  const [isSegmentHovered, setIsSegmentHovered] = useState(false);

  const WHO_WE_SERVE_SEGMENTS = [
    {
      num: '01',
      title: 'Supermarkets & Kirana Stores',
      tag: 'Freezer Support',
      accent: 'from-teal-500 to-emerald-600',
      badgeBg: 'bg-teal-50 text-teal-700 border-teal-200',
      image: '/images/am-distributors/segment-supermarkets.webp',
      desc: 'High-velocity impulse novelties, family packs, and scheduled weekly restocking with branded deep-freezer placement.'
    },
    {
      num: '02',
      title: 'Hotels & Restaurants (HoReCa)',
      tag: '5L Bulk Tubs',
      accent: 'from-sky-500 to-blue-600',
      badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
      image: '/images/am-distributors/segment-horeca.webp',
      desc: 'Bulk 4L/5L scooping tubs, table butter, and pasteurized dairy delivered on punctual pre-service morning slots.'
    },
    {
      num: '03',
      title: 'Event Caterers & Banquets',
      tag: 'Thermal Backup',
      accent: 'from-amber-500 to-orange-600',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      image: '/images/am-distributors/segment-caterers.webp',
      desc: 'High-volume wedding and corporate catering dispatches with insulated dry-ice/gel-pack thermal boxes.'
    },
    {
      num: '04',
      title: 'Ice Cream Parlors & Cafes',
      tag: '-18°C Guaranteed',
      accent: 'from-indigo-500 to-violet-600',
      badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      image: '/images/am-distributors/segment-parlors.webp',
      desc: 'Artisanal flavors, waffle cones, and dessert toppings held at strict -18°C to preserve scoop texture and overrun.'
    }
  ];

  useEffect(() => {
    if (isSegmentHovered) return;
    const timer = setInterval(() => {
      setActiveSegmentIdx(prev => (prev + 1) % 4);
    }, 4500);
    return () => clearInterval(timer);
  }, [isSegmentHovered]);

  const defaultTestimonials = [
    { quote: 'Morning route delivery arrives sharp before 9 AM. Zero melted stock even in peak summer.', author: 'Patel Supermart', city: 'Sangli', role: 'Retail Partner' },
    { quote: '5L scooping tubs and butter supply never runs out during weekend wedding catering.', author: 'Hotel Konkan Spice', city: 'Chiplun', role: 'HoReCa Client' },
    { quote: 'Freezer maintenance support and quick reorder portal saves us hours every week.', author: 'Scoop & Chill Parlor', city: 'Ratnagiri', role: 'Parlor Owner' }
  ];
  const testimonialsList = customTestimonials.length > 0 ? customTestimonials : defaultTestimonials;

  useEffect(() => {
    const timer = setInterval(() => {
      setTestimonialIdx(prev => (prev + 1) % testimonialsList.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [testimonialsList.length]);

  useEffect(() => {
    const loadBrandsAndTestimonials = () => {
      try {
        const cachedBrands = localStorage.getItem('nexalus_am_brands');
        if (cachedBrands) setDistributedBrands(JSON.parse(cachedBrands));
        const cachedTests = localStorage.getItem('nexalus_am_testimonials');
        if (cachedTests) setCustomTestimonials(JSON.parse(cachedTests));
      } catch {}

      if (db) {
        getDocs(collection(db, 'am_brands'))
          .then(snap => {
            const list = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
            if (list.length > 0) {
              setDistributedBrands(list);
              try { localStorage.setItem('nexalus_am_brands', JSON.stringify(list)); } catch {}
            }
          })
          .catch(() => {});
        getDocs(collection(db, 'am_testimonials'))
          .then(snap => {
            const list = snap.docs.map(d => d.data() as any);
            if (list.length > 0) {
              setCustomTestimonials(list);
              try { localStorage.setItem('nexalus_am_testimonials', JSON.stringify(list)); } catch {}
            }
          })
          .catch(() => {});
      }
    };
    loadBrandsAndTestimonials();
    const onCustomSync = (e: any) => {
      const k = e.detail?.key;
      if (k === 'am_brands' || k === 'am_testimonials') loadBrandsAndTestimonials();
    };
    window.addEventListener('nexalus_data_update', onCustomSync);
    return () => window.removeEventListener('nexalus_data_update', onCustomSync);
  }, []);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const unsub = subscribeToBanners((banners) => {
      const b = banners.find(ban => ban.id === 'ban-am' || ban.brandId === 'am-distributors');
      if (b) setHeroBanner(b);
    }, 'am-distributors');

    const unsubProducts = subscribeToProducts((prods) => {
      if (prods && prods.length > 0) {
        setDivisionProducts(prods);
      }
    }, 'am-distributors');

    const refreshData = () => {
      // 1. Immediately refresh banner & slides from cache
      const cachedBanners = getCachedBanners('am-distributors');
      const b = cachedBanners.find(ban => ban.id === 'ban-am' || ban.brandId === 'am-distributors');
      if (b) {
        setHeroBanner(b);
      } else {
        try {
          const raw = localStorage.getItem('nexalus_site_banners');
          if (raw) {
            const list: SiteBanner[] = JSON.parse(raw);
            const found = list.find(ban => ban.id === 'ban-am' || ban.brandId === 'am-distributors');
            if (found) setHeroBanner(found);
          }
        } catch {}
      }

      // 2. Refresh division products from cache synchronously without network loops
      const cached = getCachedProducts('am-distributors');
      if (cached && cached.length > 0) {
        setDivisionProducts(cached);
      }
    };

    refreshData();

    // Initial Firestore sync once on mount
    getProducts('am-distributors', true).then(prods => {
      if (prods && prods.length > 0) {
        setDivisionProducts(prods);
      }
    }).catch(err => {
      console.warn('Could not fetch A.M. products from Firestore:', err);
    });

    let refreshTimer: any = null;
    const debouncedRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshData();
      }, 120);
    };

    const handleUpdate = (e: any) => {
      const key = e.detail?.key;
      if (!key || key.includes('banners') || key.includes('products')) {
        debouncedRefresh();
      }
    };

    window.addEventListener('nexalus_data_update', handleUpdate);

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      unsub();
      unsubProducts();
      window.removeEventListener('nexalus_data_update', handleUpdate);
    };
  }, []);

  // Dynamically build 4 rich, coordinated slides using admin slides or default slides
  const heroSlides = useMemo(() => {
    const rawSlides = (heroBanner?.slides && heroBanner.slides.length > 0)
      ? heroBanner.slides
      : DEFAULT_AM_SLIDES;

    const themes = [
      {
        badgeTheme: 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300',
        gradientText: 'from-emerald-300 via-teal-200 to-cyan-300',
        tabLabel: 'Depot Overview'
      },
      {
        badgeTheme: 'bg-cyan-950/70 border-cyan-500/40 text-cyan-300',
        gradientText: 'from-cyan-300 via-teal-200 to-sky-300',
        tabLabel: 'Mineral Water'
      },
      {
        badgeTheme: 'bg-amber-950/70 border-amber-500/40 text-amber-300',
        gradientText: 'from-amber-300 via-orange-200 to-teal-300',
        tabLabel: 'Ice Creams'
      },
      {
        badgeTheme: 'bg-teal-950/70 border-teal-500/40 text-teal-300',
        gradientText: 'from-emerald-300 via-teal-200 to-amber-200',
        tabLabel: 'Milk & Dairy'
      }
    ];

    return rawSlides.map((slide, index) => {
      const theme = themes[index % themes.length];
      const titleLower = (slide.title || '').toLowerCase();
      let tab = 'Slide ' + (index + 1);
      if (titleLower.includes('water')) tab = 'Mineral Water';
      else if (titleLower.includes('ice cream')) tab = 'Ice Creams';
      else if (titleLower.includes('milk') || titleLower.includes('dairy')) tab = 'Milk & Dairy';
      else if (index === 0 || titleLower.includes('distributor') || titleLower.includes('depot')) tab = 'Depot Overview';

      return {
        id: slide.id || `slide-${index}`,
        image: slide.imageUrl || '/images/projects/real-warehouse-distribution.jpg',
        badge: slide.badge || 'A.M. Distributors Chiplun',
        title: slide.title,
        subtitle: slide.subtitle,
        description: slide.description,
        primaryCta: slide.primaryCtaText || 'Order Wholesale Supply',
        primaryCtaLink: slide.primaryCtaLink || '/brands/am-distributors/products',
        secondaryCta: slide.secondaryCtaText || 'Contact Chiplun Depot',
        secondaryCtaLink: slide.secondaryCtaLink || '/contact',
        badgeTheme: theme.badgeTheme,
        gradientText: theme.gradientText,
        tabLabel: tab
      };
    });
  }, [heroBanner]);

  // Ensure currentSlide is within bounds when slides change
  useEffect(() => {
    if (currentSlide >= heroSlides.length) {
      setCurrentSlide(0);
    }
  }, [heroSlides.length, currentSlide]);

  // Automatic slide rotation every 5 seconds
  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [heroSlides.length]);

  const activeSlide = heroSlides[currentSlide] || heroSlides[0];

  const distributionVerticals = useMemo(() => {
    if (heroBanner?.distributionVerticals && heroBanner.distributionVerticals.length > 0) {
      return heroBanner.distributionVerticals
        .filter(v => v.visible !== false)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return [
      {
        id: 'vert-water',
        name: 'Packaged Mineral Water',
        description: 'Purified mineral water in heavy-duty 20-litre hermetic dispenser jars and retail bottle crates with automated steam sanitization.',
        iconName: 'Droplets',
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
        name: 'Ice Cream Distributor',
        description: 'Certified -18°C refrigerated reefer delivery vans supplying retail freezer display cabinets, hotels, banquet halls, and restaurants.',
        iconName: 'IceCream',
        highlights: [
          '-18°C Insulated Refrigerated Vans',
          'Bulk 5L Tubs, Premium Cones & Bars',
          'Strict Cold-Chain Temperature Log'
        ],
        visible: true,
        order: 2
      },
      {
        id: 'vert-milk',
        name: 'Pasteurized Milk',
        description: 'Lab-tested pasteurized fresh cow and buffalo milk pouches distributed in crates during early morning 4:00 AM dispatch routes.',
        iconName: 'Milk',
        highlights: [
          'Daily Early Morning 4:00 AM Dispatch',
          'Standardized Fat 4.5%, SNF 8.5%',
          'Dairy Outlets & Institutional Supply'
        ],
        visible: true,
        order: 3
      },
      {
        id: 'vert-dairy',
        name: 'Butter & All Dairy',
        description: 'Pure table butter, desi cow ghee, paneer, and processed cheese blocks for bakeries, institutional caterers, and supermarkets.',
        iconName: 'Truck',
        highlights: [
          'Salted Table Butter (100g, 500g)',
          '1kg & 2.5kg Cheese Blocks',
          '100% FSSAI Certified Genuine Dairy'
        ],
        visible: true,
        order: 4
      }
    ];
  }, [heroBanner]);

  const getVerticalTheme = (index: number, iconName?: string) => {
    const iconKey = (iconName || '').toLowerCase();
    if (iconKey.includes('droplet') || iconKey.includes('water')) {
      return {
        bg: 'bg-teal-50',
        text: 'text-teal-600',
        border: 'border-teal-100',
        Icon: Droplets
      };
    }
    if (iconKey.includes('ice') || iconKey.includes('cream')) {
      return {
        bg: 'bg-rose-50',
        text: 'text-rose-600',
        border: 'border-rose-100',
        Icon: IceCream
      };
    }
    if (iconKey.includes('milk')) {
      return {
        bg: 'bg-sky-50',
        text: 'text-sky-600',
        border: 'border-sky-100',
        Icon: Milk
      };
    }
    const colorThemes = [
      { bg: 'bg-teal-50', text: 'text-teal-600', border: 'border-teal-100', Icon: Droplets },
      { bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-100', Icon: IceCream },
      { bg: 'bg-sky-50', text: 'text-sky-600', border: 'border-sky-100', Icon: Milk },
      { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100', Icon: Truck }
    ];
    return colorThemes[index % colorThemes.length];
  };

  

  const handlePrevSlide = () => {
    setCurrentSlide(prev => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const handleNextSlide = () => {
    setCurrentSlide(prev => (prev + 1) % heroSlides.length);
  };

  const amSections = React.useMemo(() => {
    const list = (heroBanner?.sectionsOrder && heroBanner.sectionsOrder.length > 0)
      ? heroBanner.sectionsOrder
      : DEFAULT_AM_SECTIONS;
    const savedIds = new Set(list.map(s => s.id));
    const missing = DEFAULT_AM_SECTIONS.filter(d => !savedIds.has(d.id));
    return [...list, ...missing].sort((a, b) => a.order - b.order);
  }, [heroBanner?.sectionsOrder]);

  const renderAmSection = (secId: string) => {
    switch (secId) {
      case 'sec-am-hero':
        return (
          <div key="sec-am-hero" id="sec-am-hero">
            {/* 1. HERO BANNER WITH SLIDING PRODUCT IMAGES, DYNAMIC CONTENT & REDUCED FADE OVERLAY */}
      <section className="relative overflow-hidden bg-slate-950 text-white pt-20 pb-24 border-b border-slate-800 select-none min-h-[560px] sm:min-h-[620px] flex flex-col justify-center">
        {/* Animated Sliding Background Track with Smooth Cross-Fade */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          {heroSlides.map((slide, index) => {
            const isActive = index === currentSlide;
            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  isActive ? 'opacity-90 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.image}
                  alt={slide.title}
                  className={`w-full h-full object-cover filter brightness-100 contrast-105 transition-transform duration-7000 ease-out ${
                    isActive ? 'scale-105' : 'scale-100'
                  }`}
                />
              </div>
            );
          })}

          {/* Crisp, clean, luminous background with subtle bottom & top contrast protection */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/30 z-10" />
          <div className="absolute inset-0 bg-slate-950/40 z-10" />
        </div>

        {/* Previous / Next Arrow Controls (Desktop) */}
        {heroSlides.length > 1 && (
          <>
            <button
              onClick={handlePrevSlide}
              className="hidden lg:flex absolute left-4 xl:left-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-2xl bg-slate-950/60 hover:bg-slate-900/90 text-slate-300 hover:text-white border border-teal-500/30 backdrop-blur-md items-center justify-center transition-all hover:scale-105 shadow-lg group cursor-pointer"
              title="Previous slide"
            >
              <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <button
              onClick={handleNextSlide}
              className="hidden lg:flex absolute right-4 xl:right-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-2xl bg-slate-950/60 hover:bg-slate-900/90 text-slate-300 hover:text-white border border-teal-500/30 backdrop-blur-md items-center justify-center transition-all hover:scale-105 shadow-lg group cursor-pointer"
              title="Next slide"
            >
              <ChevronRight className="w-6 h-6 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </>
        )}

        {/* Dynamic Foreground Content with Staggered Slide Animations */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-4xl py-6">
          <div key={currentSlide} className="space-y-6">
            {/* Main Slide Title with Typewriter (fast, no blank, min-h prevents layout shift) */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] [text-shadow:_0_2px_14px_rgba(0,0,0,0.9)] min-h-[1.2em]">
              <TypewriterHeading text={activeSlide.title || ''} cursorColor="bg-teal-400" />
            </h1>

            {/* Tailored Subtitle with Gradient Text Shimmer */}
            <p className={`animate-hero-up text-base sm:text-xl font-bold bg-gradient-to-r ${activeSlide.gradientText} bg-clip-text text-transparent [animation-delay:120ms] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]`}>
              {activeSlide.subtitle}
            </p>

            {/* Description Paragraph */}
            <p className="animate-hero-up text-sm sm:text-base text-slate-200 max-w-3xl mx-auto leading-relaxed [animation-delay:220ms] font-medium drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              {activeSlide.description}
            </p>

            {/* CTA Buttons */}
            <div className="animate-hero-up flex flex-wrap items-center justify-center gap-4 pt-2 [animation-delay:320ms]">
              <Link to="/brands/am-distributors/account?tab=register&retailer=1">
                <Button
                  variant="teal"
                  size="lg"
                  icon={<ArrowRight className="w-4 h-4" />}
                  className="shadow-lg shadow-teal-500/25 hover:shadow-teal-500/40 font-bold transition-all hover:scale-[1.02]"
                >
                  Become a Retailer
                </Button>
              </Link>
              <Button
                variant="outline-white"
                size="lg"
                onClick={() => setIsQuoteModalOpen(true)}
                className="backdrop-blur-sm hover:bg-white/10 font-bold"
              >
                Request Wholesale Quote
              </Button>
            </div>
          </div>
        </div>

        {/* Interactive Bottom Slide Navigation Tabs */}
        {heroSlides.length > 1 && (
          <div className="relative z-10 pt-8 flex flex-col items-center justify-center gap-2.5 px-4">
            <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-950/80 backdrop-blur-md px-3 py-2 rounded-2xl border border-teal-500/30 shadow-xl">
              {heroSlides.map((slide, dotIdx) => {
                const isActive = dotIdx === currentSlide;
                return (
                  <button
                    key={slide.id}
                    onClick={() => setCurrentSlide(dotIdx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-teal-500/20 text-teal-200 border border-teal-400/50 shadow-inner'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full transition-all ${isActive ? 'bg-teal-400 scale-125' : 'bg-slate-600'}`} />
                    <span>{slide.tabLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
          </div>
        );
      case 'sec-am-team':
        return null;
      case 'sec-am-projects':
        return (
          <div key="sec-am-projects" id="sec-am-projects">
            {/* PROJECT GALLERY */}
      <ProjectGallerySection division="am-distributors" theme="dark" maxProjects={12} />
          </div>
        );
      case 'sec-am-verticals':
        return (
          <div key="sec-am-verticals" id="sec-am-verticals">
            {/* 2. CORE BUSINESS VERTICALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <BlurZoomReveal direction="up" delay={0} duration={650} yOffset={35} once>
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
            <span className="text-xs font-extrabold text-teal-600 uppercase tracking-widest">
              Distribution Verticals
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              4 Core Pillars of A.M. Distributors Chiplun
            </h2>
            <p className="text-sm text-slate-600">
              Dedicated logistics operations delivering daily across Chiplun, Khed, Guhagar, and the Konkan industrial corridor.
            </p>
          </div>
        </BlurZoomReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {distributionVerticals.map((vertical, index) => {
            const theme = getVerticalTheme(index, vertical.iconName);
            const IconComponent = theme.Icon;
            return (
              <BlurZoomReveal key={vertical.id || index} direction="up" delay={Math.min(index * 60, 200)} duration={350} yOffset={40} once className="h-full">
                <div className="h-full p-6 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className={`w-12 h-12 rounded-2xl ${theme.bg} ${theme.text} flex items-center justify-center border ${theme.border}`}>
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{vertical.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {vertical.description}
                    </p>
                  </div>
                  {vertical.highlights && vertical.highlights.length > 0 && (
                    <ul className="text-xs text-slate-500 space-y-1.5 pt-2 border-t border-slate-100">
                      {vertical.highlights.map((hl, hlIdx) => (
                        <li key={hlIdx} className="flex items-center gap-1.5 font-medium">
                          <CheckCircle2 className={`w-3.5 h-3.5 ${theme.text} shrink-0`} />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </BlurZoomReveal>
            );
          })}
        </div>
      </section>
          </div>
        );
      case 'sec-am-catalog':
        return (
          <div key="sec-am-catalog" id="sec-am-catalog">
            {/* 3. DIVISION PRODUCTS CATALOG */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-600 uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              Chiplun Depot Catalog
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              A.M. Distributors Products &amp; Supplies
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Mineral water, commercial ice creams, pasteurized milk, and butter products.
            </p>
          </div>
          <Button
            variant="teal"
            size="sm"
            onClick={() => setIsQuoteModalOpen(true)}
          >
            Place Wholesale Order
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {divisionProducts.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
          </div>
        );
      case 'sec-am-facility':
        return (
          <div key="sec-am-facility" id="sec-am-facility">
            {/* 4. FACILITY & OPERATIONS SPOTLIGHT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-slate-900 text-white border border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-extrabold text-teal-400 uppercase tracking-widest">
              Chiplun Regional Logistics Depot
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Cold-Room Storage &amp; Temperature-Controlled Fleet
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Operating directly from Chiplun, Maharashtra, A.M. Distributors bridges farmers, dairies, and ice cream manufacturers with local retail and hospitality networks. Our refrigerated fleet ensures unbroken cold-chains from depot to delivery.
            </p>

            <div className="space-y-2.5 pt-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Chiplun Cold-Room Storage Maintained at Sub-Zero Temperatures</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Daily Punctual 4:00 AM Morning Milk Route Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Automated Steam Cleaning Cycle for 20-Litre Water Jars</span>
              </div>
            </div>

            <div className="pt-4">
              <Button
                variant="teal"
                size="md"
                onClick={() => setIsQuoteModalOpen(true)}
              >
                Need stock for your store? Get our latest wholesale price list.
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-xl">
              <img
                src="/images/projects/real-warehouse-distribution.jpg"
                alt="A.M. Distributors Chiplun Logistics Depot"
                className="w-full h-80 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* WHO WE SERVE — Professional Image Carousel */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-[11px] font-black uppercase tracking-widest border border-teal-200">
              Who We Serve
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 tracking-tight">
              Tailored Cold-Chain Supply for Every Buyer
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md">
            Dedicated route slots, custom pack sizes, and deep-freezer support built for Konkan &amp; Western Maharashtra businesses.
          </p>
        </div>

        <div
          className="rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 overflow-hidden"
          onMouseEnter={() => setIsSegmentHovered(true)}
          onMouseLeave={() => setIsSegmentHovered(false)}
        >
          {(() => {
            const activeSeg = WHO_WE_SERVE_SEGMENTS[activeSegmentIdx] || WHO_WE_SERVE_SEGMENTS[0];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left: High-Res Visual Slide */}
                <div className="lg:col-span-7 relative h-72 sm:h-96 lg:h-[420px] bg-slate-900 overflow-hidden">
                  <img
                    key={activeSeg.image}
                    src={activeSeg.image}
                    alt={activeSeg.title}
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className={`px-3 py-1.5 rounded-xl bg-gradient-to-br ${activeSeg.accent} text-white font-black text-xs shadow-lg`}>
                      {activeSeg.num} / 04
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-sm text-slate-900 font-bold text-xs shadow-md">
                      {activeSeg.tag}
                    </span>
                  </div>

                  {/* Carousel Prev / Next Controls */}
                  <div className="absolute bottom-4 right-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSegmentIdx(prev => (prev - 1 + WHO_WE_SERVE_SEGMENTS.length) % WHO_WE_SERVE_SEGMENTS.length)}
                      aria-label="Previous segment"
                      className="w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSegmentIdx(prev => (prev + 1) % WHO_WE_SERVE_SEGMENTS.length)}
                      aria-label="Next segment"
                      className="w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-lg transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Right: Segment Details & Selector */}
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-br from-white to-slate-50/70">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${activeSeg.badgeBg}`}>
                        {activeSeg.tag}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {WHO_WE_SERVE_SEGMENTS.map((s, idx) => (
                          <button
                            key={s.num}
                            type="button"
                            onClick={() => setActiveSegmentIdx(idx)}
                            aria-label={`Select ${s.title}`}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              idx === activeSegmentIdx ? 'w-6 bg-teal-600' : 'w-2 bg-slate-300 hover:bg-slate-400'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <h3 className="text-2xl font-black text-slate-900 leading-tight">
                      {activeSeg.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {activeSeg.desc}
                    </p>

                    <div className="pt-2 flex flex-wrap gap-3">
                      <Button
                        variant="teal"
                        size="md"
                        icon={<ArrowRight className="w-4 h-4" />}
                        onClick={() => setIsQuoteModalOpen(true)}
                      >
                        Request Wholesale Quote
                      </Button>
                      <Link to="/brands/am-distributors/products">
                        <Button variant="outline" size="md">
                          View Catalog
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Quick 4-Segment Selector Tabs */}
                  <div className="grid grid-cols-2 gap-2 pt-6 mt-6 border-t border-slate-200/80">
                    {WHO_WE_SERVE_SEGMENTS.map((seg, idx) => {
                      const isActive = idx === activeSegmentIdx;
                      return (
                        <button
                          key={seg.num}
                          type="button"
                          onClick={() => setActiveSegmentIdx(idx)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                            isActive
                              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300 hover:bg-teal-50/40'
                          }`}
                        >
                          <span className={`w-6 h-6 rounded-lg text-[10px] font-black flex items-center justify-center shrink-0 ${
                            isActive ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {seg.num}
                          </span>
                          <span className="text-[11px] font-bold leading-tight line-clamp-2">
                            {seg.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* COLD-CHAIN PROMISE — Dark Connected Timeline */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24">
        <div className="rounded-3xl bg-slate-950 text-white p-8 sm:p-12 relative overflow-hidden border border-slate-800">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="text-center max-w-2xl mx-auto mb-10 relative">
            <span className="text-[11px] font-black text-teal-400 uppercase tracking-widest">Cold-Chain Promise</span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-1.5">
              Unbroken -22°C to -18°C Quality Control
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {[
              { temp: '-22°C', title: 'Deep-Freeze Hub', desc: 'Zero temperature fluctuation in our Chiplun cold-room storage.' },
              { temp: '-20°C', title: 'Pre-Chilled Loading', desc: 'Insulated crates sealed before sunrise dispatch.' },
              { temp: '-18°C', title: 'Refrigerated Fleet', desc: 'Route-tracked vans maintaining sub-zero transit.' },
              { temp: '0% Melt', title: 'Retail Freezer Drop', desc: 'Direct freezer handover with damaged-stock protection.' }
            ].map((item, i) => (
              <div key={i} className="relative bg-slate-900/90 border border-slate-800 rounded-2xl p-5 hover:border-teal-500/50 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-black text-slate-400">STAGE 0{i + 1}</span>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-teal-500/15 text-teal-300 border border-teal-500/30">
                    {item.temp}
                  </span>
                </div>
                <h4 className="font-bold text-white text-base mb-1.5">{item.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BRANDS DISTRIBUTED — Smooth Auto-Scrolling Marquee Slider */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24">
        <style>{`
          @keyframes amBrandMarquee {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .am-brand-marquee {
            display: flex;
            width: max-content;
            animation: amBrandMarquee 22s linear infinite;
          }
          .am-brand-marquee:hover {
            animation-play-state: paused;
          }
        `}</style>
        <div className="border-y border-slate-200/90 py-12 sm:py-14 overflow-hidden">
          <div className="text-center mb-8">
            <span className="text-[11px] font-black text-teal-600 uppercase tracking-widest">Authorized Wholesale Partners</span>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5">Brands Distributed</h3>
          </div>
          <div className="relative overflow-hidden">
            <div className="am-brand-marquee gap-5 sm:gap-7">
              {(() => {
                const list = distributedBrands.length > 0
                  ? distributedBrands
                  : [
                      { id: '1', name: 'Crazy Icecream' },
                      { id: '2', name: 'A.M. Dairy & Butter' },
                      { id: '3', name: 'Chiplun Aqua 20L' },
                      { id: '4', name: 'FrostLine HoReCa Tubs' }
                    ];
                return [...list, ...list].map((brand, idx) => (
                  <div
                    key={`${brand.id}-${idx}`}
                    className="group flex items-center gap-3.5 px-6 py-3.5 rounded-full bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-teal-400 transition-all shrink-0"
                  >
                    {brand.logoUrl ? (
                      <img src={brand.logoUrl} alt={brand.name} className="w-10 h-10 rounded-full object-contain bg-slate-50 p-1 border border-slate-100" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-black text-xs flex items-center justify-center group-hover:bg-teal-600 transition-colors">
                        {brand.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="text-left">
                      <div className="text-base font-black text-slate-900 whitespace-nowrap">{brand.name}</div>
                      <div className="text-[10px] font-semibold text-teal-700">Official Supply</div>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS — Interactive Slider */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-6">
        <div className="text-center mb-6">
          <span className="text-[11px] font-black text-teal-600 uppercase tracking-widest">Partner Testimonials</span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">Trusted by</h2>
        </div>
        <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 relative overflow-hidden border border-slate-800 shadow-lg">
          <div className="max-w-2xl mx-auto text-center space-y-4">
            <div className="text-amber-400 text-sm tracking-widest">★★★★★</div>
            <p className="text-base sm:text-lg font-medium text-slate-100 leading-relaxed italic">
              “{testimonialsList[testimonialIdx].quote}”
            </p>
            <div className="pt-2">
              <div className="text-sm font-black text-white">{testimonialsList[testimonialIdx].author}</div>
              <div className="text-xs text-teal-300 font-semibold">
                {testimonialsList[testimonialIdx].role} • {testimonialsList[testimonialIdx].city}
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setTestimonialIdx(prev => (prev - 1 + testimonialsList.length) % testimonialsList.length)}
                className="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                ← Prev
              </button>
              <div className="flex items-center gap-1.5">
                {testimonialsList.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setTestimonialIdx(i)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === testimonialIdx ? 'w-6 bg-teal-400' : 'w-2 bg-slate-600'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setTestimonialIdx(prev => (prev + 1) % testimonialsList.length)}
                className="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      </section>
          </div>
        );
      case 'sec-am-coverage':
        return (
          <div key="sec-am-coverage" id="sec-am-coverage">
            {/* AREAS COVERED & SERVICE AVAILABILITY CHECKER */}
      <AreasCoveredSection division="am-distributors" theme="light" />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-10 sm:space-y-14 pb-20">
      {(() => {
        const ordered = [...amSections];
        const heroIdx = ordered.findIndex(s => s.id === 'sec-am-hero');
        const covIdx = ordered.findIndex(s => s.id === 'sec-am-coverage');
        if (heroIdx > -1 && covIdx > -1 && covIdx !== heroIdx + 1) {
          const [cov] = ordered.splice(covIdx, 1);
          ordered.splice(heroIdx + 1, 0, cov);
        }
        return ordered;
      })().map(sec => {
        if (sec.visible === false) return null;
        const sectionNode = renderAmSection(sec.id);
        if (!sectionNode) return null;
        return (
          <div key={sec.id} id={sec.id} className="w-full relative scroll-mt-24">
            {sec.id === 'sec-am-hero' && <span id="hero" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-am-team' && <span id="team" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-am-projects' && <span id="projects" className="block -mt-24 pt-24 invisible pointer-events-none" />}
            {sec.id === 'sec-am-verticals' && (
              <>
                <span id="verticals" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="products" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sec.id === 'sec-am-catalog' && (
              <>
                <span id="catalog" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="supplies" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sec.id === 'sec-am-facility' && (
              <>
                <span id="facility" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="services" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="fleet" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sec.id === 'sec-am-coverage' && (
              <>
                <span id="coverage" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="routes" className="block -mt-24 pt-24 invisible pointer-events-none" />
                <span id="contact" className="block -mt-24 pt-24 invisible pointer-events-none" />
              </>
            )}
            {sectionNode}
          </div>
        );
      })}

      {/* DYNAMIC CUSTOM SECTIONS */}
      <CustomSectionsRenderer sections={heroBanner?.customSections} brandId="am-distributors" />

      {/* Modal */}
      <QuoteModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        brandId="am-distributors"
      />
    </div>
  );
};

