import { useEffect, useMemo, useState } from 'react';
import Modal from '@/components/Modal';
import LocationPicker from '@/components/LocationPicker';
import type { PickedLocation } from '@/components/LocationPicker';
import { ArrowLeft, Plus, Package, ClipboardList, Store, MapPin, Mail, Phone, Clock, Tag, LogOut, BarChart3, ShieldCheck, Archive, ChevronDown, BookOpen, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useBusinessListings, useBusinessReservations } from '@/hooks/useData';
import { useAuth } from '@/lib/AuthContext';
import type { Business, Listing } from '@/types';
import { Badge } from '@/components/Badge';
import BusinessHeader from '@/components/BusinessHeader';
import BusinessOnboarding, { pickupGuideKey } from '@/components/BusinessOnboarding';
import BusinessResources from '@/components/BusinessResources';
import { ListingFormModal, ListingCard, ListingsToolbar, getListingStatus } from '@/components/ListingForms';
import type { ListingStatusFilter } from '@/components/ListingForms';
import ReservationManagement from '@/components/ReservationManagement';
import BusinessAnalytics from '@/components/BusinessAnalytics';
import { isListingAvailable } from '@/lib/utils';
import '@/styles/business-theme.css';

type Tab = 'listings' | 'reservations' | 'analytics' | 'guide';

