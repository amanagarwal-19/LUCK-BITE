import { useEffect, useRef, useState, useCallback } from 'react';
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
  ChevronRight,
} from 'lucide-react';
import Logo from '@/components/Logo';

/* ────────────────────────────────────────────────────────
   Scroll-reveal hook (respects prefers-reduced-motion)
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
      { threshold: 0.15 }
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
   Animated counter for impact section
   ──────────────────────────────────────────────────────── */
function AnimatedCounter({
  end,
  suffix = '',
  prefix = '',
  duration = 2000,
}: {
  end: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
}) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCount(end);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const startTime = performance.now();
          const animate = (now: number) => {
            const progress = Math.min((now - startTime) / duration, 1);
            // Ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * end));
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
          observer.unobserve(el);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [end, duration]);

  return (
    <span ref={ref}>
      {prefix}
      {count.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

/* ────────────────────────────────────────────────────────
   HERO — Floating food illustration SVGs
   ──────────────────────────────────────────────────────── */
function FloatingIllustrations() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Large bowl — top right */}
      <div className="hero-float-1 absolute -top-6 right-[-40px] md:right-8 w-52 h-52 md:w-72 md:h-72 opacity-[0.10]">
        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="60" cy="72" rx="50" ry="22" fill="#173D2A" />
          <path d="M10 72C10 46 32 28 60 28s50 18 50 44" stroke="#173D2A" strokeWidth="3" fill="none" />
          <circle cx="40" cy="52" r="5" fill="#F5C66B" />
          <circle cx="60" cy="44" r="4" fill="#C6D6C3" />
          <circle cx="78" cy="54" r="6" fill="#F5C66B" />
        </svg>
      </div>
      {/* Leaf — bottom left */}
      <div className="hero-float-2 absolute bottom-12 left-4 md:left-16 w-28 h-28 md:w-40 md:h-40 opacity-[0.08]">
        <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M20 80C20 80 25 20 75 10C75 10 80 70 30 85Z"
            fill="#173D2A"
          />
          <path d="M28 78C35 50 50 30 72 15" stroke="#FFF8EC" strokeWidth="2" />
        </svg>
      </div>
      {/* Small circle — mid-left */}
      <div className="hero-float-3 absolute top-1/3 left-[-20px] w-16 h-16 rounded-full bg-gold/20" />
      {/* Dots pattern — right side */}
      <div className="hero-float-1 absolute top-1/2 right-6 md:right-24 grid grid-cols-3 gap-2.5 opacity-[0.08]">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="w-2.5 h-2.5 rounded-full bg-forest" />
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════ */

export default function LandingPage({
  onSelectCustomer,
  onSelectBusiness,
}: {
  onSelectCustomer: () => void;
  onSelectBusiness: () => void;
}) {
  return (
    <div className="min-h-screen bg-cream-100">
      {/* ──────── NAVIGATION ──────── */}
      <nav className="sticky top-0 z-50 bg-cream-100/80 backdrop-blur-lg border-b border-ink-900/5">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-3.5 flex items-center justify-between">
          <Logo size="lg" />
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onSelectCustomer}
              className="btn-ghost text-sm hidden sm:inline-flex"
            >
              Explore Food
            </button>
            <button
              onClick={onSelectBusiness}
              className="btn-primary text-sm !py-2.5 !px-4"
            >
              <Store size={16} />
              List Your Food
            </button>
          </div>
        </div>
      </nav>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         SECTION A — HERO
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative overflow-hidden">
        <FloatingIllustrations />

        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-b from-cream-100 via-cream-100 to-sage-50" />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-16 pb-20 sm:pt-24 sm:pb-32">
          <div className="text-center max-w-3xl mx-auto">
            {/* Tagline pill */}
            <RevealSection>
              <div className="inline-flex items-center gap-2 rounded-full bg-forest/5 border border-forest/10 px-5 py-2 text-sm font-semibold text-forest mb-8">
                <Leaf size={16} className="text-forest" />
                Turning Safe Surplus into Affordable Meals
              </div>
            </RevealSection>

            {/* Headline */}
            <RevealSection delay={100}>
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold leading-[1.08] text-ink-950 mb-6">
                Good Food Shouldn't
                <br />
                <span className="text-forest">Go to Waste.</span>
              </h1>
            </RevealSection>

            {/* Subtitle */}
            <RevealSection delay={200}>
              <p className="text-lg sm:text-xl text-ink-600 leading-relaxed mb-10 max-w-2xl mx-auto">
                Discover quality surplus food from nearby food businesses at more
                affordable prices.
              </p>
            </RevealSection>

            {/* CTA Buttons */}
            <RevealSection delay={300}>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={onSelectCustomer}
                  className="btn-primary text-base !py-4 !px-8 w-full sm:w-auto group"
                >
                  <ShoppingBag size={20} />
                  Explore Food
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
                <button
                  onClick={onSelectBusiness}
                  className="btn-secondary text-base !py-4 !px-8 w-full sm:w-auto group"
                >
                  <Store size={20} />
                  List Your Food
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
              </div>
            </RevealSection>
          </div>
        </div>

        {/* Curved divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg
            viewBox="0 0 1440 60"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-auto"
            preserveAspectRatio="none"
          >
            <path
              d="M0 60V20C360 -5 720 50 1440 10V60H0Z"
              fill="#FFF8EC"
            />
          </svg>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         SECTION B — THE PROBLEM
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-20 sm:py-28 bg-cream-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="text-center mb-14">
              <span className="inline-block text-sm font-semibold text-gold uppercase tracking-wider mb-3">
                The Challenge
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-ink-950 leading-tight">
                The Hidden Cost of
                <br className="hidden sm:block" /> Unsold Food
              </h2>
            </div>
          </RevealSection>

          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left — editorial text */}
            <RevealSection delay={100}>
              <div className="space-y-5">
                <p className="text-ink-700 leading-relaxed text-base sm:text-lg">
                  Food businesses prepare food based on expected customer demand.
                  But demand does not always match supply. Restaurants, cafés,
                  bakeries and other food outlets can end the day with food that
                  remains unsold, even when it is still safe and suitable for
                  consumption.
                </p>
                <p className="text-ink-700 leading-relaxed text-base sm:text-lg">
                  For businesses, this can mean lost potential revenue. For the
                  environment, avoidable food waste means that the resources used
                  to produce, prepare and transport that food are also wasted.
                </p>
                <p className="text-ink-600 leading-relaxed text-base sm:text-lg font-medium">
                  Meanwhile, many customers are looking for affordable meal
                  options. This creates an opportunity to connect surplus food
                  with people who would value it.
                </p>
              </div>
            </RevealSection>

            {/* Right — visual cards */}
            <RevealSection delay={250}>
              <div className="grid grid-cols-2 gap-4">
                <div className="card p-6 bg-forest/[0.03] border-forest/10 hover:shadow-card-hover transition-shadow">
                  <div className="w-12 h-12 rounded-2xl bg-forest/10 flex items-center justify-center mb-4">
                    <Package size={24} className="text-forest" />
                  </div>
                  <h3 className="font-bold text-ink-900 mb-1">Surplus Created</h3>
                  <p className="text-sm text-ink-600 leading-relaxed">
                    Safe food goes unsold at the end of each day.
                  </p>
                </div>
                <div className="card p-6 bg-forest/[0.03] border-forest/10 hover:shadow-card-hover transition-shadow">
                  <div className="w-12 h-12 rounded-2xl bg-error-100 flex items-center justify-center mb-4">
                    <TrendingUp size={24} className="text-error-500" />
                  </div>
                  <h3 className="font-bold text-ink-900 mb-1">Revenue Lost</h3>
                  <p className="text-sm text-ink-600 leading-relaxed">
                    Businesses absorb the cost of unsold inventory.
                  </p>
                </div>
                <div className="card p-6 bg-forest/[0.03] border-forest/10 hover:shadow-card-hover transition-shadow">
                  <div className="w-12 h-12 rounded-2xl bg-warning-100 flex items-center justify-center mb-4">
                    <Leaf size={24} className="text-warning-700" />
                  </div>
                  <h3 className="font-bold text-ink-900 mb-1">Resources Wasted</h3>
                  <p className="text-sm text-ink-600 leading-relaxed">
                    Water, energy and effort go to waste along with the food.
                  </p>
                </div>
                <div className="card p-6 bg-forest/[0.03] border-forest/10 hover:shadow-card-hover transition-shadow">
                  <div className="w-12 h-12 rounded-2xl bg-gold/20 flex items-center justify-center mb-4">
                    <Users size={24} className="text-ink-700" />
                  </div>
                  <h3 className="font-bold text-ink-900 mb-1">Demand Unmet</h3>
                  <p className="text-sm text-ink-600 leading-relaxed">
                    Affordable meal seekers have fewer accessible options.
                  </p>
                </div>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         SECTION C — OUR SOLUTION
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-20 sm:py-28 bg-forest text-cream-100 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-[0.04]" aria-hidden="true">
          <div
            className="w-full h-full"
            style={{
              backgroundImage:
                'radial-gradient(circle at 2px 2px, #FFF8EC 1px, transparent 0)',
              backgroundSize: '32px 32px',
            }}
          />
        </div>

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="text-center mb-14">
              <span className="inline-block text-sm font-semibold text-gold uppercase tracking-wider mb-3">
                Our Solution
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold leading-tight mb-6">
                Introducing Luck Bite
              </h2>
              <p className="text-lg sm:text-xl text-cream-200/80 max-w-3xl mx-auto leading-relaxed">
                Luck Bite connects food businesses with customers through a
                platform where businesses can list safe surplus food at
                discounted prices, and customers can discover, reserve and
                collect it.
              </p>
            </div>
          </RevealSection>

          {/* Value proposition cards */}
          <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <RevealSection delay={100}>
              <div className="rounded-2xl bg-cream-100/[0.07] border border-cream-100/10 p-7 sm:p-8 hover:bg-cream-100/[0.12] transition-colors">
                <div className="w-14 h-14 rounded-2xl bg-gold/20 flex items-center justify-center mb-5">
                  <Store size={28} className="text-gold" />
                </div>
                <h3 className="text-xl font-bold mb-3">For Businesses</h3>
                <ul className="space-y-2.5 text-cream-200/70">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-gold mt-0.5 flex-shrink-0" />
                    <span>Recover revenue from food that would otherwise go to waste</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-gold mt-0.5 flex-shrink-0" />
                    <span>Set your own prices and collection windows</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-gold mt-0.5 flex-shrink-0" />
                    <span>Manage reservations and verify pickups with QR codes</span>
                  </li>
                </ul>
              </div>
            </RevealSection>

            <RevealSection delay={200}>
              <div className="rounded-2xl bg-cream-100/[0.07] border border-cream-100/10 p-7 sm:p-8 hover:bg-cream-100/[0.12] transition-colors">
                <div className="w-14 h-14 rounded-2xl bg-gold/20 flex items-center justify-center mb-5">
                  <ShoppingBag size={28} className="text-gold" />
                </div>
                <h3 className="text-xl font-bold mb-3">For Customers</h3>
                <ul className="space-y-2.5 text-cream-200/70">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-gold mt-0.5 flex-shrink-0" />
                    <span>Discover quality food at discounted prices near you</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-gold mt-0.5 flex-shrink-0" />
                    <span>Reserve items instantly with a secure pickup code</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-gold mt-0.5 flex-shrink-0" />
                    <span>Collect from the business at your convenience</span>
                  </li>
                </ul>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         SECTION D — HOW IT WORKS
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-20 sm:py-28 bg-cream-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="text-center mb-14">
              <span className="inline-block text-sm font-semibold text-gold uppercase tracking-wider mb-3">
                Simple Process
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-ink-950 leading-tight">
                How Luck Bite Works
              </h2>
            </div>
          </RevealSection>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto relative">
            {/* Connecting line (desktop only) */}
            <div
              className="hidden md:block absolute top-24 left-[20%] right-[20%] h-[2px] bg-gradient-to-r from-forest/20 via-forest/10 to-forest/20"
              aria-hidden="true"
            />

            {/* Step 1 */}
            <RevealSection delay={0}>
              <div className="group relative card p-7 sm:p-8 text-center hover:shadow-card-hover transition-all hover:-translate-y-1">
                <div className="w-16 h-16 rounded-2xl bg-forest flex items-center justify-center mx-auto mb-5 shadow-warm group-hover:scale-110 transition-transform">
                  <Store size={30} className="text-cream-100" />
                </div>
                <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gold text-forest text-sm font-bold mb-4">
                  1
                </div>
                <h3 className="text-lg font-bold text-ink-950 mb-2">
                  Businesses List Food
                </h3>
                <p className="text-ink-600 text-sm leading-relaxed">
                  Food businesses list available surplus items, set discounted
                  prices and specify collection times.
                </p>
              </div>
            </RevealSection>

            {/* Step 2 */}
            <RevealSection delay={150}>
              <div className="group relative card p-7 sm:p-8 text-center hover:shadow-card-hover transition-all hover:-translate-y-1">
                <div className="w-16 h-16 rounded-2xl bg-forest flex items-center justify-center mx-auto mb-5 shadow-warm group-hover:scale-110 transition-transform">
                  <ShoppingBag size={30} className="text-cream-100" />
                </div>
                <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gold text-forest text-sm font-bold mb-4">
                  2
                </div>
                <h3 className="text-lg font-bold text-ink-950 mb-2">
                  Customers Reserve
                </h3>
                <p className="text-ink-600 text-sm leading-relaxed">
                  Customers discover nearby food and reserve the items they want
                  with a secure pickup code.
                </p>
              </div>
            </RevealSection>

            {/* Step 3 */}
            <RevealSection delay={300}>
              <div className="group relative card p-7 sm:p-8 text-center hover:shadow-card-hover transition-all hover:-translate-y-1">
                <div className="w-16 h-16 rounded-2xl bg-forest flex items-center justify-center mx-auto mb-5 shadow-warm group-hover:scale-110 transition-transform">
                  <Utensils size={30} className="text-cream-100" />
                </div>
                <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gold text-forest text-sm font-bold mb-4">
                  3
                </div>
                <h3 className="text-lg font-bold text-ink-950 mb-2">
                  Collect &amp; Enjoy
                </h3>
                <p className="text-ink-600 text-sm leading-relaxed">
                  Customers visit the outlet and collect their reserved food.
                  Businesses verify pickup with a QR code.
                </p>
              </div>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         SECTION E — INTENDED IMPACT
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-20 sm:py-28 bg-sage-50">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="text-center mb-14">
              <span className="inline-block text-sm font-semibold text-gold uppercase tracking-wider mb-3">
                Intended Impact
              </span>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-ink-950 leading-tight">
                Small Actions.
                <br className="hidden sm:block" /> Meaningful Impact.
              </h2>
            </div>
          </RevealSection>

          {/* Impact metrics */}
          <div className="grid sm:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12">
            <RevealSection delay={0}>
              <div className="card p-7 text-center bg-cream-100 hover:shadow-card-hover transition-shadow">
                <div className="w-14 h-14 rounded-2xl bg-forest/10 flex items-center justify-center mx-auto mb-4">
                  <Leaf size={28} className="text-forest" />
                </div>
                <div className="text-3xl sm:text-4xl font-display font-bold text-forest mb-1">
                  <AnimatedCounter end={42} suffix=" kg" />
                </div>
                <p className="text-sm text-ink-600 font-medium">Food Recovered</p>
                <p className="text-xs text-ink-400 mt-1">(Sample / demo data)</p>
              </div>
            </RevealSection>

            <RevealSection delay={150}>
              <div className="card p-7 text-center bg-cream-100 hover:shadow-card-hover transition-shadow">
                <div className="w-14 h-14 rounded-2xl bg-gold/20 flex items-center justify-center mx-auto mb-4">
                  <TrendingUp size={28} className="text-gold" />
                </div>
                <div className="text-3xl sm:text-4xl font-display font-bold text-forest mb-1">
                  <AnimatedCounter end={6800} prefix="₹" />
                </div>
                <p className="text-sm text-ink-600 font-medium">
                  Revenue Recovered for Businesses
                </p>
                <p className="text-xs text-ink-400 mt-1">(Sample / demo data)</p>
              </div>
            </RevealSection>

            <RevealSection delay={300}>
              <div className="card p-7 text-center bg-cream-100 hover:shadow-card-hover transition-shadow">
                <div className="w-14 h-14 rounded-2xl bg-forest/10 flex items-center justify-center mx-auto mb-4">
                  <Heart size={28} className="text-forest" />
                </div>
                <div className="text-3xl sm:text-4xl font-display font-bold text-forest mb-1">
                  <AnimatedCounter end={85} />
                </div>
                <p className="text-sm text-ink-600 font-medium">
                  Successful Collections
                </p>
                <p className="text-xs text-ink-400 mt-1">(Sample / demo data)</p>
              </div>
            </RevealSection>
          </div>

          <RevealSection delay={200}>
            <div className="max-w-2xl mx-auto text-center">
              <p className="text-ink-600 leading-relaxed text-base sm:text-lg">
                Luck Bite aims to reduce avoidable food waste while helping
                businesses recover value from safe surplus food — creating a
                system where good food reaches people who want it, instead of
                going to waste.
              </p>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
         SECTION F — FINAL CTA
         ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-20 sm:py-28 bg-cream-100">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="relative rounded-3xl bg-forest overflow-hidden">
              {/* Background decoration */}
              <div className="absolute inset-0 opacity-[0.05]" aria-hidden="true">
                <div
                  className="w-full h-full"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 2px 2px, #FFF8EC 1px, transparent 0)',
                    backgroundSize: '40px 40px',
                  }}
                />
              </div>
              <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-gold/10 blur-3xl" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-cream-100/5 blur-3xl" />

              <div className="relative px-8 py-16 sm:px-16 sm:py-20 text-center">
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-cream-100 leading-tight mb-5">
                  Be Part of a Better
                  <br className="hidden sm:block" /> Food System.
                </h2>
                <p className="text-lg text-cream-200/70 max-w-2xl mx-auto leading-relaxed mb-10">
                  Whether you're looking for affordable food or running a food
                  business, Luck Bite gives you a way to make surplus food more
                  valuable.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <button
                    onClick={onSelectCustomer}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-8 py-4 font-semibold text-forest shadow-warm transition-all hover:bg-gold/90 active:scale-[0.98] w-full sm:w-auto group"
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
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cream-100/10 border border-cream-100/20 px-8 py-4 font-semibold text-cream-100 transition-all hover:bg-cream-100/15 active:scale-[0.98] w-full sm:w-auto group"
                  >
                    <Store size={20} />
                    Join as a Business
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
      <footer className="border-t border-ink-900/5 bg-cream-100 py-10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <Logo size="sm" />
              <span className="text-xs text-ink-400">
                Turning Safe Surplus into Affordable Meals.
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
              <p className="text-sm text-ink-500">
                Demo prototype for Eureka Junior — no real payments or SMS
                verification.
              </p>
              <a
                href="#admin"
                className="text-xs text-ink-400 hover:text-ink-700 hover:underline transition-colors"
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
