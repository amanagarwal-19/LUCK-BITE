import { useRef, useState } from 'react';
import { CheckCircle2, Clock, XCircle, QrCode, Search, ScanLine, RefreshCw, Phone, X, Timer, ClipboardList } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Reservation } from '@/types';
import { Badge } from '@/components/Badge';
import Modal from '@/components/Modal';
import PickupScanner from '@/components/PickupScanner';
import HoldTimer from '@/components/HoldTimer';
import { availabilityText } from '@/lib/utils';

const STATUS_CONFIG = {
  pending: { label: 'Pending', variant: 'warning' as const, icon: Clock },
  collected: { label: 'Collected', variant: 'green' as const, icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', variant: 'error' as const, icon: XCircle },
  expired: { label: 'Expired', variant: 'neutral' as const, icon: Timer },
};

// The coloured edge on each reservation card
const STATUS_ACCENT = {
  pending: 'bg-orange-500',
  collected: 'bg-green-500',
  cancelled: 'bg-error-500',
  expired: 'bg-[#C9C7BD]',
};

type StatusFilter = 'all' | 'pending' | 'collected' | 'cancelled' | 'expired';
const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'collected', label: 'Collected' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'expired', label: 'Expired' },
];

interface PickupInfo {
  reservation_id: string;
  status: 'pending' | 'collected' | 'cancelled' | 'expired';
  customer_name: string;
  meal_name: string;
  quantity: number;
  total: number;
  available_until: string | null;
  collected_at: string | null;
  cancel_reason?: string | null;
}

// Pulls the pickup code out of whatever a QR code or a person typed
function extractCode(text: string): string {
  const upper = text.toUpperCase();
  const m = upper.match(/LB-?[A-Z0-9]{6}/);
  if (m) return m[0].includes('-') ? m[0] : `LB-${m[0].slice(2)}`;
  return upper.trim();
}