export default function BusinessDashboard({
  business,
  onBack,
  onBusinessUpdated,
}: {
  business: Business;
  onBack: () => void;
  onBusinessUpdated?: () => void;
}) {
  const [editLocation, setEditLocation] = useState(false);
  const { signOut } = useAuth();
  const [tab, setTab] = useState<Tab>('listings');
  const [guideSection, setGuideSection] = useState<string | undefined>(undefined);
  const [showForm, setShowForm] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [listingSearch, setListingSearch] = useState('');
  const [listingFilter, setListingFilter] = useState<ListingStatusFilter>('all');
  const { listings, loading, refetch: refetchListings } = useBusinessListings(business.id);
  const { reservations, loading: reservationsLoading, error: reservationsError, refetch: refetchReservations } = useBusinessReservations(business.id);

  // New reservations arrive while the dashboard is open: reload them when this tab is opened,
  // and every 20 seconds while it stays open
  useEffect(() => {
    if (tab !== 'reservations') return;
    refetchReservations();
    const id = window.setInterval(refetchReservations, 20000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const openAdd = () => { setEditing(null); setShowForm(true); };
  const openEdit = (l: Listing) => { setEditing(l); setShowForm(true); };
  const openGuide = (section?: string) => {
    setGuideSection(section);
    setTab('guide');
    window.scrollTo({ top: 0 });
  };

  const handleToggleActive = async (l: Listing) => {
    const { error } = await supabase.from('listings').update({ is_active: !l.is_active }).eq('id', l.id);
    if (error) {
      alert('Could not update this listing. Your business may not be verified or you may not have permission.');
      return;
    }
    refetchListings();
  };

  const handleDelete = async (l: Listing) => {
    if (!confirm(`Delete "${l.meal_name}"? This cannot be undone.`)) return;
    const { error } = await supabase.from('listings').delete().eq('id', l.id);
    if (error) {
      alert(error.message || 'Could not delete this listing. Your business may not be verified or you may not have permission.');
      return;
    }
    refetchListings();
  };

  // Archived items leave the active list but stay in the system (with their reservations and orders)
  const currentListings = useMemo(() => listings.filter((l) => !l.archived_at), [listings]);
  const archivedListings = listings.filter((l) => l.archived_at);
  const idsWithReservations = new Set(reservations.map((r) => r.listing_id));
  // "Active" = what customers can see right now
  const activeListings = currentListings.filter((l) => isListingAvailable(l)).length;

  // Search by food name, then count and filter by status. This only changes what is shown, never the data.
  const searchedListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return q ? currentListings.filter((l) => l.meal_name.toLowerCase().includes(q)) : currentListings;
  }, [currentListings, listingSearch]);
  const statusCounts = useMemo(() => {
    const counts: Record<ListingStatusFilter, number> = { all: searchedListings.length, live: 0, soldout: 0, expired: 0, hidden: 0 };
    searchedListings.forEach((l) => {
      counts[getListingStatus(l)] += 1;
    });
    return counts;
  }, [searchedListings]);
  const visibleListings = searchedListings.filter((l) => listingFilter === 'all' || getListingStatus(l) === listingFilter);

  const runListingAction = async (l: Listing, action: 'archive' | 'restore' | 'relist') => {
    const { error } = await supabase.rpc('manage_listing', { p_listing_id: l.id, p_action: action });
    if (error) {
      alert(error.message || 'Could not update this listing. Your business may not be verified or you may not have permission.');
      return;
    }
    refetchListings();
  };

  const handleArchive = (l: Listing) => {
    if (
      !confirm(
        `Archive "${l.meal_name}"?\n\nIt will be removed from your active listings and from Discover Food. Its reservations and collected orders stay available in the Reservations tab.`
      )
    )
      return;
    runListingAction(l, 'archive');
  };
  const pendingReservations = reservations.filter((r) => r.status === 'pending').length;
  const missingLocation = business.latitude == null;

  return (
    <div className="business-theme min-h-screen">
      <BusinessHeader
        left={
          <button onClick={onBack} className="btn-ghost -ml-2">
            <ArrowLeft size={18} /> <span className="hidden sm:inline">My Businesses</span>
          </button>
        }
        right={
          <button onClick={() => signOut()} className="btn-ghost text-moss hover:text-forest" title="Sign out">
            <LogOut size={16} /> <span className="hidden sm:inline">Sign out</span>
          </button>
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6">
        {/* Business information banner */}
        <section className="bz-surface mb-5 p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-forest text-white shadow-sm ring-4 ring-subtle">
                <Store size={26} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <h1 className="break-words text-2xl font-bold leading-tight text-forest-900">{business.name}</h1>
                  <Badge variant="green"><ShieldCheck size={13} /> Verified</Badge>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2 text-sm">
                  <InfoChip icon={<Tag size={14} />}>{business.business_type}</InfoChip>
                  <InfoChip icon={<MapPin size={14} />}>{business.location}</InfoChip>
                  {business.email && <InfoChip icon={<Mail size={14} />}>{business.email}</InfoChip>}
                  {business.phone && <InfoChip icon={<Phone size={14} />}>{business.phone}</InfoChip>}
                </div>
              </div>
            </div>
            <button
              onClick={() => setEditLocation(true)}
              className={`bz-press w-full lg:w-auto ${missingLocation ? 'btn-accent' : 'btn-secondary'} !px-4 !py-2.5 text-sm`}
            >
              <MapPin size={16} /> {missingLocation ? 'Add map location' : 'Edit map location'}
            </button>
          </div>
        </section>

        {missingLocation && (
          <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-warning-500/25 bg-warning-100 p-3.5 text-sm text-warning-700">
            <MapPin size={18} className="mt-0.5 flex-shrink-0" />
            <p>
              Customers nearby can't find your listings yet. Click "Add map location" above to set your exact location.
            </p>
          </div>
        )}

        <EditLocationModal
          business={business}
          open={editLocation}
          onClose={() => setEditLocation(false)}
          onSaved={() => { setEditLocation(false); onBusinessUpdated?.(); }}
        />

        {/* Stats */}
        <div className="mb-5 grid grid-cols-3 gap-3 sm:gap-4">
          <StatCard icon={<Package size={20} />} label="Active Listings" value={activeListings} />
          <StatCard icon={<ClipboardList size={20} />} label="Total Reservations" value={reservations.length} />
          <StatCard icon={<Clock size={20} />} label="Pending Pickup" value={pendingReservations} />
        </div>

        {/* Setup checklist (only while there is something left to do, or until it is dismissed) */}
        <BusinessOnboarding
          business={business}
          listings={listings}
          reservations={reservations}
          ready={!loading && !reservationsLoading}
          onAddLocation={() => setEditLocation(true)}
          onAddListing={() => { setTab('listings'); openAdd(); }}
          onEditListing={(l) => { setTab('listings'); openEdit(l); }}
          onOpenPickupGuide={() => {
            try {
              window.localStorage.setItem(pickupGuideKey(business.id), '1');
            } catch {
              /* ignore */
            }
            openGuide('how-it-works');
          }}
        />

        {/* Tabs */}
        <div role="tablist" aria-label="Business sections" className="bz-scroll-x mb-6 flex items-stretch border-b border-line">
          <TabButton active={tab === 'listings'} onClick={() => setTab('listings')} icon={<Package size={18} />}>
            Listings
          </TabButton>
          <TabButton
            active={tab === 'reservations'}
            onClick={() => setTab('reservations')}
            icon={<ClipboardList size={18} />}
            badge={pendingReservations}
          >
            Reservations
          </TabButton>
          <TabButton active={tab === 'analytics'} onClick={() => setTab('analytics')} icon={<BarChart3 size={18} />}>
            Impact<span className="hidden sm:inline"> &amp; Performance</span>
          </TabButton>
          <TabButton active={tab === 'guide'} onClick={() => { setGuideSection(undefined); setTab('guide'); }} icon={<BookOpen size={18} />}>
            Guide<span className="hidden sm:inline"> &amp; Resources</span>
          </TabButton>
        </div>

        {/* Tab content */}
        <div key={tab} className="bz-enter" role="tabpanel">
          {tab === 'listings' && (
            <div>
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-forest-900">Food Listings</h2>
                <button onClick={openAdd} className="btn-primary bz-press">
                  <Plus size={18} /> Add Listing
                </button>
              </div>

              {loading ? (
                <div className="text-center py-16">
                  <div role="status" aria-label="Loading listings" className="inline-block w-8 h-8 border-3 border-orange-200 border-t-orange-500 rounded-full animate-spin" />
                </div>
              ) : currentListings.length === 0 ? (
                <div className="card p-8 text-center sm:p-10">
                  <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-subtle text-forest">
                    <Package size={28} />
                  </span>
                  <p className="font-bold text-forest-900">
                    {archivedListings.length > 0 ? 'No active listings.' : 'No listings yet.'}
                  </p>
                  <p className="mx-auto mb-5 mt-1 max-w-sm text-sm text-moss">
                    {archivedListings.length > 0
                      ? 'Add a new item, or restore one from your archive below.'
                      : 'Add your first food item to start selling.'}
                  </p>
                  <button onClick={openAdd} className="btn-primary bz-press">
                    <Plus size={18} /> {archivedListings.length > 0 ? 'Add a Listing' : 'Add Your First Listing'}
                  </button>
                </div>
              ) : (
                <>
                  <ListingsToolbar
                    search={listingSearch}
                    onSearch={setListingSearch}
                    filter={listingFilter}
                    onFilter={setListingFilter}
                    counts={statusCounts}
                  />
                  {visibleListings.length === 0 ? (
                    <div className="card p-8 text-center">
                      <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-subtle text-forest">
                        <Search size={22} />
                      </span>
                      <p className="font-bold text-forest-900">No listings match</p>
                      <p className="mt-1 text-sm text-moss">Try a different name or status.</p>
                      <button
                        onClick={() => { setListingSearch(''); setListingFilter('all'); }}
                        className="btn-secondary bz-press mt-4"
                      >
                        Clear search &amp; filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
                      {visibleListings.map((l) => (
                        <ListingCard
                          key={l.id}
                          listing={l}
                          onEdit={() => openEdit(l)}
                          onToggle={() => handleToggleActive(l)}
                          onDelete={() => handleDelete(l)}
                          onArchive={() => handleArchive(l)}
                          onRelist={() => runListingAction(l, 'relist')}
                          canDelete={!idsWithReservations.has(l.id)}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}

              {archivedListings.length > 0 && (
                <div className="mt-8">
                  <button
                    onClick={() => setShowArchived((v) => !v)}
                    aria-expanded={showArchived}
                    className="flex min-h-[40px] items-center gap-2 text-sm font-semibold text-forest/85 hover:text-forest"
                  >
                    <Archive size={16} /> Archived ({archivedListings.length})
                    <ChevronDown size={16} className={`transition-transform ${showArchived ? 'rotate-180' : ''}`} />
                  </button>
                  <div className="bz-expand" data-open={showArchived}>
                    <div className="bz-expand-inner">
                      <p className="mb-4 mt-1 text-xs text-moss">
                        Archived items are hidden from customers. Their reservations and collected orders stay in the
                        Reservations tab and in your performance numbers.
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
                        {archivedListings.map((l) => (
                          <ListingCard
                            key={l.id}
                            listing={l}
                            archived
                            onEdit={() => openEdit(l)}
                            onToggle={() => handleToggleActive(l)}
                            onDelete={() => handleDelete(l)}
                            onRestore={() => runListingAction(l, 'restore')}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'analytics' && <BusinessAnalytics businessId={business.id} />}

          {tab === 'reservations' && (
            <ReservationManagement
              reservations={reservations}
              businessId={business.id}
              loadError={reservationsError}
              onRefresh={refetchReservations}
            />
          )}

          {tab === 'guide' && <BusinessResources initialSection={guideSection} />}
        </div>
      </div>

      {/* Listing form modal */}
      <ListingFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        businessId={business.id}
        editing={editing}
        onSaved={() => refetchListings()}
      />
    </div>
  );
}

function InfoChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-subtle px-2.5 py-1 text-forest/85">
      <span className="flex-shrink-0 text-moss">{icon}</span>
      <span className="min-w-0 break-words">{children}</span>
    </span>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="bz-surface flex flex-col items-center gap-2 p-3 text-center sm:flex-row sm:gap-4 sm:p-4 sm:text-left">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100 sm:h-11 sm:w-11">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="font-display text-2xl font-bold leading-none text-forest-900 sm:text-3xl">{value}</p>
        <p className="mt-1 text-xs font-medium text-moss sm:text-sm">{label}</p>
      </div>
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
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`bz-tab flex min-h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 border-b-2 -mb-px px-1 py-2 text-center text-[11px] font-semibold leading-tight sm:flex-none sm:flex-row sm:gap-2 sm:px-5 sm:py-3 sm:text-sm sm:leading-normal ${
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

function EditLocationModal({
  business,
  open,
  onClose,
  onSaved,
}: {
  business: Business;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const startingPoint = (): PickedLocation | null =>
    business.latitude != null && business.longitude != null
      ? { lat: business.latitude, lng: business.longitude, address: business.location, placeId: business.place_id ?? null }
      : null;
  const [picked, setPicked] = useState<PickedLocation | null>(startingPoint);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Start from the saved location every time the window is opened
  useEffect(() => {
    if (open) {
      setPicked(startingPoint());
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSave = async () => {
    if (!picked) {
      setError('Please search for your business or tap the map to place the pin first.');
      return;
    }
    if (picked.address.trim().length < 3) {
      setError('Please add your business address under the map.');
      return;
    }
    setSaving(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('update_business_location', {
      p_business_id: business.id,
      p_location: picked.address,
      p_latitude: picked.lat,
      p_longitude: picked.lng,
      p_place_id: picked.placeId,
    });
    setSaving(false);
    if (rpcError) {
      setError(rpcError.message || 'Could not save the location. Please try again.');
      return;
    }
    onSaved();
  };

  return (
    <Modal open={open} onClose={onClose} title="Business location" size="lg">
      <div className="space-y-4">
        <p className="text-sm text-moss">
          Search for your restaurant or café, pick it from the list, and confirm the pin. You can also tap the map to
          place it yourself. Customers nearby will find your listings using this location.
        </p>
        <LocationPicker value={picked} onChange={setPicked} />
        {error && (
          <div className="rounded-xl bg-error-100 border border-error-500/20 p-3">
            <p className="text-sm text-error-700">{error}</p>
          </div>
        )}
        <button onClick={handleSave} disabled={saving} className="btn-primary w-full">
          {saving ? 'Saving…' : 'Save location'}
        </button>
      </div>
    </Modal>
  );
}
