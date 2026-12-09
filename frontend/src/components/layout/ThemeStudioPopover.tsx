'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, Sun, Moon, Volume2, VolumeX, Check } from 'lucide-react';
import { THEME_PRESETS, useThemeStore } from '@/store/useThemeStore';

export function ThemeStudioPopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { dark, preset, soundFx, toggle, setPreset, toggleSoundFx } = useThemeStore();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={ref} className="relative flex items-center gap-1.5">
      <button
        onClick={toggle}
        aria-label="Toggle dark mode"
        title={dark ? 'Switch to Warm Cream Light Mode' : 'Switch to Roasted Dark Mode'}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-caramel/25 text-espresso dark:text-gold hover:bg-caramel/15 transition-all active:scale-95"
      >
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Theme Studio"
        title="Customize Café Theme"
        className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-all active:scale-95 ${
          open
            ? 'bg-espresso text-cream border-espresso dark:bg-caramel dark:text-espresso-950'
            : 'border-caramel/25 text-espresso dark:text-gold hover:bg-caramel/15'
        }`}
      >
        <Palette className="h-4 w-4" />
        <span className="hidden xl:inline">Theme</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-12 z-50 w-72 rounded-3xl glass-card bg-cream-50/95 dark:bg-espresso-950/95 p-4 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-serif text-base font-bold">Café Theme Studio</p>
                <p className="text-[11px] opacity-65">Applies across POS, KDS &amp; Admin</p>
              </div>
              <button
                onClick={toggleSoundFx}
                title="Toggle UI & Order Chime Sounds"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-caramel/25 hover:bg-caramel/15"
              >
                {soundFx ? <Volume2 className="h-4 w-4 text-caramel" /> : <VolumeX className="h-4 w-4 opacity-50" />}
              </button>
            </div>

            {/* Light / Dark Segmented Switch */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-caramel/10 p-1">
              <button
                onClick={() => dark && toggle()}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                  !dark ? 'bg-espresso text-cream shadow-sm' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Cream Light
              </button>
              <button
                onClick={() => !dark && toggle()}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                  dark ? 'bg-caramel text-espresso-950 shadow-sm' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Espresso Dark
              </button>
            </div>

            {/* Palette Presets */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-caramel">
                Atmosphere Palettes
              </p>
              {THEME_PRESETS.map((p) => {
                const active = preset === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setPreset(p.id)}
                    className={`w-full flex items-center justify-between rounded-2xl border p-2.5 text-left transition ${
                      active
                        ? 'border-caramel bg-caramel/15 shadow-sm'
                        : 'border-caramel/15 hover:bg-caramel/10'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-bold flex items-center gap-1.5">
                        {p.name}
                        {active && <Check className="h-3.5 w-3.5 text-forest dark:text-gold" />}
                      </p>
                      <p className="text-[10px] opacity-65 truncate">{p.tagline}</p>
                    </div>
                    <div className="flex items-center -space-x-1.5 shrink-0">
                      {p.swatches.map((hex, i) => (
                        <span
                          key={i}
                          className="h-5 w-5 rounded-full border-2 border-white dark:border-espresso-900 shadow-sm"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
