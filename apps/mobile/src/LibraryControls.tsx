import {
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type Glyph } from './Chrome';
import { usePalette } from './theme';

export function Row({
  label,
  detail,
  icon,
  onPress,
  selected,
  minHeight = 56,
}: {
  label: string;
  detail?: string;
  icon?: Glyph;
  selected?: boolean;
  minHeight?: number;
  onPress?: () => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight,
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 9,
        backgroundColor: pressed ? p.soft : 'transparent',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: p.line,
      })}
    >
      {icon && <Icon name={icon} size={20} color={p.muted} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 16, color: p.text, fontWeight: '500' }}>{label}</Text>
        {detail && <Text style={{ fontSize: 14, color: p.muted }}>{detail}</Text>}
      </View>
      {selected ? (
        <Icon name="check" color={p.accent} size={18} />
      ) : (
        selected === undefined && onPress && <Icon name="chevron" color={p.muted} size={16} />
      )}
    </Pressable>
  );
}
export function SheetBody({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const p = usePalette(),
    insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        { justifyContent: 'flex-end', backgroundColor: '#121b1865' },
      ]}
    >
      <Pressable accessible={false} style={{ flex: 1 }} onPress={close} />
      <View
        style={{
          maxHeight: '86%',
          paddingHorizontal: 20,
          paddingBottom: Math.max(18, insets.bottom),
          backgroundColor: p.raised,
          borderTopLeftRadius: 25,
          borderTopRightRadius: 25,
        }}
      >
        <View
          style={{
            width: 34,
            height: 4,
            borderRadius: 2,
            alignSelf: 'center',
            marginVertical: 10,
            backgroundColor: p.line,
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54 }}>
          <Text
            accessibilityRole="header"
            style={{ flex: 1, color: p.text, fontSize: 22, fontWeight: '600', letterSpacing: -0.5 }}
          >
            {title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close dialog"
            onPress={close}
            style={{ width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="close" color={p.muted} />
          </Pressable>
        </View>
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 10, paddingBottom: 4 }}
        >
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
export function Sheet(props: React.ComponentProps<typeof SheetBody>) {
  return (
    <Modal transparent animationType="fade" onRequestClose={props.close}>
      <SheetBody {...props} />
    </Modal>
  );
}
export function byteSize(n: number) {
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KiB';
  return (n / 1048576).toFixed(1) + ' MiB';
}
