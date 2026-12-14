import React from 'react';
import { ArrowRight, Building2, Clock, Droplets, IceCream } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OurTeamSection } from '../../../components/common/OurTeamSection';
import '../AboutPage.css';

const capabilities = [
  {
    title: 'Commercial ice cream & cold chain',
    description:
      'We maintain -18°C deep-freeze storage and insulated reefer vans so bulk tubs, cones, and frozen desserts reach retailers with zero melting.',
    icon: IceCream,
    iconStyle: 'bg-cyan-50 text-cyan-700',
  },
  {
    title: 'Packaged mineral water (20L jars)',
    description:
      'Every 20L dispenser jar undergoes automated high-pressure steam sanitization and tamper-evident sealing before dispatch to homes and offices.',
    icon: Droplets,
    iconStyle: 'bg-blue-50 text-blue-700',
  },
  {
    title: '4:00 AM scheduled Konkan routes',
    description:
      'Our refrigerated fleet dispatches at 4:00 AM daily across Chiplun, Khed, Guhagar, and nearby industrial belts before morning markets open.',
    icon: Clock,
    iconStyle: 'bg-teal-50 text-teal-700',
  },
  {
    title: 'Institutional & B2B supply',
    description:
      'We support hotels, caterers, hospitals, and retail stores with recurring wholesale schedules, GST delivery challans, and dedicated depot coordination.',
    icon: Building2,
    iconStyle: 'bg-emerald-50 text-emerald-700',
  },
];

export const AmDistributorsAboutPage: React.FC = () => (
  <div className="bg-white text-slate-900">
    <section className="about-hero border-b border-teal-100">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-24">
        <div>
          <h1 className="max-w-xl text-balance text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
            About <span className="text-teal-700">A.M. Distributors</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
            Chiplun&apos;s dependable cold-chain and wholesale FMCG distribution hub serving retailers, institutions, and businesses across Konkan.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              to="/brands/am-distributors/products"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
            >
              Explore catalog <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              to="/brands/am-distributors/contact"
              className="rounded-sm py-2 text-sm font-semibold text-teal-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
            >
              Contact us
            </Link>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[42rem] overflow-hidden rounded-3xl border border-teal-200/80 shadow-xl">
          <img
            src="/images/projects/dairy-fleet-real.jpg"
            alt="A.M. Distributors refrigerated fleet and cold-chain dispatch"
            fetchPriority="high"
            className="aspect-[3/2] w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/25 bg-slate-950/75 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md">
            <span>4:00 AM Scheduled Konkan Routes</span>
            <span className="rounded-full bg-teal-500/25 px-2.5 py-0.5 text-[11px] font-bold text-teal-200 border border-teal-400/30">
              -18°C Cold Chain
            </span>
          </div>
        </div>
      </div>
    </section>

    <section className="border-b border-slate-200 bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="am-about-overview-title">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 sm:px-8 md:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="about-overview-visual relative grid min-h-64 place-items-center rounded-[2rem] p-4 sm:min-h-80 sm:p-6 lg:min-h-[27rem]">
          <img
            src="/images/projects/chiplun-depot-real.jpg"
            alt="A.M. Distributors Chiplun cold-room storage and wholesale warehouse"
            loading="lazy"
            decoding="async"
            className="aspect-[3/2] w-full max-w-[38rem] rounded-2xl object-cover shadow-md"
          />
          <div className="pointer-events-none absolute bottom-7 left-7 rounded-xl border border-white/30 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-teal-900 shadow-sm backdrop-blur-sm sm:bottom-9 sm:left-9">
            Chiplun Central Depot &amp; Cold Room
          </div>
        </div>
        <div className="row-start-1 md:col-start-2 md:row-start-auto">
          <h2 id="am-about-overview-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Overview
          </h2>
          <p className="mt-5 leading-relaxed text-slate-600">
            Operating under Nexalus Innovations LLP, A.M. Distributors manages temperature-controlled cold-room storage, refrigerated fleet logistics, and daily wholesale supply across Chiplun, Khed, Guhagar, and the surrounding Konkan belt.
          </p>
          <p className="mt-4 leading-relaxed text-slate-600">
            Our central depot combines -18°C commercial ice cream cold storage, automated steam-sanitized 20L mineral water jar lines, and punctual 4:00 AM route dispatches backed by transparent B2B billing.
          </p>
        </div>
      </div>
    </section>

    <section className="about-capabilities py-14 sm:py-20" aria-labelledby="am-about-services-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="am-about-services-title" className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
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

    <OurTeamSection division="am-distributors" bgClassName="about-team" />
  </div>
);
