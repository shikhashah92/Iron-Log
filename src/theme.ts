import { useColorScheme } from 'react-native';
import type { Theme } from './model';

// Uplift: mint and graphite (brand kit v1.0). Two mints on purpose: `brand` (Mint 500) is for fills with graphite on
// top, never white; `accent` is mint that reads as text or an icon (Mint 700 on light surfaces, Mint 500 on dark).
// Mint means one of two things: the next thing to do (the main button, a tick) or a gain. What is merely chosen (a
// selected tab or filter) is `fill`: graphite on light, paper on dark. `slab` is the graphite block that holds the one
// thing that matters now (the dock in a workout, the result when it ends); it is dark in both themes. Every text colour is 4.5:1 or better on the
// surfaces it sits on (tests/core.test.ts checks).
const light = {
  bg: '#F7F7F5', card: '#FFFFFF', text: '#1D2125', muted: '#5F666C', border: '#E1E1DC', chip: '#EDEDE9',
  brand: '#16E29A', accent: '#087F56', onAccent: '#1D2125', accentSoft: '#E8FCF4',
  fill: '#1D2125', onFill: '#F7F7F5',
  slab: '#1D2125', onSlab: '#F7F7F5', slabMuted: '#9AA0A6', slabSoft: '#2B3136',
  good: '#087F56', goodSoft: '#E8FCF4', danger: '#CE2C31',
  field: '#FFFFFF', fieldBorder: '#C4C8CC', hint: '#6B7278', warnBg: '#FDF3DD', warnText: '#7A5200',
};
const dark: typeof light = {
  bg: '#1D2125', card: '#262B30', text: '#F7F7F5', muted: '#9AA0A6', border: '#3A4046', chip: '#30363C',
  brand: '#16E29A', accent: '#16E29A', onAccent: '#1D2125', accentSoft: '#15372B',
  fill: '#F7F7F5', onFill: '#1D2125',
  slab: '#0F1214', onSlab: '#F7F7F5', slabMuted: '#8B9299', slabSoft: '#1F2428',
  good: '#16E29A', goodSoft: '#15372B', danger: '#FF6B6F',
  field: '#2A3036', fieldBorder: '#4A5158', hint: '#9AA0A6', warnBg: '#3A2E12', warnText: '#F2B233',
};
export type Colors = typeof light;

export function useColors(pref: Theme): { c: Colors; dark: boolean } {
  const system = useColorScheme();
  const isDark = pref === 'dark' || (pref === 'system' && system === 'dark');
  return { c: isDark ? dark : light, dark: isDark };
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 14, lg: 16, pill: 999 };
/** One family, Archivo (self-hosted), for everything; numbers use tabular figures so columns line up. */
export const sans = '"Archivo", system-ui, -apple-system, sans-serif';
export const font = { cap: 12, small: 14, body: 17, title: 22, h1: 30, big: 40 };
/** Small capitals for labels and buttons: short text only, never a sentence. */
export const caps = { fontWeight: '800', letterSpacing: 1.1, textTransform: 'uppercase' } as const;
