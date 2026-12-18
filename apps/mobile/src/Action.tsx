import { Pressable, Text } from 'react-native';
import { usePalette } from './theme';

type Props = { label: string; onPress?: () => void; primary?: boolean; disabled?: boolean };
export function Action({ label, onPress, primary, disabled }: Props) {
  const p = usePalette();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
    accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => ({
      minHeight: 50, padding: 13, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: primary ? p.accent : p.line,
      backgroundColor: primary ? p.accent : p.raised, opacity: disabled ? 0.65 : pressed ? 0.78 : 1,
    })}>
    <Text style={{ color: primary ? p.onAccent : p.text, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
  </Pressable>;
}
