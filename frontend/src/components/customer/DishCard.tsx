'use client';

import Link from 'next/link';
import { Star, ArrowRight, Clock, Flame, Leaf } from 'lucide-react';
import { MenuItem } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';

export function DishCard({ item }: { item: MenuItem }) {
  const effectivePrice = item.discountPrice ?? item.price;

  return (
    <div className="group glass-card rounded-3xl overflow-hidden shadow-warm flex flex-col justify-between hover:-translate-y-1 transition-transform duration-200">
      <Link href={`/menu/${item.slug}`} className="block">
        <div className="relative h-52 w-full overflow-hidden">
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {item.badges?.isBestseller && <Badge variant="gold">★ Bestseller</Badge>}
            {item.badges?.isChefSpecial && <Badge variant="espresso">Chef&apos;s Special</Badge>}
            {item.badges?.isNew && <Badge variant="green">New</Badge>}
            {!item.isAvailable && <Badge variant="danger">Out of Stock</Badge>}
          </div>

          {/* Veg/Non-veg indicator */}
          <div className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-md bg-white/95 shadow">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                item.dietary?.isVeg ? 'bg-emerald-600' : 'bg-red-600'
              }`}
            />
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 backdrop-blur px-2.5 py-1">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" />
              {item.rating?.toFixed(1)} ({item.reviewCount})
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/50 backdrop-blur px-2.5 py-1">
              <Clock className="h-3 w-3" /> {item.prepTimeMinutes}m
            </span>
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-caramel font-semibold">
            <span>{item.categoryName}</span>
            <div className="flex items-center gap-1.5">
              {item.dietary?.isVegan && (
                <span className="inline-flex items-center gap-0.5 text-forest dark:text-emerald-400">
                  <Leaf className="h-3 w-3" /> Vegan
                </span>
              )}
              {item.dietary?.isSpicy && (
                <span className="inline-flex items-center gap-0.5 text-orange-600">
                  <Flame className="h-3 w-3" /> {item.spiceLevel}
                </span>
              )}
            </div>
          </div>

          <h3 className="mt-1 font-serif text-lg font-bold text-espresso dark:text-cream group-hover:text-caramel transition-colors">
            {item.name}
          </h3>
          <p className="mt-1 text-xs opacity-75 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>
      </Link>

      <div className="px-4 pb-4 pt-1 flex items-center justify-between">
        <div>
          <span className="text-lg font-bold text-espresso dark:text-gold">
            {formatCurrency(effectivePrice)}
          </span>
          {item.discountPrice && (
            <span className="ml-2 text-xs line-through opacity-50">
              {formatCurrency(item.price)}
            </span>
          )}
        </div>

        <Link
          href={`/menu/${item.slug}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-espresso/10 px-3.5 py-2 text-xs font-semibold text-espresso dark:bg-caramel/20 dark:text-gold hover:bg-espresso hover:text-cream dark:hover:bg-caramel dark:hover:text-espresso-950 transition"
        >
          {item.isAvailable ? 'View Details' : 'Sold Out'}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
