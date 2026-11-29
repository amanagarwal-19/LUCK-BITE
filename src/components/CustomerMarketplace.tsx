import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { MapPin, Clock, Search, SlidersHorizontal, Package, ArrowLeft, ArrowRight, CheckCircle2, ShoppingBag, Store, ClipboardList, User as UserIcon, LogOut, Navigation, Menu, Heart, HelpCircle, Info, ShieldCheck, FileText, X, AlertTriangle } from 'lucide-react';
import { useListings, useNearbyListings } from '@/hooks/useData';
import { supabase } from '@/lib/supabase';
import { getSessionId } from '@/lib/session';
import type { Listing } from '@/types';
import { MEAL_CATEGORIES } from '@/types';
import { Badge } from '@/components/Badge';
import Modal from '@/components/Modal';
import Logo from '@/components/Logo';
import MyReservations from '@/components/MyReservations';
import AuthModal from '@/components/AuthModal';
import AccountPage from '@/components/AccountPage';
import { useAuth } from '@/lib/AuthContext';
import { availabilityText, isListingAvailable } from '@/lib/utils';
import NearbyPanel from '@/components/NearbyPanel';
import PickupQr from '@/components/PickupQr';
import FoodImage from '@/components/FoodImage';
import HowItWorks from '@/components/HowItWorks';
import HoldTimer from '@/components/HoldTimer';
import { useNearbySettings, formatDistance, formatTimeLeft, mapUrl, RADIUS_OPTIONS } from '@/lib/nearby';
import PhoneInput from '@/components/PhoneInput';
import { useFavourites } from '@/hooks/useFavourites';
import { HelpSupportPage, AboutPage, FoodSafetyPage, TermsPrivacyPage } from '@/components/InfoPages';
import { isValidMobile, PHONE_ERROR } from '@/lib/validation';

type CustomerTab = 'marketplace' | 'reservations' | 'account' | 'favourites' | 'help' | 'about' | 'safety' | 'terms';

