import React, { useEffect, useState } from 'react';
import { db } from '../../firebase/config';
import { doc, getDoc } from 'firebase/firestore';

export type CustomFormKey = 'service' | 'enquiry' | 'contact';

export interface CustomFormField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'select';
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

interface DynamicFormFieldsProps {
  formKey: CustomFormKey;
  values: Record<string, string>;
  onChange: (nextValues: Record<string, string>) => void;
}

export const DynamicFormFields: React.FC<DynamicFormFieldsProps> = ({
  formKey,
  values,
  onChange
}) => {
  const [fields, setFields] = useState<CustomFormField[]>([]);

  useEffect(() => {
    if (!db) return;
    getDoc(doc(db, 'custom_form_fields', formKey))
      .then(snap => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data?.fields)) {
            setFields(data.fields);
          }
        }
      })
      .catch(() => {});
  }, [formKey]);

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
