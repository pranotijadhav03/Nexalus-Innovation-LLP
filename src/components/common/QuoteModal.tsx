import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { DynamicFormFields, useFormConfig } from './DynamicFormFields';
import { Input, TextArea } from './Input';
import { Button } from './Button';
import { submitEnquiry } from '../../firebase/services';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Send, CheckCircle2 } from 'lucide-react';
import { BrandId, ServiceEnquiryField } from '../../types';

interface QuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandId?: BrandId | 'general' | 'nexalus';
  websiteId?: 'corporate' | 'nexalus-innovations' | 'am-distributors' | string;
  websiteName?: string;
  sourcePage?: string;
  itemName?: string;
  itemType?: 'product' | 'service' | 'plan' | 'quote' | 'general';
  customTitle?: string;
  customSubtitle?: string;
  customPlaceholder?: string;
  customFields?: ServiceEnquiryField[];
}

export const QuoteModal: React.FC<QuoteModalProps> = ({
  isOpen,
  onClose,
  brandId = 'general',
  websiteId,
  websiteName,
  sourcePage,
  itemName,
  itemType = 'quote',
  customTitle,
  customSubtitle,
  customPlaceholder,
  customFields
}) => {
  const { currentUser } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [adminDynamicValues, setAdminDynamicValues] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { success, error } = useToast();
  const scopedCompany = websiteId || brandId;
  const formConfig = useFormConfig('enquiry', scopedCompany);
  const getBF = (key: string) => formConfig.builtInFields?.find(f => f.key === key);
  const fName = getBF('name');
  const fPhone = getBF('phone');
  const fEmail = getBF('email');
  const fLocation = getBF('location');
  const fMessage = getBF('message');

  // Auto-fill user details when logged in
  useEffect(() => {
    if (currentUser && isOpen) {
      const userFullName = currentUser.displayName || [currentUser.firstName, currentUser.lastName].filter(Boolean).join(' ');
      if (userFullName && !name) {
        setName(userFullName);
      }
      if (currentUser.email && !email) {
        setEmail(currentUser.email);
      }
      if (currentUser.phone && !phone) {
        setPhone(currentUser.phone);
      }
      if (currentUser.deliveryAddress?.city && !location) {
        const addressText = [currentUser.deliveryAddress.city, currentUser.deliveryAddress.state].filter(Boolean).join(', ');
        setLocation(addressText);
      }
    }
  }, [currentUser, isOpen, name, email, phone, location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !email.trim()) {
      error('Incomplete Form', 'Please provide name, phone and email address.');
      return;
    }

    if (customFields && customFields.length > 0) {
      for (const field of customFields) {
        if (field.required && !String(customValues[field.id] || '').trim()) {
          error('Incomplete Form', `Please fill in "${field.label}".`);
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      const effectiveBrandId = brandId && brandId !== 'general' ? brandId : 'general';

      // Determine website info
      const effectiveWebsiteId = websiteId || (
        effectiveBrandId === 'am-distributors'
          ? 'am-distributors'
          : (effectiveBrandId === 'nexalus-innovations' || effectiveBrandId === 'cp-plus' || effectiveBrandId === 'one-broadband' || effectiveBrandId === 'itti-networking')
          ? 'nexalus-innovations'
          : 'corporate'
      );

      const effectiveWebsiteName = websiteName || (
        effectiveWebsiteId === 'am-distributors'
          ? 'A.M. Distributors Chiplun'
          : effectiveWebsiteId === 'nexalus-innovations'
          ? 'Nexalus Innovations'
          : 'Nexalus Innovations LLP'
      );

      const effectiveSource = sourcePage || (itemName ? `Quote Modal (${itemName})` : 'Quick Quote Modal');

      const customSummary = (customFields || [])
        .map(f => {
          const val = String(customValues[f.id] || '').trim();
          return val ? `${f.label}: ${val}` : '';
        })
        .filter(Boolean)
        .join(' | ');

      const adminDynamicSummary = Object.entries(adminDynamicValues)
        .filter(([, v]) => String(v).trim())
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ');

      const combinedMessage = [
        customSummary,
        adminDynamicSummary,
        message ? message : (itemName ? `Requesting official pricing and quotation for ${itemName}.` : 'Requesting official pricing and proposal.')
      ]
        .filter(Boolean)
        .join('\n');

      await submitEnquiry({
        customerName: name,
        phone,
        email,
        brandId: effectiveBrandId as any,
        websiteId: effectiveWebsiteId,
        websiteName: effectiveWebsiteName,
        sourcePage: effectiveSource,
        enquiryType: itemType,
        productOrServiceName: itemName || 'General Solution Quotation',
        location: location || 'Not specified',
        message: combinedMessage
      });
      setCustomValues({});

      setIsSuccess(true);
      success('Enquiry Submitted Successfully', 'Your enquiry has been received. Our team will contact you shortly.');
      setTimeout(() => {
        setIsSuccess(false);
        if (!currentUser) {
          setName('');
          setPhone('');
          setEmail('');
          setLocation('');
        }
        setMessage('');
        onClose();
      }, 2500);
    } catch (err: any) {
      error('Failed to submit', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={customTitle || formConfig.formTitle || (itemName ? `Get a Quote — ${itemName}` : window.location.pathname.includes('am-distributors') ? 'Request Wholesale Quote' : 'Request a Corporate Quotation')}
      subtitle={customSubtitle || formConfig.formSubtitle || (window.location.pathname.includes('am-distributors') ? 'A.M. Distributors Chiplun supplies cold-chain ice creams, dairy, and packaged mineral water.' : 'Nexalus Innovations LLP delivers custom enterprise solutions, commercial deployments, and residential packages.')}
      maxWidth="lg"
    >
      {isSuccess ? (
        <div className="py-8 text-center space-y-3">
          <div className="inline-flex p-3 rounded-full bg-emerald-100 text-emerald-600 mb-2">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h4 className="text-xl font-bold text-slate-900">Enquiry Submitted Successfully!</h4>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Your enquiry has been registered in our CRM. You can also track its live status in your Customer Account Orders section.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {itemName && (
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg text-xs text-blue-900 font-medium">
              Inquiring for: <span className="font-bold">{itemName}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fName?.visible !== false && (
              <Input
                label={fName?.label || 'Full Name'}
                placeholder={fName?.placeholder || 'e.g. Anand Murthy'}
                value={name}
                onChange={e => setName(e.target.value)}
                required={fName?.required ?? true}
              />
            )}
            {fPhone?.visible !== false && (
              <Input
                label={fPhone?.label || 'Phone Number'}
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder={fPhone?.placeholder || '10-digit mobile number'}
                value={phone}
                onChange={e => {
                  let digits = e.target.value.replace(/\D/g, '');
                  if (digits.length === 12 && digits.startsWith('91')) {
                    digits = digits.slice(2);
                  } else if (digits.length === 11 && digits.startsWith('0')) {
                    digits = digits.slice(1);
                  }
                  setPhone(digits.slice(0, 10));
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
                required={fPhone?.required ?? true}
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fEmail?.visible !== false && (
              <Input
                label={fEmail?.label || 'Email Address'}
                type="email"
                placeholder={fEmail?.placeholder || 'anand@company.com'}
                value={email}
                onChange={e => setEmail(e.target.value)}
                required={fEmail?.required ?? true}
              />
            )}
            {fLocation?.visible !== false && (
              <Input
                label={fLocation?.label || 'Premises / City Location'}
                placeholder={fLocation?.placeholder || 'e.g. Chiplun, Ratnagiri'}
                value={location}
                onChange={e => setLocation(e.target.value)}
                required={fLocation?.required ?? false}
              />
            )}
          </div>

          <DynamicFormFields
            formKey="enquiry"
            companyScope={scopedCompany}
            values={adminDynamicValues}
            onChange={setAdminDynamicValues}
          />

          {customFields && customFields.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {customFields.map(field => {
                const val = customValues[field.id] || '';
                if (field.type === 'textarea') {
                  return (
                    <div key={field.id} className="sm:col-span-2">
                      <TextArea
                        label={field.label}
                        placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                        rows={2}
                        value={val}
                        required={field.required}
                        onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                      />
                    </div>
                  );
                }
                if (field.type === 'select') {
                  return (
                    <div key={field.id}>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                        {field.label} {field.required && <span className="text-rose-500">*</span>}
                      </label>
                      <select
                        value={val}
                        required={field.required}
                        onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                      >
                        <option value="">{field.placeholder || `Select ${field.label}`}</option>
                        {(field.options || []).map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>
                  );
                }
                return (
                  <Input
                    key={field.id}
                    label={field.label}
                    type={field.type === 'number' ? 'number' : field.type === 'tel' ? 'tel' : 'text'}
                    placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                    value={val}
                    required={field.required}
                    onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                  />
                );
              })}
            </div>
          )}

          {fMessage?.visible !== false && (
            <TextArea
              label={fMessage?.label || (window.location.pathname.includes('am-distributors') ? 'Specific Requirements / Order Volume / Delivery City' : 'Specific Requirements / Camera Counts / Speeds')}
              placeholder={customPlaceholder || fMessage?.placeholder || (window.location.pathname.includes('am-distributors') ? 'Tell us your shop/outlet name, monthly volume, or ice cream/dairy items required...' : 'Tell us about the scope of your property, number of cameras or internet speed required...')}
              rows={3}
              value={message}
              onChange={e => setMessage(e.target.value)}
              required={fMessage?.required ?? false}
            />
          )}

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
              icon={<Send className="w-4 h-4" />}
            >
              {formConfig.submitButtonLabel || 'Submit Enquiry'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
