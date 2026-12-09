'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  Croissant,
  Sparkles,
  CalendarCheck,
  Radio,
  Star,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  ArrowRight,
  Award,
  Flame,
  UtensilsCrossed,
  Palette,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { MenuCategory, MenuItem } from '@/types';
import { DishCard } from '@/components/customer/DishCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { THEME_PRESETS, useThemeStore } from '@/store/useThemeStore';

const HERO_PAIRINGS = [
  {
    id: 'lounge',
    badge: 'Niladri Vihar Lounge',
    title: 'Warm Lights & Cozy Booths',
    subtitle: 'Tufted leather lounges, greenery ceiling & music',
    calories: 'ATM Square • 1st Floor',
    image: '/images/mootku-banner-banner-1.jpg',
  },
  {
    id: 'mocktails',
    badge: 'Refreshing Coolers • ₹185+',
    title: 'Mootku Signature Coolers',
    subtitle: 'Blue Lagoon, Citrus Cooler & Mint Mojito',
    calories: 'Chilled • Zero Alcohol',
    image: '/images/mootku-gallery-gallery-1.jpg',
  },
  {
    id: 'feast',
    badge: 'Bistro Favorite • ₹340+',
    title: 'Pasta & Stone-Baked Pizza',
    subtitle: 'Creamy Penne Alfredo & Paneer Tikka Pizza',
    calories: 'Freshly Baked • Served Hot',
    image: '/images/mootku-gallery-gallery-3.jpg',
  },
];

