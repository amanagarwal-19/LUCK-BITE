import { useState, useEffect, useRef } from 'react';
import { Pencil, Trash2, Eye, EyeOff, Package, Clock, AlertTriangle, ImagePlus, X, Archive, ArchiveRestore, RefreshCw, Search, CheckCircle2, Circle, ChevronDown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { MEAL_CATEGORIES } from '@/types';
import type { Listing, FoodType } from '@/types';
import { FoodTypeMark } from '@/components/FoodTypeBadge';
import { Badge } from '@/components/Badge';
import FoodImage from '@/components/FoodImage';
import FoodTypeBadge from '@/components/FoodTypeBadge';
import Modal from '@/components/Modal';
import { availabilityText, isListingAvailable } from '@/lib/utils';
import { friendlyListingError } from '@/lib/errors';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
const MAX_PHOTO_MB = 5;

export function ListingFormModal({
  open,
  onClose,
  businessId,
  editing,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  businessId: string;
  editing: Listing | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    meal_name: '',
    description: '',
    category: 'Meals',
    quantity_available: '1',
    original_price: '',
    discounted_price: '',
        available_hour: '',
    available_minute: '',
    allergen_info: '',
    food_type: '' as FoodType | '',
  });
    const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (editing) {
      setForm({
        meal_name: editing.meal_name,
        description: editing.description,
        category: editing.category,
        quantity_available: String(editing.quantity_available),
        original_price: String(editing.original_price),
        discounted_price: String(editing.discounted_price),
               available_hour: editing.available_until ? editing.available_until.split(':')[0] : '',
        available_minute: editing.available_until ? editing.available_until.split(':')[1] : '',
        allergen_info: editing.allergen_info,
        // Older listings may have no food type yet
        food_type: (editing.food_type ?? '') as FoodType | '',
      });
            setExistingPhotoUrl(editing.photo_url);
    } else {
      setForm({
        meal_name: '',
        description: '',
        category: 'Meals',
        quantity_available: '1',
        original_price: '',
        discounted_price: '',
               available_hour: '',
        available_minute: '',
        allergen_info: '',
        food_type: '',
      });
            setExistingPhotoUrl(null);
    }
        setPhotoFile(null);
    setPhotoPreview(null);
    setError(null);
  }, [editing, open]);

  const update = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setError(`Photo is too large. Please choose an image under ${MAX_PHOTO_MB} MB.`);
      return;
    }
    setError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setExistingPhotoUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async () => {
    if (!form.meal_name.trim() || !form.description.trim()) {
      setError('Please fill in meal name and description.');
      return;
    }
    // New listings must say whether the food is vegetarian. Older unclassified listings can still be edited.
    if (!editing && !form.food_type) {
      setError('Please choose whether this item is vegetarian or non-vegetarian.');
      return;
    }
    if (!form.available_hour || !form.available_minute) {
      setError('Please choose the "Available till" time.');
      return;
    }
    const orig = parseFloat(form.original_price);
    const disc = parseFloat(form.discounted_price);
    const qty = parseInt(form.quantity_available);

    if (isNaN(orig) || isNaN(disc) || orig < 0 || disc < 0) {
      setError('Please enter valid prices.');
      return;
    }
    if (disc > orig) {
      setError('Discounted price should be lower than the original price.');
      return;
    }
    if (isNaN(qty) || qty < 0) {
      setError('Please enter a valid quantity.');
      return;
    }

    setSaving(true);
    setError(null);
    
    let photoUrl: string | null = existingPhotoUrl;
    if (photoFile) {
      const ext = photoFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      const path = `${businessId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('meal-photos')
        .upload(path, photoFile, { contentType: photoFile.type });
      if (uploadError) {
        // Full details only in the browser console while developing
        if (import.meta.env.DEV) console.error('[Luck Bite] Photo upload failed:', uploadError);
        setError(
          import.meta.env.DEV
            ? `Could not upload the photo. (${uploadError.message})`
            : 'Could not upload the photo. Please try again, or save without a photo.'
        );
        setSaving(false);
        return;
      }
      photoUrl = supabase.storage.from('meal-photos').getPublicUrl(path).data.publicUrl;
    }

    const payload = {
      business_id: businessId,
      meal_name: form.meal_name.trim(),
      description: form.description.trim(),
      category: form.category,
      quantity_available: qty,
      original_price: orig,
      discounted_price: disc,
            available_until: `${form.available_hour}:${form.available_minute}`,
      photo_url: photoUrl,
      allergen_info: form.allergen_info.trim(),
      // Left as null only when editing an older listing that was never classified
      food_type: form.food_type || null,
    };

    let result;
    if (editing) {
      result = await supabase.from('listings').update(payload).eq('id', editing.id).select().single();
    } else {
      result = await supabase.from('listings').insert({ ...payload, is_active: true }).select().single();
    }

    if (result.error) {
      const { code, message, details, hint } = result.error;
      // While developing: print the real database error and show it on screen.
      // In production people only see a short, safe message.
      if (import.meta.env.DEV) {
        console.error('[Luck Bite] Could not save the listing:', {
          operation: editing ? 'update' : 'insert',
          code,
          message,
          details,
          hint,
        });
        setError(`Could not save the listing. [${code || 'error'}] ${message}`);
      } else {
        setError(friendlyListingError(result.error));
      }
      setSaving(false);
      return;
    }

    setSaving(false);
    onSaved();
    onClose();
  };

  // Live discount preview, worked out from the two prices typed in
  const origNum = parseFloat(form.original_price);
  const discNum = parseFloat(form.discounted_price);
  const qtyNum = parseInt(form.quantity_available);
  const discountPreview =
    origNum > 0 && discNum >= 0 && discNum <= origNum ? Math.round((1 - discNum / origNum) * 100) : null;
  const pricesOk = !isNaN(origNum) && !isNaN(discNum) && origNum >= 0 && discNum >= 0 && discNum <= origNum;

  // Small guide for businesses. Required items follow the existing validation; the rest are only suggestions.
  const foodTypeRequired = !editing;
  const checklist: { label: string; done: boolean; note?: string }[] = [
    { label: 'Name and description', done: !!form.meal_name.trim() && !!form.description.trim() },
    { label: 'Food type', done: !!form.food_type, note: foodTypeRequired ? undefined : 'recommended' },
    { label: 'Prices and quantity', done: pricesOk && !isNaN(qtyNum) && qtyNum >= 0 },
    { label: 'Collection deadline', done: !!form.available_hour && !!form.available_minute },
    { label: 'Photo of the actual food', done: !!(photoPreview || existingPhotoUrl), note: 'recommended' },
    { label: 'Allergen & storage info', done: !!form.allergen_info.trim(), note: 'recommended' },
  ];
  const doneCount = checklist.filter((c) => c.done).length;
  const previewPhoto = photoPreview ?? existingPhotoUrl;
  const previewUntil = form.available_hour && form.available_minute ? `${form.available_hour}:${form.available_minute}` : null;

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit Listing' : 'Add New Listing'} size="lg">
      <div className="space-y-6">
        {/* Completeness guide + optional preview */}
        <div className="rounded-2xl border border-line bg-subtle/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-forest-900">
                {doneCount} of {checklist.length} complete
              </p>
              <div className="mt-1.5 h-1.5 w-40 max-w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-500"
                  style={{ width: `${(doneCount / checklist.length) * 100}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              aria-expanded={showPreview}
              aria-controls="listing-preview"
              className="btn-secondary bz-press !px-3 !py-2 text-sm"
            >
              <Eye size={15} /> {showPreview ? 'Hide preview' : 'Preview'}
              <ChevronDown size={14} className={`transition-transform ${showPreview ? 'rotate-180' : ''}`} />
            </button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {checklist.map((c) => (
              <li key={c.label} className={`flex items-center gap-1.5 text-xs ${c.done ? 'font-semibold text-green-600' : 'text-moss'}`}>
                {c.done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                {c.label}
                {!c.done && c.note && <span className="text-moss/70">({c.note})</span>}
              </li>
            ))}
          </ul>

          <div id="listing-preview" className="bz-expand" data-open={showPreview}>
            <div className="bz-expand-inner">
              <div className="mx-auto mt-4 max-w-xs overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                <div className="relative aspect-video w-full overflow-hidden bg-subtle">
                  <FoodImage src={previewPhoto} alt={form.meal_name || 'Item preview'} category={form.category} />
                  {discountPreview !== null && discountPreview > 0 && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                      {discountPreview}% off
                    </span>
                  )}
                  <FoodTypeBadge type={form.food_type || null} className="absolute bottom-2.5 left-2.5" />
                </div>
                <div className="p-3.5">
                  <p className="line-clamp-1 font-bold text-forest-900">{form.meal_name.trim() || 'Item name'}</p>
                  <p className="mt-0.5 line-clamp-2 min-h-[2.25rem] text-xs text-moss">
                    {form.description.trim() || 'Your description appears here.'}
                  </p>
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-xl font-bold text-forest-900">
                        {pricesOk ? `₹${discNum.toFixed(2)}` : '₹—'}
                      </span>
                      {pricesOk && origNum > discNum && (
                        <span className="text-xs text-moss line-through">₹{origNum.toFixed(2)}</span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-forest">
                      {!isNaN(qtyNum) && qtyNum >= 0 ? `${qtyNum} left` : ''}
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-moss">
                    <Clock size={12} /> {previewUntil ? `Available till ${previewUntil}` : 'Collection time not set'}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-center text-[11px] text-moss">A simple preview of the details customers will see.</p>
            </div>
          </div>
        </div>

        {/* 1. Food details */}
        <FormSection step={1} title="Food details">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lf-name" className="label-field">Item / Meal Name *</label>
              <input
                id="lf-name"
                type="text"
                value={form.meal_name}
                onChange={(e) => update('meal_name', e.target.value)}
                placeholder="Paneer Butter Masala"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="lf-category" className="label-field">Category</label>
              <select
                id="lf-category"
                value={form.category}
                onChange={(e) => update('category', e.target.value)}
                className="input-field"
              >
                {MEAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="lf-desc" className="label-field">Description *</label>
            <textarea
              id="lf-desc"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Describe your food: what it is, how it tastes, serving size…"
              rows={3}
              className="input-field resize-none"
            />
          </div>
        </FormSection>

        {/* 2. Food classification */}
        <FormSection step={2} title="Food classification">
          <div role="radiogroup" aria-labelledby="food-type-label">
            <label id="food-type-label" className="label-field">
              Food type {editing && !editing.food_type ? <span className="font-normal text-moss">(not set yet)</span> : '*'}
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md">
              {([
                { value: 'veg', label: 'Vegetarian' },
                { value: 'non_veg', label: 'Non-vegetarian' },
              ] as { value: FoodType; label: string }[]).map((o) => {
                const selected = form.food_type === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setForm((f) => ({ ...f, food_type: o.value }))}
                    className={`bz-press flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left text-sm font-semibold ${
                      selected
                        ? 'border-orange-500 bg-orange-50 text-forest-900'
                        : 'border-line bg-white text-forest/85 hover:border-orange-300'
                    }`}
                  >
                    <FoodTypeMark type={o.value} size={18} />
                    {o.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-moss">
              Customers can filter by this, so please choose carefully.
            </p>
          </div>
        </FormSection>

        {/* 3. Photograph */}
        <FormSection step={3} title="Photograph">
          <div>
            <label className="label-field">
              Item Photo <span className="font-normal text-moss">(optional, but strongly recommended)</span>
            </label>
            {photoPreview || existingPhotoUrl ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-line sm:w-80">
                <img
                  src={photoPreview ?? existingPhotoUrl ?? ''}
                  alt="Item preview"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={removePhoto}
                  className="absolute right-2 top-2 rounded-full bg-white/95 p-2 shadow-sm hover:bg-white"
                  aria-label="Remove photo"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bz-press flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-[#D6D4CB] bg-white py-7 text-moss transition-colors hover:border-orange-300 hover:text-orange-600 sm:w-80"
              >
                <ImagePlus size={26} />
                <span className="text-sm font-semibold">Click to add a photo</span>
                <span className="text-xs text-moss/80">JPG, PNG or WebP, up to 5 MB</span>
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              className="hidden"
            />
            <p className="mt-1.5 text-xs text-moss">Please use a real photo of the food you are offering.</p>
          </div>
        </FormSection>

        {/* 4. Price and quantity */}
        <FormSection step={4} title="Price & quantity">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="lf-qty" className="label-field">Quantity Available *</label>
              <input
                id="lf-qty"
                type="number"
                min="0"
                value={form.quantity_available}
                onChange={(e) => update('quantity_available', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="lf-orig" className="label-field">Original Price *</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-medium text-moss">₹</span>
                <input
                  id="lf-orig"
                  type="number"
                  min="0"
                  step="0.50"
                  value={form.original_price}
                  onChange={(e) => update('original_price', e.target.value)}
                  placeholder="300"
                  className="input-field pl-8"
                />
              </div>
            </div>
            <div>
              <label htmlFor="lf-disc" className="label-field">Discounted Price *</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-medium text-moss">₹</span>
                <input
                  id="lf-disc"
                  type="number"
                  min="0"
                  step="0.50"
                  value={form.discounted_price}
                  onChange={(e) => update('discounted_price', e.target.value)}
                  placeholder="150"
                  className="input-field pl-8"
                />
              </div>
            </div>
          </div>
          {discountPreview !== null && discountPreview > 0 && (
            <p className="text-sm font-medium text-green-600">Customers will see {discountPreview}% off.</p>
          )}
        </FormSection>

        {/* 5. Collection deadline */}
        <FormSection step={5} title="Collection deadline">
          <label className="label-field">Available till (24-hour time) *</label>
          <div className="flex items-center gap-2 max-w-sm">
            <select
              value={form.available_hour}
              onChange={(e) => update('available_hour', e.target.value)}
              className="input-field"
              aria-label="Hour"
            >
              <option value="">Hour</option>
              {HOURS.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
            <span className="font-bold text-moss">:</span>
            <select
              value={form.available_minute}
              onChange={(e) => update('available_minute', e.target.value)}
              className="input-field"
              aria-label="Minute"
            >
              <option value="">Min</option>
              {MINUTES.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <p className="text-xs text-moss">Customers can collect until this time. Example: 18:30</p>
        </FormSection>

        {/* 6. Allergen and storage information */}
        <FormSection step={6} title="Allergen & storage information">
          <div>
            <label htmlFor="lf-allergen" className="label-field">
              Allergen &amp; Storage Info <span className="font-normal text-moss">(recommended)</span>
            </label>
            <textarea
              id="lf-allergen"
              value={form.allergen_info}
              onChange={(e) => update('allergen_info', e.target.value)}
              placeholder="Contains wheat, dairy. Keep refrigerated."
              rows={2}
              className="input-field resize-none"
            />
          </div>
        </FormSection>

        {/* Actions stay in reach on small screens */}
        <div className="sticky bottom-0 -mx-6 -mb-5 border-t border-line bg-white/95 px-6 pb-4 pt-4 backdrop-blur">
          {error && (
            <div role="alert" className="mb-3 rounded-xl border border-error-500/20 bg-error-100 p-3">
              <p className="text-sm text-error-700">{error}</p>
            </div>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button onClick={onClose} className="btn-secondary bz-press sm:flex-1">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary bz-press sm:flex-1">
              {saving ? 'Saving…' : editing ? 'Update Listing' : 'Publish Listing'}
            </button>
          </div>
          <p className="mt-2.5 text-center text-xs text-moss">
            Published listings appear in Discover Food for customers automatically.
          </p>
        </div>
      </div>
    </Modal>
  );
}

// A numbered block of the listing form
function FormSection({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-line pt-6 first-of-type:border-0 first-of-type:pt-0">
      <h3 className="flex items-center gap-2.5 font-sans text-sm font-bold text-forest-900">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">{step}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Listing status and the search / filter toolbar
// ---------------------------------------------------------------------------

export type ListingStatus = 'live' | 'soldout' | 'expired' | 'hidden';
export type ListingStatusFilter = 'all' | ListingStatus;

// Worked out from the listing's own data (nothing is stored or changed by this)
export function getListingStatus(l: Listing, nowMs: number = Date.now()): ListingStatus {
  if (!l.is_active) return 'hidden';
  if (l.quantity_available <= 0) return 'soldout';
  if (l.expires_at && new Date(l.expires_at).getTime() <= nowMs) return 'expired';
  return isListingAvailable(l, nowMs) ? 'live' : 'hidden';
}

export const LISTING_FILTERS: { key: ListingStatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'soldout', label: 'Sold out' },
  { key: 'expired', label: 'Expired' },
  { key: 'hidden', label: 'Hidden' },
];

export function ListingsToolbar({
  search,
  onSearch,
  filter,
  onFilter,
  counts,
}: {
  search: string;
  onSearch: (v: string) => void;
  filter: ListingStatusFilter;
  onFilter: (f: ListingStatusFilter) => void;
  counts: Record<ListingStatusFilter, number>;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
      <div className="relative lg:w-80">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-moss" />
        <input
          type="search"
          aria-label="Search your listings by food name"
          placeholder="Search by food name…"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="input-field !py-2.5 pl-10"
        />
      </div>
      <div role="group" aria-label="Filter by status" className="bz-scroll-x -mx-5 flex gap-2 px-5 pb-0.5 sm:mx-0 sm:px-0">
        {LISTING_FILTERS.map((f) => {
          const selected = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => onFilter(f.key)}
              aria-pressed={selected}
              className={`bz-press flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                selected
                  ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                  : 'border-line bg-white text-forest/80 hover:border-orange-300 hover:bg-orange-50'
              }`}
            >
              {f.label}
              <span
                className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                  selected ? 'bg-white/25 text-white' : 'bg-subtle text-moss'
                }`}
              >
                {counts[f.key]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Listing card
// ---------------------------------------------------------------------------

export function ListingCard({
  listing,
  onEdit,
  onToggle,
  onDelete,
  onArchive,
  onRestore,
  onRelist,
  canDelete = true,
  archived = false,
}: {
  listing: Listing;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onArchive?: () => void;
  onRestore?: () => void;
  onRelist?: () => void;
  // False when the item already has reservations (those can never be deleted, only archived)
  canDelete?: boolean;
  archived?: boolean;
}) {
  const discount = listing.original_price > 0
    ? Math.round((1 - listing.discounted_price / listing.original_price) * 100)
    : 0;
  const hasOriginalPrice = listing.original_price > listing.discounted_price;
  const soldOut = listing.quantity_available <= 0;
  const expired = !archived && !!listing.expires_at && new Date(listing.expires_at).getTime() <= Date.now();
  const hidden = !archived && !listing.is_active;
  const live = !archived && !hidden && !soldOut && !expired;
  const needsAttention = !archived && listing.is_active && (soldOut || expired);

  return (
    <article className={`bz-lift bz-enter flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(21,43,30,0.04),0_2px_10px_rgba(21,43,30,0.04)] ${archived || hidden ? 'opacity-80' : ''}`}>
      {/* Photo (16:9). Without a photo, a simple placeholder is shown, never a stock picture. */}
      <div className="bz-zoom relative aspect-video w-full overflow-hidden bg-subtle">
        <FoodImage src={listing.photo_url} alt={listing.meal_name} category={listing.category} />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-forest shadow-sm">
          {listing.category}
        </span>
        {discount > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            {discount}% off
          </span>
        )}
        <FoodTypeBadge type={listing.food_type} className="absolute bottom-3 left-3" />
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {live && <Badge variant="green">Live</Badge>}
          {archived && <Badge variant="neutral">Archived</Badge>}
          {soldOut && <Badge variant="error">Sold out</Badge>}
          {expired && <Badge variant="warning">Expired</Badge>}
          {hidden && <Badge variant="neutral">Hidden</Badge>}
          {!listing.food_type && <Badge variant="neutral">Food type not set</Badge>}
        </div>

        <h3 className="break-words font-display text-lg font-bold leading-snug text-forest-900">{listing.meal_name}</h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-moss">{listing.description}</p>

        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="font-display text-2xl font-bold leading-none text-forest-900">
            ₹{listing.discounted_price.toFixed(2)}
          </span>
          {hasOriginalPrice && (
            <span className="text-sm text-moss line-through">₹{listing.original_price.toFixed(2)}</span>
          )}
        </div>

        <div className="mt-3 space-y-1.5 text-[13px] text-moss">
          <div className="flex items-center gap-2">
            <Package size={14} className="flex-shrink-0" />
            <span className={soldOut ? 'font-semibold text-error-700' : ''}>
              {soldOut ? 'None left' : `${listing.quantity_available} item${listing.quantity_available !== 1 ? 's' : ''} available`}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Clock size={14} className="mt-0.5 flex-shrink-0" />
            <span>{availabilityText(listing)}</span>
          </div>
          {listing.allergen_info && (
            <div className="flex items-start gap-2">
              <AlertTriangle size={14} className="mt-0.5 flex-shrink-0 text-warning-500" />
              <span className="line-clamp-1">{listing.allergen_info}</span>
            </div>
          )}
        </div>

        {needsAttention && (
          <p className="mt-3 rounded-lg border border-warning-500/20 bg-warning-100/60 px-3 py-2 text-xs text-warning-700">
            {soldOut
              ? 'Sold out, so customers no longer see this item. Archive it to tidy your list.'
              : 'The pickup time has passed, so customers no longer see this item. Relist it or archive it.'}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
            {archived ? (
              <>
                <p className="mr-auto text-xs text-moss">Hidden from customers. Reservations and orders are kept.</p>
                {onRestore && (
                  <button onClick={onRestore} className="btn-secondary bz-press !px-3 !py-2 text-sm">
                    <ArchiveRestore size={15} /> Restore
                  </button>
                )}
              </>
            ) : (
              <>
                <button onClick={onEdit} className="btn-secondary bz-press !px-3 !py-2 text-sm">
                  <Pencil size={15} /> Edit
                </button>
                <button onClick={onToggle} className="btn-secondary bz-press !px-3 !py-2 text-sm">
                  {listing.is_active ? <><EyeOff size={15} /> Hide</> : <><Eye size={15} /> Show</>}
                </button>
                {expired && onRelist && (
                  <button onClick={onRelist} className="btn-accent bz-press !px-3 !py-2 text-sm !rounded-xl">
                    <RefreshCw size={15} /> Relist
                  </button>
                )}
                <div className="ml-auto flex items-center gap-1">
                  {onArchive && (
                    <button
                      onClick={onArchive}
                      aria-label={`Archive ${listing.meal_name}`}
                      className={`btn-ghost bz-press !px-2.5 !py-2 text-sm ${needsAttention ? '!text-orange-600' : ''}`}
                    >
                      <Archive size={15} /> <span className="hidden sm:inline">Archive</span>
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={onDelete}
                      aria-label={`Delete ${listing.meal_name}`}
                      className="btn-ghost bz-press !px-2.5 !py-2 text-sm !text-error-700 hover:!bg-error-100"
                    >
                      <Trash2 size={15} /> <span className="hidden sm:inline">Delete</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
