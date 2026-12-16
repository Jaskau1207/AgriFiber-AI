// Image lookup for dataset materials. Files live in public/images/materials.
const AVAILABLE = new Set([
  'wheat-straw', 'barley-straw', 'rice-straw', 'soybean-straw',
  'maize-stover', 'maize-stalk', 'maize-cob', 'maize-husk', 'maize-leaf',
  'rice-husk', 'soybean-husk',
]);

export function partKey(part = '') {
  const text = String(part).trim().toLowerCase();
  const table = [['straw', ['straw']], ['stover', ['stover', 'sover']], ['stalk', ['stalk']], ['cob', ['cob']], ['husk', ['husk', 'hull']], ['leaf', ['leaf', 'leaves']]];
  for (const [key, terms] of table) if (terms.some(t => text.includes(t))) return key;
  return text;
}

export function materialImage(crop = '', part = '') {
  const name = `${String(crop).trim().toLowerCase()}-${partKey(part)}`;
  return AVAILABLE.has(name) ? `/images/materials/${name}.svg` : '/images/materials/default.svg';
}

export const DEFAULT_MATERIAL_IMAGE = '/images/materials/default.svg';
