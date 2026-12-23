import React, { useEffect, useState } from 'react';
import { db } from '../../firebase/config';
import { doc, getDoc } from 'firebase/firestore';

export type CustomFormKey = 'service' | 'enquiry' | 'contact' | 'support';

export interface CustomFormField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'select';
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

export interface BuiltInFieldConfig {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  visible: boolean;
}

export interface FormConfig {
  formTitle?: string;
  formSubtitle?: string;
  submitButtonLabel?: string;
  builtInFields?: BuiltInFieldConfig[];
  fields: CustomFormField[];
}

export const DEFAULT_FORM_CONFIGS: Record<CustomFormKey, FormConfig> = {
  enquiry: {
    formTitle: '',
    formSubtitle: '',
    submitButtonLabel: 'Submit Enquiry',
    builtInFields: [
      { key: 'name', label: 'Full Name', placeholder: 'e.g. Anand Murthy', required: true, visible: true },
      { key: 'phone', label: 'Phone Number', placeholder: '10-digit mobile number', required: true, visible: true },
      { key: 'email', label: 'Email Address', placeholder: 'anand@company.com', required: true, visible: true },
      { key: 'location', label: 'Premises / City Location', placeholder: 'e.g. Chiplun, Ratnagiri', required: false, visible: true },
      { key: 'message', label: 'Specific Requirements / Order Volume / Delivery City', placeholder: '', required: false, visible: true }
    ],
    fields: []
  },
  service: {
    formTitle: 'Service Enquiry Form',
    formSubtitle: 'Customize default fields & custom inputs for service enquiries.',
    submitButtonLabel: 'Submit Service Enquiry',
    builtInFields: [
      { key: 'name', label: 'Full Name', placeholder: 'Your full name', required: true, visible: true },
      { key: 'phone', label: 'Mobile Number', placeholder: '10-digit mobile number', required: true, visible: true },
      { key: 'email', label: 'Email Address', placeholder: 'you@example.com', required: false, visible: true },
      { key: 'location', label: 'Location / City', placeholder: 'City or area', required: false, visible: true }
    ],
    fields: []
  },
  contact: {
    formTitle: 'Contact Us',
    formSubtitle: 'Send us a message and our team will respond shortly.',
    submitButtonLabel: 'Send Message',
    builtInFields: [
      { key: 'name', label: 'Full Name', placeholder: 'Your name', required: true, visible: true },
      { key: 'phone', label: 'Phone Number', placeholder: '10-digit mobile number', required: true, visible: true },
      { key: 'email', label: 'Email Address', placeholder: 'you@example.com', required: true, visible: true },
      { key: 'message', label: 'Message / Enquiry', placeholder: 'How can we help you?', required: true, visible: true }
    ],
    fields: []
  },
  support: {
    formTitle: 'Create Support Ticket',
    formSubtitle: '',
    submitButtonLabel: 'Submit Ticket',
    builtInFields: [
      { key: 'subject', label: 'Subject', placeholder: 'Describe your issue briefly...', required: true, visible: true },
      { key: 'category', label: 'Category', placeholder: '', required: true, visible: true },
      { key: 'priority', label: 'Priority', placeholder: '', required: true, visible: true },
      { key: 'description', label: 'Description', placeholder: 'Provide clear details, order/serial numbers, or steps to reproduce...', required: true, visible: true }
    ],
    fields: []
  }
};

export function resolveFormScope(explicitScope?: string): 'am-distributors' | 'nexalus-innovations' | 'nexalus-llp' {
  const raw = (explicitScope || '').toLowerCase();
  if (raw === 'am-distributors' || raw === 'am') return 'am-distributors';
  if (raw === 'nexalus-innovations') return 'nexalus-innovations';
  if (raw === 'nexalus-llp' || raw === 'corporate' || raw === 'master' || raw === 'nexalus') return 'nexalus-llp';
  if (typeof window !== 'undefined') {
    const p = window.location.pathname.toLowerCase();
    const s = window.location.search.toLowerCase();
    if (p.includes('am-distributors') || s.includes('am-distributors')) return 'am-distributors';
    if (p.includes('nexalus-innovations') || s.includes('nexalus-innovations')) return 'nexalus-innovations';
  }
  return 'nexalus-llp';
}

