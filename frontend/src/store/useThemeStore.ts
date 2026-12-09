import { create } from 'zustand';

export type CafeThemePreset = 'signature' | 'matcha' | 'mocha' | 'copper';

export interface ThemePresetMeta {
  id: CafeThemePreset;
  name: string;
  tagline: string;
  swatches: [string, string, string];
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'signature',
    name: 'Signature Espresso',
    tagline: 'Roasted cocoa, caramel & warm cream',
    swatches: ['#4B2E2A', '#C08A5A', '#2F4F3A'],
  },
  {
    id: 'matcha',
    name: 'Matcha & Oat',
    tagline: 'Botanical ceremonial green & oat milk',
    swatches: ['#1F3D2E', '#7AA874', '#C08A5A'],
  },
  {
    id: 'mocha',
    name: 'Velvet Rose Mocha',
    tagline: 'Deep berry roast & rose caramel',
    swatches: ['#422229', '#C87D75', '#2F4F3A'],
  },
  {
    id: 'copper',
    name: 'Amber Roastery',
    tagline: 'Toasted copper, honey & dark teak',
    swatches: ['#382218', '#D17B3F', '#295240'],
  },
];

interface ThemeState {
  dark: boolean;
  preset: CafeThemePreset;
  soundFx: boolean;
  toggle: () => void;
  setPreset: (preset: CafeThemePreset) => void;
  toggleSoundFx: () => void;
  init: () => void;
}

function applyThemeToDOM(dark: boolean, preset: CafeThemePreset) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.setAttribute('data-theme', preset);
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  dark: false,
  preset: 'signature',
  soundFx: true,

  init: () => {
    if (typeof window === 'undefined') return;
    const savedDark = localStorage.getItem('bnb_theme') === 'dark';
    const savedPreset = (localStorage.getItem('bnb_preset') as CafeThemePreset) || 'signature';
    const savedSound = localStorage.getItem('bnb_sound') !== 'false';
    applyThemeToDOM(savedDark, savedPreset);
    set({ dark: savedDark, preset: savedPreset, soundFx: savedSound });
  },

  toggle: () => {
    const next = !get().dark;
    if (typeof window !== 'undefined') {
      localStorage.setItem('bnb_theme', next ? 'dark' : 'light');
    }
    applyThemeToDOM(next, get().preset);
    set({ dark: next });
  },

  setPreset: (preset) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('bnb_preset', preset);
    }
    applyThemeToDOM(get().dark, preset);
    set({ preset });
  },

  toggleSoundFx: () => {
    const next = !get().soundFx;
    if (typeof window !== 'undefined') {
      localStorage.setItem('bnb_sound', String(next));
    }
    set({ soundFx: next });
  },
}));
