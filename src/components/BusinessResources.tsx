import { useEffect, useState } from 'react';
import {
  Heart,
  Leaf,
  Store,
  Users,
  Lightbulb,
  Camera,
  FileText,
  Tag,
  Package,
  Clock,
  AlertTriangle,
  ShieldCheck,
  ScanLine,
  BarChart3,
  LifeBuoy,
  Info,
  BookOpen,
  HelpCircle,
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  IndianRupee,
  TrendingUp,
  Search,
} from 'lucide-react';
import { HelpSupportPage, AboutPage, TermsPrivacyPage } from '@/components/InfoPages';
import { FoodTypeMark } from '@/components/FoodTypeBadge';
import { AVG_ITEM_WEIGHT_KG } from '@/lib/config';

type View = 'guide' | 'support' | 'about' | 'terms';

// The parts of the guide, in order. The ids are also used by the small menu at the top.
const SECTIONS = [
  { id: 'about', label: 'About Luck Bite' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'best-practices', label: 'Listing tips' },
  { id: 'food-safety', label: 'Food safety' },
  { id: 'analytics', label: 'Understanding analytics' },
  { id: 'help', label: 'Help & support' },
] as const;

const anchor = (id: string) => `bz-guide-${id}`;

// A short, self-contained guide for food businesses. It only describes how Luck Bite actually works,
// and it makes no promises about sales, customers or revenue.
export default function BusinessResources({ initialSection }: { initialSection?: string }) {
  const [view, setView] = useState<View>('guide');

  // Jump to a section when the dashboard asks for one (for example from the setup checklist)
  useEffect(() => {
    if (view !== 'guide' || !initialSection) return;
    const id = window.setTimeout(() => {
      document.getElementById(anchor(initialSection))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(id);
  }, [initialSection, view]);

  const goTo = (id: string) => document.getElementById(anchor(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Existing help pages, reused without changing them
  if (view !== 'guide') {
    return (
      <div className="bz-enter">
        <div className="mx-auto max-w-3xl">
          <button onClick={() => setView('guide')} className="btn-ghost bz-press -ml-2">
            <ArrowLeft size={16} /> Back to Guide &amp; Resources
          </button>
        </div>
        {view === 'support' && <HelpSupportPage initialTopic="business" />}
        {view === 'about' && <AboutPage />}
        {view === 'terms' && <TermsPrivacyPage />}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-xl font-bold text-forest-900">Guide &amp; Resources</h2>
        <p className="text-sm text-moss">Everything you need to use Luck Bite well.</p>
      </div>

      {/* Jump menu */}
      <nav
        aria-label="Guide sections"
        className="bz-scroll-x sticky top-[57px] z-20 -mx-5 mb-6 flex gap-2 border-b border-line bg-[#F7F5EF]/95 px-5 py-2.5 backdrop-blur sm:-mx-8 sm:px-8"
      >
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => goTo(s.id)}
            className="bz-press flex-shrink-0 whitespace-nowrap rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-semibold text-forest/85 hover:border-orange-300 hover:bg-orange-50"
          >
            {s.label}
          </button>
        ))}
      </nav>

      <div className="space-y-12">
        <AboutSection />
        <HowItWorksSection />
        <BestPracticesSection />
        <FoodSafetySection />
        <AnalyticsSection />
        <HelpSection onOpen={setView} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small shared pieces
// ---------------------------------------------------------------------------

function SectionHeader({ id, eyebrow, title, intro }: { id: string; eyebrow: string; title: string; intro?: string }) {
  return (
    <div id={anchor(id)} className="mb-5 scroll-mt-32">
      <p className="text-xs font-bold uppercase tracking-wider text-orange-600">{eyebrow}</p>
      <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-forest-900">{title}</h3>
      {intro && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-moss">{intro}</p>}
    </div>
  );
}

function IconTile({ children, tone = 'subtle' }: { children: React.ReactNode; tone?: 'subtle' | 'orange' | 'forest' | 'green' }) {
  const tones = {
    subtle: 'bg-subtle text-forest ring-black/5',
    orange: 'bg-orange-50 text-orange-600 ring-orange-100',
    forest: 'bg-forest text-white ring-forest',
    green: 'bg-green-50 text-green-600 ring-green-100',
  };
  return (
    <span className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>{children}</span>
  );
}

// A question-and-answer row that opens smoothly
function Accordion({ q, children }: { q: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-line last:border-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-sm font-semibold text-forest-900"
      >
        {q}
        <ChevronDown size={18} className={`flex-shrink-0 text-moss transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className="bz-expand" data-open={open}>
        <div className="bz-expand-inner">
          <div className="space-y-2 pb-4 text-sm leading-relaxed text-moss">{children}</div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// A. About Luck Bite for businesses
// ---------------------------------------------------------------------------

function AboutSection() {
  const story = [
    {
      icon: <Heart size={20} />,
      title: 'Our mission',
      text: 'Luck Bite aims to connect food businesses with customers looking for affordable food, while helping businesses recover value from safe unsold inventory.',
    },
    {
      icon: <Package size={20} />,
      title: 'The problem',
      text: 'Restaurants, cafés and bakeries may have safe food remaining unsold at the end of a selling period.',
    },
    {
      icon: <Store size={20} />,
      title: 'Our solution',
      text: 'Businesses can publish these available items at discounted prices so customers can discover and reserve them for collection.',
    },
    {
      icon: <Leaf size={20} />,
      title: 'The business opportunity',
      text: 'An additional channel to recover some value from otherwise unsold food, while making affordable food more accessible.',
    },
  ];
  return (
    <section>
      <SectionHeader id="about" eyebrow="About Luck Bite" title="Built for food businesses" />

      <div className="overflow-hidden rounded-3xl bg-forest-900 text-white shadow-[0_8px_30px_rgba(21,43,30,0.18)]">
        <div className="relative p-6 sm:p-9">
          <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-orange-500/15" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-16 right-24 hidden h-32 w-32 rounded-full bg-white/5 sm:block" aria-hidden="true" />
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85 ring-1 ring-white/15">
            <Leaf size={13} /> The Luck Bite story
          </p>
          <h4 className="relative mt-4 max-w-2xl font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
            Safe food that is still good deserves a second chance.
          </h4>
          <p className="relative mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            Luck Bite is a place where your available items can reach customers who are looking for affordable food, so
            fewer good meals go unsold at the end of the day.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {story.map((c, i) => (
          <article key={c.title} className="bz-surface bz-lift bz-enter p-5 sm:p-6" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="flex items-center gap-3">
              <IconTile tone={i % 2 === 0 ? 'orange' : 'subtle'}>{c.icon}</IconTile>
              <h4 className="font-display text-lg font-bold text-forest-900">{c.title}</h4>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-forest/80">{c.text}</p>
          </article>
        ))}
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-subtle px-4 py-3 text-xs text-moss">
        <Info size={14} className="mt-0.5 flex-shrink-0" />
        Luck Bite doesn't guarantee sales, customers or revenue. How many items are reserved depends on what you list,
        when, and where you are.
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// B. How Luck Bite works for businesses
// ---------------------------------------------------------------------------

function HowItWorksSection() {
  const steps = [
    {
      icon: <Package size={22} />,
      title: 'List available food',
      text: 'Add items that are still safe to offer, with a photo, price, quantity and collection deadline.',
    },
    {
      icon: <Users size={22} />,
      title: 'Customers discover and reserve',
      text: 'Customers browse Discover Food and reserve an item. They get a pickup code and QR code, held for 1 hour.',
    },
    {
      icon: <ScanLine size={22} />,
      title: 'Verify the pickup',
      text: 'In Reservations, scan the QR code or enter the pickup code, check the details, then confirm collection.',
    },
    {
      icon: <BarChart3 size={22} />,
      title: 'Review your performance',
      text: 'See items listed, reserved and collected, and the recorded value, in Impact & Performance.',
    },
  ];
  return (
    <section>
      <SectionHeader
        id="how-it-works"
        eyebrow="How it works"
        title="Four steps, from listing to results"
        intro="Here is the whole journey of an item on Luck Bite."
      />
      <ol className="grid gap-0 lg:grid-cols-4 lg:gap-5">
        {steps.map((st, i) => (
          <li key={st.title} className="relative flex gap-4 pb-7 last:pb-0 lg:flex-col lg:items-center lg:pb-0 lg:text-center">
            {i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-[22px] top-12 w-px border-l-2 border-dashed border-[#D6D4CB] lg:bottom-auto lg:left-[calc(50%+2.25rem)] lg:right-[calc(-50%+2.25rem-1.25rem)] lg:top-[22px] lg:h-0 lg:w-auto lg:border-l-0 lg:border-t-2"
              />
            )}
            <span className="relative z-10 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-forest text-white shadow-sm ring-4 ring-[#F7F5EF]">
              {st.icon}
            </span>
            <div className="min-w-0 lg:mt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-orange-600">Step {i + 1}</p>
              <h4 className="font-display text-base font-bold text-forest-900">{st.title}</h4>
              <p className="mt-1 text-sm leading-relaxed text-moss">{st.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------------------
// C. Listing best practices
// ---------------------------------------------------------------------------

function BestPracticesSection() {
  const tips = [
    {
      icon: <Camera size={20} />,
      title: 'Use genuine photographs',
      text: 'Upload a clear photo of the actual food you are offering. Please avoid stock or unrelated pictures.',
    },
    {
      icon: <FileText size={20} />,
      title: 'Write a clear description',
      text: 'Say what the item is, the serving size and anything customers should know before they reserve.',
    },
    {
      icon: <FoodTypeMark type="veg" size={20} />,
      title: 'Choose the right food type',
      text: 'Mark each item as vegetarian or non-vegetarian. Customers can filter by this, so please choose carefully.',
    },
    {
      icon: <IndianRupee size={20} />,
      title: 'Set accurate prices',
      text: 'Enter the real original price and the discounted price customers pay. The discount is worked out from both.',
    },
    {
      icon: <Tag size={20} />,
      title: 'Keep quantities accurate',
      text: 'Update the quantity when your stock changes, so customers only reserve what is really available.',
    },
    {
      icon: <Clock size={20} />,
      title: 'Give a clear collection deadline',
      text: 'Set the time until which the item can be collected. After it passes, customers no longer see the listing.',
    },
    {
      icon: <AlertTriangle size={20} />,
      title: 'Add allergen and storage info',
      text: 'Mention common allergens and how the food should be stored, so customers can decide with confidence.',
    },
  ];
  return (
    <section>
      <SectionHeader
        id="best-practices"
        eyebrow="Listing tips"
        title="Make every listing clear and trustworthy"
        intro="Small details help customers know what to expect. These are suggestions, and demand can't be promised."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tips.map((t, i) => (
          <article key={t.title} className="bz-surface bz-lift bz-enter p-5" style={{ animationDelay: `${i * 40}ms` }}>
            <IconTile tone="subtle">{t.icon}</IconTile>
            <h4 className="mt-3 font-display text-base font-bold text-forest-900">{t.title}</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-moss">{t.text}</p>
          </article>
        ))}
        <article className="bz-surface bz-enter flex flex-col justify-center bg-orange-50/60 p-5 sm:col-span-2 lg:col-span-1">
          <IconTile tone="orange">
            <Lightbulb size={20} />
          </IconTile>
          <h4 className="mt-3 font-display text-base font-bold text-forest-900">Keep it up to date</h4>
          <p className="mt-1.5 text-sm leading-relaxed text-moss">
            Hide, archive or relist items as things change. You can do all of this from the Listings tab.
          </p>
        </article>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// D. Food safety and business responsibilities
// ---------------------------------------------------------------------------

function FoodSafetySection() {
  const points = [
    'Only list food that remains safe to offer.',
    'Your business remains responsible for meeting the food safety requirements that apply to it.',
    'Keep food information accurate: what it is, its type, and any allergens.',
    'Communicate collection deadlines and storage details correctly.',
  ];
  return (
    <section>
      <SectionHeader
        id="food-safety"
        eyebrow="Food safety"
        title="Your responsibilities as a business"
        intro="Customers trust the information you provide, so it needs to be accurate."
      />
      <div className="bz-surface p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <IconTile tone="green">
            <ShieldCheck size={22} />
          </IconTile>
          <ul className="min-w-0 flex-1 space-y-2.5 pt-1 text-sm leading-relaxed text-forest/85">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-orange-500" aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-5 flex items-start gap-2 rounded-xl border border-warning-500/25 bg-warning-100/70 px-4 py-3 text-sm text-warning-700">
          <Info size={16} className="mt-0.5 flex-shrink-0" />
          <span>
            <strong>Verification on Luck Bite is not a food safety inspection or certification.</strong> It only
            confirms that a business has been registered and reviewed on the platform.
          </span>
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// E. Understanding business analytics
// ---------------------------------------------------------------------------

function AnalyticsSection() {
  return (
    <section>
      <SectionHeader
        id="analytics"
        eyebrow="Understanding analytics"
        title="What the numbers in Impact & Performance mean"
        intro="These explanations match how the numbers are calculated in your dashboard."
      />
      <div className="bz-surface px-5 sm:px-6">
        <Accordion q="What counts as an item listed?">
          <p>
            Items you put up for sale: the stock still left, plus items that were reserved and not cancelled.
          </p>
        </Accordion>
        <Accordion q="What counts as an item reserved?">
          <p>Everything customers reserved, including items that were later collected or cancelled.</p>
        </Accordion>
        <Accordion q="What counts as an item collected?">
          <p>Items from reservations that you confirmed as collected, using the pickup code or QR code.</p>
        </Accordion>
        <Accordion q="How is revenue recovered calculated?">
          <p>
            It is the value of the items you marked as collected, at the price they had when they were reserved.
          </p>
          <p>
            Luck Bite doesn't process payments, so this is a recorded value based on your own pickup records. It is not
            a payment made through Luck Bite.
          </p>
        </Accordion>
        <Accordion q="What do the collection and cancellation rates mean?">
          <p>
            They only count finished reservations (collected or cancelled). The collection rate is the share that were
            collected, and the cancellation rate is the share that were cancelled. Reservations still waiting for pickup
            are not included.
          </p>
        </Accordion>
        <Accordion q="Why is estimated food recovered not a direct measurement?">
          <p>
            It is an estimate. We assume each collected item weighs about {AVG_ITEM_WEIGHT_KG} kg and would otherwise
            have gone unsold. Real portions differ, so please treat it as a rough figure.
          </p>
        </Accordion>
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-moss">
        <TrendingUp size={14} /> You can see all of these in the Impact &amp; Performance tab.
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// F. Help and support
// ---------------------------------------------------------------------------

function HelpSection({ onOpen }: { onOpen: (v: View) => void }) {
  const links: { view: View; icon: React.ReactNode; title: string; text: string }[] = [
    { view: 'support', icon: <LifeBuoy size={20} />, title: 'Help & Support', text: 'Get answers or contact us about your business or a listing.' },
    { view: 'about', icon: <BookOpen size={20} />, title: 'About Luck Bite', text: 'Read about what Luck Bite is and how it works.' },
    { view: 'terms', icon: <FileText size={20} />, title: 'Terms & Privacy', text: 'Read the terms of use and how information is handled.' },
  ];
  return (
    <section className="pb-6">
      <SectionHeader id="help" eyebrow="Help & support" title="We're here to help" intro="Find quick answers, or reach out about your business." />

      <div className="grid gap-4 sm:grid-cols-3">
        {links.map((l) => (
          <button
            key={l.view}
            onClick={() => onOpen(l.view)}
            className="bz-surface bz-lift bz-press group flex flex-col items-start p-5 text-left"
          >
            <IconTile tone="orange">{l.icon}</IconTile>
            <h4 className="mt-3 font-display text-base font-bold text-forest-900">{l.title}</h4>
            <p className="mt-1 text-sm leading-relaxed text-moss">{l.text}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-orange-600">
              Open <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        ))}
      </div>

      <div className="bz-surface mt-6 px-5 sm:px-6">
        <p className="flex items-center gap-2 pt-4 text-xs font-bold uppercase tracking-wider text-moss">
          <HelpCircle size={14} /> Common questions
        </p>
        <Accordion q="How do I confirm a pickup?">
          <p>
            Open the Reservations tab. Scan the customer's QR code, or type the pickup code they show you, and check the
            reservation details. Then confirm collection once you have handed over the food. A pickup can only be
            confirmed once.
          </p>
        </Accordion>
        <Accordion q="What happens if a customer doesn't collect in time?">
          <p>
            Reservations are held for 1 hour. If an item isn't collected in that time, the reservation is cancelled
            automatically and the items go back on the listing.
          </p>
        </Accordion>
        <Accordion q="Can I cancel a reservation?">
          <p>Yes. Pending reservations have a Cancel button in the Reservations tab. The reserved items return to the listing.</p>
        </Accordion>
        <Accordion q="How do I hide, archive or relist an item?">
          <p>
            In the Listings tab, use Hide to pause an item, Archive to move it out of your active list (its reservations
            and orders are kept), and Relist for items whose pickup time has passed.
          </p>
        </Accordion>
        <Accordion q="Why can't nearby customers find my listings?">
          <p>
            Customers nearby find listings using your business's map location. If it's missing, use "Add map location" at
            the top of the dashboard to set it.
          </p>
        </Accordion>
        <Accordion q="Does Luck Bite process payments?">
          <p>
            No. Luck Bite doesn't process payments, so any payment is arranged between you and the customer. The revenue
            you see is a recorded value based on your own pickup records.
          </p>
        </Accordion>
      </div>

      <button
        onClick={() => onOpen('support')}
        className="btn-secondary bz-press mt-4"
      >
        <Search size={16} /> Still need help? Contact support
      </button>
    </section>
  );
}
