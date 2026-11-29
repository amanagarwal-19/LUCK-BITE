import { useState } from 'react';
import { LocateFixed, MapPin, AlertCircle, ChevronDown, ShieldCheck } from 'lucide-react';
import { RADIUS_OPTIONS } from '@/lib/nearby';
import type { NearbySettings } from '@/lib/nearby';

export default function NearbyPanel({ nearby }: { nearby: NearbySettings }) {
  const [showPrivacy, setShowPrivacy] = useState(false);

  const message =
    nearby.status === 'denied'
      ? 'Location permission was blocked. Allow location for this site in your browser settings, then try again. You can still browse all listings below.'
      : nearby.status === 'unavailable'
      ? "We couldn't find your location. Please try again."
      : nearby.status === 'unsupported'
      ? "Your browser doesn't support location sharing."
      : null;

  const errorBox = message && (
    <p
      role="alert"
      className="mt-3 flex items-start gap-2 rounded-xl border border-error-500/20 bg-error-100/60 px-3 py-2 text-sm text-error-700"
    >
      <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {message}
    </p>
  );

  // ── Location is off: one compact card with a single primary action ──
  if (!nearby.active) {
    return (
      <div className="card mb-4 p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
              <MapPin size={20} />
            </span>
            <div className="min-w-0">
              <h2 className="font-sans text-[15px] font-bold leading-tight text-forest-900">Find food near you</h2>
              <p className="mt-0.5 text-sm text-moss">Share your location to see listings close by.</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-shrink-0 sm:items-center">
            <button
              onClick={nearby.requestLocation}
              disabled={nearby.status === 'locating'}
              className="btn-primary lb-press !py-2.5 text-sm"
            >
              <LocateFixed size={16} /> {nearby.status === 'locating' ? 'Finding you…' : 'Use my location'}
            </button>
            {nearby.coords && (
              <button onClick={nearby.showNearby} className="btn-ghost lb-press text-sm !text-orange-600">
                Show nearby again
              </button>
            )}
          </div>
        </div>

        <button
          onClick={() => setShowPrivacy((v) => !v)}
          aria-expanded={showPrivacy}
          aria-controls="nearby-privacy"
          className="mt-2.5 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-moss hover:text-forest"
        >
          <ShieldCheck size={13} /> How is my location used?
          <ChevronDown size={13} className={`transition-transform ${showPrivacy ? 'rotate-180' : ''}`} />
        </button>
        {showPrivacy && (
          <p id="nearby-privacy" className="mt-1.5 text-xs leading-relaxed text-moss">
            It's only used to find nearby food and is saved in your browser, not on your profile.
          </p>
        )}
        {errorBox}
      </div>
    );
  }

  // ── Location is on: active state, radius and sort in one compact card ──
  return (
    <div className="card mb-4 p-3.5 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-green-50 text-forest ring-1 ring-green-100">
            <MapPin size={20} />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-500" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-sans text-[15px] font-bold leading-tight text-forest-900">Showing food near you</h2>
            <p className="mt-0.5 text-sm text-moss">
              Within <span className="font-semibold text-forest">{nearby.radiusKm} km</span> of your location
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={nearby.requestLocation}
            disabled={nearby.status === 'locating'}
            className="btn-secondary lb-press !px-3 !py-2 text-sm"
          >
            <LocateFixed size={15} /> {nearby.status === 'locating' ? 'Updating…' : 'Update my location'}
          </button>
          <button onClick={nearby.showAll} className="btn-ghost lb-press text-sm !text-orange-600">
            Show all listings
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex items-center gap-3">
          <span id="nearby-radius-label" className="text-xs font-semibold uppercase tracking-wide text-moss">
            Radius
          </span>
          <div
            role="radiogroup"
            aria-labelledby="nearby-radius-label"
            className="inline-flex rounded-xl bg-subtle p-1"
          >
            {RADIUS_OPTIONS.map((r) => {
              const selected = nearby.radiusKm === r;
              return (
                <button
                  key={r}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => nearby.setRadiusKm(r)}
                  className={`lb-press min-h-[36px] min-w-[52px] rounded-lg px-3 text-sm font-semibold ${
                    selected
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-forest/70 hover:bg-white hover:text-forest'
                  }`}
                >
                  {r} km
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-3 sm:ml-auto">
          <label htmlFor="nearby-sort" className="text-xs font-semibold uppercase tracking-wide text-moss">
            Sort
          </label>
          <select
            id="nearby-sort"
            value={nearby.sortBy}
            onChange={(e) => nearby.setSortBy(e.target.value === 'time' ? 'time' : 'distance')}
            className="input-field !w-auto min-w-0 flex-1 !py-2 text-sm sm:flex-none"
          >
            <option value="distance">Nearest first</option>
            <option value="time">Collection ending soonest</option>
          </select>
        </div>
      </div>

      {errorBox}
    </div>
  );
}
