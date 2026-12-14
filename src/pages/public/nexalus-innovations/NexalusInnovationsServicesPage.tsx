import React, { useEffect, useMemo, useState } from 'react';
import {
  Cpu,
  Shield,
  ShieldCheck,
  Wifi,
  Server,
  Wrench,
  Building2,
  CheckCircle2
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { QuoteModal } from '../../../components/common/QuoteModal';
import { getCachedServices, getServices } from '../../../firebase/services';
import type { Service } from '../../../types';

const TECH_SERVICE_ICONS: Record<string, React.ReactNode> = {
  Shield: <Shield className="w-6 h-6 text-sky-600" />,
  ShieldCheck: <ShieldCheck className="w-6 h-6 text-sky-600" />,
  Wifi: <Wifi className="w-6 h-6 text-teal-600" />,
  Server: <Server className="w-6 h-6 text-indigo-600" />,
  Wrench: <Wrench className="w-6 h-6 text-amber-600" />,
  Building2: <Building2 className="w-6 h-6 text-blue-600" />,
  Cpu: <Cpu className="w-6 h-6 text-indigo-600" />,
};

export const NexalusInnovationsServicesPage: React.FC = () => {
  const [selectedService, setSelectedService] = useState<Partial<Service> | null>(null);
  const [liveServices, setLiveServices] = useState<Service[]>(() =>
    getCachedServices('nexalus-innovations').filter(s => s.published !== false)
  );

  useEffect(() => {
    let active = true;
    const load = () => {
      getServices('nexalus-innovations')
        .then(all => {
          if (active) setLiveServices(all.filter(s => s.published !== false));
        })
        .catch(() => {});
    };
    load();
    const onUpdate = () => {
      setLiveServices(getCachedServices('nexalus-innovations').filter(s => s.published !== false));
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
      id: 'inno-srv-cctv',
      iconName: 'Shield',
      title: 'Turnkey 4K Commercial CCTV Installation',
      shortDescription: 'End-to-end commercial surveillance deployment including camera positioning analysis, PoE switch cabling, NVR rack setup, and remote view mobile configuration.',
      features: ['Starlight Color Night Vision', 'Perimeter Tripwire & Vehicle ANPR', 'Redundant NVR Storage', 'Fluke Tested PoE Drops']
    },
    {
      id: 'inno-srv-fiber',
      iconName: 'Wifi',
      title: 'Optical Fiber Splicing & Leased Lines',
      shortDescription: 'Dedicated high-speed symmetrical fiber connections, core-alignment fusion splicing, OTDR loss certification, and multi-building optical backhaul rings.',
      features: ['Symmetrical 1:1 Bandwidth', 'OTDR Loss Reports under 0.02dB', 'Armored Outdoor Fiber Routing', 'Dual-Ring Redundancy']
    },
    {
      id: 'inno-srv-network',
      iconName: 'Server',
      title: 'Enterprise Switching & Structured Cabling',
      shortDescription: 'Layer-2 and Layer-3 managed PoE+ networking switches, 42U server rack consolidation, patch panel termination, and VLAN segmentation.',
      features: ['370W High-Budget PoE+ Ports', '10G SFP+ Optical Uplinks', 'Isolated Surveillance VLANs', 'Fire-Retardant Cable Trays']
    },
    {
      id: 'inno-srv-amc',
      iconName: 'Wrench',
      title: 'Comprehensive CCTV & Network AMC Maintenance',
      shortDescription: 'Preventive quarterly maintenance contracts covering lens cleaning, power supply diagnostics, cable loop tests, and guaranteed 2-hour emergency restoration.',
      features: ['Quarterly Lens & Dome Polishing', 'NVR Health & HDD Smart Testing', 'Guaranteed Restoration SLA', 'Standby Spare Units Provided']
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
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-900/60 text-sky-400 text-xs font-semibold border border-blue-700/50">
            <Cpu className="w-3.5 h-3.5" />
            <span>Engineering &amp; Support • Nexalus Innovations</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Engineering Services &amp; AMC
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
            From precision fusion splicing to enterprise server racks and comprehensive quarterly maintenance, our certified technicians ensure zero downtime.
          </p>
        </div>
      </section>

      {/* Services Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {servicesToDisplay.map((srv, idx) => (
            <div
              key={srv.id || idx}
              className="p-8 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-lg hover:border-blue-300 transition-all flex flex-col justify-between space-y-6"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center">
                  {TECH_SERVICE_ICONS[srv.iconName || 'Shield'] || <Shield className="w-6 h-6 text-sky-600" />}
                </div>
                <h3 className="text-xl font-bold text-slate-900">{srv.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{srv.shortDescription}</p>
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {(srv.features || []).map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {(srv as Service).enquiryEnabled !== false && (
                <div className="pt-4">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setSelectedService(srv)}
                    className="w-full"
                  >
                    {(srv as Service).enquiryButtonLabel || 'Book Site Audit / Proposal'}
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
        brandId="nexalus-innovations"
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
