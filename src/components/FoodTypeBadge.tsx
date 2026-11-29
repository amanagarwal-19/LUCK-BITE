import type { FoodType } from '@/types';

// The familiar Indian food mark: a green dot in a square for vegetarian, a red triangle for non-vegetarian.
export function FoodTypeMark({ type, size = 14 }: { type: FoodType; size?: number }) {
  const color = type === 'veg' ? '#0F8A3C' : '#B3261E';
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="flex-shrink-0">
      <rect x="1" y="1" width="14" height="14" rx="2.5" fill="#fff" stroke={color} strokeWidth="1.5" />
      {type === 'veg' ? (
        <circle cx="8" cy="8" r="3.6" fill={color} />
      ) : (
        <path d="M8 3.8 12.4 12H3.6Z" fill={color} />
      )}
    </svg>
  );
}

export function foodTypeLabel(type: FoodType): string {
  return type === 'veg' ? 'Veg' : 'Non-veg';
}

// A small pill for listing cards and details. Shows nothing when the food type is unknown,
// so unclassified older listings are never labelled either way.
export default function FoodTypeBadge({
  type,
  className = '',
}: {
  type: FoodType | null | undefined;
  className?: string;
}) {
  if (type !== 'veg' && type !== 'non_veg') return null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2 py-1 text-[11px] font-bold text-forest-900 shadow-sm ${className}`}
      title={type === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}
    >
      <FoodTypeMark type={type} size={13} />
      {foodTypeLabel(type)}
    </span>
  );
}
