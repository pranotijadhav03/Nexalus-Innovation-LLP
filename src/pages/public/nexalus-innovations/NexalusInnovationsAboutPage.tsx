import React from 'react';
import { ArrowRight, Cable, Cctv, Headset, Network } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OurTeamSection } from '../../../components/common/OurTeamSection';
import '../AboutPage.css';

const capabilities = [
  {
    title: 'Optical fibre & leased lines',
    description:
      'We deploy high-uptime fibre broadband and symmetrical leased lines engineered for offices, hospitals, factories, and multi-tenant campuses.',
    icon: Cable,
    iconStyle: 'bg-blue-50 text-blue-700',
  },
  {
    title: 'Managed Layer-2/3 networking',
    description:
      'We design and install Fluke-certified structured Cat6A cabling, enterprise switching fabrics, and high-density managed Wi-Fi.',
    icon: Network,
    iconStyle: 'bg-indigo-50 text-indigo-700',
  },
  {
    title: '4K CCTV & electronic security',
    description:
      'We survey entry gates, perimeters, and critical floors to engineer IP camera grids, NVR storage, and access control systems.',
    icon: Cctv,
    iconStyle: 'bg-teal-50 text-teal-700',
  },
  {
    title: 'Single-window SLA support',
    description:
      'One certified engineering team handles site survey, installation, commissioning, and ongoing 24/7 NOC maintenance under a unified SLA.',
    icon: Headset,
    iconStyle: 'bg-sky-50 text-sky-700',
  },
];

export const NexalusInnovationsAboutPage: React.FC = () => (
  <div className="bg-white text-slate-900">
    <section className="about-hero border-b border-blue-100">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-24">
        <div>
          <h1 className="max-w-xl text-balance text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
            About <span className="text-blue-700">Nexalus Innovations</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
            Our dedicated engineering division delivering enterprise networks, fibre infrastructure, and 4K surveillance across Maharashtra.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              to="/brands/nexalus-innovations/services"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            >
              Explore services <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              to="/brands/nexalus-innovations/contact"
              className="rounded-sm py-2 text-sm font-semibold text-blue-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            >
              Contact us
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[42rem] overflow-hidden rounded-3xl border border-blue-200/80 shadow-xl">
          <img
            src="/images/about/engineers-installation.webp"
            alt="Nexalus Innovations engineers deploying optical fiber and enterprise security"
            width={1200}
            height={800}
            fetchPriority="high"
            className="aspect-[3/2] w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/25 bg-slate-950/75 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md">
            <span>Enterprise Fiber, Switching &amp; 4K CCTV</span>
            <span className="rounded-full bg-blue-500/30 px-2.5 py-0.5 text-[11px] font-bold text-sky-200 border border-sky-400/30">
              Single-Window SLA
            </span>
          </div>
        </div>
      </div>
    </section>

    <section className="border-b border-slate-200 bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="inno-about-overview-title">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 sm:px-8 md:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="about-overview-visual relative grid min-h-64 place-items-center rounded-[2rem] p-4 sm:min-h-80 sm:p-6 lg:min-h-[27rem]">
          <img
            src="/images/tony-webster-datacenter-racks.jpg"
            alt="Enterprise optical fibre networking and structured rack infrastructure"
            loading="lazy"
            decoding="async"
            className="aspect-[3/2] w-full max-w-[38rem] rounded-2xl object-cover shadow-md"
          />
          <div className="pointer-events-none absolute bottom-7 left-7 rounded-xl border border-white/30 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-blue-950 shadow-sm backdrop-blur-sm sm:bottom-9 sm:left-9">
            Fluke-Certified Cabling &amp; 24/7 NOC
          </div>
        </div>
        <div className="row-start-1 md:col-start-2 md:row-start-auto">
          <h2 id="inno-about-overview-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Overview
          </h2>
          <p className="mt-5 leading-relaxed text-slate-600">
            Operating as the specialized technology and commercial infrastructure division of Nexalus Innovations LLP, we bridge electronic surveillance hardware deployment with enterprise telecommunications engineering.
          </p>
          <p className="mt-4 leading-relaxed text-slate-600">
            We eliminate multi-vendor friction by architecting optical fiber backhaul, Layer-2/3 switching fabrics, and 4K CCTV security under a single accountable Service Level Agreement from site audit through ongoing support.
          </p>
        </div>
      </div>
    </section>

    <section className="about-capabilities py-14 sm:py-20" aria-labelledby="inno-about-services-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="inno-about-services-title" className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
          What we do
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-5">
          {capabilities.map(({ title, description, icon: Icon, iconStyle }) => (
            <article
              key={title}
              className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-900/5 lg:flex-row lg:gap-5 lg:p-7"
            >
              <div className={`grid size-12 shrink-0 place-items-center rounded-xl lg:size-14 ${iconStyle}`}>
                <Icon aria-hidden="true" className="size-6 lg:size-7" strokeWidth={1.65} />
              </div>
              <div>
                <h3 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>

    <OurTeamSection division="nexalus-innovations" bgClassName="about-team" />
  </div>
);