export default function CustomerMarketplace({ onBack }: { onBack: () => void }) {
  const nearby = useNearbySettings();
  const allListings = useListings();
  const nearbyListings = useNearbyListings(nearby.active ? nearby.coords : null, nearby.radiusKm, nearby.sortBy);
  const { listings: sourceListings, loading, error } = nearby.active ? nearbyListings : allListings;

  // Re-check every 30 seconds, so items that sell out or expire disappear without a page reload
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Customers only ever see items they can still reserve (the database applies the same rule)
  const listings = useMemo(
    () => sourceListings.filter((l) => isListingAvailable(l, nowMs)),
    [sourceListings, nowMs]
  );
  const [tab, setTab] = useState<CustomerTab>('marketplace');
  const [category, setCategory] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [reservationCount, setReservationCount] = useState(0);
  const { user, role, signOut } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const favs = useFavourites(user ? user.id : null);
  const [supportTopic, setSupportTopic] = useState('reservation');

  const openPage = (t: CustomerTab) => {
    setTab(t);
    window.scrollTo(0, 0);
  };

  const filtered = useMemo(() => {
    return listings.filter((l) => {
      if (category !== 'all' && l.category !== category) return false;
      if (maxPrice && l.discounted_price > parseFloat(maxPrice)) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          l.meal_name.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          (l.business?.name.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [listings, category, maxPrice, search]);

  const activeFilterCount = (category !== 'all' ? 1 : 0) + (maxPrice ? 1 : 0);
  // The category chips are always visible, so the Filters button only counts the hidden price limit
  const priceFilterCount = maxPrice ? 1 : 0;
  // Is anything available at all (ignoring the location radius)? Used to word the empty state correctly
  const anythingAvailable = allListings.listings.some((l) => isListingAvailable(l, nowMs));
  const hasSearchOrFilters = activeFilterCount > 0 || search.trim() !== '';
  const nextRadius = RADIUS_OPTIONS.find((r) => r > nearby.radiusKm);
  const clearSearchAndFilters = () => {
    setSearch('');
    setCategory('all');
    setMaxPrice('');
  };

  // Refresh the lists quietly in the background
  const refetchAll = allListings.refetch;
  const refetchNearby = nearbyListings.refetch;
  const refreshListings = useCallback(() => {
    refetchAll({ silent: true });
    if (nearby.active) refetchNearby({ silent: true });
  }, [refetchAll, refetchNearby, nearby.active]);

  // Keep Discover Food fresh: every minute, and whenever the person comes back to this tab
  useEffect(() => {
    const id = window.setInterval(refreshListings, 60000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshListings();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshListings]);

  const handleReservationComplete = () => {
    setReservationCount((c) => c + 1);
    refreshListings();
  };

  return (
    <div className="customer-theme min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-3.5 flex items-center gap-4">
          {!user && (
            <button onClick={onBack} className="btn-ghost -ml-2">
              <ArrowLeft size={18} /> <span className="hidden sm:inline">Home</span>
            </button>
          )}
          <Logo size="sm" />
          <div className="ml-auto flex items-center gap-2">
            <span className={`hidden sm:inline badge ${role === 'business' ? 'bg-ink-900 text-cream-100' : 'bg-orange-100 text-orange-700'}`}>
              {role === 'business' ? 'Business' : 'Customer'}
            </span>
            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button onClick={() => setTab('account')} className="btn-ghost">
                  <UserIcon size={18} />
                  <span className="max-w-[8rem] truncate">
                    {(user.user_metadata?.full_name as string | undefined)?.split(' ')[0] ?? 'Account'}
                  </span>
                </button>
                <button
                  onClick={() => signOut()}
                  className="btn-ghost text-ink-500 hover:text-ink-900"
                  title="Sign out"
                >
                  <LogOut size={16} /> <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <button onClick={() => setAuthOpen(true)} className="btn-primary !px-4 !py-2">
                Sign in
              </button>
            )}
          </div>
        </div>
        {/* Tabs */}
        <div className="max-w-6xl mx-auto px-2 sm:px-8 flex items-stretch border-t border-line">
          <TabButton active={tab === 'marketplace'} onClick={() => setTab('marketplace')} icon={<Package size={18} />}>
            Discover Food
          </TabButton>
          <TabButton
            active={tab === 'reservations'}
            onClick={() => setTab('reservations')}
            icon={<ClipboardList size={18} />}
            badge={reservationCount}
          >
            My Reservations
          </TabButton>
          <TabButton active={tab === 'account'} onClick={() => setTab('account')} icon={<UserIcon size={18} />}>
            My Account
          </TabButton>
          <MoreMenu active={tab} onSelect={openPage} />
        </div>
      </header>

      {tab === 'marketplace' && (
        <>
          <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-5 sm:pt-7 pb-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-forest-900">Discover Food</h1>
            <p className="mt-1 mb-4 text-sm text-moss">
              Discounted surplus food from local businesses, reserved for pickup.
            </p>

            <NearbyPanel nearby={nearby} />

            {/* Search + filter button */}
            <div className="flex gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-moss" />
                <input
                  type="search"
                  aria-label="Search food or businesses"
                  placeholder="Search food or businesses…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input-field !py-3 pl-10"
                />
              </div>
              <button
                onClick={() => setShowFilters((v) => !v)}
                aria-expanded={showFilters}
                aria-controls="price-filter-panel"
                className="btn-secondary lb-press flex-shrink-0 !px-4 !py-3"
              >
                <SlidersHorizontal size={18} /> <span>Filters</span>
                {priceFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1.5 text-[11px] font-bold text-white">
                    {priceFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Price filter (expands smoothly) */}
            <div id="price-filter-panel" className="lb-expand" data-open={showFilters}>
              <div className="lb-expand-inner">
                <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="sm:w-72">
                      <label htmlFor="max-price" className="label-field">Maximum discounted price (₹)</label>
                      <input
                        id="max-price"
                        type="number"
                        min="0"
                        step="0.50"
                        placeholder="No limit"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    {maxPrice && (
                      <button onClick={() => setMaxPrice('')} className="btn-ghost lb-press !text-orange-600">
                        <X size={15} /> Clear price limit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Category chips */}
            <div
              role="group"
              aria-label="Filter by meal category"
              className="lb-scroll-x -mx-4 mt-3 flex gap-2 px-4 pb-1 sm:mx-0 sm:px-0"
            >
              {['all', ...MEAL_CATEGORIES].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    aria-pressed={active}
                    className={`lb-press flex-shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                      active
                        ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                        : 'border-line bg-white text-forest/80 hover:border-orange-300 hover:bg-orange-50 hover:text-forest'
                    }`}
                  >
                    {cat === 'all' ? 'All' : cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Listings */}
          <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-20 pt-2">
            {loading && (
              <div role="status" aria-label="Loading food listings" className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white">
                    <div className="aspect-video animate-pulse bg-subtle" />
                    <div className="space-y-2.5 p-4">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-subtle" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-subtle" />
                      <div className="h-3 w-3/4 animate-pulse rounded bg-subtle" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="card p-6 text-center">
                <p className="text-error-700 font-medium">Couldn't load listings.</p>
                <p className="text-moss text-sm mt-1">{error}</p>
              </div>
            )}

            {!loading && !error && filtered.length === 0 && (
              <EmptyListings
                nearbyActive={nearby.active}
                radiusKm={nearby.radiusKm}
                nextRadius={nextRadius}
                hasAnyListings={listings.length > 0}
                anythingAvailable={anythingAvailable}
                hasSearchOrFilters={hasSearchOrFilters}
                onExpand={() => nextRadius && nearby.setRadiusKm(nextRadius)}
                onShowAll={nearby.showAll}
                onClear={clearSearchAndFilters}
                onOpenSafety={() => openPage('safety')}
              />
            )}

            {!loading && !error && filtered.length > 0 && (
              <>
                <p className="mb-3 text-sm text-moss" aria-live="polite">
                  <span className="font-semibold text-forest">{filtered.length}</span> food item{filtered.length !== 1 ? 's' : ''}
                  {category !== 'all' ? ` in ${category}` : ''}
                  {nearby.active ? ` within ${nearby.radiusKm} km` : ' available'}
                </p>
                <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                  {filtered.map((listing, i) => (
                    <ListingCard
                      key={listing.id}
                      index={i}
                      listing={listing}
                      onClick={() => setSelectedListing(listing)}
                    />
                  ))}
                </div>
                <p className="mt-8 text-center text-xs text-moss">
                  Wondering how listings are checked?{' '}
                  <button onClick={() => openPage('safety')} className="font-semibold text-orange-600 underline-offset-2 hover:underline">
                    Read Food Safety &amp; Trust
                  </button>
                </p>
              </>
            )}
          </div>
        </>
      )}

      {/* Detail + Reservation modal */}
      <ListingDetailModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        onReserved={handleReservationComplete}
        onRequireLogin={() => {
          setSelectedListing(null);
          setAuthOpen(true);
        }}
        isFavourite={selectedListing ? favs.isFavourite(selectedListing.business_id) : false}
        unavailable={
          !!selectedListing &&
          !allListings.loading &&
          !allListings.listings.some((l) => l.id === selectedListing.id && isListingAvailable(l, nowMs))
        }
        onStale={refreshListings}
        onOpenSafety={() => {
          setSelectedListing(null);
          openPage('safety');
        }}
        onToggleFavourite={() => {
          if (!selectedListing) return;
          if (!user) {
            setSelectedListing(null);
            setAuthOpen(true);
            return;
          }
          favs.toggle(selectedListing.business_id);
        }}
      />
      {tab === 'reservations' && (
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-6">
          <MyReservations onSignInClick={() => setAuthOpen(true)} />
        </div>
      )}
            {tab === 'account' && (
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-6">
          <AccountPage onSignInClick={() => setAuthOpen(true)} />
        </div>
      )}
      {tab === 'favourites' && (
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6">
          <FavouritesPage
            signedIn={!!user}
            favs={favs}
            listings={allListings.listings.filter((l) => isListingAvailable(l, nowMs))}
            onOpenListing={setSelectedListing}
            onSignInClick={() => setAuthOpen(true)}
          />
        </div>
      )}
      {tab === 'help' && <HelpSupportPage key={supportTopic} initialTopic={supportTopic} />}
      {tab === 'about' && <AboutPage />}
      {tab === 'safety' && (
        <FoodSafetyPage
          onReportConcern={() => {
            setSupportTopic('food_safety');
            openPage('help');
          }}
        />
      )}
      {tab === 'terms' && <TermsPrivacyPage />}
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        role="customer"
        onOpenTerms={() => {
          setAuthOpen(false);
          openPage('terms');
        }}
      />
    </div>
  );
}

const MENU_GROUPS: { label: string; items: { tab: CustomerTab; label: string; icon: React.ReactNode }[] }[] = [
  {
    label: 'Your space',
    items: [{ tab: 'favourites', label: 'Favourites', icon: <Heart size={16} /> }],
  },
  {
    label: 'Support',
    items: [{ tab: 'help', label: 'Help & Support', icon: <HelpCircle size={16} /> }],
  },
  {
    label: 'About',
    items: [
      { tab: 'about', label: 'About Luck Bite', icon: <Info size={16} /> },
      { tab: 'safety', label: 'Food Safety & Trust', icon: <ShieldCheck size={16} /> },
      { tab: 'terms', label: 'Terms & Privacy', icon: <FileText size={16} /> },
    ],
  },
];
const MENU_ITEMS = MENU_GROUPS.flatMap((g) => g.items);

// The menu button at the far right of the tab bar
function MoreMenu({ active, onSelect }: { active: CustomerTab; onSelect: (t: CustomerTab) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isMenuPage = MENU_ITEMS.some((m) => m.tab === active);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="ml-auto relative flex items-center pl-1">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
        className={`lb-press flex h-11 w-11 items-center justify-center rounded-xl ${
          isMenuPage || open ? 'bg-orange-50 text-orange-600' : 'text-moss hover:bg-subtle hover:text-forest'
        }`}
      >
        <Menu size={20} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-1.5 w-72 max-w-[calc(100vw-1.5rem)] origin-top-right animate-menu-in rounded-2xl border border-line bg-white p-2 shadow-[0_12px_32px_rgba(21,43,30,0.14),0_2px_6px_rgba(21,43,30,0.06)]"
        >
          {MENU_GROUPS.map((group, gi) => (
            <div key={group.label} className={gi > 0 ? 'mt-1.5 border-t border-line pt-1.5' : ''}>
              <p className="px-3 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-moss">{group.label}</p>
              {group.items.map((m) => {
                const isActive = active === m.tab;
                return (
                  <button
                    key={m.tab}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setOpen(false);
                      onSelect(m.tab);
                    }}
                    className={`lb-press relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                      isActive ? 'bg-orange-50 text-orange-700' : 'text-forest-900 hover:bg-subtle'
                    }`}
                  >
                    {isActive && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-orange-500" aria-hidden="true" />}
                    <span className={isActive ? 'text-orange-600' : 'text-moss'}>{m.icon}</span>
                    {m.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FavouritesPage({
  signedIn,
  favs,
  listings,
  onOpenListing,
  onSignInClick,
}: {
  signedIn: boolean;
  favs: ReturnType<typeof useFavourites>;
  listings: Listing[];
  onOpenListing: (l: Listing) => void;
  onSignInClick: () => void;
}) {
  if (!signedIn) {
    return (
      <div className="card p-8 text-center max-w-md mx-auto">
        <Heart size={36} className="mx-auto text-ink-400 mb-3" />
        <h2 className="text-xl font-bold text-ink-900 mb-2">Sign in to see your favourites</h2>
        <p className="text-ink-600 text-sm mb-5">
          Save businesses you like and quickly find their new meals here.
        </p>
        <button onClick={onSignInClick} className="btn-primary">Sign in as Customer</button>
      </div>
    );
  }

  const savedIds = new Set(favs.favourites.map((f) => f.id));
  const fromFavourites = listings.filter((l) => savedIds.has(l.business_id));

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-bold text-ink-900 mb-1">Favourites</h1>
      <p className="text-ink-600 text-sm mb-6">Businesses you saved, and their latest meals.</p>

      {favs.loading && favs.favourites.length === 0 ? (
        <div className="text-center py-16">
          <div className="inline-block w-8 h-8 border-3 border-orange-200 border-t-orange-500 rounded-full animate-spin" />
        </div>
      ) : favs.favourites.length === 0 ? (
        <div className="card p-8 text-center">
          <Heart size={36} className="mx-auto text-ink-400 mb-3" />
          <p className="text-ink-600 font-medium">No favourites yet.</p>
          <p className="text-ink-400 text-sm mt-1">
            Open a meal and tap "Save this business" to add it here.
          </p>
        </div>
      ) : (
        <>
          <h2 className="font-bold text-ink-900 mb-3">New from your favourites</h2>
          {fromFavourites.length === 0 ? (
            <p className="text-sm text-ink-500 mb-8">None of your favourite businesses has meals right now.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
              {fromFavourites.map((l) => (
                <ListingCard key={l.id} listing={l} onClick={() => onOpenListing(l)} />
              ))}
            </div>
          )}

          <h2 className="font-bold text-ink-900 mb-3">Your saved businesses</h2>
          <div className="space-y-3">
            {favs.favourites.map((b) => (
              <div key={b.id} className="card p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-subtle flex items-center justify-center text-moss flex-shrink-0">
                  <Store size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-ink-900 truncate">{b.name}</p>
                  <p className="text-sm text-ink-500 truncate">{b.business_type} · {b.location}</p>
                </div>
                <button onClick={() => favs.toggle(b.id)} className="btn-ghost text-orange-600">
                  <Heart size={16} className="fill-orange-500" /> Remove
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  badge,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 border-b-2 -mb-px px-1.5 py-2 text-center text-[11px] font-semibold leading-tight transition-colors sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:py-3 sm:text-sm sm:leading-normal ${
        active
          ? 'border-orange-500 text-orange-600'
          : 'border-transparent text-moss hover:text-forest'
      }`}
    >
      <span className="relative flex-shrink-0">
        {icon}
        {badge ? (
          <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white sm:hidden">
            {badge}
          </span>
        ) : null}
      </span>
      <span>{children}</span>
      {badge ? (
        <span className="hidden sm:inline-flex badge bg-orange-500 px-1.5 py-0.5 text-[10px] text-white">{badge}</span>
      ) : null}
    </button>
  );
}

function ListingCard({ listing, onClick, index = 0 }: { listing: Listing; onClick: () => void; index?: number }) {
  const discount = listing.original_price > 0
    ? Math.round((1 - listing.discounted_price / listing.original_price) * 100)
    : 0;
  const soldOut = listing.quantity_available <= 0;
  const hasOriginalPrice = listing.original_price > listing.discounted_price;
  const timeLeft = formatTimeLeft(listing.minutes_left);
  const businessName = listing.business?.name ?? 'Business';

  return (
    <button
      onClick={onClick}
      aria-label={`${listing.meal_name} from ${businessName}, ₹${listing.discounted_price.toFixed(2)}. View details`}
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      className={`group flex h-full animate-card-in flex-col overflow-hidden rounded-2xl border border-line bg-white text-left shadow-[0_1px_2px_rgba(21,43,30,0.05),0_2px_10px_rgba(21,43,30,0.05)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_12px_28px_rgba(21,43,30,0.12)] active:translate-y-0 ${
        soldOut ? 'opacity-75' : ''
      }`}
    >
      {/* 16:9 photo (or placeholder) */}
      <div className="relative aspect-video w-full overflow-hidden bg-subtle">
        <FoodImage
          src={listing.photo_url}
          alt={listing.meal_name}
          category={listing.category}
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-forest shadow-sm">
          {listing.category}
        </span>
        {soldOut ? (
          <span className="absolute right-3 top-3 rounded-full bg-error-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            Sold out
          </span>
        ) : discount > 0 ? (
          <span className="absolute right-3 top-3 rounded-full bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            {discount}% off
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[2.75rem] break-words text-[17px] font-bold leading-snug text-forest-900 transition-colors group-hover:text-orange-600">
          {listing.meal_name}
        </h3>
        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm font-medium text-forest/80">
          <Store size={14} className="flex-shrink-0 text-moss" />
          <span className="truncate">{businessName}</span>
        </p>

        <div className="mt-3 space-y-1.5 text-[13px] text-moss">
          <div className="flex min-w-0 items-center gap-2">
            <Clock size={14} className="flex-shrink-0" />
            <span className="truncate">
              {availabilityText(listing)}
              {timeLeft ? ` · ${timeLeft}` : ''}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            {listing.distance_km != null ? (
              <>
                <Navigation size={14} className="flex-shrink-0 text-orange-500" />
                <span className="font-semibold text-orange-600">{formatDistance(listing.distance_km)} away</span>
                <span className="truncate">· {listing.business?.location ?? ''}</span>
              </>
            ) : (
              <>
                <MapPin size={14} className="flex-shrink-0" />
                <span className="truncate">{listing.business?.location ?? '—'}</span>
              </>
            )}
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-2xl font-bold leading-none text-forest-900">
                ₹{listing.discounted_price.toFixed(2)}
              </span>
              {hasOriginalPrice && (
                <span className="text-sm text-moss line-through">₹{listing.original_price.toFixed(2)}</span>
              )}
            </div>
          </div>
          <span
            className={`inline-flex flex-shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold ${
              soldOut ? 'bg-subtle text-moss' : 'bg-green-50 text-forest'
            }`}
          >
            {soldOut ? 'Unavailable' : `${listing.quantity_available} left`}
          </span>
        </div>
      </div>
    </button>
  );
}

// Shown when no food items can be listed for the current view
function EmptyListings({
  nearbyActive,
  radiusKm,
  nextRadius,
  hasAnyListings,
  anythingAvailable,
  hasSearchOrFilters,
  onExpand,
  onShowAll,
  onClear,
  onOpenSafety,
}: {
  nearbyActive: boolean;
  radiusKm: number;
  nextRadius: number | undefined;
  hasAnyListings: boolean;
  anythingAvailable: boolean;
  hasSearchOrFilters: boolean;
  onExpand: () => void;
  onShowAll: () => void;
  onClear: () => void;
  onOpenSafety: () => void;
}) {
  // Items exist, but the search or filters hide all of them
  const hiddenByFilters = hasAnyListings && hasSearchOrFilters;
  // Items exist somewhere, but not within the chosen radius
  const noneNearby = !hiddenByFilters && nearbyActive && anythingAvailable;

  let title: string;
  let text: string;
  if (hiddenByFilters) {
    title = 'No food items match your search';
    text = 'Try a different search, or clear your filters to see everything available.';
  } else if (noneNearby) {
    title = 'No food listings nearby right now';
    text = `Nothing is available within ${radiusKm} km at the moment. Try a wider radius, or view everything that's available.`;
  } else {
    title = 'No food is available right now';
    text = 'There are currently no available items. Businesses add surplus food throughout the day, so please check back soon.';
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-white px-5 py-9 text-center shadow-[0_1px_2px_rgba(21,43,30,0.04),0_4px_16px_rgba(21,43,30,0.05)] sm:px-10 sm:py-12">
      <svg viewBox="0 0 120 96" className="mx-auto mb-4 h-24 w-auto" role="img" aria-hidden="true">
        <ellipse cx="60" cy="86" rx="40" ry="5" fill="#F0EFE8" />
        <circle cx="60" cy="48" r="34" fill="#F0EFE8" />
        <circle cx="60" cy="48" r="27" fill="#FFFFFF" stroke="#D6D4CB" strokeWidth="2" />
        <circle cx="60" cy="48" r="17" fill="none" stroke="#E4E2DA" strokeWidth="2" />
        <path d="M22 26v18a4 4 0 0 0 4 4v22" stroke="#1F3D2B" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M18 26v12M26 26v12" stroke="#1F3D2B" strokeWidth="3" strokeLinecap="round" />
        <path d="M98 26c-5 4-6 12-6 20h6v24" stroke="#1F3D2B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="92" cy="16" r="4" fill="#F97316" />
      </svg>
      <h2 className="font-display text-xl font-bold text-forest-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-moss">{text}</p>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {hiddenByFilters ? (
          <button onClick={onClear} className="btn-primary lb-press">Clear search &amp; filters</button>
        ) : noneNearby ? (
          <>
            {nextRadius ? (
              <button onClick={onExpand} className="btn-primary lb-press">Expand to {nextRadius} km</button>
            ) : (
              <p className="text-xs text-moss">You're already searching {radiusKm} km around you.</p>
            )}
            <button onClick={onShowAll} className="btn-secondary lb-press">Show all listings</button>
          </>
        ) : nearbyActive ? (
          <button onClick={onShowAll} className="btn-secondary lb-press">Show all listings</button>
        ) : null}
      </div>

      {!hiddenByFilters && (
        <div className="mt-8 border-t border-line pt-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-moss">How Luck Bite works</p>
          <HowItWorks />
          <button
            onClick={onOpenSafety}
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline"
          >
            Food Safety &amp; Trust <ArrowRight size={12} />
          </button>
        </div>
      )}
    </div>
  );
}

function ListingDetailModal({
  listing,
  onClose,
  onReserved,
  onRequireLogin,
  isFavourite,
  onToggleFavourite,
  unavailable = false,
  onStale,
  onOpenSafety,
}: {
  listing: Listing | null;
  onClose: () => void;
  onReserved: () => void;
  onRequireLogin: () => void;
  isFavourite: boolean;
  onToggleFavourite: () => void;
  // True when the list no longer contains this item (sold out, archived or expired)
  unavailable?: boolean;
  onStale?: () => void;
  onOpenSafety?: () => void;
}) {
  const { user } = useAuth();
  const [profilePhone, setProfilePhone] = useState('');

  // The phone number saved on the customer's account (used to pre-fill the form)
  useEffect(() => {
    if (!user) {
      setProfilePhone('');
      return;
    }
    supabase
      .from('user_profiles')
      .select('phone')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => setProfilePhone(data?.phone ?? ''));
  }, [user]);
  const [step, setStep] = useState<'detail' | 'form' | 'confirm'>('detail');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reservation, setReservation] = useState<{ id: string; code: string; holdUntil: string | null } | null>(null);

  const reset = () => {
    setStep('detail');
    setName('');
    setPhone('');
    setQuantity(1);
    setSubmitError(null);
    setReservation(null);
  };

  const handleClose = () => {
    onClose();
    setTimeout(reset, 200);
  };

    const handleReserve = async () => {
    if (!listing) return;
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!name.trim()) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (!isValidMobile(phone)) {
      setSubmitError(PHONE_ERROR);
      return;
    }
    if (quantity < 1 || quantity > listing.quantity_available) {
      setSubmitError(`Quantity must be between 1 and ${listing.quantity_available}.`);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const { data, error } = await supabase.rpc('reserve_listing', {
      p_listing_id: listing.id,
      p_customer_name: name.trim(),
      p_customer_phone: phone.trim(),
      p_quantity: quantity,
      p_session_id: getSessionId(),
    });

    if (error || !data) {
      setSubmitError(error?.message || 'Something went wrong creating your reservation. Please try again.');
      setSubmitting(false);
      // The item may have sold out or expired while this page was open: refresh the list
      onStale?.();
      return;
    }

    setReservation({ id: data.id, code: data.pickup_code, holdUntil: data.hold_until ?? null });
    setStep('confirm');
    setSubmitting(false);
    onReserved();
  };

  if (!listing) return null;

  const discount = listing.original_price > 0
    ? Math.round((1 - listing.discounted_price / listing.original_price) * 100)
    : 0;
  const soldOut = listing.quantity_available <= 0;
  const hasOriginalPrice = listing.original_price > listing.discounted_price;
  const total = (listing.discounted_price * quantity).toFixed(2);
  const timeLeft = formatTimeLeft(listing.minutes_left);

  return (
    <Modal open={!!listing} onClose={handleClose} size="md">
      {step === 'detail' && (
        <div>
          {/* Actual photo (or placeholder) */}
          <div className="relative mb-4 aspect-video w-full overflow-hidden rounded-2xl bg-subtle">
            <FoodImage
              src={listing.photo_url}
              alt={listing.meal_name}
              category={listing.category}
              large
            />
            {soldOut ? (
              <span className="absolute right-3 top-3 rounded-full bg-error-700 px-3 py-1 text-xs font-bold text-white shadow-sm">Sold out</span>
            ) : discount > 0 ? (
              <span className="absolute right-3 top-3 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white shadow-sm">{discount}% off</span>
            ) : null}
          </div>

          <div className="mb-2 flex flex-wrap gap-2">
            <Badge variant="orange">{listing.category}</Badge>
            <Badge variant="neutral">{listing.quantity_available} available</Badge>
          </div>

          <h2 className="font-display text-2xl font-bold leading-tight text-forest-900">{listing.meal_name}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-forest/80">
              <Store size={15} className="text-moss" /> {listing.business?.name ?? 'Business'}
            </p>
            <button
              onClick={onToggleFavourite}
              className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-orange-600 hover:underline"
            >
              <Heart size={15} className={isFavourite ? 'fill-orange-500 text-orange-500' : ''} />
              {isFavourite ? 'Saved to favourites' : 'Save this business'}
            </button>
          </div>

          {/* Price */}
          <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl bg-subtle px-4 py-3.5">
            <div>
              <div className="flex flex-wrap items-baseline gap-x-2.5">
                <span className="font-display text-3xl font-bold leading-none text-forest-900">
                  ₹{listing.discounted_price.toFixed(2)}
                </span>
                {hasOriginalPrice && (
                  <span className="text-base text-moss line-through">₹{listing.original_price.toFixed(2)}</span>
                )}
              </div>
              <p className="mt-1 text-xs text-moss">per item</p>
            </div>
            {hasOriginalPrice && discount > 0 && (
              <p className="text-right text-xs font-semibold text-green-600">
                You save ₹{(listing.original_price - listing.discounted_price).toFixed(2)} per item
              </p>
            )}
          </div>

          {/* Key facts */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InfoRow
              icon={<Clock size={16} />}
              label="Collection window"
              value={`${availabilityText(listing)}${timeLeft ? ` · ${timeLeft}` : ''}`}
            />
            <InfoRow
              icon={<Package size={16} />}
              label="Quantity available"
              value={`${listing.quantity_available} item${listing.quantity_available !== 1 ? 's' : ''}`}
            />
            <InfoRow
              icon={<MapPin size={16} />}
              label="Location"
              value={listing.business?.location ?? '—'}
              extra={
                listing.business?.latitude != null && listing.business?.longitude != null ? (
                  <a
                    href={mapUrl(listing.business.latitude, listing.business.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline"
                  >
                    <Navigation size={12} /> View on map
                  </a>
                ) : null
              }
            />
            <InfoRow icon={<Store size={16} />} label="Business type" value={listing.business?.business_type ?? '—'} />
          </div>

          {listing.description && (
            <div className="mt-5">
              <h3 className="mb-1 font-sans text-xs font-bold uppercase tracking-wide text-moss">About this item</h3>
              <p className="text-sm leading-relaxed text-forest-900/85">{listing.description}</p>
            </div>
          )}

          {/* Allergen and storage information: shown before the customer reserves */}
          <div className="mt-5 rounded-2xl border border-warning-500/25 bg-warning-100/60 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-warning-700">
              <AlertTriangle size={16} /> Allergen &amp; storage info
            </p>
            {listing.allergen_info ? (
              <p className="mt-1.5 text-sm leading-relaxed text-forest-900/85">{listing.allergen_info}</p>
            ) : (
              <p className="mt-1.5 text-sm leading-relaxed text-forest-900/75">
                The business hasn't provided allergen or storage information for this item. If you have an allergy,
                please ask the business directly before eating.
              </p>
            )}
            {onOpenSafety && (
              <button
                onClick={onOpenSafety}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:underline"
              >
                Food Safety &amp; Trust <ArrowRight size={12} />
              </button>
            )}
          </div>

          {/* Reservation action stays within reach on small screens */}
          <div className="sticky bottom-0 -mx-6 -mb-5 mt-5 border-t border-line bg-white/95 px-6 pb-4 pt-4 backdrop-blur">
            <button
              onClick={() => {
                if (!user) {
                  onRequireLogin();
                  return;
                }
                setName((n) => n || ((user.user_metadata?.full_name as string | undefined) ?? ''));
                setPhone((p) => p || profilePhone);
                setStep('form');
                setSubmitError(null);
              }}
              disabled={soldOut || unavailable}
              className="btn-primary lb-press w-full"
            >
              <ShoppingBag size={20} />
              {soldOut ? 'Sold Out' : unavailable ? 'No longer available' : user ? 'Reserve This Item' : 'Sign in to reserve'}
            </button>
            {unavailable && !soldOut && (
              <p className="mt-3 rounded-xl border border-warning-500/20 bg-warning-100/60 px-3.5 py-2.5 text-center text-sm text-warning-700">
                This item is no longer available. It may have sold out or its pickup time has passed.
              </p>
            )}
            <p className="mt-2.5 text-center text-xs text-moss">
              Demo only — no real payment or phone verification will occur.
            </p>
          </div>
        </div>
      )}

      {step === 'form' && (
        <div>
          <button onClick={() => setStep('detail')} className="btn-ghost lb-press -ml-2 mb-4">
            <ArrowLeft size={16} /> Back to details
          </button>

          <div className="mb-5 flex items-center gap-3">
            <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-subtle">
              <FoodImage src={listing.photo_url} alt={listing.meal_name} category={listing.category} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold leading-tight text-forest-900">Reserve your item</h2>
              <p className="mt-0.5 truncate text-sm text-moss">
                {listing.meal_name} — ₹{listing.discounted_price.toFixed(2)} per item
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="reserve-name" className="label-field">Your Name</label>
              <input
                id="reserve-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Smith"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Phone Number</label>
              <PhoneInput value={phone} onChange={setPhone} />
              <p className="mt-1 text-xs text-moss">
                10 digits, numbers only. The business may call you about your pickup. No SMS is sent in this demo.
              </p>
            </div>
            <div>
              <label className="label-field">Quantity (max {listing.quantity_available})</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="lb-press h-10 w-10 rounded-xl border border-[#D6D4CB] bg-white font-bold text-forest hover:bg-subtle"
                >
                  −
                </button>
                <span className="w-8 text-center text-xl font-bold text-forest-900" aria-live="polite">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(listing.quantity_available, q + 1))}
                  aria-label="Increase quantity"
                  className="lb-press h-10 w-10 rounded-xl border border-[#D6D4CB] bg-white font-bold text-forest hover:bg-subtle"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {submitError && (
            <div role="alert" className="mt-4 rounded-xl border border-error-500/20 bg-error-100 p-3">
              <p className="text-sm text-error-700">{submitError}</p>
            </div>
          )}

          <div className="mt-6 rounded-2xl bg-subtle p-4">
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="text-forest/80">{quantity} × ₹{listing.discounted_price.toFixed(2)}</span>
              <span className="font-bold text-forest-900">₹{total}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-moss">Original: {quantity} × ₹{listing.original_price.toFixed(2)}</span>
              <span className="font-semibold text-green-600">You save ₹{((listing.original_price - listing.discounted_price) * quantity).toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={handleReserve}
            disabled={submitting}
            className="btn-primary lb-press mt-5 w-full"
          >
            {submitting ? 'Reserving…' : 'Confirm Reservation'}
          </button>
        </div>
      )}

      {step === 'confirm' && reservation && (
        <div className="text-center">
          <div className="relative mx-auto mb-4 h-16 w-16">
            <span className="absolute inset-0 animate-scale-in rounded-full bg-green-100" />
            <span className="absolute inset-0 flex animate-scale-in items-center justify-center" style={{ animationDelay: '120ms' }}>
              <CheckCircle2 size={36} className="text-green-600" />
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-forest-900 mb-1">Reservation Confirmed!</h2>
          <p className="mb-6 text-sm text-moss">
            Your item has been reserved. Show your pickup code at collection.
          </p>

          {reservation.holdUntil && (
            <div className="mb-5 text-left">
              <HoldTimer holdUntil={reservation.holdUntil} />
              <p className="mt-2 text-xs text-moss">
                Please collect within 1 hour. If it is not collected in time, the reservation is cancelled
                automatically and the item goes back on offer.
              </p>
            </div>
          )}

          <div className="mb-5 rounded-2xl border border-dashed border-orange-300 bg-orange-50/60 p-5">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-moss">Pickup Code</p>
            <p className="mb-3 font-display text-3xl font-bold tracking-[0.18em] text-forest-900">{reservation.code}</p>
            <div className="mb-4">
              <PickupQr code={reservation.code} size={150} />
              <p className="mt-2 text-xs text-moss">Show this QR code (or the code above) when you collect.</p>
            </div>

            <div className="space-y-2 border-t border-orange-200 pt-4 text-left text-sm">
              <ConfirmRow label="Reference" value={reservation.id.slice(0, 8).toUpperCase()} />
              <ConfirmRow label="Meal" value={listing.meal_name} />
              <ConfirmRow label="Business" value={listing.business?.name ?? '—'} />
              <ConfirmRow label="Quantity" value={`${quantity} item${quantity !== 1 ? 's' : ''}`} />
              <ConfirmRow label="Total" value={`₹${total}`} />
              <ConfirmRow label="Pickup" value={availabilityText(listing)} />
              <ConfirmRow label="Location" value={listing.business?.location ?? '—'} />
            </div>
          </div>

          <div className="mb-5 rounded-xl border border-warning-500/20 bg-warning-100/60 p-3">
            <p className="text-xs leading-relaxed text-warning-700">
              This is a demonstration reservation. No payment has been processed and no SMS
              verification has been sent. The pickup code is for demo purposes only.
            </p>
          </div>

          <button onClick={handleClose} className="btn-primary lb-press w-full">
            Done — Back to Discover Food
          </button>
        </div>
      )}
    </Modal>
  );
}

function InfoRow({
  icon,
  label,
  value,
  extra,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-line px-3.5 py-2.5">
      <div className="flex items-center gap-1.5 text-moss">
        {icon}
        <span className="text-[11px] font-bold uppercase tracking-wide">{label}</span>
      </div>
      <span className="break-words text-sm font-medium text-forest-900">{value}</span>
      {extra}
    </div>
  );
}

function ConfirmRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-moss">{label}</span>
      <span className="text-right font-semibold text-forest-900">{value}</span>
    </div>
  );
}
