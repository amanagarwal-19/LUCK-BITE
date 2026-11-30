import { useEffect, useState } from 'react';
import { Package, ClipboardList, CheckCircle2, IndianRupee, TrendingUp, XCircle, Leaf, PiggyBank, BarChart3, ChevronDown, Info } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/Badge';
import { AVG_ITEM_WEIGHT_KG } from '@/lib/config';

interface Summary {
  listings_count: number;
  items_listed: number;
  items_reserved: number;
  items_collected: number;
  items_cancelled: number;
  items_pending: number;
  reservations_total: number;
  reservations_collected: number;
  reservations_cancelled: number;
  reservations_pending: number;
  revenue_recovered: number;
  customer_savings: number;
  pending_value: number;
}

interface Point {
  period: string;
  listed: number;
  reserved: number;
  collected: number;
  revenue: number;
}

interface Analytics {
  summary: Summary;
  weekly: Point[];
  monthly: Point[];
}

const PERIODS: { label: string; days: number | null }[] = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'All time', days: null },
];

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const pct = (n: number | null) => (n === null ? '—' : `${Math.round(n * 100)}%`);

export default function BusinessAnalytics({ businessId }: { businessId: string }) {
  const [days, setDays] = useState<number | null>(30);
  const [showMethod, setShowMethod] = useState(false);
  const [view, setView] = useState<'weekly' | 'monthly'>('weekly');
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      // Cancel reservations that were not collected in time first, so the numbers are current
      await supabase.rpc('expire_overdue_reservations');
      const { data, error } = await supabase.rpc('business_analytics', { p_business_id: businessId, p_days: days });
      if (cancelled) return;
      if (error) setError(error.message || 'Could not load your performance data.');
      else setData(data as Analytics);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [businessId, days]);

  if (error) {
    return (
      <div role="alert" className="rounded-xl bg-error-100 border border-error-500/20 p-4 text-sm text-error-700">{error}</div>
    );
  }
  if (!data) {
    return (
      <div role="status" aria-label="Loading your performance" className="space-y-4">
        <div className="h-10 w-72 max-w-full animate-pulse rounded-xl bg-subtle" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      </div>
    );
  }

  const s = data.summary;
  const resolved = s.reservations_collected + s.reservations_cancelled;
  const collectionRate = resolved > 0 ? s.reservations_collected / resolved : null;
  const cancellationRate = resolved > 0 ? s.reservations_cancelled / resolved : null;
  const foodSavedKg = s.items_collected * AVG_ITEM_WEIGHT_KG;

  const points = view === 'weekly' ? data.weekly : data.monthly;
  const labelOf = (p: Point) => {
    const d = new Date(`${p.period}T00:00:00`);
    return view === 'weekly'
      ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
      : d.toLocaleDateString('en-IN', { month: 'short' });
  };
  const longLabelOf = (p: Point) => {
    const d = new Date(`${p.period}T00:00:00`);
    return view === 'weekly'
      ? `Week of ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
      : d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  };
  const hasActivity = points.some((p) => p.listed > 0 || p.reserved > 0 || p.collected > 0);
  // Nothing recorded at all for the chosen date range
  const nothingYet = s.items_listed === 0 && s.reservations_total === 0;

  return (
    <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-forest-900">Impact &amp; Performance</h2>
          <p className="text-sm text-moss">How your food items are doing on Luck Bite.</p>
        </div>
        <div role="radiogroup" aria-label="Date range" className="inline-flex rounded-xl border border-line bg-white p-1 shadow-sm">
          {PERIODS.map((p) => {
            const selected = days === p.days;
            return (
              <button
                key={p.label}
                role="radio"
                aria-checked={selected}
                onClick={() => setDays(p.days)}
                className={`bz-press min-h-[38px] rounded-lg px-3.5 text-sm font-semibold sm:px-4 ${
                  selected ? 'bg-orange-500 text-white shadow-sm' : 'text-forest/75 hover:bg-subtle hover:text-forest'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {nothingYet && (
        <div className="bz-surface bz-enter mb-6 px-6 py-10 text-center">
          <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-subtle text-forest">
            <BarChart3 size={28} />
          </span>
          <h3 className="font-display text-lg font-bold text-forest-900">No performance data for this period yet</h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-moss">
            Your numbers and charts appear here once you list items and customers reserve them. Try &ldquo;All time&rdquo;
            to see everything recorded so far.
          </p>
        </div>
      )}

      {/* Activity */}
      <KpiGroup title="Activity" cols="sm:grid-cols-3">
        <Kpi tone="forest" icon={<Package size={20} />} label="Items listed" value={String(s.items_listed)} hint={`${s.listings_count} listing${s.listings_count === 1 ? '' : 's'}`} />
        <Kpi tone="forest" icon={<ClipboardList size={20} />} label="Items reserved" value={String(s.items_reserved)} hint={`${s.items_pending} waiting for pickup`} />
        <Kpi tone="forest" icon={<CheckCircle2 size={20} />} label="Items collected" value={String(s.items_collected)} hint="marked as collected" />
      </KpiGroup>

      {/* Results */}
      <KpiGroup title="Results" cols="sm:grid-cols-3">
        <Kpi
          tone="orange"
          icon={<IndianRupee size={20} />}
          label="Revenue recovered"
          value={inr(s.revenue_recovered)}
          badge="Recorded value"
          hint={s.pending_value > 0 ? `${inr(s.pending_value)} more waiting for pickup` : 'from collected items'}
        />
        <Kpi tone="orange" icon={<TrendingUp size={20} />} label="Collection rate" value={pct(collectionRate)} hint={resolved > 0 ? `${s.reservations_collected} of ${resolved} finished reservations` : 'no finished reservations yet'} />
        <Kpi tone="orange" icon={<XCircle size={20} />} label="Cancellation rate" value={pct(cancellationRate)} hint={resolved > 0 ? `${s.reservations_cancelled} of ${resolved} finished reservations` : 'no finished reservations yet'} />
      </KpiGroup>
      <p className="-mt-1 mb-6 flex items-start gap-1.5 text-xs text-moss">
        <Info size={13} className="mt-0.5 flex-shrink-0" />
        Revenue is the recorded value of items you marked as collected. Luck Bite doesn't process payments.
      </p>

      {/* Estimates and savings */}
      <KpiGroup title="Impact" cols="sm:grid-cols-2">
        <Kpi
          tone="green"
          icon={<Leaf size={20} />}
          label="Estimated food recovered"
          value={`${foodSavedKg.toFixed(1)} kg`}
          hint={`${s.items_collected} collected item${s.items_collected === 1 ? '' : 's'} × about ${AVG_ITEM_WEIGHT_KG} kg each`}
          badge="Estimate"
        />
        <Kpi tone="green" icon={<PiggyBank size={20} />} label="Customer savings" value={inr(s.customer_savings)} hint="vs. original prices" />
      </KpiGroup>

      {/* Charts */}
      <div className="bz-surface mt-6 p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-forest-900">Performance over time</h3>
            <p className="text-xs text-moss">
              {view === 'weekly' ? 'The last 12 weeks' : 'The last 12 months'}, counted by reservation date (Indian Standard Time).
            </p>
          </div>
          <div role="radiogroup" aria-label="Chart period" className="inline-flex rounded-xl bg-subtle p-1">
            {(['weekly', 'monthly'] as const).map((v) => (
              <button
                key={v}
                role="radio"
                aria-checked={view === v}
                onClick={() => setView(v)}
                className={`bz-press min-h-[34px] rounded-lg px-3.5 text-sm font-semibold capitalize ${
                  view === v ? 'bg-orange-500 text-white shadow-sm' : 'text-forest/75 hover:bg-white'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {!hasActivity ? (
          <div className="rounded-xl border border-dashed border-line bg-subtle/50 px-4 py-10 text-center">
            <BarChart3 size={26} className="mx-auto mb-2 text-moss" />
            <p className="text-sm font-semibold text-forest-900">No activity in this time range yet</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-moss">
              Your charts will appear once you list items and customers reserve them.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            <div>
              <p className="mb-2 text-sm font-semibold text-forest-900">Items listed, reserved and collected</p>
              <BarChart
                points={points.map((p) => ({
                  label: labelOf(p),
                  title: longLabelOf(p),
                  values: [p.listed, p.reserved, p.collected],
                }))}
                series={[
                  { name: 'Listed', color: '#C6D6C3' },
                  { name: 'Reserved', color: '#F5C66B' },
                  { name: 'Collected', color: '#1F3D2B' },
                ]}
                format={(n) => String(n)}
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-forest-900">Revenue recovered (₹, recorded value)</p>
              <BarChart
                points={points.map((p) => ({
                  label: labelOf(p),
                  title: longLabelOf(p),
                  values: [p.revenue],
                }))}
                series={[{ name: 'Revenue recovered', color: '#2F6B4A' }]}
                format={inr}
              />
            </div>
          </div>
        )}
      </div>

      {/* How the numbers are calculated (collapsible) */}
      <div className="bz-surface mt-6">
        <button
          onClick={() => setShowMethod((v) => !v)}
          aria-expanded={showMethod}
          aria-controls="analytics-method"
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left sm:px-6"
        >
          <span className="font-display text-base font-bold text-forest-900">How these numbers are calculated</span>
          <ChevronDown size={18} className={`flex-shrink-0 text-moss transition-transform ${showMethod ? 'rotate-180' : ''}`} />
        </button>
        <div id="analytics-method" className="bz-expand" data-open={showMethod}>
          <div className="bz-expand-inner">
            <ul className="list-disc space-y-1.5 px-5 pb-5 pl-9 text-sm text-moss sm:px-6 sm:pl-10 sm:pr-6">
              <li>
                <strong className="text-forest-900">Items listed</strong>: items you put up for sale (stock still left, plus items reserved and not cancelled).
              </li>
              <li>
                <strong className="text-forest-900">Items reserved</strong>: everything customers reserved, including items later collected or cancelled.
              </li>
              <li>
                <strong className="text-forest-900">Revenue recovered</strong>: the value of items you marked as collected, at the price when they were
                reserved. Luck Bite doesn't process payments, so this is based on your own pickup records.
              </li>
              <li>
                <strong className="text-forest-900">Collection and cancellation rates</strong> only count finished reservations (collected or cancelled).
                Reservations still waiting for pickup are not included.
              </li>
              <li>
                <strong className="text-forest-900">Food saved from waste is an estimate.</strong> We assume each collected item weighs about{' '}
                {AVG_ITEM_WEIGHT_KG} kg and would otherwise have been thrown away. It is a rough figure, not a measurement.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiGroup({ title, cols, children }: { title: string; cols: string; children: React.ReactNode }) {
  return (
    <section className="mb-5" aria-label={title}>
      <h3 className="mb-2.5 font-sans text-xs font-bold uppercase tracking-wider text-moss">{title}</h3>
      <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${cols}`}>{children}</div>
    </section>
  );
}

const TONES = {
  forest: 'bg-subtle text-forest ring-black/5',
  orange: 'bg-orange-50 text-orange-600 ring-orange-100',
  green: 'bg-green-50 text-green-600 ring-green-100',
};

function Kpi({
  icon,
  label,
  value,
  hint,
  badge,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  badge?: string;
  tone: keyof typeof TONES;
}) {
  return (
    <div className="bz-surface bz-enter p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${TONES[tone]}`}>{icon}</span>
        {badge && <Badge variant="warning">{badge}</Badge>}
      </div>
      <p className="font-display text-3xl font-bold leading-none text-forest-900">{value}</p>
      <p className="mt-1.5 text-sm font-semibold text-forest/85">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-moss">{hint}</p>}
    </div>
  );
}

interface ChartPoint {
  label: string;
  title: string;
  values: number[];
}

// A simple bar chart made with plain HTML (no chart library needed)
function BarChart({
  points,
  series,
  format,
}: {
  points: ChartPoint[];
  series: { name: string; color: string }[];
  format: (n: number) => string;
}) {
  const max = Math.max(1, ...points.flatMap((p) => p.values));
  // Which column's details are shown below the chart (hover, focus or tap)
  const [active, setActive] = useState<number | null>(null);
  const activePoint = active !== null ? points[active] : null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        {series.map((sr) => (
          <span key={sr.name} className="inline-flex items-center gap-1.5 text-xs font-medium text-forest/80">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: sr.color }} />
            {sr.name}
          </span>
        ))}
        <span className="ml-auto text-xs text-moss">Highest: {format(max)}</span>
      </div>

      <div className="flex gap-2">
        {/* Scale */}
        <div className="flex h-40 flex-shrink-0 flex-col justify-between pb-px text-right text-[10px] leading-none text-moss" aria-hidden="true">
          <span>{format(max)}</span>
          <span>{format(Math.round(max / 2))}</span>
          <span>0</span>
        </div>

        <div className="min-w-0 flex-1 overflow-x-auto">
          <div className="min-w-[420px]">
            <div className="relative flex h-40 gap-1.5 sm:gap-2">
              {/* Guide lines */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
                <span className="border-t border-dashed border-line" />
                <span className="border-t border-dashed border-line" />
                <span className="border-t border-line" />
              </div>
              {points.map((p, i) => (
                <button
                  key={p.label + p.title}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(i)}
                  aria-label={`${p.title}: ${series.map((sr, k) => `${sr.name} ${format(p.values[k])}`).join(', ')}`}
                  className={`relative z-10 flex min-w-[26px] flex-1 items-end justify-center gap-0.5 rounded-t-md transition-colors ${
                    active === i ? 'bg-orange-50' : 'hover:bg-subtle/70'
                  }`}
                >
                  {p.values.map((v, k) => (
                    <span
                      key={k}
                      className="bz-bar w-2 rounded-t sm:w-3"
                      style={{
                        height: `${(v / max) * 100}%`,
                        minHeight: v > 0 ? 3 : 0,
                        backgroundColor: series[k].color,
                        animationDelay: `${Math.min(i, 12) * 30}ms`,
                      }}
                    />
                  ))}
                </button>
              ))}
            </div>
            <div className="mt-1.5 flex gap-1.5 sm:gap-2">
              {points.map((p) => (
                <span key={p.label + p.title} className="min-w-[26px] flex-1 whitespace-nowrap text-center text-[10px] text-moss">
                  {p.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Details for the selected column */}
      <div className="mt-3 min-h-[2.25rem] rounded-lg bg-subtle/70 px-3 py-2 text-xs text-forest/85" aria-live="polite">
        {activePoint ? (
          <>
            <span className="font-semibold text-forest-900">{activePoint.title}</span>
            {series.map((sr, k) => (
              <span key={sr.name} className="ml-3 inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: sr.color }} />
                {sr.name} {format(activePoint.values[k])}
              </span>
            ))}
          </>
        ) : (
          <span className="text-moss">Hover over or tap a bar to see its details.</span>
        )}
      </div>
    </div>
  );
}
