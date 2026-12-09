'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Phone, Mail, Instagram, Facebook, MessageCircle, ShieldCheck } from 'lucide-react';
import { isStaffPortalRoute } from '@/lib/staffPortal';

export function Footer() {
  const pathname = usePathname();

  if (isStaffPortalRoute(pathname)) {
    return (
      <footer className="mt-16 border-t border-caramel/20 bg-espresso-950 text-cream/75">
        <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-cream">
            <ShieldCheck className="h-4 w-4 text-caramel" />
            Mootku Cafe &amp; Resto — Staff Operations Portal
          </div>
          <p className="text-cream/60">
            Role-Based Access Control • Real-Time Kitchen, POS &amp; Inventory Sync
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-20 border-t border-caramel/20 bg-espresso-950 text-cream">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white p-1 shadow-warm border border-caramel/40 overflow-hidden">
                <img
                  src="/images/mootku-logo.png"
                  alt="Mootku Cafe & Resto"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-cream">Mootku Cafe &amp; Resto</h3>
                <p className="text-xs text-gold/80 tracking-wider uppercase">Food For Every Mood</p>
              </div>
            </div>
            <p className="text-sm text-cream/75 leading-relaxed max-w-sm">
              Bhubaneswar&apos;s cozy panda-themed rooftop café &amp; multi-cuisine kitchen — serving
              craft espresso, shakes, Chinese, North Indian, and sizzling Continental comfort food.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-caramel transition"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-caramel transition"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="https://wa.me/917978049569?text=Hi%20Mootku%20Cafe%20%26%20Resto%2C%20I%20would%20like%20to%20place%20an%20order!"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-xs font-semibold text-white hover:bg-forest-500 transition"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp Order
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-serif text-base font-semibold text-gold mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm text-cream/80">
              <li><Link href="/" className="hover:text-gold transition">Home</Link></li>
              <li><Link href="/menu" className="hover:text-gold transition">Explore Menu</Link></li>
              <li><Link href="/reserve" className="hover:text-gold transition">Book a Table</Link></li>
              <li><Link href="/track" className="hover:text-gold transition">Track Live Order</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-base font-semibold text-gold mb-4">Visit Mootku Cafe</h4>
            <ul className="space-y-3 text-sm text-cream/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-caramel shrink-0 mt-0.5" />
                <span>1st Floor, ATM Square, 311/2610, Niladri Vihar, Chandrasekharpur, Bhubaneswar, Odisha 751016</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-caramel shrink-0" />
                <span>+91 79780 49569 / +91 77610 34280</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-caramel shrink-0" />
                <span>mootkucafe@gmail.com</span>
              </li>
              <li className="text-xs text-gold/90 pt-1">
                Monday – Sunday: 11:00 AM – 11:00 PM
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-cream/60 gap-2">
          <p>© {new Date().getFullYear()} Mootku Cafe &amp; Resto, Bhubaneswar. All rights reserved.</p>
          <p>Freshly Prepared • Book Your Table &amp; Track Live Orders</p>
        </div>
      </div>
    </footer>
  );
}
