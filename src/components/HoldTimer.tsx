import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';

const pad = (n: number) => String(n).padStart(2, '0');

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

// A live countdown to the end of a reservation's 1-hour hold.
// The server cancels the reservation when the time is up; this only shows the time left.
export default function HoldTimer({
  holdUntil,
  onExpire,
  label = 'Collect within',
}: {
  holdUntil: string;
  onExpire?: () => void;
  label?: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  const firedRef = useRef(false);
  const end = new Date(holdUntil).getTime();
  const remaining = end - now;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Tell the page once, when the time runs out, so it can reload the reservation
  useEffect(() => {
    if (remaining <= 0 && !firedRef.current) {
      firedRef.current = true;
      onExpire?.();
    }
  }, [remaining, onExpire]);

  if (Number.isNaN(end)) return null;

  if (remaining <= 0) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-ink-900/10 bg-cream-200/60 px-3.5 py-2.5 text-sm text-ink-600">
        <Timer size={16} className="flex-shrink-0" />
        <span>Time is up. This reservation is being cancelled.</span>
      </div>
    );
  }

  const urgent = remaining <= 10 * 60 * 1000;
  const byTime = new Date(end).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
        urgent
          ? 'border-error-500/30 bg-error-100/60 text-error-700'
          : 'border-orange-200 bg-orange-50 text-orange-800'
      }`}
      role="timer"
      aria-live="off"
    >
      <Timer size={18} className="flex-shrink-0" />
      <span className="min-w-0">
        {label}{' '}
        <span className="font-bold tabular-nums text-base">{formatRemaining(remaining)}</span>
        <span className="text-xs opacity-80"> · by {byTime}</span>
      </span>
    </div>
  );
}
