import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, MapPin, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getCachedServiceAreas, submitEnquiry, subscribeToServiceAreas } from '../../firebase/services';
import type { AdminUser, ServiceArea } from '../../types';
import { Button } from './Button';
import { QuoteModal } from './QuoteModal';

interface AreasCoveredSectionProps {
  division?: 'corporate' | 'nexalus-innovations' | 'am-distributors';
  title?: string;
  subtitle?: string;
  className?: string;
  theme?: 'light' | 'dark';
}

const coverageSites = {
  corporate: {
    brandId: 'nexalus',
    websiteName: 'Nexalus Innovations LLP',
    title: 'Check Internet Availability in Your Area',
    subtitle: 'Enter your city or PIN code to check coverage and request a connection.',
  },
  'nexalus-innovations': {
    brandId: 'nexalus-innovations',
    websiteName: 'Nexalus Innovations',
    title: 'Check Technology Service Coverage',
    subtitle: 'Enter your city or PIN code to ask about CCTV, fibre and networking services.',
  },
  'am-distributors': {
    brandId: 'am-distributors',
    websiteName: 'A.M. Distributors Chiplun',
    title: 'Check Distribution Coverage',
    subtitle: 'Enter your city or PIN code to enquire about delivery to your area.',
  },
} as const;

const planOptions = [
  'Airtel Xstream Fiber - 40 Mbps',
  'Airtel Xstream Fiber - 100 Mbps',
  'Airtel Xstream Fiber - 200 Mbps',
  'BSNL Bharat Fiber - 30 Mbps',
  'BSNL Bharat Fiber - 100 Mbps',
  'RailWire Broadband - 50 Mbps',
  'RailWire Broadband - 100 Mbps',
  'One Broadband FTTH - 50 Mbps',
  'One Broadband FTTH - 100 Mbps',
  'One Broadband FTTH - 200 Mbps',
  'Help me choose a plan',
];

type CoverageSite = keyof typeof coverageSites;

