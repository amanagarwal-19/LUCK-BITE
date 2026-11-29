import { Search, ShoppingBag, CheckCircle2 } from 'lucide-react';

const STEPS = [
  { icon: Search, title: 'Discover', text: 'Browse surplus food from local businesses.' },
  { icon: ShoppingBag, title: 'Reserve', text: 'Reserve what you want. Sign-in is required.' },
  { icon: CheckCircle2, title: 'Collect', text: 'Show your pickup code within 1 hour.' },
];

// A compact Discover → Reserve → Collect explanation. It only restates how the app really works.
export default function HowItWorks({ className = '' }: { className?: string }) {
  return (
    <ol className={`grid gap-3 sm:grid-cols-3 ${className}`}>
      {STEPS.map((s, i) => (
        <li key={s.title} className="flex items-start gap-3 rounded-xl bg-subtle px-3.5 py-3 text-left">
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white text-forest shadow-sm ring-1 ring-black/5">
            <s.icon size={16} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-forest-900">
              <span className="mr-1 text-orange-600">{i + 1}.</span>
              {s.title}
            </p>
            <p className="text-xs leading-snug text-moss">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
