import { useEffect, useRef, useState } from 'react';
import {
  ShoppingBag,
  Store,
  ArrowRight,
  Leaf,
  ShieldCheck,
  TrendingUp,
  Clock,
  CheckCircle2,
  Utensils,
  Heart,
  Package,
  Users,
  ExternalLink,
  Sparkles,
  Layers,
  Compass,
} from 'lucide-react';
import Logo from '@/components/Logo';

/* ────────────────────────────────────────────────────────
   Scroll-reveal hook
   ──────────────────────────────────────────────────────── */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      el.classList.add('sr-visible');
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('sr-visible');
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

function RevealSection({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`sr-section ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   MAIN LANDING PAGE
   ──────────────────────────────────────────────────────── */
export default function LandingPage({
  onSelectCustomer,
  onSelectBusiness,
}: {
  onSelectCustomer: () => void;
  onSelectBusiness: () => void;
}) {
  return (
    <div className="min-h-screen bg-sand text-forest overflow-x-hidden relative">
      {/* Ambient background glowing orbs with lively animation */}
      <div className="glow-orb top-[-50px] left-[5%] w-[500px] h-[500px] bg-forest/15 animate-float-slow" />
      <div className="glow-orb top-[30%] right-[-50px] w-[600px] h-[600px] bg-purple-500/15 animate-float-delayed" />
      <div className="glow-orb top-[70%] left-[-100px] w-[550px] h-[550px] bg-forest/10 animate-float-slow" />

      {/* ──────── NAVIGATION ──────── */}
      <nav className="sticky top-0 z-50 bg-sand/90 backdrop-blur-xl border-b border-forest/15 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 py-4 flex items-center justify-between">
          <Logo size="lg" />
          <div className="flex items-center gap-3">
            <button
              onClick={onSelectCustomer}
              className="btn-ghost text-sm hidden sm:inline-flex"
            >
              Explore Food
            </button>
            <button
              onClick={onSelectBusiness}
              className="btn-primary text-sm !py-2.5 !px-5"
            >
              <Store size={16} />
              List Your Food
            </button>
          </div>
        </div>
      </nav>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         HERO SECTION — Spatial UI with Enhanced Animations
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative pt-16 pb-24 sm:pt-24 sm:pb-36 px-6 sm:px-10">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column — Copy & CTAs */}
            <div className="lg:col-span-7 text-left space-y-8 z-10">
              <RevealSection>
                <div className="inline-flex items-center gap-2 rounded-full bg-forest/10 border border-forest/20 px-4 py-2 text-xs sm:text-sm font-semibold text-forest shadow-sm animate-pulse">
                  <Sparkles size={16} className="text-purple-600" />
                  Turning Safe Surplus into Affordable Meals
                </div>
              </RevealSection>

              <RevealSection delay={100}>
                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-display font-bold leading-[1.08] text-forest">
                  Good Food Shouldn't <br />
                  <span className="text-purple-600 underline decoration-purple-500/40 underline-offset-8">
                    Go to Waste.
                  </span>
                </h1>
              </RevealSection>

              <RevealSection delay={200}>
                <p className="text-lg sm:text-xl text-forest/85 leading-relaxed max-w-2xl font-normal">
                  Discover quality surplus food from nearby food businesses at more
                  affordable prices. A digital marketplace connecting food outlets
                  with customers looking for responsible value.
                </p>
              </RevealSection>

              <RevealSection delay={300}>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                  <button
                    onClick={onSelectCustomer}
                    className="btn-primary text-base !py-4 !px-8 group shadow-spatial hover:scale-[1.02] transition-transform"
                  >
                    <ShoppingBag size={20} />
                    Explore Food
                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1.5 text-purple-400"
                    />
                  </button>
                  <button
                    onClick={onSelectBusiness}
                    className="btn-secondary text-base !py-4 !px-8 group hover:scale-[1.02] transition-transform"
                  >
                    <Store size={20} />
                    List Your Food
                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1.5"
                    />
                  </button>
                </div>
              </RevealSection>

              <RevealSection delay={400}>
                <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-semibold text-forest/75 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-purple-600" />
                    <span>Verified Outlets</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-purple-600" />
                    <span>Secure Pickup Codes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-purple-600" />
                    <span>Zero In-App Fees</span>
                  </div>
                </div>
              </RevealSection>
            </div>

            {/* Right Column — Spatial UI Composition with Animated Floating Cards */}
            <div className="lg:col-span-5 relative">
              <RevealSection delay={200}>
                <div className="relative w-full aspect-square max-w-md mx-auto">
                  {/* Background gradient frame with glowing ring */}
                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-forest/20 via-purple-500/15 to-forest/10 p-1 border border-forest/25 shadow-spatial backdrop-blur-2xl animate-pulse-glow">
                    <div className="w-full h-full rounded-[22px] bg-sand/90 p-6 flex flex-col justify-between overflow-hidden relative">

                      {/* Floating Card 1: Restaurant/Bakery */}
                      <div className="animate-float-slow absolute top-6 left-6 right-6 card p-4 border border-forest/15 bg-sand shadow-card z-20 hover:scale-[1.02] transition-transform">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-forest text-sand flex items-center justify-center font-bold shadow-md">
                            <Store size={20} />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-purple-600 uppercase tracking-wide">Verified Outlet</div>
                            <div className="font-display font-bold text-forest">Artisan Bakery &amp; Cafe</div>
                          </div>
                          <div className="ml-auto text-xs font-bold badge bg-forest/10 text-forest">
                            0.4 km
                          </div>
                        </div>
                      </div>

                      {/* Connecting line illustration with electric purple pulse */}
                      <div className="absolute top-28 bottom-28 left-1/2 -translate-x-1/2 w-1 bg-gradient-to-b from-purple-500 via-forest/40 to-purple-500 z-10 rounded-full">
                        <div className="absolute top-1/2 -translate-y-1/2 -left-2 w-5 h-5 rounded-full bg-purple-600 animate-ping opacity-75" />
                        <div className="absolute top-1/2 -translate-y-1/2 -left-1 w-3 h-3 rounded-full bg-sand border-2 border-purple-600" />
                      </div>

                      {/* Floating Card 2: Food Listing with Price Comparison */}
                      <div className="animate-float-delayed absolute bottom-6 left-6 right-6 card p-5 border border-forest/25 bg-forest text-sand shadow-warm z-20 hover:scale-[1.02] transition-transform">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <span className="badge bg-purple-500 text-white text-[10px] uppercase mb-1 font-bold">
                              Surplus Special
                            </span>
                            <div className="font-display font-bold text-lg text-sand">
                              Assorted Evening Pastry Box
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs line-through text-sand/60">₹300</div>
                            <div className="text-xl font-bold text-gold">₹150</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs text-sand/90 pt-3 border-t border-sand/15">
                          <span className="flex items-center gap-1 font-medium">
                            <Clock size={13} className="text-purple-400" /> Collect by 9:30 PM
                          </span>
                          <span className="font-bold text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full">
                            4 portions left
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              </RevealSection>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         CENTRAL PROBLEM LUCK BITE SOLVES
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-24 bg-forest text-sand relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04]" aria-hidden="true">
          <div
            className="w-full h-full"
            style={{
              backgroundImage:
                'radial-gradient(circle at 2px 2px, #e8dcc4 1px, transparent 0)',
              backgroundSize: '36px 36px',
            }}
          />
        </div>

        <div className="max-w-7xl mx-auto px-6 sm:px-10 relative z-10">
          <RevealSection>
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="inline-block text-xs font-semibold text-purple-400 uppercase tracking-widest mb-3">
                Market Dynamics
              </span>
              <h2 className="text-3xl sm:text-5xl font-display font-bold text-sand mb-6">
                A mismatch hiding in plain sight.
              </h2>
              <p className="text-lg text-sand/80 leading-relaxed">
                Modern food retail operates on expected demand. When reality differs,
                valuable resources require a smarter bridge.
              </p>
            </div>
          </RevealSection>

          <div className="grid md:grid-cols-3 gap-8">
            <RevealSection delay={100}>
              <div className="rounded-2xl bg-sand/5 border border-sand/10 p-8 hover:bg-sand/15 hover:border-purple-500/40 transition-all h-full flex flex-col justify-between group shadow-lg">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold mb-6 text-lg group-hover:scale-110 transition-transform">
                    01
                  </div>
                  <h3 className="text-xl font-bold text-sand mb-3">Food Businesses</h3>
                  <p className="text-sand/75 text-sm leading-relaxed">
                    Restaurants, bakeries and cafes prepare items based on demand forecasts.
                    Unsold surplus at closing time reduces the revenue they can recover from fresh inventory.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-sand/10 text-xs font-semibold text-purple-300">
                  Value recovery challenge
                </div>
              </div>
            </RevealSection>

            <RevealSection delay={200}>
              <div className="rounded-2xl bg-sand/5 border border-sand/10 p-8 hover:bg-sand/15 hover:border-purple-500/40 transition-all h-full flex flex-col justify-between group shadow-lg">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold mb-6 text-lg group-hover:scale-110 transition-transform">
                    02
                  </div>
                  <h3 className="text-xl font-bold text-sand mb-3">Customers</h3>
                  <p className="text-sand/75 text-sm leading-relaxed">
                    Many students, professionals and budget-conscious individuals look for quality,
                    affordable meals and clear, transparent information on items, pricing and collection times.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-sand/10 text-xs font-semibold text-purple-300">
                  Affordable accessibility
                </div>
              </div>
            </RevealSection>

            <RevealSection delay={300}>
              <div className="rounded-2xl bg-sand/10 border border-purple-500/50 p-8 shadow-spatial transition-all h-full flex flex-col justify-between group">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold mb-6 text-lg shadow-lg group-hover:scale-110 transition-transform">
                    03
                  </div>
                  <h3 className="text-xl font-bold text-sand mb-3">The Missing Connection</h3>
                  <p className="text-sand/85 text-sm leading-relaxed">
                    An efficient digital marketplace is needed to connect suitable surplus food
                    with nearby customers through simple, transparent reservations.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-sand/15 text-xs font-bold text-purple-400 flex items-center gap-1.5">
                  <Sparkles size={14} /> Luck Bite creates that connection.
                </div>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         SCROLL-DRIVEN STORYTELLING (Scenes 1 to 4)
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-24 sm:py-32 px-6 sm:px-10 bg-sand relative">
        <div className="max-w-7xl mx-auto space-y-28">

          {/* SCENE 1 — THE CUSTOMER */}
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <RevealSection>
                <span className="badge bg-purple-500/10 text-purple-700 border border-purple-500/20 font-bold">
                  Scene 01 • The Customer Experience
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold text-forest mt-3 mb-4">
                  "Your wallet called. It wants the discount, not a lecture."
                </h2>
                <p className="text-lg text-forest/85 leading-relaxed mb-6">
                  Finding an affordable meal should not feel like solving a financial puzzle.
                  Customers want good food, clear information and a price that makes sense.
                </p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 size={20} className="text-purple-600 mt-1 flex-shrink-0" />
                    <p className="text-sm text-forest/85">
                      <strong>Transparent pricing:</strong> Illustrative example showing original price (₹300) reduced to ₹150.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 size={20} className="text-purple-600 mt-1 flex-shrink-0" />
                    <p className="text-sm text-forest/85">
                      <strong>Complete details:</strong> Full ingredient descriptions, quantities, and strict collection windows.
                    </p>
                  </div>
                </div>
              </RevealSection>
            </div>

            <div className="lg:col-span-6">
              <RevealSection delay={200}>
                <div className="card-spatial p-8 bg-forest text-sand border border-forest/25 hover:scale-[1.01] transition-transform">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <span className="badge bg-purple-500 text-white text-xs mb-2 font-bold">
                        Discover Food
                      </span>
                      <h3 className="text-xl font-display font-bold text-sand">
                        Gourmet Sandwich &amp; Salad Box
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-sand/60 line-through">₹300</span>
                      <div className="text-2xl font-bold text-gold">₹150</div>
                    </div>
                  </div>
                  <p className="text-sm text-sand/85 mb-6 leading-relaxed">
                    Freshly prepared gourmet sandwich and garden salad from a nearby downtown cafe. Prepared today.
                  </p>
                  <div className="bg-sand/10 rounded-xl p-4 flex items-center justify-between text-xs">
                    <span className="text-sand/90 flex items-center gap-1.5 font-medium">
                      <Clock size={16} className="text-purple-400" /> Collection window: 8:00 PM – 9:00 PM
                    </span>
                    <span className="font-bold text-purple-300">2 left</span>
                  </div>
                </div>
              </RevealSection>
            </div>
          </div>

          {/* SCENE 2 — THE BUSINESS */}
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <RevealSection>
                <div className="card-spatial p-8 bg-sand border border-forest/25 shadow-spatial hover:scale-[1.01] transition-transform">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-forest text-sand flex items-center justify-center shadow-md">
                        <Store size={24} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-purple-600 uppercase">Business Dashboard</div>
                        <div className="font-display font-bold text-forest text-lg">Active Surplus Manager</div>
                      </div>
                    </div>
                    <span className="badge bg-forest text-sand">Verified</span>
                  </div>
                  <div className="space-y-4">
                    <div className="bg-forest/5 p-4 rounded-xl border border-forest/15 flex justify-between items-center hover:bg-forest/10 transition-colors">
                      <div>
                        <div className="font-bold text-forest text-sm">Artisan Sourdough Loaves (x3)</div>
                        <div className="text-xs text-forest/60">Listed at 50% reduction</div>
                      </div>
                      <div className="text-right font-bold text-forest">₹180 <span className="text-xs line-through text-forest/50">₹360</span></div>
                    </div>
                    <div className="bg-forest/5 p-4 rounded-xl border border-forest/15 flex justify-between items-center hover:bg-forest/10 transition-colors">
                      <div>
                        <div className="font-bold text-forest text-sm">Assorted Pastries (x5)</div>
                        <div className="text-xs text-forest/60">Collection by 9:30 PM</div>
                      </div>
                      <div className="text-right font-bold text-forest">₹250 <span className="text-xs line-through text-forest/50">₹500</span></div>
                    </div>
                  </div>
                </div>
              </RevealSection>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <RevealSection delay={200}>
                <span className="badge bg-purple-500/10 text-purple-700 border border-purple-500/20 font-bold">
                  Scene 02 • The Business Value
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold text-forest mt-3 mb-4">
                  "Closing time doesn't have to mean value disappears."
                </h2>
                <p className="text-lg text-forest/85 leading-relaxed mb-6">
                  Food businesses prepare for expected demand, but actual demand can be unpredictable.
                  At the end of a selling period, suitable food may remain available. A timely listing
                  gives nearby customers an opportunity to purchase it at a reduced price while helping
                  the business recover part of its value.
                </p>
                <div className="flex items-center gap-3 text-sm font-semibold text-forest">
                  <TrendingUp size={20} className="text-purple-600" />
                  <span>Recover revenue from inventory that would otherwise be lost.</span>
                </div>
              </RevealSection>
            </div>
          </div>

          {/* SCENE 3 — THE CONNECTION */}
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <RevealSection>
                <span className="badge bg-purple-500/10 text-purple-700 border border-purple-500/20 font-bold">
                  Scene 03 • The Marketplace Mechanism
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold text-forest mt-3 mb-4">
                  "One marketplace. Two sides. Shared value."
                </h2>
                <p className="text-lg text-forest/85 leading-relaxed mb-6">
                  Luck Bite bridges the gap between local food creators and budget-conscious patrons
                  through a seamless four-step flow.
                </p>
              </RevealSection>
            </div>

            <div className="lg:col-span-6">
              <RevealSection delay={200}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="card p-6 bg-forest text-sand border border-forest/25 shadow-md hover:scale-105 transition-transform">
                    <div className="w-10 h-10 rounded-xl bg-purple-500 text-white flex items-center justify-center font-bold mb-3 shadow">1</div>
                    <h4 className="font-bold text-sand mb-1">Businesses List</h4>
                    <p className="text-xs text-sand/85">Set items, discounted prices, and collection times.</p>
                  </div>
                  <div className="card p-6 bg-sand border border-forest/20 shadow-md hover:scale-105 transition-transform">
                    <div className="w-10 h-10 rounded-xl bg-forest text-sand flex items-center justify-center font-bold mb-3 shadow">2</div>
                    <h4 className="font-bold text-forest mb-1">Customers Discover</h4>
                    <p className="text-xs text-forest/75">Browse nearby listings and check details.</p>
                  </div>
                  <div className="card p-6 bg-sand border border-forest/20 shadow-md hover:scale-105 transition-transform">
                    <div className="w-10 h-10 rounded-xl bg-forest text-sand flex items-center justify-center font-bold mb-3 shadow">3</div>
                    <h4 className="font-bold text-forest mb-1">Secure Reserve</h4>
                    <p className="text-xs text-forest/75">Receive a secure pickup code instantly.</p>
                  </div>
                  <div className="card p-6 bg-forest text-sand border border-forest/25 shadow-md hover:scale-105 transition-transform">
                    <div className="w-10 h-10 rounded-xl bg-purple-500 text-white flex items-center justify-center font-bold mb-3 shadow">4</div>
                    <h4 className="font-bold text-sand mb-1">Collect &amp; Enjoy</h4>
                    <p className="text-xs text-sand/85">Verify with QR code at the outlet counter.</p>
                  </div>
                </div>
              </RevealSection>
            </div>
          </div>

          {/* SCENE 4 — THE BIGGER PICTURE */}
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <RevealSection>
                <div className="card-spatial p-8 bg-forest text-sand border border-forest/25 shadow-spatial hover:scale-[1.01] transition-transform">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md">
                      <Leaf size={24} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-purple-400 uppercase">Global Context</div>
                      <div className="font-display font-bold text-sand text-lg">Resource Efficiency</div>
                    </div>
                  </div>
                  <p className="text-sm text-sand/85 leading-relaxed mb-6">
                    Food production requires significant land, water, energy, and agricultural inputs.
                    Making better use of suitable surplus food helps optimize resources across the food system.
                  </p>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="bg-sand/10 p-4 rounded-xl border border-sand/10">
                      <div className="text-2xl font-bold text-gold">290M</div>
                      <div className="text-xs text-sand/75 mt-1">Tonnes (Food service globally)</div>
                    </div>
                    <div className="bg-sand/10 p-4 rounded-xl border border-sand/10">
                      <div className="text-2xl font-bold text-purple-400">8–10%</div>
                      <div className="text-xs text-sand/75 mt-1">Global GHG emissions share</div>
                    </div>
                  </div>
                </div>
              </RevealSection>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <RevealSection delay={200}>
                <span className="badge bg-purple-500/10 text-purple-700 border border-purple-500/20 font-bold">
                  Scene 04 • The Broader Context
                </span>
                <h2 className="text-3xl sm:text-4xl font-display font-bold text-forest mt-3 mb-4">
                  "The plate is empty. The footprint isn't."
                </h2>
                <p className="text-lg text-forest/85 leading-relaxed mb-6">
                  Food has a resource footprint long before it reaches the plate.
                  Making responsible use of suitable surplus food is one small part
                  of a much larger resource-efficiency challenge.
                </p>
                <div className="flex items-center gap-3 text-sm font-semibold text-forest">
                  <ShieldCheck size={20} className="text-purple-600" />
                  <span>Aligned with global sustainability and responsible consumption principles.</span>
                </div>
              </RevealSection>
            </div>
          </div>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         RESEARCH & ARTICLE SECTION
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-24 sm:py-32 bg-forest text-sand relative">
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          <RevealSection>
            <div className="text-center max-w-3xl mx-auto mb-20">
              <span className="inline-block text-xs font-semibold text-purple-400 uppercase tracking-widest mb-3">
                Editorial &amp; Evidence
              </span>
              <h2 className="text-3xl sm:text-5xl font-display font-bold text-sand mb-6">
                Beyond the Plate — Research, People &amp; Possibilities
              </h2>
              <p className="text-lg text-sand/80 leading-relaxed">
                Examining the economics, consumer behavior, and environmental context behind surplus food distribution.
              </p>
            </div>
          </RevealSection>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* ARTICLE A — CUSTOMER STORY */}
            <RevealSection delay={100}>
              <div className="rounded-3xl bg-sand/5 border border-sand/15 p-8 flex flex-col justify-between h-full hover:bg-sand/15 hover:border-purple-500/40 transition-all shadow-lg group">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="badge bg-purple-500/20 text-purple-300 text-xs font-bold">Customer Study</span>
                    <span className="text-xs text-sand/50">2026</span>
                  </div>
                  <h3 className="text-xl font-display font-bold text-sand mb-4 leading-snug">
                    "Your wallet called. It wants the discount, not a lecture."
                  </h3>
                  <p className="text-sm text-sand/85 leading-relaxed mb-6">
                    Customers are not necessarily looking for charity. They want convenient, affordable food
                    that is clearly described and worth buying.
                  </p>
                  <div className="bg-sand/10 rounded-2xl p-4 mb-6 text-xs space-y-2 border border-sand/10">
                    <div className="font-bold text-gold">Research Insight:</div>
                    <p className="text-sand/90">
                      "Designing demand: consumer value construction in food rescue apps" (Lin, Legendre &amp; Ding, 2026,
                      <em>International Journal of Contemporary Hospitality Management</em>). Discount ratio, product descriptions,
                      and safety details heavily influence consumer decisions.
                    </p>
                  </div>
                </div>
                <div className="pt-4 border-t border-sand/10 flex items-center justify-between">
                  <span className="text-xs text-sand/60">DOI: 10.1108/IJCHM-04-2025-0626</span>
                  <a
                    href="https://doi.org/10.1108/IJCHM-04-2025-0626"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-purple-400 hover:text-purple-300"
                  >
                    Read Source <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </RevealSection>

            {/* ARTICLE B — BUSINESS CASE STUDY */}
            <RevealSection delay={200}>
              <div className="rounded-3xl bg-sand/5 border border-sand/15 p-8 flex flex-col justify-between h-full hover:bg-sand/15 hover:border-purple-500/40 transition-all shadow-lg group">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="badge bg-purple-500/20 text-purple-300 text-xs font-bold">Business Case</span>
                    <span className="text-xs text-sand/50">Dec 2025</span>
                  </div>
                  <h3 className="text-xl font-display font-bold text-sand mb-4 leading-snug">
                    "An unsold bagel became a customer-acquisition opportunity."
                  </h3>
                  <p className="text-sm text-sand/85 leading-relaxed mb-6">
                    Kismet Bagels in Philadelphia generated $19,544 in reported revenue across 5,622 redistributed meals.
                    51% of surveyed patrons visited for the first time through the platform, and 78% planned to return.
                  </p>
                  <div className="bg-sand/10 rounded-2xl p-4 mb-6 text-xs space-y-2 border border-sand/10">
                    <div className="font-bold text-gold">Commercial Lesson:</div>
                    <p className="text-sand/90">
                      Surplus sales recover value from available inventory while introducing businesses to new local customers
                      who frequently make additional purchases during pickup (Too Good To Go partner case study, Dec 2025).
                    </p>
                  </div>
                </div>
                <div className="pt-4 border-t border-sand/10 flex items-center justify-between">
                  <span className="text-xs text-sand/60">Too Good To Go / INSEAD</span>
                  <a
                    href="https://www.toogoodtogo.com/en-us/blog/kismet-bagels"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-purple-400 hover:text-purple-300"
                  >
                    Read Source <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </RevealSection>

            {/* ARTICLE C — ENVIRONMENT & RESOURCES */}
            <RevealSection delay={300}>
              <div className="rounded-3xl bg-sand/5 border border-sand/15 p-8 flex flex-col justify-between h-full hover:bg-sand/15 hover:border-purple-500/40 transition-all shadow-lg group">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="badge bg-purple-500/20 text-purple-300 text-xs font-bold">Environment</span>
                    <span className="text-xs text-sand/50">2024</span>
                  </div>
                  <h3 className="text-xl font-display font-bold text-sand mb-4 leading-snug">
                    "The plate is empty. The footprint isn't."
                  </h3>
                  <p className="text-sm text-sand/85 leading-relaxed mb-6">
                    UNEP's 2024 Index report estimates 1.05 billion tonnes of total global food waste in 2022,
                    with the food-service sector accounting for approximately 290 million tonnes.
                  </p>
                  <div className="bg-sand/10 rounded-2xl p-4 mb-6 text-xs space-y-2 border border-sand/10">
                    <div className="font-bold text-gold">Environmental Context:</div>
                    <p className="text-sand/90">
                      FAO estimates that food loss and uneaten food across the food system are associated with
                      8–10% of global greenhouse gas emissions. Resource efficiency matters long before the plate.
                    </p>
                  </div>
                </div>
                <div className="pt-4 border-t border-sand/10 flex items-center justify-between">
                  <span className="text-xs text-sand/60">UNEP &amp; FAO Reports</span>
                  <a
                    href="https://wedocs.unep.org/bitstream/handle/20.500.11822/45275/Food-Waste-Index-2024-key-messages.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-purple-400 hover:text-purple-300"
                  >
                    Read Source <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         IMPACT SECTION (Qualitative Benefits)
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-24 sm:py-32 bg-sand">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 text-center">
          <RevealSection>
            <span className="badge bg-purple-500/10 text-purple-700 border border-purple-500/20 mb-3 font-bold">
              Intended Benefits
            </span>
            <h2 className="text-3xl sm:text-5xl font-display font-bold text-forest mb-6">
              Small Actions. Meaningful Impact.
            </h2>
            <p className="text-lg text-forest/85 max-w-3xl mx-auto leading-relaxed mb-16">
              Luck Bite aims to reduce avoidable food loss while helping businesses recover value
              from safe surplus food — creating a system where good food reaches people who want it.
            </p>
          </RevealSection>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <RevealSection delay={100}>
              <div className="card p-8 text-center bg-sand border border-forest/20 shadow-card hover:scale-105 transition-transform h-full flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-forest/10 text-forest flex items-center justify-center mb-6 shadow-sm">
                  <Store size={30} />
                </div>
                <h3 className="font-bold text-forest text-lg mb-3">Value Recovery for Businesses</h3>
                <p className="text-sm text-forest/75 leading-relaxed">
                  Helping food creators recover economic value from suitable unsold surplus inventory at the end of the day.
                </p>
              </div>
            </RevealSection>

            <RevealSection delay={200}>
              <div className="card p-8 text-center bg-sand border border-forest/20 shadow-card hover:scale-105 transition-transform h-full flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-purple-500/10 text-purple-700 flex items-center justify-center mb-6 shadow-sm">
                  <ShoppingBag size={30} />
                </div>
                <h3 className="font-bold text-forest text-lg mb-3">Affordable Access</h3>
                <p className="text-sm text-forest/75 leading-relaxed">
                  Giving customers convenient access to quality surplus meals from nearby local establishments at reduced prices.
                </p>
              </div>
            </RevealSection>

            <RevealSection delay={300}>
              <div className="card p-8 text-center bg-sand border border-forest/20 shadow-card hover:scale-105 transition-transform h-full flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-forest/10 text-forest flex items-center justify-center mb-6 shadow-sm">
                  <Leaf size={30} />
                </div>
                <h3 className="font-bold text-forest text-lg mb-3">Responsible Consumption</h3>
                <p className="text-sm text-forest/75 leading-relaxed">
                  Supporting sustainable food redistribution principles that optimize available agricultural and culinary resources.
                </p>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         FINAL CTA
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-20 sm:py-28 px-6 sm:px-10 bg-sand">
        <div className="max-w-7xl mx-auto">
          <RevealSection>
            <div className="relative rounded-3xl bg-forest overflow-hidden shadow-spatial border border-forest/25">
              {/* Background ambient glow */}
              <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-purple-500/25 blur-3xl pointer-events-none animate-pulse-glow" />
              <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-sand/10 blur-3xl pointer-events-none" />

              <div className="relative px-8 py-16 sm:px-16 sm:py-24 text-center max-w-4xl mx-auto">
                <h2 className="text-3xl sm:text-5xl font-display font-bold text-sand leading-tight mb-6">
                  Be Part of a Better Food System.
                </h2>
                <p className="text-lg sm:text-xl text-sand/85 max-w-2xl mx-auto leading-relaxed mb-10">
                  Whether you're looking for affordable food or running a food business,
                  Luck Bite gives you a way to make surplus food more valuable.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={onSelectCustomer}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-8 py-4 font-semibold text-forest shadow-warm transition-all hover:bg-gold/90 hover:scale-105 active:scale-[0.98] w-full sm:w-auto group"
                  >
                    <ShoppingBag size={20} />
                    Explore Available Food
                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </button>
                  <button
                    onClick={onSelectBusiness}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-sand/10 border border-sand/30 px-8 py-4 font-semibold text-sand transition-all hover:bg-sand/20 hover:scale-105 active:scale-[0.98] w-full sm:w-auto group"
                  >
                    <Store size={20} />
                    List Your Food
                    <ArrowRight
                      size={18}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </button>
                </div>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* ──────── FOOTER ──────── */}
      <footer className="border-t border-forest/15 bg-sand py-12">
        <div className="max-w-7xl mx-auto px-6 sm:px-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <Logo size="sm" />
              <span className="text-xs text-forest/75 font-medium">
                Turning Safe Surplus into Affordable Meals.
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-6 text-center sm:text-left">
              <p className="text-xs text-forest/65">
                Demo prototype for Eureka Junior — research references cited per academic standards.
              </p>
              <a
                href="#admin"
                className="text-xs text-purple-700 hover:underline font-semibold"
              >
                Admin Portal
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
