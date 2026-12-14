import { ArrowRight, Network, ShieldCheck, Wifi } from 'lucide-react';
import { Link } from 'react-router-dom';

const offers = [
  {
    name: 'CCTV & Surveillance',
    description: 'Camera installation and remote monitoring for homes and businesses.',
    link: '/products?brand=cp-plus',
    action: 'Explore CCTV',
    icon: ShieldCheck,
  },
  {
    name: 'High-Speed Fibre',
    description: 'Fibre broadband and Wi-Fi for work, streaming and everyday use.',
    link: '/plans',
    action: 'View broadband plans',
    icon: Wifi,
    featured: true,
  },
  {
    name: 'IT & Networking',
    description: 'Structured cabling, managed switches and ongoing network maintenance.',
    link: '/brands/nexalus-innovations/services',
    action: 'Explore networking services',
    icon: Network,
  },
];

export function WhatWeOfferSection() {
  return (
    <section id="what-we-offer" aria-labelledby="what-we-offer-title" className="relative isolate scroll-mt-24 border-b border-slate-200 bg-[#f5f7fb] py-14 sm:py-20 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle,#a6b8d4_1.5px,transparent_1.5px)] opacity-65 [background-size:16px_16px] [mask-image:linear-gradient(100deg,black,transparent_33%,transparent_70%,black)]" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="what-we-offer-title" className="text-center text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
          What We <span className="text-blue-700">Offer</span>
        </h2>
        <ul className="mt-14 grid gap-y-14 sm:mx-auto sm:max-w-xl lg:mt-18 lg:max-w-none lg:grid-cols-3 lg:gap-x-6 xl:gap-x-8">
          {offers.map(({ name, description, link, action, icon: Icon, featured }) => (
            <li key={name}>
              <Link
                to={link}
                className={`group relative flex h-full min-h-60 flex-col items-center rounded-3xl border px-6 pt-14 pb-7 text-center shadow-lg transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 xl:px-8 ${
                  featured
                    ? 'border-blue-700 bg-linear-to-br from-blue-600 to-blue-800 text-white shadow-blue-900/15'
                    : 'border-slate-200/90 bg-white text-slate-900 shadow-slate-900/5'
                }`}
              >
                <span aria-hidden="true" className="absolute -top-8 left-1/2 grid size-16 -translate-x-1/2 place-items-center rounded-2xl border border-blue-100 bg-white text-blue-700 shadow-md shadow-blue-900/10">
                  <Icon className="size-8" strokeWidth={1.65} />
                </span>
                <h3 className="text-xl font-bold tracking-tight sm:text-2xl">{name}</h3>
                <p className={`mx-auto mt-3 max-w-[29ch] flex-1 text-sm leading-relaxed sm:text-base ${featured ? 'text-blue-50' : 'text-slate-600'}`}>
                  {description}
                </p>
                <span className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 group-hover:underline ${featured ? 'text-white' : 'text-blue-700'}`}>
                  {action} <ArrowRight aria-hidden="true" className="size-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