export function getScopedFormDocId(formKey: CustomFormKey, companyScope?: string): string {
  return `${resolveFormScope(companyScope)}__${formKey}`;
}

export function readCachedFormConfig(formKey: CustomFormKey, companyScope?: string): FormConfig {
  const def = DEFAULT_FORM_CONFIGS[formKey];
  const docId = getScopedFormDocId(formKey, companyScope);
  try {
    const raw = localStorage.getItem(`nexalus_custom_form_${docId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return { ...def, fields: parsed };
      }
      if (parsed && typeof parsed === 'object') {
        return {
          ...def,
          ...parsed,
          builtInFields:
            Array.isArray(parsed.builtInFields) && parsed.builtInFields.length > 0
              ? parsed.builtInFields
              : def.builtInFields,
          fields: Array.isArray(parsed.fields) ? parsed.fields : []
        };
      }
    }
  } catch {}
  return def;
}

export function useFormConfig(formKey: CustomFormKey, companyScope?: string): FormConfig {
  const docId = getScopedFormDocId(formKey, companyScope);
  const [config, setConfig] = useState<FormConfig>(() => readCachedFormConfig(formKey, companyScope));

  useEffect(() => {
    const load = () => {
      setConfig(readCachedFormConfig(formKey, companyScope));
      if (!db) return;
      getDoc(doc(db, 'custom_form_fields', docId))
        .then(snap => {
          if (snap.exists()) {
            const data = snap.data() as any;
            const def = DEFAULT_FORM_CONFIGS[formKey];
            const next: FormConfig = {
              formTitle: data.formTitle ?? def.formTitle,
              formSubtitle: data.formSubtitle ?? def.formSubtitle,
              submitButtonLabel: data.submitButtonLabel ?? def.submitButtonLabel,
              builtInFields:
                Array.isArray(data.builtInFields) && data.builtInFields.length > 0
                  ? data.builtInFields
                  : def.builtInFields,
              fields: Array.isArray(data.fields) ? data.fields : []
            };
            setConfig(next);
            try {
              localStorage.setItem(`nexalus_custom_form_${docId}`, JSON.stringify(next));
            } catch {}
          }
        })
        .catch(() => {});
    };

    load();
    const onSync = (e: any) => {
      if (e.detail?.key === `custom_form_${docId}`) load();
    };
    window.addEventListener('nexalus_data_update', onSync);
    return () => window.removeEventListener('nexalus_data_update', onSync);
  }, [formKey, companyScope, docId]);

  return config;
}

interface DynamicFormFieldsProps {
  formKey: CustomFormKey;
  companyScope?: string;
  values: Record<string, string>;
  onChange: (nextValues: Record<string, string>) => void;
}

export const DynamicFormFields: React.FC<DynamicFormFieldsProps> = ({
  formKey,
  companyScope,
  values,
  onChange
}) => {
  const config = useFormConfig(formKey, companyScope);
  const fields = config.fields || [];

  if (fields.length === 0) return null;

  const updateVal = (label: string, val: string) => {
    onChange({ ...values, [label]: val });
  };

  return (
    <div className="space-y-3 pt-2 border-t border-slate-100">
      {fields.map(field => (
        <div key={field.id}>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {field.label} {field.required && <span className="text-rose-500">*</span>}
          </label>
          {field.type === 'textarea' ? (
            <textarea
              rows={3}
              required={field.required}
              placeholder={field.placeholder || ''}
              value={values[field.label] || ''}
              onChange={e => updateVal(field.label, e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-slate-900"
            />
          ) : field.type === 'select' ? (
            <select
              required={field.required}
              value={values[field.label] || ''}
              onChange={e => updateVal(field.label, e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-slate-900"
            >
              <option value="">Select {field.label}</option>
              {(field.options || []).map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : (
            <input
              type={field.type === 'number' ? 'number' : 'text'}
              required={field.required}
              placeholder={field.placeholder || ''}
              value={values[field.label] || ''}
              onChange={e => updateVal(field.label, e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-slate-900"
            />
          )}
        </div>
      ))}
    </div>
  );
};
