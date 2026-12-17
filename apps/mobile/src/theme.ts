import { useColorScheme } from 'react-native';

const light = {
  background: '#fbfbf9', surface: '#f1f2ef', raised: '#ffffff', text: '#202521',
  muted: '#626c65', accent: '#146653', onAccent: '#ffffff', line: '#e0e4df',
  soft: '#e8f0eb', danger: '#a33e37',
};
const dark: typeof light = {
  background: '#141715', surface: '#1e2220', raised: '#262b27', text: '#f1f4ef',
  muted: '#acb6ad', accent: '#92ceb3', onAccent: '#122b20', line: '#353d36',
  soft: '#273a30', danger: '#efaaa2',
};
export const usePalette = () => useColorScheme() === 'dark' ? dark : light;
