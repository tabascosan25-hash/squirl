import type { ItemDetails } from '../../api';

export const CLOTHING = 'Clothing & Accessories';
export const GENDERS = ['Women', 'Men', 'Unisex'];
export const CLOTHING_TYPES = ['Shirt', 'Sweater', 'Jacket', 'Jeans', 'Pants', 'Shorts', 'Dress', 'Skirt', 'Shoes', 'Bag', 'Accessory', 'Other'];
export const STYLES = ['Casual', 'Vintage', 'Formal', 'Streetwear', 'Athletic', 'Cozy'];

/** Drops empty fields. Returns undefined when nothing is set. */
export function cleanDetails(d: ItemDetails): ItemDetails | undefined {
  const out: ItemDetails = {};
  const text = (k: 'width' | 'length' | 'gender' | 'brand' | 'size' | 'was_price' | 'color') => { const v = (d[k] ?? '').trim(); if (v) out[k] = v; };
  (['width', 'length', 'gender', 'brand', 'size', 'was_price', 'color'] as const).forEach(text);
  if (d.type?.length) out.type = d.type;
  if (d.style?.length) out.style = d.style;
  if (d.one_size) { out.one_size = true; delete out.size; }
  return Object.keys(out).length ? out : undefined;
}

/** Label and value pairs for display, skipping what is empty. */
export function detailRows(d?: ItemDetails | null): [string, string][] {
  if (!d) return [];
  const rows: [string, string | undefined][] = [
    ['For', d.gender],
    ['Type', d.type?.join(', ')],
    ['Width', d.width ? d.width + ' in' : undefined],
    ['Length', d.length ? d.length + ' in' : undefined],
    ['Style', d.style?.join(', ')],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]);
}

export const sizeLabel = (d?: ItemDetails | null) => (d?.one_size ? 'One size' : d?.size) || '';
