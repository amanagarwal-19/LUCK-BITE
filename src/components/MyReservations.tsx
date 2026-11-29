import { useState } from 'react';
import { useCustomerReservations } from '@/hooks/useData';
import Modal from '@/components/Modal';
import PickupQr from '@/components/PickupQr';
import HoldTimer from '@/components/HoldTimer';
import FoodImage from '@/components/FoodImage';
import type { Reservation } from '@/types';
import { useAuth } from '@/lib/AuthContext';
import { Package, Clock, CheckCircle2, XCircle, Store, Calendar, QrCode, Hash, RefreshCw, IndianRupee, Timer } from 'lucide-react';
import { availabilityText } from '@/lib/utils';

// Presentation for each existing status. The statuses themselves come from the database, unchanged.
const STATUS_CONFIG = {
  pending: { label: 'Active', style: 'bg-orange-50 text-orange-700 ring-orange-200', accent: 'bg-orange-500', icon: Clock },
  collected: { label: 'Collected', style: 'bg-green-50 text-green-700 ring-green-200', accent: 'bg-green-500', icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', style: 'bg-error-100/70 text-error-700 ring-error-500/20', accent: 'bg-error-500', icon: XCircle },
  expired: { label: 'Expired', style: 'bg-subtle text-moss ring-line', accent: 'bg-[#C9C7BD]', icon: Timer },
};

type StatusTab = 'all' | 'active' | 'collected' | 'cancelled' | 'expired';

const TABS: { key: StatusTab; label: string; match: (r: Reservation) => boolean }[] = [
  { key: 'all', label: 'All', match: () => true },
  { key: 'active', label: 'Active', match: (r) => r.status === 'pending' },
  { key: 'collected', label: 'Collected', match: (r) => r.status === 'collected' },
  { key: 'cancelled', label: 'Cancelled', match: (r) => r.status === 'cancelled' },
  { key: 'expired', label: 'Expired', match: (r) => r.status === 'expired' },
];

// One labelled detail (icon, small label, value) so every reservation card lines up the same way
function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 min-w-0">
      <span className="mt-0.5 text-moss flex-shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wide text-moss leading-tight">{label}</p>
        <p className="text-sm font-semibold text-forest-900 break-words">{children}</p>
      </div>
    </div>
  );
}

