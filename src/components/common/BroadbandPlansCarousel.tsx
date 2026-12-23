import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Wifi, Zap } from 'lucide-react';
import { getCachedBroadbandPlans, subscribeToBroadbandPlans, subscribeToBroadbandProviders } from '../../firebase/services';
import type { BroadbandPlan, BroadbandProvider } from '../../types';

const PROVIDER_THEME: Record<string, { label: string; badge: string; btn: string }> = {
  airtel: {
    label: 'Airtel Xstream',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    btn: 'bg-rose-600 hover:bg-rose-500',
  },
  railwire: {
    label: 'RailWire',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    btn: 'bg-amber-600 hover:bg-amber-500',
  },
  bsnl: {
    label: 'BSNL Bharat Fiber',
    badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    btn: 'bg-blue-600 hover:bg-blue-500',
  },
  one: {
    label: 'One Broadband',
    badge: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
    btn: 'bg-teal-600 hover:bg-teal-500',
  },
};

function getCardsPerView(): number {
  if (typeof window === 'undefined') return 3;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 640) return 2;
  return 1;
}

export const BroadbandPlansCarousel: React.FC = () => {
  const [plans, setPlans] = useState<BroadbandPlan[]>(() => getCachedBroadbandPlans());
  const [providers, setProviders] = useState<BroadbandProvider[]>([]);
  const [cardsPerView, setCardsPerView] = useState<number>(getCardsPerView);
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    const unsubPlans = subscribeToBroadbandPlans(setPlans);
    const unsubProviders = subscribeToBroadbandProviders(setProviders);
    return () => {
      unsubPlans();
      unsubProviders();
    };
  }, []);

  useEffect(() => {
    const onResize = () => setCardsPerView(getCardsPerView());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const publishedPlans = useMemo(
    () =>
      plans
        .filter(p => {
          if (p.published === false) return false;
          const prov = providers.find(pr => pr.id === p.providerId);
          return prov ? prov.enabled !== false : true;
        })
        .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999) || a.price - b.price),
    [plans, providers]
  );

  const pages = useMemo(() => {
    const chunks: BroadbandPlan[][] = [];
    for (let i = 0; i < publishedPlans.length; i += cardsPerView) {
      chunks.push(publishedPlans.slice(i, i + cardsPerView));
    }
    return chunks;
  }, [publishedPlans, cardsPerView]);

  const totalPages = pages.length;

  useEffect(() => {
    if (pageIndex >= totalPages && totalPages > 0) {
      setPageIndex(0);
    }
  }, [pageIndex, totalPages]);

  useEffect(() => {
    if (totalPages <= 1) return;
    const timer = window.setInterval(() => {
      setPageIndex(prev => (prev + 1) % totalPages);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [totalPages]);

  if (publishedPlans.length === 0) return null;

  const providerNameMap = new Map(providers.map(pr => [pr.id.toLowerCase(), pr.name]));

  const movePage = (dir: -1 | 1) => {
    if (totalPages <= 1) return;
    setPageIndex(prev => (prev + dir + totalPages) % totalPages);
  };

  return (
    <div
      className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 border border-blue-900/40 shadow-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6 pb-4 border-b border-blue-900/30">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Wifi className="w-4 h-4 text-cyan-400" />
            <span className="text-[11px] font-black uppercase tracking-widest text-cyan-400">
              Plans &amp; Pricing ({publishedPlans.length})
            </span>
          </div>
          <h3 className="text-base font-black text-white">Available Broadband Plans</h3>
          <p className="text-xs text-slate-400 mt-0.5">Select a plan to activate your connection</p>
        </div>

        <div className="flex items-center gap-2">
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5 mr-2">
              <button
                type="button"
                onClick={() => movePage(-1)}
                aria-label="Previous broadband plans"
                className="grid size-8 place-items-center rounded-full border border-blue-800/70 bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => movePage(1)}
                aria-label="Next broadband plans"
                className="grid size-8 place-items-center rounded-full border border-blue-800/70 bg-slate-800/80 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
          <Link
            to="/plans"
            className="text-xs font-bold text-cyan-300 hover:text-cyan-200 flex items-center gap-1 transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Sliding Carousel Track */}
      <div className="overflow-hidden py-5">
        <div
          className="flex transition-transform duration-500 ease-out will-change-transform"
          style={{ transform: `translateX(-${pageIndex * 100}%)` }}
        >
          {pages.map((group, gIdx) => (
            <div
              key={gIdx}
              className="w-full shrink-0 px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2"
            >
              {group.map(plan => {
                const pid = (plan.providerId || 'airtel').toLowerCase();
                const theme = PROVIDER_THEME[pid] || {
                  label: providerNameMap.get(pid) || plan.providerId || 'Fiber Plan',
                  badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
                  btn: 'bg-cyan-600 hover:bg-cyan-500',
                };
                const providerLabel = providerNameMap.get(pid) || theme.label;
                const features = (plan.features && plan.features.length > 0
                  ? plan.features
                  : [plan.dataAllowance || 'Truly Unlimited', 'High-Speed Optical Fiber', '24/7 NOC Support']
                ).slice(0, 3);

                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 relative transition-all ${
                      plan.popular
                        ? 'bg-slate-800/95 border-amber-400/70 shadow-lg shadow-amber-500/10'
                        : 'bg-slate-800/60 border-slate-700/50 hover:border-slate-600'
                    }`}
                  >
                    {plan.popular && (
                      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                        Most Popular
                      </div>
                    )}
                    <div className="space-y-2">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${theme.badge}`}>
                        {providerLabel}
                      </span>
                      <div>
                        <div className="text-white font-black text-sm truncate" title={plan.name}>
                          {plan.name}
                        </div>
                        <div className="text-xs font-semibold mt-0.5 text-slate-400">
                          {plan.speed}
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-white">₹{plan.price}</span>
                        <span className="text-[11px] text-slate-400">
                          /{plan.billingPeriod || 'monthly'}
                        </span>
                      </div>
                      <ul className="space-y-1.5 pt-1">
                        {features.map(f => (
                          <li key={f} className="flex items-center gap-1.5">
                            <Check className="w-3 h-3 shrink-0 text-cyan-400" />
                            <span className="text-[11px] truncate text-slate-300">{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        window.dispatchEvent(
                          new CustomEvent('open_plan_order_direct', {
                            detail: {
                              planId: plan.id,
                              planName: plan.name,
                              providerName: providerLabel,
                              speed: plan.speed,
                              price: plan.price,
                              billingPeriod: plan.billingPeriod || 'monthly',
                              brandId: pid === 'one' ? 'one-broadband' : 'nexalus',
                              companyId: 'nexalus-llp',
                            },
                          })
                        );
                      }}
                      className={`w-full py-2 rounded-xl text-white font-black text-xs transition-all ${theme.btn} cursor-pointer flex items-center justify-center gap-1.5`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Apply Now
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Pagination Dots */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pb-5 px-6">
          {pages.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to plans slide ${idx + 1}`}
              onClick={() => setPageIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                idx === pageIndex ? 'w-6 bg-cyan-400' : 'w-2 bg-slate-600 hover:bg-slate-500'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
