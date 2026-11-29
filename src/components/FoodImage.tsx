import { useEffect, useState } from 'react';
import {
  Utensils,
  Cake,
  Coffee,
  Cookie,
  Croissant,
  IceCream,
  Milk,
  Pizza,
  Sandwich,
  Soup,
  Wheat,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// Simple category icons for the "no photo" placeholder. Category names come from MEAL_CATEGORIES.
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Starters: Soup,
  'Main Course': Utensils,
  'Rice & Biryani': Soup,
  Breads: Wheat,
  Meals: Utensils,
  Snacks: Cookie,
  'Fast Food': Pizza,
  Bakery: Croissant,
  Sweets: Cake,
  Desserts: IceCream,
  Beverages: Coffee,
  Dairy: Milk,
  Other: Sandwich,
};

// Shown when a business has not uploaded a photo (or the photo fails to load).
// It is clearly a placeholder: it never pretends to be a picture of the actual food.
export function FoodPlaceholder({
  category,
  label,
  large = false,
}: {
  category?: string;
  label?: string;
  large?: boolean;
}) {
  const Icon = (category && CATEGORY_ICONS[category]) || Utensils;
  return (
    <div
      role="img"
      aria-label={label ? `${label} (no photo provided)` : 'No photo provided'}
      className="relative flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#EEF1E8] via-[#F3F2EB] to-[#F0EFE8]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 1px 1px, rgba(31,61,43,0.07) 1px, transparent 0)',
        backgroundSize: '18px 18px',
      }}
    >
      <span
        className={`flex items-center justify-center rounded-full bg-white text-forest shadow-sm ring-1 ring-black/5 ${
          large ? 'h-20 w-20' : 'h-14 w-14'
        }`}
      >
        <Icon size={large ? 34 : 26} strokeWidth={1.75} />
      </span>
      <span className="text-[11px] font-medium text-moss">Photo not provided</span>
    </div>
  );
}

// The business's real photo when there is one, otherwise the placeholder.
export default function FoodImage({
  src,
  alt,
  category,
  className = '',
  large = false,
}: {
  src: string | null | undefined;
  alt: string;
  category?: string;
  className?: string;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) return <FoodPlaceholder category={category} label={alt} large={large} />;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
