/**
 * Capitalizes the first letter of each word while preserving intentional uppercase acronyms (e.g. MIDC, LLP, 4K).
 */
export function toCamelTitleCase(value: string): string {
  if (!value) return value;
  return value.replace(/(^|\s+)([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
}

const SKIP_TITLE_CASE_TYPES = new Set([
  'email',
  'password',
  'number',
  'tel',
  'url',
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
  'file',
  'search',
  'color',
  'hidden',
  'checkbox',
  'radio',
  'range'
]);

const SKIP_TITLE_CASE_PATTERN =
  /\b(email|e-mail|password|pass|url|link|slug|gst|gstin|pan|ifsc|sku|model|pin|pincode|zip|phone|mobile|whatsapp|vehicle|search|query|path|image|img|icon|logo|code)\b/i;

export function shouldAutoTitleCase(meta: {
  type?: string;
  label?: string;
  placeholder?: string;
  name?: string;
  id?: string;
}): boolean {
  const type = (meta.type || 'text').toLowerCase();
  if (SKIP_TITLE_CASE_TYPES.has(type)) return false;

  const combined = [meta.label, meta.placeholder, meta.name, meta.id].filter(Boolean).join(' ');
  if (SKIP_TITLE_CASE_PATTERN.test(combined)) return false;

  return true;
}
