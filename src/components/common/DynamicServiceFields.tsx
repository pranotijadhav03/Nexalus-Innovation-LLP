import React, { useEffect, useState } from 'react';
import {
  getCachedServices,
  getCachedSolutionRequirements,
  getServices,
  getSolutionRequirements
} from '../../firebase/services';
import type { Service, ServiceEnquiryField, SolutionRequirement } from '../../types';

export interface DynamicOption {
  value: string;
  label: string;
  service?: Service;
}

export function useDynamicFormOptions(
  companyScope: 'general' | 'nexalus-innovations' | 'am-distributors',
  fallbackOptions: DynamicOption[]
) {
  const [options, setOptions] = useState<DynamicOption[]>(fallbackOptions);
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    const serviceScope = companyScope === 'general' ? 'nexalus' : companyScope;

    const buildOptions = (reqs: SolutionRequirement[], srvs: Service[]) => {
      const activeReqs = reqs.filter(r => r.published !== false);
      const activeSrvs = srvs.filter(s => s.published !== false);
      setServices(activeSrvs);

      const merged: DynamicOption[] = [];
      const seen = new Set<string>();

      activeReqs.forEach(r => {
        if (!seen.has(r.value)) {
          seen.add(r.value);
          const matchedSrv = activeSrvs.find(
            s => s.slug === r.value || s.title.toLowerCase() === r.label.toLowerCase()
          );
          merged.push({ value: r.value, label: r.label, service: matchedSrv });
        }
      });

      activeSrvs.forEach(s => {
        if (!seen.has(s.slug) && !seen.has(s.id)) {
          seen.add(s.slug || s.id);
          merged.push({ value: s.slug || s.id, label: s.title, service: s });
        }
      });

      if (merged.length > 0) {
        setOptions(merged);
      } else {
        setOptions(fallbackOptions);
      }
    };

    buildOptions(
      getCachedSolutionRequirements(companyScope),
      getCachedServices(serviceScope)
    );

    const load = async () => {
      try {
        const [reqs, srvs] = await Promise.all([
          getSolutionRequirements(companyScope, true),
          getServices(serviceScope, true)
        ]);
        buildOptions(reqs, srvs);
      } catch {}
    };
    load();

    const onUpdate = () => {
      buildOptions(
        getCachedSolutionRequirements(companyScope),
        getCachedServices(serviceScope)
      );
      load();
    };

    window.addEventListener('nexalus_data_update', onUpdate);
    return () => window.removeEventListener('nexalus_data_update', onUpdate);
  }, [companyScope]);

  return { options, services };
}

interface DynamicServiceFieldsProps {
  fields?: ServiceEnquiryField[];
  values: Record<string, string>;
  onChange: (fieldId: string, value: string) => void;
}

export const DynamicServiceFields: React.FC<DynamicServiceFieldsProps> = ({
  fields,
  values,
  onChange
}) => {
  if (!fields || fields.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map(field => {
        const val = values[field.id] || '';
        if (field.type === 'textarea') {
          return (
            <div key={field.id} className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {field.label} {field.required && <span className="text-rose-500">*</span>}
              </label>
              <textarea
                rows={2}
                required={field.required}
                value={val}
                onChange={e => onChange(field.id, e.target.value)}
                placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
          );
        }

        if (field.type === 'select') {
          return (
            <div key={field.id}>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {field.label} {field.required && <span className="text-rose-500">*</span>}
              </label>
              <select
                required={field.required}
                value={val}
                onChange={e => onChange(field.id, e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600 bg-white"
              >
                <option value="">{field.placeholder || `Select ${field.label}`}</option>
                {(field.options || []).map(opt => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        return (
          <div key={field.id}>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              {field.label} {field.required && <span className="text-rose-500">*</span>}
            </label>
            <input
              type={field.type === 'number' ? 'number' : field.type === 'tel' ? 'tel' : 'text'}
              required={field.required}
              value={val}
              onChange={e => onChange(field.id, e.target.value)}
              placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
        );
      })}
    </div>
  );
};
