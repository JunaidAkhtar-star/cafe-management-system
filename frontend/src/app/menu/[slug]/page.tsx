'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  Flame,
  Heart,
  Star,
  AlertTriangle,
  ConciergeBell,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { MenuItem } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/useAuthStore';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function DishDetailPage() {
  const params = useParams();
  const slug = String(params.slug);
  const { user } = useAuthStore();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, { label: string; priceDelta: number }>
  >({});
  const [selectedAddOns, setSelectedAddOns] = useState<Record<string, number>>({});
  const [favorited, setFavorited] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await apiFetch<{ item: MenuItem }>(`/menu/items/${slug}`);
        setItem(res.item);

        // Initialize default variants
        const defaults: Record<string, { label: string; priceDelta: number }> = {};
        res.item.variants?.forEach((vg) => {
          const def = vg.options.find((o) => o.isDefault) || vg.options[0];
          if (def) defaults[vg.name] = { label: def.label, priceDelta: def.priceDelta };
        });
        setSelectedVariants(defaults);

        const revRes = await apiFetch<{ reviews: any[] }>(
          `/reviews?menuItemId=${res.item._id}`
        );
        setReviews(revRes.reviews);
      } catch {
        setItem(null);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [slug]);

  if (loading) {
    return <div className="mx-auto max-w-6xl p-10 h-96 animate-pulse bg-caramel/10 rounded-3xl my-10" />;
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl p-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold">Dish Not Found</h1>
        <Link href="/menu">
          <Button>Back to Menu</Button>
        </Link>
      </div>
    );
  }

  const basePrice = item.discountPrice ?? item.price;
  const variantTotal = Object.values(selectedVariants).reduce((s, v) => s + v.priceDelta, 0);
  const addOnTotal = Object.values(selectedAddOns).reduce((s, p) => s + p, 0);
  const totalUnitPrice = basePrice + variantTotal + addOnTotal;

  async function handleToggleFavorite() {
    if (!item) return;
    if (!user) {
      const next = !favorited;
      setFavorited(next);
      try {
        const stored = JSON.parse(localStorage.getItem('mootku_guest_favorites') || '[]') as string[];
        const updated = next
          ? Array.from(new Set([...stored, item._id]))
          : stored.filter((id) => id !== item._id);
        localStorage.setItem('mootku_guest_favorites', JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      toast.success(next ? 'Saved to favorites!' : 'Removed from favorites');
      return;
    }
    try {
      const res = await apiFetch<{ isFavorited: boolean }>(`/auth/favorites/${item._id}`, {
        method: 'POST',
      });
      setFavorited(res.isFavorited);
      toast.success(res.isFavorited ? 'Saved to favorites!' : 'Removed from favorites');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await apiFetch<{ review: any }>('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          menuItemId: item!._id,
          rating,
          comment,
          customerName: user?.name || 'Café Guest',
        }),
      });
      setReviews((prev) => [res.review, ...prev]);
      setComment('');
      toast.success('Thank you for sharing your review!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      <Link
        href="/menu"
        className="inline-flex items-center gap-2 text-sm font-medium text-caramel hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Menu
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Image Column */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative rounded-3xl overflow-hidden shadow-warm border border-caramel/20 aspect-[4/3]">
            <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
            <button
              onClick={handleToggleFavorite}
              className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-espresso shadow hover:scale-105 transition"
            >
              <Heart className={`h-5 w-5 ${favorited ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
          </div>

          <div className="glass-card rounded-2xl p-4 grid grid-cols-3 gap-3 text-center text-xs">
            <div>
              <Clock className="mx-auto h-4 w-4 text-caramel mb-1" />
              <p className="font-semibold">{item.prepTimeMinutes} mins</p>
              <p className="opacity-65">Prep Time</p>
            </div>
            <div>
              <Flame className="mx-auto h-4 w-4 text-caramel mb-1" />
              <p className="font-semibold">{item.calories} kcal</p>
              <p className="opacity-65">Energy</p>
            </div>
            <div>
              <Star className="mx-auto h-4 w-4 text-gold fill-gold mb-1" />
              <p className="font-semibold">{item.rating?.toFixed(1)} / 5</p>
              <p className="opacity-65">{item.reviewCount} Reviews</p>
            </div>
          </div>
        </div>

        {/* Customization Column */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap gap-2 mb-2">
              <Badge>{item.categoryName}</Badge>
              {item.dietary?.isVeg ? (
                <Badge variant="green">Pure Veg</Badge>
              ) : (
                <Badge variant="danger">Non-Veg</Badge>
              )}
              {item.dietary?.isVegan && <Badge variant="green">Vegan</Badge>}
              {item.badges?.isBestseller && <Badge variant="gold">★ Bestseller</Badge>}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold">{item.name}</h1>
            <p className="mt-2 text-sm opacity-80 leading-relaxed">{item.description}</p>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-bold text-espresso dark:text-gold">
                {formatCurrency(totalUnitPrice)}
              </span>
              {item.discountPrice && (
                <span className="text-base line-through opacity-50">{formatCurrency(item.price)}</span>
              )}
            </div>
          </div>

          {/* Ingredients & Allergens */}
          <div className="space-y-2 text-xs">
            {item.ingredients?.length > 0 && (
              <p>
                <strong className="text-caramel">Ingredients:</strong> {item.ingredients.join(', ')}
              </p>
            )}
            {item.allergens?.length > 0 && (
              <p className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                <strong>Allergens:</strong> {item.allergens.join(', ')}
              </p>
            )}
          </div>

          {/* Variants */}
          {item.variants?.map((vg) => (
            <div key={vg.name} className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-caramel">
                {vg.name} {vg.isRequired && '*'}
              </label>
              <div className="flex flex-wrap gap-2">
                {vg.options.map((opt) => {
                  const active = selectedVariants[vg.name]?.label === opt.label;
                  return (
                    <button
                      key={opt.label}
                      onClick={() =>
                        setSelectedVariants((prev) => ({
                          ...prev,
                          [vg.name]: { label: opt.label, priceDelta: opt.priceDelta },
                        }))
                      }
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-espresso text-cream border-espresso dark:bg-caramel dark:text-espresso-950'
                          : 'border-caramel/30 hover:bg-caramel/10'
                      }`}
                    >
                      {opt.label}
                      {opt.priceDelta > 0 && ` (+${formatCurrency(opt.priceDelta)})`}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Add-ons */}
          {item.addOns?.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-caramel">
                Optional Add-Ons
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {item.addOns.map((ao) => {
                  const checked = selectedAddOns[ao.name] !== undefined;
                  return (
                    <button
                      key={ao.name}
                      onClick={() =>
                        setSelectedAddOns((prev) => {
                          const copy = { ...prev };
                          if (copy[ao.name] !== undefined) delete copy[ao.name];
                          else copy[ao.name] = ao.price;
                          return copy;
                        })
                      }
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                        checked
                          ? 'border-forest bg-forest/10 text-forest dark:text-emerald-300'
                          : 'border-caramel/25 hover:bg-caramel/10'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {ao.name}
                      </span>
                      <span className="font-semibold">+{formatCurrency(ao.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Table Ordering Guidance Banner (No online ordering button) */}
          <div className="rounded-2xl border border-caramel/30 bg-caramel/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-espresso dark:text-gold flex items-center gap-1.5">
                <ConciergeBell className="h-4 w-4 text-caramel" />
                {item.isAvailable
                  ? `Estimated Total: ${formatCurrency(totalUnitPrice)} • Order With Your Waiter`
                  : 'Currently Out of Stock'}
              </p>
              <p className="text-xs opacity-75">
                Show this dish to your table waiter. They will book your order and give you a Tracking ID to follow preparation live.
              </p>
            </div>
            <Link href="/track" className="shrink-0">
              <Button size="sm" variant="outline">
                Track My Order
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <h2 className="font-serif text-2xl font-bold">Ratings &amp; Guest Reviews</h2>

        <form onSubmit={handleSubmitReview} className="flex flex-col sm:flex-row gap-3">
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3 py-2.5 text-sm"
          >
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {r} ★ Stars
              </option>
            ))}
          </select>
          <input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share how you liked this dish..."
            className="flex-1 rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-4 py-2.5 text-sm"
          />
          <Button type="submit" disabled={submittingReview}>
            {submittingReview ? 'Posting...' : 'Post Review'}
          </Button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.length === 0 ? (
            <p className="text-sm opacity-70">Be the first to review {item.name}!</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="rounded-2xl border border-caramel/20 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{rev.customerName}</span>
                  <div className="flex gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-gold text-gold" />
                    ))}
                  </div>
                </div>
                <p className="text-sm opacity-80">{rev.comment}</p>
                {rev.reply && (
                  <p className="text-xs text-caramel bg-caramel/10 rounded-lg p-2">
                    <strong>Café Reply:</strong> {rev.reply}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
