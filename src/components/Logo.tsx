import { UtensilsCrossed } from 'lucide-react';

export default function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const text = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  const icon = size === 'sm' ? 18 : size === 'lg' ? 28 : 22;

  return (
    <div className="flex items-center gap-2.5 group cursor-pointer">
      <div className={`${dim} rounded-xl bg-forest text-sand flex items-center justify-center shadow-warm transition-transform duration-300 group-hover:scale-105`}>
        <UtensilsCrossed size={icon} className="text-sand" strokeWidth={2.5} />
      </div>
      <span className={`${text} font-display font-bold tracking-tight text-forest`}>
        Luck<span className="text-orange-600">Bite</span>
      </span>
    </div>
  );
}
