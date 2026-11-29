import type { Listing } from '@/types';

// Everything the customer can sort by. "nearest" and "time" depend on the customer's location:
// the database already returns "near me" results in that order, so they need no extra sorting here.
export type SortKey = 'nearest' | 'time' | 'price_asc' | 'price_desc' | 'newest';

export const SORT_OPTIONS: { key: SortKey; label: string; needsLocation: boolean }[] = [
  { key: 'nearest', label: 'Nearest first', needsLocation: true },
  { key: 'price_asc', label: 'Price: Low to High', needsLocation: false },
  { key: 'price_desc', label: 'Price: High to Low', needsLocation: false },
  { key: 'newest', label: 'Recently added', needsLocation: false },
  { key: 'time', label: 'Collection ending soonest', needsLocation: true },
];

export function sortLabel(key: SortKey): string {
  return SORT_OPTIONS.find((o) => o.key === key)?.label ?? 'Nearest first';
}

export interface ListingFilters {
  search: string;
  category: string; // 'all' or one of MEAL_CATEGORIES
  vegOnly: boolean;
  minPrice: string; // raw text from the input; empty = no minimum
  maxPrice: string; // raw text from the input; empty = no maximum
}

// A price typed by the customer. Empty or invalid (not a number, negative) means "not set".
export function parsePriceInput(value: string): number | null {
  const text = value.trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

// The price the customer actually pays. Null when it is missing or not a valid number.
export function sellingPrice(listing: Listing): number | null {
  const raw: unknown = listing.discounted_price;
  // Number(null) and Number('') are 0, which would wrongly look like a free item
  if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === '')) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function createdAtMs(listing: Listing): number | null {
  if (!listing.created_at) return null;
  const t = Date.parse(listing.created_at);
  return Number.isNaN(t) ? null : t;
}

// The one place where search, category, vegetarian and price filters are applied.
export function filterListings(listings: Listing[], f: ListingFilters): Listing[] {
  const q = f.search.trim().toLowerCase();
  const min = parsePriceInput(f.minPrice);
  const max = parsePriceInput(f.maxPrice);

  return listings.filter((l) => {
    if (f.category !== 'all' && l.category !== f.category) return false;
    // Only items the business has explicitly marked vegetarian. Unknown (null) is never included.
    if (f.vegOnly && l.food_type !== 'veg') return false;
    if (min !== null || max !== null) {
      const price = sellingPrice(l);
      if (price === null) return false; // cannot confirm it is inside the range
      if (min !== null && price < min) return false;
      if (max !== null && price > max) return false;
    }
    if (q) {
      return (
        (l.meal_name ?? '').toLowerCase().includes(q) ||
        (l.description ?? '').toLowerCase().includes(q) ||
        (l.business?.name?.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  });
}

// Orders an already-filtered list. For "nearest" and "time" the incoming order is kept, because the
// "near me" query already sorted it. Ties keep the incoming order, and items with a missing or invalid
// value always go last.
export function sortListings(listings: Listing[], sort: SortKey): Listing[] {
  if (sort !== 'price_asc' && sort !== 'price_desc' && sort !== 'newest') return listings;

  const value = (l: Listing) => (sort === 'newest' ? createdAtMs(l) : sellingPrice(l));
  const indexed = listings.map((l, i) => ({ l, i, v: value(l) }));
  indexed.sort((a, b) => {
    if (a.v === null && b.v === null) return a.i - b.i;
    if (a.v === null) return 1;
    if (b.v === null) return -1;
    if (a.v !== b.v) {
      // price_asc: smallest first. price_desc and newest: largest first.
      return sort === 'price_asc' ? a.v - b.v : b.v - a.v;
    }
    return a.i - b.i;
  });
  return indexed.map((x) => x.l);
}