const timeOf = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function ReservationManagement({
  reservations,
  onRefresh,
  loadError,
}: {
  reservations: Reservation[];
  businessId?: string;
  loadError?: string | null;
  onRefresh: () => void;
}) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  // Pickup check
  const [codeInput, setCodeInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [info, setInfo] = useState<PickupInfo | null>(null);
  const [checkedCode, setCheckedCode] = useState('');
  const [pickupError, setPickupError] = useState<string | null>(null);
  const [justCollected, setJustCollected] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Stops a double tap from sending the confirmation twice
  const confirmingRef = useRef(false);

  // Search first, so the status counts match what the list will show
  const searched = reservations.filter((r) => {
    const q = search.toLowerCase().trim();
    if (q && !r.customer_name.toLowerCase().includes(q) && !r.customer_phone.includes(q)) return false;
    return true;
  });
  const counts: Record<StatusFilter, number> = {
    all: searched.length,
    pending: searched.filter((r) => r.status === 'pending').length,
    collected: searched.filter((r) => r.status === 'collected').length,
    cancelled: searched.filter((r) => r.status === 'cancelled').length,
    expired: searched.filter((r) => r.status === 'expired').length,
  };
  const filtered = searched.filter((r) => filter === 'all' || r.status === filter);

  const handleCancel = async (reservation: Reservation) => {
    setActionError(null);
    // The database also returns the reserved items to the listing's stock
    const { error: rErr } = await supabase.rpc('set_reservation_status', {
      p_reservation_id: reservation.id,
      p_status: 'cancelled',
    });
    if (rErr) {
      setActionError(rErr.message || 'Could not cancel reservation.');
      return;
    }
    onRefresh();
  };

  // Step 1: the server looks the code up (only for this business's reservations)
  const checkCode = async (raw: string) => {
    const code = extractCode(raw);
    setCodeInput(code);
    setInfo(null);
    setJustCollected(false);
    setPickupError(null);
    if (code.length < 6) {
      setPickupError('Please enter the pickup code, for example LB-ABC123.');
      return;
    }
    setChecking(true);
    const { data, error } = await supabase.rpc('lookup_pickup', { p_code: code });
    setChecking(false);
    if (error) {
      setPickupError(error.message || 'Could not check this code. Please try again.');
      return;
    }
    setInfo(data as PickupInfo);
    setCheckedCode(code);
  };

  // Step 2: the server checks again and confirms the pickup, once
  const confirmPickup = async () => {
    // Only a checked, still-pending reservation can be confirmed, and only once at a time
    if (!info || info.status !== 'pending' || confirmingRef.current) return;
    confirmingRef.current = true;
    setConfirming(true);
    setPickupError(null);
    const { data, error } = await supabase.rpc('confirm_pickup', { p_code: checkedCode });
    confirmingRef.current = false;
    setConfirming(false);
    if (error) {
      setPickupError(error.message || 'Could not confirm this pickup.');
      // show the latest state (for example "already collected")
      checkCode(checkedCode);
      return;
    }
    setInfo({ ...info, status: 'collected', collected_at: (data as { collected_at: string }).collected_at });
    setJustCollected(true);
    onRefresh();
  };

  const resetPickup = () => {
    setCodeInput('');
    setInfo(null);
    setPickupError(null);
    setJustCollected(false);
    inputRef.current?.focus();
  };

  const focusPickupPanel = () => {
    panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    inputRef.current?.focus();
  };

  // Which of the two steps the person is on
  const step = justCollected ? 3 : info ? 2 : 1;
  const infoCfg = info ? STATUS_CONFIG[info.status] ?? STATUS_CONFIG.pending : null;

  return (
    <div>
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-forest-900">Reservations</h2>
          <p className="text-sm text-moss">Verify pickups and keep track of every reservation.</p>
        </div>
        <div className="flex items-center gap-3">
          {actionError && <p role="alert" className="text-sm text-error-700">{actionError}</p>}
          <button onClick={onRefresh} className="btn-secondary bz-press min-h-[40px] !px-3.5 !py-2 text-sm">
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="mb-5 rounded-xl border border-error-500/20 bg-error-100 p-4">
          <p className="text-sm font-semibold text-error-700">We couldn't load your reservations.</p>
          <p className="mt-1 break-words text-sm text-error-700">{loadError}</p>
        </div>
      )}

      {/* Confirm a pickup */}
      <section ref={panelRef} className="mb-7 overflow-hidden rounded-2xl border border-forest/30 bg-white shadow-[0_4px_18px_rgba(21,43,30,0.1)]">
        <div className="flex items-center gap-3 bg-forest px-4 py-4 text-white sm:px-5">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/20">
            <ScanLine size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold leading-tight text-white">Confirm a pickup</h3>
            <p className="text-sm text-white/75">Check the code first, then confirm the handover.</p>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {/* The two steps */}
          <ol className="mb-5 grid grid-cols-2 gap-2 text-xs font-semibold sm:max-w-md">
            {[
              { n: 1, label: 'Check the code' },
              { n: 2, label: 'Confirm collection' },
            ].map((st) => {
              const done = step > st.n;
              const current = step === st.n;
              return (
                <li
                  key={st.n}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 transition-colors ${
                    current
                      ? 'border-orange-300 bg-orange-50 text-orange-800'
                      : done
                      ? 'border-green-200 bg-green-50 text-green-700'
                      : 'border-line bg-subtle text-moss'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      current ? 'bg-orange-500 text-white' : done ? 'bg-green-600 text-white' : 'bg-white text-moss'
                    }`}
                  >
                    {done ? <CheckCircle2 size={13} /> : st.n}
                  </span>
                  {st.label}
                </li>
              );
            })}
          </ol>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button onClick={() => setScanning(true)} className="btn-primary bz-press sm:w-auto">
              <ScanLine size={18} /> Scan QR code
            </button>
            <div className="flex flex-1 gap-2">
              <input
                ref={inputRef}
                type="text"
                aria-label="Pickup code"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') checkCode(codeInput);
                }}
                placeholder="Or enter code: LB-XXXXXX"
                className="input-field min-w-0 font-semibold uppercase tracking-wider"
                maxLength={20}
              />
              <button onClick={() => checkCode(codeInput)} disabled={checking} className="btn-secondary bz-press flex-shrink-0">
                {checking ? 'Checking…' : 'Check'}
              </button>
            </div>
          </div>

          {pickupError && (
            <div role="alert" className="mt-4 rounded-xl border border-error-500/20 bg-error-100 p-3">
              <p className="text-sm text-error-700">{pickupError}</p>
            </div>
          )}

          {info && (
            <div className="bz-enter mt-4 rounded-xl border border-line bg-subtle/50 p-4">
              {justCollected ? (
                <div className="text-center">
                  <div className="relative mx-auto mb-2 flex h-16 w-16 items-center justify-center">
                    <span className="bz-ring absolute inset-0 rounded-full bg-green-400/40" aria-hidden="true" />
                    <span className="bz-pop flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                      <CheckCircle2 size={36} />
                    </span>
                  </div>
                  <p className="font-display text-lg font-bold text-green-700">Pickup confirmed</p>
                  <p className="mt-0.5 text-sm text-moss">
                    {info.customer_name} · {info.meal_name} × {info.quantity}
                  </p>
                  <button onClick={resetPickup} className="btn-secondary bz-press mt-4">Scan next</button>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-moss">Reservation found</p>
                      <p className="font-display text-lg font-bold leading-snug text-forest-900">{info.customer_name}</p>
                      <p className="text-sm font-medium text-forest/85">{info.meal_name} × {info.quantity}</p>
                      <p className="mt-0.5 text-sm text-moss">
                        Total ₹{Number(info.total).toFixed(2)}
                        {info.available_until ? ` · Available till ${info.available_until}` : ''}
                      </p>
                    </div>
                    {infoCfg && <Badge variant={infoCfg.variant}>{infoCfg.label}</Badge>}
                  </div>

                  {info.status === 'pending' && (
                    <>
                      <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-moss ring-1 ring-line">
                        Check the customer's name and items, hand over the food, then confirm collection. This can only
                        be done once.
                      </p>
                      <div className="mt-4 flex gap-3">
                        <button onClick={resetPickup} className="btn-secondary bz-press flex-1">Cancel</button>
                        <button onClick={confirmPickup} disabled={confirming} className="btn-primary bz-press flex-1">
                          <CheckCircle2 size={18} /> {confirming ? 'Confirming…' : 'Confirm collection'}
                        </button>
                      </div>
                    </>
                  )}
                  {info.status === 'collected' && (
                    <p className="mt-3 text-sm text-warning-700">
                      This pickup was already confirmed{info.collected_at ? ` on ${timeOf(info.collected_at)}` : ''}. It
                      cannot be confirmed again.
                    </p>
                  )}
                  {info.status === 'cancelled' && (
                    <p className="mt-3 text-sm text-error-700">
                      {info.cancel_reason === 'not_collected_in_time'
                        ? 'This reservation expired because it was not collected within 1 hour.'
                        : 'This reservation was cancelled.'}
                    </p>
                  )}
                  {info.status === 'expired' && (
                    <p className="mt-3 text-sm text-moss">This reservation has expired and cannot be collected.</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Search and status filters */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-moss" />
          <input
            type="text"
            aria-label="Search reservations by customer name or phone"
            placeholder="Search by customer name or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field !py-2.5 pl-10 pr-10"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-moss hover:bg-subtle"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <div role="group" aria-label="Filter by status" className="bz-scroll-x -mx-5 flex gap-2 px-5 pb-0.5 sm:mx-0 sm:px-0">
          {FILTERS.map((f) => {
            const selected = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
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

      {filtered.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-subtle text-forest">
            <ClipboardList size={24} />
          </span>
          {reservations.length === 0 ? (
            <>
              <p className="font-bold text-forest-900">No reservations yet.</p>
              <p className="mt-1 text-sm text-moss">When customers reserve your items, they'll appear here.</p>
            </>
          ) : (
            <>
              <p className="font-bold text-forest-900">No reservations match.</p>
              <p className="mt-1 text-sm text-moss">Try a different search or status.</p>
              <button onClick={() => { setSearch(''); setFilter('all'); }} className="btn-secondary bz-press mt-4">
                Clear search &amp; filters
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const cfg = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.pending;
            const accent = STATUS_ACCENT[r.status] ?? STATUS_ACCENT.pending;
            const Icon = cfg.icon;
            const unitPrice = r.unit_price ?? r.listing?.discounted_price;
            const total = unitPrice != null ? (Number(unitPrice) * r.quantity).toFixed(2) : null;
            return (
              <article key={r.id} className="bz-enter relative overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(21,43,30,0.04),0_2px_10px_rgba(21,43,30,0.04)]">
                <span className={`absolute inset-y-0 left-0 w-1 ${accent}`} aria-hidden="true" />
                <div className="p-4 pl-5 sm:p-5 sm:pl-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <Badge variant={cfg.variant}>
                          <Icon size={13} /> {cfg.label}
                        </Badge>
                        <span className="text-xs text-moss">
                          {new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="break-words font-display text-lg font-bold leading-snug text-forest-900">
                        {r.listing?.meal_name ?? 'Unknown meal'}
                      </p>

                      <div className="mt-2.5 flex items-center gap-3">
                        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-subtle text-sm font-bold text-forest" aria-hidden="true">
                          {(r.customer_name.trim()[0] ?? '?').toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-forest-900">{r.customer_name}</p>
                          <a href={`tel:${r.customer_phone}`} className="inline-flex items-center gap-1 text-sm font-medium text-orange-600 hover:underline">
                            <Phone size={13} /> {r.customer_phone}
                          </a>
                        </div>
                      </div>

                      <p className="mt-2.5 text-sm text-moss">
                        Qty <span className="font-semibold text-forest-900">{r.quantity}</span>
                        {total !== null && <> · Total <span className="font-semibold text-forest-900">₹{total}</span></>}
                        {r.status === 'pending' && r.listing ? ` · ${availabilityText(r.listing)}` : ''}
                      </p>

                      {r.status === 'pending' && r.hold_until && (
                        <div className="mt-3 max-w-sm">
                          <HoldTimer holdUntil={r.hold_until} onExpire={onRefresh} label="Customer must collect within" />
                        </div>
                      )}

                      {r.status === 'collected' && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">
                          <CheckCircle2 size={16} />
                          Pickup confirmed{r.collected_at ? ` · ${timeOf(r.collected_at)}` : ''}
                        </div>
                      )}
                      {r.status === 'cancelled' && (
                        <p className="mt-3 rounded-lg bg-error-100/60 px-3 py-2 text-xs text-error-700">
                          {r.cancel_reason === 'not_collected_in_time'
                            ? 'Cancelled automatically: not collected within 1 hour.'
                            : 'This reservation was cancelled.'}
                        </p>
                      )}
                      {r.status === 'expired' && (
                        <p className="mt-3 rounded-lg bg-subtle px-3 py-2 text-xs text-moss">This reservation has expired.</p>
                      )}
                    </div>

                    {r.status === 'pending' && (
                      <div className="flex gap-2 sm:flex-shrink-0 sm:flex-col">
                        <button onClick={focusPickupPanel} className="btn-primary bz-press min-h-[42px] flex-1 !px-4 !py-2 text-sm sm:flex-none">
                          <QrCode size={15} /> Verify pickup
                        </button>
                        <button
                          onClick={() => handleCancel(r)}
                          className="btn-ghost bz-press min-h-[42px] flex-1 text-sm !text-error-700 hover:!bg-error-100 sm:flex-none"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Camera scanner */}
      <Modal open={scanning} onClose={() => setScanning(false)} title="Scan pickup QR code" size="sm">
        {scanning && (
          <PickupScanner
            onDetected={(text) => {
              setScanning(false);
              checkCode(text);
            }}
          />
        )}
      </Modal>
    </div>
  );
}