export default function HomePage() {
  const [featured, setFeatured] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePairing, setActivePairing] = useState(0);
  const { preset, setPreset, dark, toggle } = useThemeStore();

  useEffect(() => {
    async function load() {
      try {
        const [menuRes, catRes, revRes, offerRes] = await Promise.all([
          apiFetch<{ items: MenuItem[] }>('/menu/items?badge=bestseller'),
          apiFetch<{ categories: MenuCategory[] }>('/menu/categories'),
          apiFetch<{ reviews: any[] }>('/reviews?featured=true'),
          apiFetch<{ offers: any[] }>('/marketing/offers?activeOnly=true'),
        ]);
        setFeatured(menuRes.items.slice(0, 8));
        setCategories(catRes.categories);
        setReviews(revRes.reviews);
        setOffers(offerRes.offers);
      } catch {
        // Backend not started or DB not seeded yet
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActivePairing((p) => (p + 1) % HERO_PAIRINGS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const currentPairing = HERO_PAIRINGS[activePairing];

  const galleryImages = [
    {
      url: '/images/mootku-banner-banner-1.jpg',
      caption: 'Tufted Sofa Lounge & Pendant Lights',
    },
    {
      url: '/images/mootku-shop-about.jpg',
      caption: 'Sunlit Glass Balcony & Greenery Ceiling',
    },
    {
      url: '/images/mootku-banner-banner-3.jpg',
      caption: 'Brick Arch Art Wall & Cozy Booths',
    },
    {
      url: '/images/mootku-gallery-gallery-2.jpg',
      caption: 'Alfredo Pasta, Garlic Bread & Board Games',
    },
  ];

  return (
    <div className="overflow-hidden">
      {/* HERO SECTION */}
      <section className="relative min-h-[86vh] flex items-center bg-espresso-950 text-cream transition-colors duration-500">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-45 transition-transform duration-1000"
          style={{
            backgroundImage: "url('/images/mootku-banner-banner-2.jpg')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-espresso-950 via-espresso-950/85 to-espresso-950/35" />

        {/* Ambient Floating Glow */}
        <motion.div
          animate={{ y: [0, -14, 0], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-caramel/25 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-3 rounded-full border border-gold/40 bg-white/10 backdrop-blur-md pl-2 pr-4 py-1 text-xs font-medium text-gold">
              <img
                src="/images/mootku-logo.png"
                alt="Mootku Cafe"
                className="h-7 w-7 rounded-full bg-white object-contain p-0.5"
              />
              Mootku Cafe &amp; Resto • Food For Every Mood
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold leading-[1.08] tracking-tight">
              Cozy Moments &amp; <span className="text-gold italic">Food For Every Mood</span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg text-cream/80 leading-relaxed">
              Welcome to <strong className="text-gold">Mootku Cafe &amp; Resto</strong> in Niladri Vihar, Bhubaneswar — our signature panda-themed dining lounge serving artisanal coffee, shakes, Continental pastas &amp; pizzas, Chinese starters, and North Indian classics.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/menu">
                <Button size="lg" variant="secondary" className="text-sm font-semibold">
                  Explore Menu <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/reserve">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-gold/50 text-cream hover:bg-gold/15"
                >
                  <CalendarCheck className="h-4 w-4" /> Reserve a Table
                </Button>
              </Link>
              <Link href="/track">
                <Button size="lg" variant="ghost" className="text-gold hover:bg-white/10">
                  <Radio className="h-4 w-4" /> Track Order
                </Button>
              </Link>
            </div>

            {/* Live Interactive Theme Palette Bar */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-gold/90 font-semibold">
                <Palette className="h-3.5 w-3.5" /> Live Theme:
              </span>
              {THEME_PRESETS.map((tp) => (
                <button
                  key={tp.id}
                  onClick={() => setPreset(tp.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold border transition-all ${
                    preset === tp.id
                      ? 'border-gold bg-white/20 text-white scale-105 shadow-sm'
                      : 'border-white/20 text-cream/75 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: tp.swatches[1] }}
                  />
                  {tp.name.split(' ')[0]}
                </button>
              ))}
              <button
                onClick={toggle}
                className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold text-gold hover:bg-white/10 transition"
              >
                {dark ? '☀️ Light' : '🌙 Dark'}
              </button>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-6 max-w-md border-t border-white/15">
              <div>
                <p className="font-serif text-2xl font-bold text-gold">4.8★</p>
                <p className="text-xs text-cream/70">Bhubaneswar Favorite</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold">45+</p>
                <p className="text-xs text-cream/70">Multi-Cuisine Dishes</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-gold">11–11</p>
                <p className="text-xs text-cream/70">Open Daily 11 AM–11 PM</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Hero Pairing Carousel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.15 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-gold/30 bg-white/10 backdrop-blur-xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                {HERO_PAIRINGS.map((pair, idx) => (
                  <button
                    key={pair.id}
                    onClick={() => setActivePairing(idx)}
                    className={`flex-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                      activePairing === idx
                        ? 'bg-gold text-espresso-950 shadow-sm'
                        : 'bg-white/10 text-cream/75 hover:bg-white/20'
                    }`}
                  >
                    {pair.id.toUpperCase()}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPairing.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-4"
                >
                  <div className="relative rounded-2xl overflow-hidden h-64">
                    <img
                      src={currentPairing.image}
                      alt={currentPairing.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3 left-3">
                      <Badge variant="gold">{currentPairing.badge}</Badge>
                    </div>
                    <div className="absolute bottom-3 left-3 rounded-full bg-black/55 backdrop-blur px-3 py-1 text-[11px] text-cream">
                      {currentPairing.calories}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-xl font-bold text-cream">
                        {currentPairing.title}
                      </h3>
                      <p className="text-xs text-cream/75">{currentPairing.subtitle}</p>
                    </div>
                    <Link
                      href="/menu"
                      className="shrink-0 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-espresso-950 hover:bg-caramel-300 transition"
                    >
                      View Menu
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ACTIVE OFFERS STRIP */}
      {offers.length > 0 && (
        <section className="bg-espresso text-cream py-4 border-y border-gold/25">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-xs font-bold text-espresso-950">
                <Flame className="h-3.5 w-3.5" /> {offers[0].badgeText}
              </span>
              <p className="text-sm font-medium">
                <strong>{offers[0].title}</strong> — {offers[0].subtitle}
              </p>
            </div>
            <span className="text-xs text-gold font-semibold">
              Use code <code className="rounded bg-white/15 px-2 py-0.5">BLISS20</code> for 20% off
            </span>
          </div>
        </section>
      )}

      {/* CUSTOMER EXPERIENCE HIGHLIGHTS */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              href: '/menu',
              title: 'Explore 58+ Dishes',
              desc: 'Coffees, shakes, pizzas, pastas, Chinese & North Indian.',
              icon: UtensilsCrossed,
              accent: 'bg-espresso text-cream',
            },
            {
              href: '/reserve',
              title: 'Reserve a Table',
              desc: 'Book sofa lounges, patio tables & birthday celebrations.',
              icon: CalendarCheck,
              accent: 'bg-caramel text-white',
            },
            {
              href: '/track',
              title: 'Track Live Order',
              desc: 'Enter your waiter-generated Order ID to watch prep live.',
              icon: Radio,
              accent: 'bg-forest text-white',
            },
            {
              href: '/menu?badge=bestseller',
              title: 'Chef’s Bestsellers',
              desc: 'Guest-favorite dishes & daily specials prepared fresh.',
              icon: Sparkles,
              accent: 'bg-gold text-espresso-950',
            },
          ].map((ws) => {
            const Icon = ws.icon;
            return (
              <Link
                key={ws.href}
                href={ws.href}
                className="group glass-card rounded-3xl p-5 shadow-warm hover:-translate-y-1 transition-all flex items-start gap-4"
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${ws.accent} shadow-sm group-hover:scale-110 transition-transform`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-serif text-base font-bold group-hover:text-caramel transition-colors">
                    {ws.title}
                  </h3>
                  <p className="text-xs opacity-75 mt-1 leading-relaxed">{ws.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* CATEGORIES GRID */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-caramel font-semibold">
              Crafted For Every Craving
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
              Explore Our Café Menu
            </h2>
          </div>
          <Link
            href="/menu"
            className="text-sm font-semibold text-espresso dark:text-gold hover:underline inline-flex items-center gap-1"
          >
            Full Menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {(categories.length > 0
            ? categories.slice(0, 12)
            : [
                { _id: '1', name: 'Coffee' },
                { _id: '2', name: 'Tea' },
                { _id: '3', name: 'Bakery Items' },
                { _id: '4', name: 'Pizza' },
                { _id: '5', name: 'Pasta' },
                { _id: '6', name: 'Desserts' },
              ]
          ).map((cat) => (
            <Link
              key={cat._id}
              href={`/menu?category=${encodeURIComponent(cat.name)}`}
              className="group glass-card rounded-2xl p-4 text-center hover:border-caramel hover:-translate-y-1 transition-all shadow-sm"
            >
              <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-caramel/15 text-espresso dark:text-gold group-hover:bg-espresso group-hover:text-cream transition-colors">
                {cat.name.includes('Bakery') || cat.name.includes('Pastries') ? (
                  <Croissant className="h-5 w-5" />
                ) : (
                  <Coffee className="h-5 w-5" />
                )}
              </div>
              <p className="text-sm font-semibold">{cat.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED BESTSELLERS */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-caramel font-semibold">
              Guest Favorites
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-1">
              Signature Brews &amp; Bakes
            </h2>
          </div>
          <Link href="/menu?badge=bestseller">
            <Button variant="outline">View All Bestsellers</Button>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 rounded-3xl bg-caramel/10 animate-pulse" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((item) => (
              <DishCard key={item._id} item={item} />
            ))}
          </div>
        ) : (
          <div className="glass-card rounded-3xl p-8 sm:p-10 text-center space-y-3 shadow-warm">
            <Coffee className="mx-auto h-10 w-10 text-caramel" />
            <h3 className="font-serif text-2xl font-bold">Fresh Dishes Coming Right Up</h3>
            <p className="text-sm opacity-75 max-w-xl mx-auto">
              Our kitchen is preparing today&apos;s featured specials. Explore our full café menu or reserve a table for your visit.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/menu">
                <Button>Browse Full Menu</Button>
              </Link>
              <Link href="/reserve">
                <Button variant="outline">Reserve a Table</Button>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* GALLERY & STORY */}
      <section className="bg-espresso-900 text-cream py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs uppercase tracking-[0.2em] text-gold font-semibold">
              Inside Mootku Cafe &amp; Resto
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mt-2">
              Panda-Themed Warmth, Great Coffee &amp; Cozy Conversations
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {galleryImages.map((g, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -6 }}
                className="group relative h-72 rounded-3xl overflow-hidden border border-gold/20"
              >
                <img
                  src={g.url}
                  alt={g.caption}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-5">
                  <p className="font-serif text-base font-semibold text-cream">{g.caption}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-12">
          <Award className="h-8 w-8 text-caramel mx-auto mb-2" />
          <h2 className="font-serif text-3xl sm:text-4xl font-bold">
            Loved by Coffee Connoisseurs
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(reviews.length > 0
            ? reviews.slice(0, 3)
            : [
                {
                  _id: 'r1',
                  customerName: 'Aarav Sharma',
                  rating: 5,
                  title: 'Best cozy hangout in Niladri Vihar',
                  comment: 'The panda-themed interiors, creamy shakes, and freshly baked pizza make Mootku Cafe our favorite spot.',
                },
                {
                  _id: 'r2',
                  customerName: 'Meera Iyer',
                  rating: 5,
                  title: 'Instant QR ordering at our table',
                  comment: 'Scanned our table QR, customized cold coffees, and our snacks arrived piping hot!',
                },
                {
                  _id: 'r3',
                  customerName: 'Siddharth Rao',
                  rating: 5,
                  title: 'Great vibes in Chandrasekharpur',
                  comment: 'Perfect place for birthday celebrations, study hangouts, and late-evening coffee.',
                },
              ]
          ).map((rev) => (
            <div key={rev._id} className="glass-card rounded-3xl p-6 shadow-warm space-y-3 hover:-translate-y-1 transition-all">
              <div className="flex gap-1">
                {Array.from({ length: rev.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-gold text-gold" />
                ))}
              </div>
              {rev.title && <h4 className="font-serif text-lg font-bold">{rev.title}</h4>}
              <p className="text-sm opacity-80 leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
              <p className="text-xs font-semibold text-caramel pt-2">— {rev.customerName}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LOCATION, HOURS & CONTACT */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="glass-card rounded-3xl overflow-hidden grid lg:grid-cols-2 shadow-warm">
          <div className="p-8 sm:p-12 space-y-6">
            <span className="text-xs uppercase tracking-[0.2em] text-caramel font-semibold">
              Visit Us Today
            </span>
            <h2 className="font-serif text-3xl font-bold">
              Niladri Vihar, Bhubaneswar
            </h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-caramel shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Address</p>
                  <p className="opacity-75">1st Floor, ATM Square, 311/2610, Niladri Vihar, Chandrasekharpur, Bhubaneswar, Odisha 751016</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-caramel shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Opening Hours</p>
                  <p className="opacity-75">Monday – Sunday: 11:00 AM – 11:00 PM</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-caramel shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Reservations &amp; Takeaway Desk</p>
                  <p className="opacity-75">+91 79780 49569 / +91 77610 34280 • mootkucafe@gmail.com</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/reserve">
                <Button>Reserve a Table</Button>
              </Link>
              <a
                href="https://wa.me/917978049569?text=Hi%20Mootku%20Cafe%20%26%20Resto%2C%20I%20would%20like%20to%20order!"
                target="_blank"
                rel="noreferrer"
              >
                <Button variant="forest">
                  <MessageCircle className="h-4 w-4" /> Order on WhatsApp
                </Button>
              </a>
            </div>
          </div>

          <div className="min-h-[340px] bg-espresso-100 dark:bg-espresso-900">
            <iframe
              title="Mootku Cafe Niladri Vihar Bhubaneswar Map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=85.7950%2C20.3180%2C85.8180%2C20.3360&layer=mapnik"
              className="h-full w-full border-0 min-h-[340px]"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
