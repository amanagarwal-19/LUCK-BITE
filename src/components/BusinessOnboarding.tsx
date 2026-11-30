import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, ChevronDown, MapPin, Plus, ImagePlus, ClipboardCheck, ScanLine, X } from 'lucide-react';
import type { Business, Listing, Reservation } from '@/types';

// Small helpers for remembering a choice in this browser only (nothing is stored in the database)
const read = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};
const write = (key: string) => {
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    /* ignore */
  }
};

export const pickupGuideKey = (businessId: string) => `luckbite.guide.pickups.${businessId}`;
const dismissKey = (businessId: string) => `luckbite.onboarding.dismissed.${businessId}`;

interface Step {
  id: string;
  title: string;
  detail: string;
  done: boolean;
  icon: React.ReactNode;
  actionLabel: string;
  onAction: () => void;
}

// A compact setup checklist. Every step is worked out from the business's real data.
export default function BusinessOnboarding({
  business,
  listings,
  reservations,
  ready,
  onAddLocation,
  onAddListing,
  onEditListing,
  onOpenPickupGuide,
}: {
  business: Business;
  listings: Listing[];
  reservations: Reservation[];
  // False while the listings and reservations are still loading, so nothing is shown as incomplete by mistake
  ready: boolean;
  onAddLocation: () => void;
  onAddListing: () => void;
  onEditListing: (l: Listing) => void;
  onOpenPickupGuide: () => void;
}) {
  const [dismissed, setDismissed] = useState(() => read(dismissKey(business.id)));
  const [open, setOpen] = useState(true);
  // Opening the pickup guide counts as "learned"; so does having already confirmed a pickup
  const [guideSeen, setGuideSeen] = useState(() => read(pickupGuideKey(business.id)));

  useEffect(() => {
    setDismissed(read(dismissKey(business.id)));
    setGuideSeen(read(pickupGuideKey(business.id)));
  }, [business.id]);

  if (!ready || dismissed) return null;

  const current = listings.filter((l) => !l.archived_at);
  const needsInfo = current.filter((l) => !l.food_type || !(l.allergen_info ?? '').trim());
  const hasCollected = reservations.some((r) => r.status === 'collected');

  const steps: Step[] = [
    {
      id: 'location',
      title: 'Add your exact map location',
      detail: 'Customers nearby find you with it.',
      done: business.latitude != null && business.longitude != null,
      icon: <MapPin size={16} />,
      actionLabel: 'Add location',
      onAction: onAddLocation,
    },
    {
      id: 'listing',
      title: 'Publish your first food listing',
      detail: 'List an item with a price, a quantity and a time.',
      done: listings.length > 0,
      icon: <Plus size={16} />,
      actionLabel: 'Add listing',
      onAction: onAddListing,
    },
    {
      id: 'photo',
      title: 'Add a photo of the actual food',
      detail: 'Real photos help customers know what to expect.',
      done: listings.some((l) => !!l.photo_url),
      icon: <ImagePlus size={16} />,
      actionLabel: listings.length > 0 ? 'Add photo' : 'Add listing',
      onAction: () => {
        const first = current.find((l) => !l.photo_url);
        if (first) onEditListing(first);
        else onAddListing();
      },
    },
    {
      id: 'info',
      title: 'Complete food type and allergen info',
      detail:
        listings.length === 0
          ? 'Choose a food type and add allergen and storage details.'
          : needsInfo.length > 0
          ? `${needsInfo.length} listing${needsInfo.length === 1 ? ' needs' : 's need'} a food type or allergen and storage info.`
          : 'Every listing has its details.',
      done: current.length > 0 && needsInfo.length === 0,
      icon: <ClipboardCheck size={16} />,
      actionLabel: needsInfo.length > 0 ? 'Review listing' : 'Add listing',
      onAction: () => {
        if (needsInfo[0]) onEditListing(needsInfo[0]);
        else onAddListing();
      },
    },
    {
      id: 'pickups',
      title: 'Learn how to verify pickups',
      detail: 'Scan the QR code or check the pickup code.',
      done: guideSeen || hasCollected,
      icon: <ScanLine size={16} />,
      actionLabel: 'Open guide',
      onAction: () => {
        write(pickupGuideKey(business.id));
        setGuideSeen(true);
        onOpenPickupGuide();
      },
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const complete = doneCount === steps.length;

  return (
    <section className="bz-surface bz-enter mb-5 p-4 sm:p-5" aria-label="Setup checklist">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-sans text-sm font-bold text-forest-900">
            {complete ? 'Your business is all set up' : 'Finish setting up'}
          </h2>
          <div className="mt-1.5 flex items-center gap-2.5">
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-subtle sm:w-40">
              <div
                className="h-full rounded-full bg-orange-500 transition-all duration-500"
                style={{ width: `${(doneCount / steps.length) * 100}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-moss">
              {doneCount} of {steps.length}
            </span>
          </div>
        </div>
        {complete ? (
          <button
            onClick={() => {
              write(dismissKey(business.id));
              setDismissed(true);
            }}
            className="btn-secondary bz-press !px-3 !py-2 text-sm"
          >
            <X size={14} /> Dismiss
          </button>
        ) : (
          <button
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="onboarding-steps"
            aria-label={open ? 'Hide setup steps' : 'Show setup steps'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-moss hover:bg-subtle"
          >
            <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      <div id="onboarding-steps" className="bz-expand" data-open={complete ? false : open}>
        <div className="bz-expand-inner">
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((s) => (
              <li
                key={s.id}
                className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                  s.done ? 'border-green-100 bg-green-50/60' : 'border-line bg-white'
                }`}
              >
                <span className={`mt-0.5 flex-shrink-0 ${s.done ? 'text-green-600' : 'text-moss/60'}`}>
                  {s.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${s.done ? 'text-forest/70' : 'text-forest-900'}`}>{s.title}</p>
                  <p className="text-xs text-moss">{s.detail}</p>
                  {!s.done && (
                    <button
                      onClick={s.onAction}
                      className="bz-press mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                    >
                      {s.icon} {s.actionLabel}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
