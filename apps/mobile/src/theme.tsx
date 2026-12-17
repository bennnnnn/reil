import { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Appearance, useColorScheme } from 'react-native';

const light = {
  background: '#fbfbf9',
  surface: '#f1f2ef',
  raised: '#ffffff',
  text: '#202521',
  muted: '#626c65',
  accent: '#146653',
  onAccent: '#ffffff',
  line: '#e0e4df',
  soft: '#e8f0eb',
  danger: '#a33e37',
};
const dark: typeof light = {
  background: '#141715',
  surface: '#1e2220',
  raised: '#262b27',
  text: '#f1f4ef',
  muted: '#acb6ad',
  accent: '#92ceb3',
  onAccent: '#122b20',
  line: '#353d36',
  soft: '#273a30',
  danger: '#efaaa2',
};
export const accents = {
  teal: ['#146653', '#e8f0eb', '#92ceb3', '#273a30', '#122b20'],
  blue: ['#2b5e91', '#e9eff8', '#9dc4f2', '#26364b', '#172c43'],
  violet: ['#6e50a1', '#f0ebf8', '#c6b0eb', '#372d48', '#2e2142'],
  rose: ['#944659', '#f8ebee', '#e7a7b8', '#432d36', '#351d28'],
  amber: ['#86551c', '#f6efdf', '#e4bd82', '#403728', '#342716'],
  graphite: ['#4f5d58', '#e9edeb', '#c0cbc5', '#333c37', '#222e27'],
} as const;
type Accent = keyof typeof accents;
export type Mode = 'System' | 'Light' | 'Dark';
const defaults = { mode: 'System' as Mode, accent: 'teal' as Accent };
const Preference = createContext({
  ...defaults,
  change: async (_v: Partial<typeof defaults>) => {},
});
export function ThemeProvider({ owner, children }: { owner: string; children: React.ReactNode }) {
  const [value, setValue] = useState(defaults);
  const key =
    'veil.appearance.' + Array.from(owner, (c) => c.codePointAt(0)!.toString(16)).join('.');
  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(key)
      .then((raw) => {
        if (!raw || !active) return;
        const v = JSON.parse(raw);
        if (Object.hasOwn(accents, v.accent) && ['System', 'Light', 'Dark'].includes(v.mode))
          setValue(v);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [key]);
  useEffect(() => {
    Appearance.setColorScheme(
      value.mode === 'System' ? 'auto' : value.mode === 'Dark' ? 'dark' : 'light',
    );
    return () => Appearance.setColorScheme('auto');
  }, [value.mode]);
  async function change(patch: Partial<typeof defaults>) {
    const next = { ...value, ...patch };
    await SecureStore.setItemAsync(key, JSON.stringify(next));
    setValue(next);
  }
  return <Preference.Provider value={{ ...value, change }}>{children}</Preference.Provider>;
}
export const usePreferences = () => useContext(Preference);
export function usePalette() {
  const night = useColorScheme() === 'dark',
    pref = usePreferences(),
    c = accents[pref.accent];
  return {
    ...(night ? dark : light),
    accent: night ? c[2] : c[0],
    soft: night ? c[3] : c[1],
    onAccent: night ? c[4] : light.onAccent,
  };
}
