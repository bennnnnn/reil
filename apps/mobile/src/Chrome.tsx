import { Pressable, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { usePalette } from './theme';

const shapes = {
  more: '<circle cx="4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>',
  cloud: '<path d="M6 18a5 5 0 0 1-.3-10 6.5 6.5 0 0 1 12.4 0A5 5 0 0 1 18 18H6Z"/>',
  drive: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 14h18m-5 3h1m-9 0h4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.1"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7"/>',
  shield:
    '<path d="m12 3 8 3v6c0 4-3.7 7-8 9-4.3-2-8-5-8-9V6l8-3Z"/><path d="m8.5 12 2.3 2.3 4.7-4.8"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  layout:
    '<path d="M4 7h7m5 0h4M4 17h3m5 0h8"/><rect x="11" y="4" width="5" height="6" rx="1.5"/><rect x="7" y="14" width="5" height="6" rx="1.5"/>',
  folder:
    '<path d="M3 8V6a2 2 0 0 1 2-2h4l2.5 3H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z"/>',
  settings:
    '<path d="m10 3-1 3-3-1-2 3 2 3-2 2 2 4 3-1 1 3h4l1-3 3 1 2-4-2-2 2-3-2-3-3 1-1-3h-4Z"/><circle cx="12" cy="11" r="3"/>',
  photo:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 5 5 3-3 4 4"/>',
  video: '<rect x="3" y="5" width="13" height="14" rx="3"/><path d="m16 10 5-3v10l-5-3"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  play: '<path d="m8 4 12 8-12 8V4Z"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  camera:
    '<path d="M8 5l2-2h4l2 2h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
} as const;
export type Glyph = keyof typeof shapes;
export function Icon({ name, color, size = 22 }: { name: Glyph; color: string; size?: number }) {
  return (
    <SvgXml
      width={size}
      height={size}
      accessible={false}
      xml={
        '<svg viewBox="0 0 24 24" fill="none" stroke="' +
        color +
        '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
        shapes[name] +
        '</svg>'
      }
    />
  );
}
export function Header({ children }: { children?: React.ReactNode }) {
  const p = usePalette();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 18,
        minHeight: 54,
        gap: 8,
      }}
    >
      <View
        accessible
        accessibilityLabel="Veil"
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}
      >
        <Icon name="shield" size={23} color={p.accent} />
        <Text style={{ color: p.text, fontSize: 24, fontWeight: '700', letterSpacing: -1.1 }}>
          veil
        </Text>
      </View>
      {children}
    </View>
  );
}

export function Back({
  onPress,
  label = 'Back',
  color,
  disabled,
}: {
  onPress: () => void;
  label?: string;
  color?: string;
  disabled?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="back" color={color ?? p.text} />
    </Pressable>
  );
}
