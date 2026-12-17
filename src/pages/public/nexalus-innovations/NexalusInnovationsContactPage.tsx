import React, { useState } from 'react';
import {
  Cpu,
  Mail,
  PhoneCall,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { DynamicServiceFields, useDynamicFormOptions } from '../../../components/common/DynamicServiceFields';
import { submitEnquiry } from '../../../firebase/services';

const DEFAULT_INNO_OPTIONS = [
  { value: 'cctv_surveillance', label: '4K Commercial CCTV Surveillance System' },
  { value: 'fiber_leased_line', label: 'Optical Fiber High-Speed Internet Leased Line' },
  { value: 'managed_switching', label: 'Enterprise Layer-2/3 Managed Switches & Racks' },
  { value: 'cctv_network_amc', label: 'Preventive CCTV & Network AMC Contract' }
];

export const NexalusInnovationsContactPage: React.FC = () => {
  const { options: scopeOptions } = useDynamicFormOptions('nexalus-innovations', DEFAULT_INNO_OPTIONS);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    location: '',
    serviceType: 'cctv_surveillance',
    message: ''
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedOption = scopeOptions.find(o => o.value === formData.serviceType) || scopeOptions[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const customSummary = (selectedOption?.service?.enquiryFields || [])
        .map(f => {
          const val = String(customValues[f.id] || '').trim();
          return val ? `${f.label}: ${val}` : '';
        })
        .filter(Boolean)
        .join(' | ');
      const fullMessage = [customSummary, formData.message].filter(Boolean).join('\n');

      await submitEnquiry({
        brandId: 'nexalus-innovations',
        websiteId: 'nexalus-innovations',
        websiteName: 'Nexalus Innovations',
        sourcePage: 'Nexalus Innovations Contact Desk',
        customerName: formData.name,
        phone: formData.phone,
        email: formData.email,
        enquiryType: 'general',
        productOrServiceName: selectedOption?.label || formData.serviceType,
        location: formData.location || 'Maharashtra',
        message: `[Technical Desk - ${selectedOption?.label || formData.serviceType} in ${formData.location}]: ${fullMessage}`
      });
      setIsSubmitted(true);
      setCustomValues({});
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-16 sm:space-y-24 pb-20">
      {/* Header */}
      <section className="bg-slate-900 text-white py-16 sm:py-24 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-900/60 text-sky-400 text-xs font-semibold border border-blue-700/50">
            <Cpu className="w-3.5 h-3.5" />
            <span>Direct Technical Desk • Nexalus Innovations</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Contact Engineering &amp; Sales Desk
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
            Get in touch with our certified field engineers for CCTV project surveys, optical fiber leased lines, or enterprise switching proposals.
          </p>
        </div>
      </section>

      {/* Content Form & Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Column: Direct Contact Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-8 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-6">
              <h3 className="text-xl font-bold text-slate-900">
                Engineering Headquarters
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Operating across Maharashtra with specialized deployment hubs in Konkan, Ratnagiri, and Mumbai industrial belts.
              </p>

              <div className="space-y-4 pt-2 border-t border-slate-100 text-xs">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">Regional Technology Hub</div>
                    <div className="text-slate-500">Shop No.5, NEXALUS INNOVATIONS, Sankalp Enclave, Chowk, 100 Feet Rd, near Dhamani Road, opposite of Kokitkar Garden, Vishrambag, Sangli Miraj Kupwad, Maharashtra 416415</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <PhoneCall className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">Direct Sales &amp; Dispatch</div>
                    <div className="text-slate-500">+91 94220 00000 / +91 98230 00000</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">Technical Proposals Email</div>
                    <div className="text-slate-500">tech@nexalusinnovations.com</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">Emergency AMC Support</div>
                    <div className="text-slate-500">24/7 Enterprise SLA for contracted clients</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="p-8 sm:p-10 rounded-3xl bg-white border border-slate-200 shadow-xs">
              {isSubmitted ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-200">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">Proposal Request Received</h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Thank you. Our senior network engineer will contact you within 2 business hours with technical specifications and site audit details.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsSubmitted(false);
                      setFormData({
                        name: '',
                        phone: '',
                        email: '',
                        location: '',
                        serviceType: 'cctv_surveillance',
                        message: ''
                      });
                    }}
                  >
                    Send Another Inquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    Request Site Survey or Technical Quotation
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Contact Phone *
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        value={formData.phone}
                        onChange={e => {
                          let digits = e.target.value.replace(/\D/g, '');
                          if (digits.length === 12 && digits.startsWith('91')) {
                            digits = digits.slice(2);
                          } else if (digits.length === 11 && digits.startsWith('0')) {
                            digits = digits.slice(1);
                          }
                          setFormData({ ...formData, phone: digits.slice(0, 10) });
                        }}
                        onKeyDown={e => {
                          if (
                            !/[0-9]/.test(e.key) &&
                            !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter'].includes(e.key) &&
                            !e.ctrlKey &&
                            !e.metaKey
                          ) {
                            e.preventDefault();
                          }
                        }}
                        placeholder="10-digit mobile number"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        placeholder="yourname@company.com"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Project Location / City *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.location}
                        onChange={e => setFormData({ ...formData, location: e.target.value })}
                        placeholder="e.g. Chiplun / Ratnagiri / Mumbai"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Required Technology Scope
                    </label>
                    <select
                      value={selectedOption?.value || formData.serviceType}
                      onChange={e => setFormData({ ...formData, serviceType: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600 bg-white"
                    >
                      {scopeOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <DynamicServiceFields
                    fields={selectedOption?.service?.enquiryFields}
                    values={customValues}
                    onChange={(fieldId, val) => setCustomValues(prev => ({ ...prev, [fieldId]: val }))}
                  />

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Project Details / Camera Count / Bandwidth
                    </label>
                    <textarea
                      rows={4}
                      value={formData.message}
                      onChange={e => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Specify number of cameras, premises square footage, or required internet bandwidth..."
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={isSubmitting}
                    className="w-full font-bold shadow-md"
                  >
                    {isSubmitting ? 'Submitting Proposal...' : 'Submit Technical Request'}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
      {/* Interactive Google Map Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-6 sm:p-8 bg-slate-900 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-widest">
                <MapPin className="w-4 h-4 text-sky-400" />
                <span>Regional Engineering &amp; Operations Center</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                Find Our Technical Center on Google Maps
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                Shop No.5, Sankalp Enclave Chowk, 100 Feet Rd, near Dhamani Road, Vishrambag, Sangli-Miraj-Kupwad, Maharashtra 416415
              </p>
            </div>
            <a
              href="https://maps.app.goo.gl/Tat1sb8HKBcjtEMC8?g_st=awb"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-lg shadow-blue-600/30 shrink-0 cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
            </a>
          </div>
          <div className="w-full h-80 sm:h-96 bg-slate-100 relative">
            <iframe
              title="Nexalus Innovations Technical Center Map"
              src="https://maps.google.com/maps?q=Shop+No.5,+NEXALUS+INNOVATIONS,+Sankalp+Enclave,+Chowk,+100+Feet+Rd,+near+Dhamani+Road,+opposite+of+Kokitkar+Garden,+Vishrambag,+Sangli+Miraj+Kupwad,+Maharashtra+416415&amp;t=&amp;z=16&amp;ie=UTF8&amp;iwloc=&amp;output=embed"
              className="w-full h-full border-0"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
