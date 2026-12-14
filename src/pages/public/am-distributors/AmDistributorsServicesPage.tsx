import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck,
  Droplets,
  IceCream,
  Milk,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Building2,
  ThermometerSnowflake,
  Wifi,
  Wrench,
  Server,
  Cpu
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { QuoteModal } from '../../../components/common/QuoteModal';
import { getCachedServices, getServices } from '../../../firebase/services';
import type { Service } from '../../../types';

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  Truck: <Truck className="w-6 h-6 text-teal-600" />,
  Droplets: <Droplets className="w-6 h-6 text-blue-600" />,
  IceCream: <IceCream className="w-6 h-6 text-cyan-600" />,
  Milk: <Milk className="w-6 h-6 text-emerald-600" />,
  Clock: <Clock className="w-6 h-6 text-teal-600" />,
  ThermometerSnowflake: <ThermometerSnowflake className="w-6 h-6 text-cyan-600" />,
  ShieldCheck: <ShieldCheck className="w-6 h-6 text-teal-600" />,
  Wifi: <Wifi className="w-6 h-6 text-blue-600" />,
  Wrench: <Wrench className="w-6 h-6 text-amber-600" />,
  Building2: <Building2 className="w-6 h-6 text-emerald-600" />,
  Server: <Server className="w-6 h-6 text-indigo-600" />,
  Cpu: <Cpu className="w-6 h-6 text-cyan-600" />,
};

export const AmDistributorsServicesPage: React.FC = () => {
  const [selectedService, setSelectedService] = useState<Partial<Service> | null>(null);
  const [liveServices, setLiveServices] = useState<Service[]>(() =>
    getCachedServices('am-distributors').filter(s => s.published !== false)
  );

  useEffect(() => {
    let active = true;
    const load = () => {
      getServices('am-distributors')
        .then(all => {
          if (active) setLiveServices(all.filter(s => s.published !== false));
        })
        .catch(() => {});
    };
    load();
    const onUpdate = () => {
      setLiveServices(getCachedServices('am-distributors').filter(s => s.published !== false));
      load();
    };
    window.addEventListener('nexalus_data_update', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('nexalus_data_update', onUpdate);
    };
  }, []);

  const defaultServices = [
    {
      id: 'am-srv-route',
      iconName: 'Clock',
      title: 'Daily 4:00 AM Punctual Route Delivery',
      shortDescription: 'Scheduled early morning distribution route serving retail grocery stores, dairy booths, hotels, and hospitals across Chiplun, Khed, and Guhagar before business hours.',
      features: ['Automated Route Tracking', 'Pre-dawn 4:00 AM Dispatch', 'Dedicated Experienced Drivers', 'Daily Delivery Records']
    },
    {
      id: 'am-srv-icecream',
      iconName: 'ThermometerSnowflake',
      title: '-18°C Cold Chain & Reefer Fleet Logistics',
      shortDescription: 'Fully insulated and compressor-chilled transport vans maintaining strict sub-zero temperatures for commercial bulk ice creams, catering tubs, and dairy items.',
      features: ['Real-Time Temperature Datalogging', 'Zero Melt Guarantee', 'Sub-Zero -18°C Deep Freeze', 'Hygienic Clean Fleet']
    },
    {
      id: 'am-srv-water',
      iconName: 'Droplets',
      title: 'Institutional 20L Water Refill Subscriptions',
      shortDescription: 'Regular bulk supply of 20-litre hermetic mineral water dispenser jars for tech complexes, manufacturing plants, bank branches, and schools.',
      features: ['Automated Steam Sanitized Jars', 'Tamper-Evident Foil Caps', 'Monthly Billing Subscriptions', 'Hot & Cold Dispenser Supply']
    },
    {
      id: 'am-srv-storage',
      iconName: 'Building2',
      title: 'Depot Bulk Storage & Cold-Room Rentals',
      shortDescription: 'Centrally situated Chiplun logistics depot offering short-term and contract bulk cold-room storage for seasonal inventory and commercial caterers.',
      features: ['High-Capacity Backup Generators', 'FSSAI Certified Hygiene Audits', 'Easy Semi-Truck Loading Bays', 'Real-Time Inventory Receipts']
    }
  ];

  const servicesToDisplay = useMemo(
    () => (liveServices.length > 0 ? liveServices : defaultServices),
    [liveServices]
  );

  return (
    <div className="space-y-16 sm:space-y-24 pb-20">
      {/* Hero */}
      <section className="bg-slate-900 text-white py-16 sm:py-24 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-900/60 text-teal-400 text-xs font-semibold border border-teal-700/50">
            <Truck className="w-3.5 h-3.5" />
            <span>Logistics &amp; Fleet • A.M. Distributors Chiplun</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Cold-Chain Logistics &amp; Distribution Services
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
            From temperature-logged refrigerated transport to punctual pre-dawn wholesale deliveries, our logistics network powers retail and hospitality across Chiplun.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {servicesToDisplay.map((srv, idx) => (
            <div
              key={srv.id || idx}
              className="p-8 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-lg hover:border-teal-300 transition-all flex flex-col justify-between space-y-6"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center">
                  {SERVICE_ICONS[srv.iconName || 'Truck'] || <Truck className="w-6 h-6 text-teal-600" />}
                </div>
                <h3 className="text-xl font-bold text-slate-900">{srv.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{srv.shortDescription}</p>
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {(srv.features || []).map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {(srv as Service).enquiryEnabled !== false && (
                <div className="pt-4">
                  <Button
                    variant="teal"
                    size="md"
                    onClick={() => setSelectedService(srv)}
                    className="w-full"
                  >
                    {(srv as Service).enquiryButtonLabel || 'Book Route Supply / Inquire'}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <QuoteModal
        isOpen={Boolean(selectedService)}
        onClose={() => setSelectedService(null)}
        brandId="am-distributors"
        itemName={selectedService?.title}
        itemType="service"
        customTitle={selectedService?.enquiryFormTitle}
        customSubtitle={selectedService?.enquiryFormSubtitle}
        customPlaceholder={selectedService?.enquiryPlaceholder}
        customFields={selectedService?.enquiryFields}
      />
    </div>
  );
};
