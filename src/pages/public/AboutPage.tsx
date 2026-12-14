import { ArrowRight, Cable, Cctv, Headset, Network } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OurTeamSection } from '../../components/common/OurTeamSection';
import './AboutPage.css';

const capabilities = [
  {
    title: 'Fibre connectivity',
    description: 'We install fibre broadband for homes and businesses and help organisations choose dedicated leased lines for sites that need consistent capacity.',
    icon: Cable,
    iconStyle: 'bg-blue-50 text-blue-700',
  },
  {
    title: 'Enterprise networking',
    description: 'We plan and install structured cabling, network switches and managed Wi-Fi for office floors, shared facilities and multi-site operations.',
    icon: Network,
    iconStyle: 'bg-indigo-50 text-indigo-700',
  },
  {
    title: 'CCTV & electronic security',
    description: 'We survey entry points, checkout areas and other critical zones, then install cameras and recording equipment suited to the site.',
    icon: Cctv,
    iconStyle: 'bg-teal-50 text-teal-700',
  },
  {
    title: 'Installation & ongoing support',
    description: 'We coordinate installation, test the equipment at handover and provide maintenance and troubleshooting as your site needs change.',
    icon: Headset,
    iconStyle: 'bg-sky-50 text-sky-700',
  },
];

export const AboutPage = () => (
  <div className="bg-white text-slate-900">
    <section className="about-hero border-b border-blue-100">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:py-24">
        <div>
          <h1 className="max-w-xl text-balance text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
            About <span className="text-blue-700">Nexalus Innovations</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
            We connect and protect homes, businesses and institutions across Maharashtra.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link to="/services" className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
              Explore services <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link to="/contact" className="rounded-sm py-2 text-sm font-semibold text-blue-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
              Contact us
            </Link>
          </div>
        </div>
        <img
          src="/images/about/team-planning.webp"
          alt=""
          width={1200}
          height={800}
          fetchPriority="high"
          className="mx-auto w-full max-w-[42rem] object-contain"
        />
      </div>
    </section>

    <section className="border-b border-slate-200 bg-white py-16 sm:py-20 lg:py-24" aria-labelledby="about-overview-title">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 sm:px-8 md:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="about-overview-visual grid min-h-64 place-items-center rounded-[2rem] px-4 py-6 sm:min-h-80 sm:px-6 lg:min-h-[27rem]">
          <img
            src="/images/about/connected-building.webp"
            alt="Isometric cutaway of a building with fibre cabling, office networking and CCTV"
            width={1200}
            height={800}
            loading="lazy"
            decoding="async"
            className="aspect-[3/2] w-full max-w-[38rem] object-contain"
          />
        </div>
        <div className="row-start-1 md:col-start-2 md:row-start-auto">
          <h2 id="about-overview-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">Overview</h2>
          <p className="mt-5 leading-relaxed text-slate-600">
            Nexalus Innovations LLP provides connectivity, IT networking and electronic security across Maharashtra. We work with homeowners, housing societies, businesses and institutions to plan and install infrastructure suited to each site.
          </p>
          <p className="mt-4 leading-relaxed text-slate-600">
            Our work spans fibre broadband and enterprise networks as well as CCTV and monitoring. We begin with a site survey and carry the project through installation, testing and ongoing support.
          </p>
        </div>
      </div>
    </section>

    <section className="about-capabilities py-14 sm:py-20" aria-labelledby="about-services-title">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="about-services-title" className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">What we do</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-5">
          {capabilities.map(({ title, description, icon: Icon, iconStyle }) => (
            <article key={title} className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-900/5 lg:flex-row lg:gap-5 lg:p-7">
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

    <OurTeamSection division="corporate" bgClassName="about-team" />
  </div>
);
