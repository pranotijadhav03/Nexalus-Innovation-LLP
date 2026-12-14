import { useEffect, useId, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import { Building2, ChevronLeft, ChevronRight, House, Store, Warehouse } from 'lucide-react';

const environments = [
  {
    id: 'offices',
    name: 'Offices & Workplaces',
    icon: Building2,
    image: '/images/installations/office.webp',
    alt: 'Installed network cabinet inside a working office',
    service: 'Office networking and structured cabling',
  },
  {
    id: 'residential',
    name: 'Homes & Societies',
    icon: House,
    image: '/images/installations/society.webp',
    alt: 'Security camera overlooking an apartment lobby entrance',
    service: 'Entrance and common-area CCTV',
  },
  {
    id: 'retail',
    name: 'Shops & Showrooms',
    icon: Store,
    image: '/images/installations/retail.webp',
    alt: 'Ceiling CCTV camera monitoring a showroom and checkout',
    service: 'Indoor CCTV for shop floors and counters',
  },
  {
    id: 'factories',
    name: 'Factories & Warehouses',
    icon: Warehouse,
    image: '/images/installations/warehouse.webp',
    alt: 'Industrial camera overlooking warehouse pallet racks',
    service: 'Warehouse aisle and inventory surveillance',
  },
];

export function ServiceEnvironmentsSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const id = useId();
  const selected = environments[selectedIndex];

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setSelectedIndex(index => (index + 1) % environments.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  function moveSlide(direction: -1 | 1) {
    setSelectedIndex(index => (index + direction + environments.length) % environments.length);
  }

  function handleSwipeEnd(event: TouchEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || event.touches.length > 0) return;

    const touch = event.changedTouches[0];
    const distanceX = touch.clientX - start.x;
    const distanceY = touch.clientY - start.y;
    if (Math.abs(distanceX) > 45 && Math.abs(distanceX) > Math.abs(distanceY) * 1.5) {
      moveSlide(distanceX < 0 ? 1 : -1);
    }
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    let nextIndex: number;
    switch (event.key) {
      case 'ArrowLeft':
        nextIndex = (selectedIndex + environments.length - 1) % environments.length;
        break;
      case 'ArrowRight':
        nextIndex = (selectedIndex + 1) % environments.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = environments.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setSelectedIndex(nextIndex);
    tabs.current[nextIndex]?.focus();
  }

  return (
    <section className="border-b border-slate-200 bg-slate-50 bg-[linear-gradient(112deg,rgba(255,255,255,.98)_18%,rgba(244,249,255,.9)_65%,rgba(225,237,251,.82)),url(/images/about/network-backdrop.webp)] bg-cover bg-center py-14 sm:py-20" aria-labelledby={`${id}-title`}>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h2 id={`${id}-title`} className="text-center text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Where We Provide Services
        </h2>
        <div role="tablist" aria-labelledby={`${id}-title`} className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-9 sm:gap-3 lg:grid-cols-4">
          {environments.map(({ id: environmentId, name, icon: Icon }, index) => (
            <button
              key={environmentId}
              ref={button => { tabs.current[index] = button; }}
              id={`${id}-${environmentId}`}
              type="button"
              role="tab"
              aria-controls={`${id}-scene`}
              aria-selected={index === selectedIndex}
              tabIndex={index === selectedIndex ? 0 : -1}
              onClick={() => setSelectedIndex(index)}
              onKeyDown={handleTabKey}
              className="flex min-h-14 min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-xs font-semibold leading-snug text-slate-700 shadow-xs transition-colors hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-blue-600 aria-selected:border-blue-700 aria-selected:bg-blue-700 aria-selected:text-white sm:gap-3 sm:px-4 sm:text-sm"
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.8} />
              {name}
            </button>
          ))}
        </div>

        <div
          id={`${id}-scene`}
          role="tabpanel"
          aria-labelledby={`${id}-${selected.id}`}
          tabIndex={0}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-900/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 sm:rounded-3xl"
        >
          <div
            className="relative aspect-[3/2] w-full max-h-[min(44svh,26rem)] touch-pan-y overflow-hidden bg-slate-100 sm:aspect-video"
            onTouchStart={event => {
              setIsPaused(true);
              const touch = event.touches[0];
              swipeStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
            }}
            onTouchEnd={event => {
              handleSwipeEnd(event);
              setIsPaused(false);
            }}
            onTouchCancel={() => {
              swipeStart.current = null;
              setIsPaused(false);
            }}
          >
            <div
              className="flex size-full transition-transform duration-500 ease-out will-change-transform"
              style={{ transform: `translateX(-${selectedIndex * 100}%)` }}
            >
              {environments.map(env => (
                <div key={env.id} className="relative size-full shrink-0">
                  <img
                    src={env.image}
                    alt={env.alt}
                    decoding="async"
                    className={`size-full object-cover ${env.id === 'retail' ? 'object-top' : 'object-center'}`}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-3 py-2 sm:px-5">
            <p aria-live="polite" aria-atomic="true" className="text-sm font-semibold text-slate-800 sm:text-base">
              <span className="sr-only">{selectedIndex + 1} of {environments.length}. </span>
              {selected.service}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-1.5 pr-1 sm:flex" aria-hidden="true">
                {environments.map((env, index) => (
                  <button
                    key={env.id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setSelectedIndex(index)}
                    className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                      index === selectedIndex ? 'w-6 bg-blue-700' : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
              <button type="button" onClick={() => moveSlide(-1)} aria-label="Previous service image" className="grid size-11 cursor-pointer place-items-center rounded-full border border-slate-200 text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600">
                <ChevronLeft aria-hidden="true" className="size-5" />
              </button>
              <button type="button" onClick={() => moveSlide(1)} aria-label="Next service image" className="grid size-11 cursor-pointer place-items-center rounded-full border border-slate-200 text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600">
                <ChevronRight aria-hidden="true" className="size-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