export default function MyReservations({ onSignInClick }: { onSignInClick?: () => void }) {
  const { user, loading: authLoading } = useAuth();
  // Reservations belong to the signed-in account
  const { reservations, loading, refetch } = useCustomerReservations(null, user?.id ?? null);
  const [qrFor, setQrFor] = useState<Reservation | null>(null);
  const [chosenTab, setChosenTab] = useState<StatusTab | null>(null);

  if (!authLoading && !user) {
    return (
      <div className="card p-8 text-center max-w-md mx-auto">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-subtle text-forest">
          <Package size={24} />
        </span>
        <h2 className="text-xl font-bold text-forest-900 mb-2">Sign in to see your reservations</h2>
        <p className="text-moss text-sm mb-5">
          Your reserved meals and pickup codes are saved to your customer account.
        </p>
        {onSignInClick && (
          <button onClick={onSignInClick} className="btn-primary lb-press">Sign in as Customer</button>
        )}
      </div>
    );
  }

  const counts = Object.fromEntries(TABS.map((t) => [t.key, reservations.filter(t.match).length])) as Record<StatusTab, number>;
  // Open on "Active" when there is something to collect, otherwise show everything
  const tab: StatusTab = chosenTab ?? (counts.active > 0 ? 'active' : 'all');
  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0];
  const visible = reservations.filter(activeTab.match);

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-bold text-forest-900 mb-1">My Reservations</h1>
      <p className="text-moss text-sm mb-4">
        Your reserved meals and their pickup codes.
      </p>

      {loading ? (
        <div role="status" aria-label="Loading reservations" className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-subtle text-forest">
            <Package size={24} />
          </span>
          <p className="text-forest-900 font-bold">No reservations yet.</p>
          <p className="text-moss text-sm mt-1">
            Browse Discover Food and reserve a meal to see it here.
          </p>
        </div>
      ) : (
        <>
          {/* Status tabs */}
          <div role="tablist" aria-label="Reservation status" className="lb-scroll-x -mx-4 mb-4 flex gap-2 px-4 pb-1 sm:mx-0 sm:px-0">
            {TABS.map((t) => {
              const selected = tab === t.key;
              return (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setChosenTab(t.key)}
                  className={`lb-press flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                    selected
                      ? 'border-forest bg-forest text-white shadow-sm'
                      : 'border-line bg-white text-forest/80 hover:bg-subtle'
                  }`}
                >
                  {t.label}
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                      selected ? 'bg-white/20 text-white' : 'bg-subtle text-moss'
                    }`}
                  >
                    {counts[t.key]}
                  </span>
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-forest-900 font-bold">No {activeTab.label.toLowerCase()} reservations.</p>
              <button onClick={() => setChosenTab('all')} className="btn-ghost lb-press mt-2 !text-orange-600">
                Show all reservations
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visible.map((r, i) => {
                const cfg = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.pending;
                const Icon = cfg.icon;
                const unitPrice = r.unit_price ?? r.listing?.discounted_price;
                const total = unitPrice != null ? (unitPrice * r.quantity).toFixed(2) : '—';
                // The pickup deadline only matters while the reservation is still waiting to be collected
                const isPending = r.status === 'pending';
                const photo = r.listing?.photo_url;

                return (
                  <article
                    key={r.id}
                    style={{ animationDelay: `${Math.min(i, 6) * 40}ms` }}
                    className="relative animate-card-in overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(21,43,30,0.04),0_2px_10px_rgba(21,43,30,0.04)]"
                  >
                    <span className={`absolute inset-y-0 left-0 w-1 ${cfg.accent}`} aria-hidden="true" />
                    <div className="p-4 pl-5 sm:p-5 sm:pl-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 ${cfg.style}`}>
                          <Icon size={13} /> {cfg.label}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-moss">
                          <Calendar size={12} />
                          {new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>

                      <div className="mt-3 flex items-start gap-3.5">
                        {photo && (
                          <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-subtle sm:h-20 sm:w-20">
                            <FoodImage src={photo} alt={r.listing?.meal_name ?? 'Reserved meal'} category={r.listing?.category} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-lg font-bold leading-snug text-forest-900 break-words">
                            {r.listing?.meal_name ?? 'Unknown meal'}
                          </h3>
                          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-moss">
                            <Store size={14} className="flex-shrink-0" />
                            <span className="truncate">{r.listing?.business?.name ?? '—'}</span>
                          </p>
                        </div>
                      </div>

                      {/* Pickup code: the thing to show at collection */}
                      {isPending && r.pickup_code && (
                        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-dashed border-orange-300 bg-orange-50/70 px-4 py-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Pickup code</p>
                            <p className="font-display text-2xl font-bold tracking-[0.18em] text-forest-900 break-all">
                              {r.pickup_code}
                            </p>
                          </div>
                          <button onClick={() => setQrFor(r)} className="btn-primary lb-press flex-shrink-0 !px-4 !py-2.5 text-sm">
                            <QrCode size={16} /> <span className="hidden min-[400px]:inline">Show QR</span>
                            <span className="sr-only min-[400px]:hidden">Show QR code</span>
                          </button>
                        </div>
                      )}

                      {isPending && r.hold_until && (
                        <div className="mt-3">
                          <HoldTimer
                            holdUntil={r.hold_until}
                            label="Time left to collect:"
                            onExpire={() => refetch({ silent: true })}
                          />
                          <p className="mt-1.5 text-xs text-moss">
                            Reservations are held for 1 hour. If it isn't collected in time, it's cancelled automatically.
                          </p>
                        </div>
                      )}

                      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 sm:grid-cols-4">
                        <Detail icon={<Package size={15} />} label="Quantity">
                          {r.quantity} item{r.quantity !== 1 ? 's' : ''}
                        </Detail>
                        <Detail icon={<IndianRupee size={15} />} label="Total">
                          ₹{total}
                        </Detail>
                        <Detail icon={<Hash size={15} />} label="Reference">
                          {r.id.slice(0, 8).toUpperCase()}
                        </Detail>
                        {isPending && (
                          <Detail icon={<Clock size={15} />} label="Pickup">
                            {r.listing ? availabilityText(r.listing) : '—'}
                          </Detail>
                        )}
                      </div>

                      {r.status === 'cancelled' && (
                        <div className="mt-4 rounded-xl border border-error-500/20 bg-error-100/60 p-3">
                          <p className="text-xs text-error-700">
                            {r.cancel_reason === 'not_collected_in_time'
                              ? "Cancelled automatically because it wasn't collected within 1 hour. The item has been returned to the listing."
                              : 'This reservation was cancelled. The reserved quantity has been returned to the listing.'}
                          </p>
                        </div>
                      )}
                      {r.status === 'expired' && (
                        <div className="mt-4 rounded-xl border border-line bg-subtle p-3">
                          <p className="text-xs text-moss">This reservation has expired and can no longer be collected.</p>
                        </div>
                      )}
                      {r.status === 'collected' && (
                        <div className="mt-4 flex items-start gap-3 rounded-xl border border-green-300/60 bg-green-50 p-3.5">
                          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <CheckCircle2 size={22} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-green-700">Pickup confirmed</p>
                            <p className="mt-0.5 text-xs text-forest/75">
                              {r.collected_at
                                ? `${new Date(r.collected_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · `
                                : ''}
                              Thank you for helping reduce food waste!
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <button onClick={() => refetch()} className="btn-ghost lb-press mx-auto mt-4 flex text-sm">
            <RefreshCw size={14} /> Refresh
          </button>
        </>
      )}

      <Modal open={!!qrFor} onClose={() => setQrFor(null)} title="Show this at pickup" size="sm">
        {qrFor && qrFor.pickup_code && (
          <div className="text-center">
            {qrFor.hold_until && (
              <div className="mb-4 text-left">
                <HoldTimer
                  holdUntil={qrFor.hold_until}
                  label="Time left to collect:"
                  onExpire={() => { setQrFor(null); refetch({ silent: true }); }}
                />
              </div>
            )}
            <PickupQr code={qrFor.pickup_code} size={220} />
            <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-moss">Pickup code</p>
            <p className="font-display text-3xl font-bold tracking-[0.18em] text-forest-900">{qrFor.pickup_code}</p>
            <p className="mt-1 text-sm text-forest/80">
              {qrFor.listing?.meal_name} × {qrFor.quantity}
            </p>
            <p className="mt-3 text-xs text-moss">
              The business will scan this QR code, or you can read out the code. It can only be used once.
            </p>
            <button onClick={() => setQrFor(null)} className="btn-secondary lb-press mt-5 w-full">Close</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