function AreaEnquiryForm({ area, division, isLight, user }: { area: ServiceArea; division: CoverageSite; isLight: boolean; user: AdminUser | null }) {
  const fieldId = useId();
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState('');
  const [ticketId, setTicketId] = useState('');
  const site = coverageSites[division];
  const isDistribution = division === 'am-distributors';
  const options = isDistribution ? (area.services || []) : planOptions;
  const interestLabel = isDistribution ? 'Preferred service' : 'Preferred plan';
  const request = isDistribution ? 'Delivery enquiry' : 'Connection enquiry';
  const companyScope = division === 'corporate' ? 'nexalus-llp' : division;
  const candidateAddresses = [
    user?.companyProfiles?.[companyScope]?.deliveryAddress,
    user?.deliveryAddress,
  ].filter((address): address is NonNullable<typeof address> => Boolean(address?.address?.trim()));
  const cityMatchedAddress = candidateAddresses.find(
    address => address.city?.trim().toLowerCase() === area.city.trim().toLowerCase()
  );
  const savedAddress = cityMatchedAddress || candidateAddresses[0];
  const savedAddressText = savedAddress
    ? cityMatchedAddress
      ? savedAddress.address
      : [savedAddress.address, savedAddress.city, savedAddress.postcode].filter(Boolean).join(', ')
    : '';
  const savedPhone =
    user?.phone?.trim() ||
    ((user as any)?.mobile as string | undefined)?.trim() ||
    ((user as any)?.phoneNumber as string | undefined)?.trim() ||
    '';
  const controlStyle = `min-h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${
    isLight ? 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400' : 'border-slate-600 bg-slate-900 text-white placeholder:text-slate-400 [color-scheme:dark]'
  }`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const data = new FormData(event.currentTarget);
    const customerName = String(data.get('name') ?? '').trim();
    const phone = String(data.get('phone') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const address = String(data.get('address') ?? '').trim();
    const interest = String(data.get('interest') ?? '');

    if (!customerName || !phone) {
      setSubmissionError('Enter your name and mobile number.');
      return;
    }

    setSubmissionError('');
    setIsSubmitting(true);
    try {
      const { id } = await submitEnquiry({
        customerName,
        phone,
        email,
        brandId: site.brandId,
        websiteId: division,
        websiteName: site.websiteName,
        sourcePage: `${window.location.pathname}#areas-covered`,
        enquiryType: 'coverage',
        location: [address, area.city].filter(Boolean).join(', '),
        pincode: area.pincode,
        productOrServiceName: interest || request,
        message: `${request} for ${area.city}.${interest ? ` ${interestLabel}: ${interest}.` : ''}`,
      });
      setTicketId(id);
    } catch (err) {
      setSubmissionError(err instanceof Error ? err.message : 'We couldn’t save your enquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (ticketId) {
    return (
      <div role="status" className={`flex items-start gap-3 rounded-xl p-4 text-sm ${isLight ? 'bg-emerald-50 text-emerald-900' : 'bg-emerald-950 text-emerald-100'}`}>
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-semibold">Enquiry received</p>
          <p className="mt-1">We’ll contact you at the number you provided. Your reference is {ticketId}.</p>
        </div>
      </div>
    );
  }

  const fields = [
    { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name', placeholder: 'Your full name', required: true, savedValue: user?.displayName?.trim() || [user?.firstName, user?.lastName].filter(Boolean).join(' ') },
    { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel', placeholder: '+91 98765 43210', required: true, savedValue: savedPhone },
    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'you@example.com', savedValue: user?.email },
    { name: 'address', label: isDistribution ? 'Delivery address' : 'Installation address', type: 'text', autoComplete: 'street-address', placeholder: `Street or society in ${area.city}`, savedValue: savedAddressText },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4" aria-label={request}>
      <fieldset disabled={isSubmitting} className="grid gap-4 sm:grid-cols-2">
        {fields.map(({ name, label, required, savedValue, ...attributes }) => (
          <div key={name}>
            <label htmlFor={`${fieldId}-${name}`} className="mb-1.5 block text-sm font-semibold">
              {label} {required ? <span aria-hidden="true" className="text-rose-500">*</span> : <span className={`font-normal ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>(optional)</span>}
            </label>
            <input
              id={`${fieldId}-${name}`}
              name={name}
              required={required}
              className={controlStyle}
              value={edits[name] ?? savedValue ?? ''}
              onChange={event => {
                const value = event.currentTarget.value;
                setEdits(previous => ({ ...previous, [name]: value }));
              }}
              {...attributes}
            />
          </div>
        ))}
        {options.length > 0 && (
          <div className="sm:col-span-2">
            <label htmlFor={`${fieldId}-interest`} className="mb-1.5 block text-sm font-semibold">
              {interestLabel} <span className={`font-normal ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>(optional)</span>
            </label>
            <div className="relative">
              <select
                id={`${fieldId}-interest`}
                name="interest"
                className={`coverage-select cursor-pointer appearance-none py-2.5 pr-10 ${controlStyle}`}
                data-theme={isLight ? 'light' : 'dark'}
              >
                <option value="">{isDistribution ? 'Select a service' : 'Select a plan'}</option>
                {options.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-slate-500" />
            </div>
          </div>
        )}
      </fieldset>
      {submissionError && (
        <p role="alert" className={`text-sm ${isLight ? 'text-rose-700' : 'text-rose-300'}`}>{submissionError}</p>
      )}
      <Button type="submit" size="md" isLoading={isSubmitting} className="min-h-11 w-full sm:w-auto" icon={<ArrowRight aria-hidden="true" className="size-4" />}>
        {isSubmitting ? 'Sending enquiry…' : 'Send enquiry'}
      </Button>
    </form>
  );
}

export function AreasCoveredSection({
  division = 'corporate',
  title,
  subtitle,
  className = '',
  theme = 'light',
}: AreasCoveredSectionProps) {
  const { currentUser } = useAuth();
  const [areas, setAreas] = useState(getCachedServiceAreas);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchedCity, setSearchedCity] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLUListElement>(null);
  const suggestionsId = useId();
  const isLight = theme === 'light';
  const site = coverageSites[division];

  useEffect(() => subscribeToServiceAreas(setAreas), []);

  const searchableAreas = useMemo(() => {
    if (division === 'am-distributors') return areas.filter(area => area.brandId === 'am-distributors' || area.brandId === 'all');
    if (division === 'nexalus-innovations') return areas.filter(area => area.brandId !== 'am-distributors');
    return areas;
  }, [areas, division]);

  const availableCities = [...new Set(searchableAreas.map(area => area.city))].sort();
  const query = searchTerm.trim().toLowerCase();
  const suggestions = query ? availableCities.filter(city => city.toLowerCase().includes(query)) : [];
  const hasSuggestions = showSuggestions && suggestions.length > 0;

  const matchedAreas = useMemo(() => {
    const location = searchedCity.toLowerCase();
    if (!location) return [];

    const matchers: Array<(area: ServiceArea) => boolean> = [
      area => area.city.toLowerCase().trim() === location,
      area => area.city.toLowerCase().trim().startsWith(location),
      area => area.pincode?.trim() === location,
      area => area.city.toLowerCase().includes(location),
      area => area.locality.toLowerCase().includes(location),
    ];
    for (const matchesLocation of matchers) {
      const matches = searchableAreas.filter(matchesLocation);
      if (matches.length) return matches;
    }
    return [];
  }, [searchedCity, searchableAreas]);

  function executeSearch(value: string) {
    const location = value.trim();
    if (!location) return;
    setSearchedCity(location);
    setSearchTerm(location);
    setShowSuggestions(false);
  }

  const cardStyle = `rounded-3xl border p-5 shadow-sm sm:p-8 ${
    isLight ? 'border-slate-200 bg-white' : 'border-slate-700 bg-slate-900'
  }`;
  const muted = isLight ? 'text-slate-600' : 'text-slate-300';
  const popularCities = ['Chiplun', 'Ratnagiri', 'Sangli', 'Pune', 'Mumbai', 'Kolhapur'].filter(city => availableCities.includes(city));

  return (
    <section id="areas-covered" className={`relative isolate w-full scroll-mt-24 border-b py-16 sm:py-24 ${isLight ? 'border-slate-200 bg-white text-slate-900' : 'border-slate-800 bg-slate-950 text-white'} ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 bg-[url('/images/coverage%20area%20background.jpg')] bg-cover bg-center" />
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 ${isLight ? 'bg-white/65' : 'bg-slate-950/80'}`} />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">{title || site.title}</h2>
          <p className={`mt-3 text-sm leading-relaxed sm:text-base ${muted}`}>{subtitle || site.subtitle}</p>
        </div>

        <div className="mx-auto mt-7 max-w-xl">
          <div
            className="relative z-10"
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) setShowSuggestions(false);
            }}
            onKeyDown={event => {
              if (event.key === 'Escape' && hasSuggestions) {
                event.preventDefault();
                inputRef.current?.focus();
                setShowSuggestions(false);
              }
            }}
          >
            <form
              onSubmit={event => {
                event.preventDefault();
                executeSearch(searchTerm);
              }}
              className={`flex items-center gap-2 rounded-2xl border p-1.5 pl-3.5 shadow-sm transition-colors focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 ${
                isLight ? 'border-slate-200 bg-white' : 'border-slate-700 bg-slate-900'
              }`}
            >
              <Search aria-hidden="true" className={`size-5 shrink-0 ${isLight ? 'text-blue-700' : 'text-sky-300'}`} />
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                aria-label="City or PIN code"
                aria-controls={hasSuggestions ? suggestionsId : undefined}
                autoComplete="off"
                onFocus={() => setShowSuggestions(true)}
                onChange={event => {
                  setSearchTerm(event.target.value);
                  setShowSuggestions(true);
                  if (!event.target.value.trim()) setSearchedCity('');
                }}
                onKeyDown={event => {
                  if (event.key === 'ArrowDown' && hasSuggestions) {
                    event.preventDefault();
                    suggestionsRef.current?.querySelector('button')?.focus();
                  }
                }}
                placeholder="Enter your city or PIN code"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-500 sm:text-base"
              />
              {searchTerm && (
                <button type="button" aria-label="Clear search" onClick={() => {
                  setSearchTerm('');
                  setSearchedCity('');
                  inputRef.current?.focus();
                }} className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-blue-500/10 focus-visible:outline-2 focus-visible:outline-blue-500">
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
              <Button type="submit" className="min-h-10 px-3.5 sm:px-5">Search</Button>
            </form>

            {hasSuggestions && (
              <ul
                id={suggestionsId}
                ref={suggestionsRef}
                aria-label="Suggested cities"
                className={`absolute inset-x-0 top-full mt-2 max-h-64 space-y-0.5 overflow-auto rounded-xl border p-1.5 shadow-lg ${isLight ? 'border-slate-200 bg-white' : 'border-slate-700 bg-slate-900'}`}
              >
                {suggestions.map(city => (
                  <li key={city}>
                    <button
                      type="button"
                      onClick={() => executeSearch(city)}
                      className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm font-medium outline-none ${isLight ? 'hover:bg-blue-50 focus-visible:bg-blue-50' : 'hover:bg-slate-800 focus-visible:bg-slate-800'}`}
                    >
                      <MapPin aria-hidden="true" className={`size-4 ${isLight ? 'text-blue-700' : 'text-sky-300'}`} />
                      {city}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!searchedCity && popularCities.length > 0 && (
            <div className={`mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm ${muted}`}>
              {popularCities.map(city => (
                <button key={city} type="button" onClick={() => executeSearch(city)} className="cursor-pointer rounded-sm underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-blue-500">
                  {city}
                </button>
              ))}
            </div>
          )}
        </div>

        {searchedCity && (
          <div className="mt-8 space-y-5">
            {matchedAreas.length > 0 ? matchedAreas.map(area => (
              <article key={area.id} className={cardStyle}>
                <header className="flex items-start gap-3">
                  <MapPin aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${isLight ? 'text-blue-700' : 'text-sky-300'}`} />
                  <div>
                    <h3 className="text-xl font-bold tracking-tight sm:text-2xl">{area.city}, {area.state}</h3>
                    <p className={`mt-1 text-sm ${muted}`}>{[area.locality, area.pincode].filter(Boolean).join(' · ')}</p>
                  </div>
                </header>
                <div className={`mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                  isLight
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-emerald-700/50 bg-emerald-950/60 text-emerald-200'
                }`}>
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <p>
                    <strong className="font-semibold">Good news — we provide services in {area.city}!</strong>{' '}
                    Fill out the form below and our team will connect with you shortly.
                  </p>
                </div>
                <div className={`mt-5 border-t pt-5 ${isLight ? 'border-slate-200' : 'border-slate-700'}`}>
                  <h4 className="mb-4 text-base font-semibold">
                    {division === 'am-distributors' ? 'Ask about delivery' : 'Request a connection'}
                  </h4>
                  <AreaEnquiryForm key={`${searchedCity}:${currentUser?.uid ?? 'guest'}`} area={area} division={division} isLight={isLight} user={currentUser} />
                </div>
              </article>
            )) : (
              <div className={`mx-auto max-w-xl text-center ${cardStyle}`}>
                <h3 className="text-xl font-bold">No coverage listed for “{searchedCity}”</h3>
                <p className={`mt-2 text-sm ${muted}`}>Send us your location and we’ll check what’s available.</p>
                <Button type="button" className="mt-5" onClick={() => setIsQuoteOpen(true)}>Ask about availability</Button>
              </div>
            )}
          </div>
        )}
      </div>

      <QuoteModal
        isOpen={isQuoteOpen}
        onClose={() => setIsQuoteOpen(false)}
        brandId={site.brandId}
        websiteId={division}
        websiteName={site.websiteName}
        itemName={`Coverage enquiry for ${searchedCity}`}
        itemType="service"
        sourcePage={`${window.location.pathname}#areas-covered`}
      />
    </section>
  );
}
