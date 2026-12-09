'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuthStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    referralCode: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      toast.success('Welcome to Mootku Cafe! You earned 100 bonus loyalty points.');
      router.push('/profile');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="glass-card rounded-3xl p-8 shadow-warm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white p-1 shadow-warm border border-caramel/30 overflow-hidden">
            <img src="/images/mootku-logo.png" alt="Mootku Cafe Logo" className="h-full w-full object-contain" />
          </div>
          <h1 className="font-serif text-3xl font-bold">Join Mootku Rewards</h1>
          <p className="text-xs opacity-70">Earn points on every order, save favorites &amp; unlock Gold perks</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            required
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
          />
          <input
            placeholder="Phone Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
          />
          <div className="relative">
            <input
              required
              type={showPassword ? 'text' : 'password'}
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 pl-3.5 pr-11 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-2.5 rounded-lg p-1 text-caramel hover:bg-caramel/15 transition"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <input
            placeholder="Referral Code (Optional)"
            value={form.referralCode}
            onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })}
            className="w-full rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-3.5 py-2.5 text-sm"
          />

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account & Claim 100 Pts'}
          </Button>
        </form>

        <p className="text-center text-xs opacity-75">
          Already have an account?{' '}
          <Link href="/login" className="text-caramel font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
