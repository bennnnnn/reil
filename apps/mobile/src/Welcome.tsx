import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Action } from './Action';
import { usePalette } from './theme';

const scenes = [
  ['Choose what to move', 'Pick photos and videos together from your phone.'],
  ['Keep the full original', 'Veil verifies the cloud copy, down to the last byte.'],
  ['Decide what stays', 'Keep the original in Photos or give permission to remove it.'],
];
const pictures = [require('../assets/mountain.png'), require('../assets/dunes.png'),
  require('../assets/flowers.png'), require('../assets/coast.png')];

function Illustration({ page }: { page: number }) {
  const p = usePalette();
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.art}>
    {page === 0 ? <View style={[styles.grid, { backgroundColor: p.raised, borderColor: p.line }]}>
      {pictures.map((image, index) => <View key={index} style={styles.tile}>
        <Image source={image} style={styles.fill} />
        {index === 1 && <View style={[styles.check, { backgroundColor: p.accent }]}>
          <Text allowFontScaling={false} style={{ color: p.onAccent, fontWeight: '800' }}>✓</Text>
        </View>}
      </View>)}
    </View> : <>
      <Image source={pictures[1]} style={[styles.print, { borderColor: p.raised }]} />
      <View style={[styles.stamp, { borderColor: p.line, backgroundColor: p.raised }]}>
        <Text allowFontScaling={false} style={{ color: p.text, fontSize: 14, fontWeight: '600' }}>
          {page === 1 ? '✓   Original verified' : 'Remove from Photos?'}
        </Text>
        {page === 2 && <Text allowFontScaling={false} style={{ color: p.muted, marginTop: 8 }}>Keep         Remove</Text>}
      </View>
    </>}
  </View>;
}

export function Welcome({ enter }: { enter: (mode: 'signup' | 'signin') => void }) {
  const p = usePalette();
  const [page, setPage] = useState(0);
  const [width, setWidth] = useState(0);
  const { width: initialWidth } = useWindowDimensions();
  const pane = width || initialWidth - 40;
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const select = (index: number) => {
    setPage(index);
    pager.current?.scrollTo({ x: pane * index, animated: false });
  };
  return <ScrollView contentContainerStyle={styles.body}>
    <View style={styles.story} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => pager.current?.scrollTo({ x: pane * page, animated: false })}
        onMomentumScrollEnd={e => setPage(Math.max(0, Math.min(2, Math.round(e.nativeEvent.contentOffset.x / pane))))}>
        {scenes.map(([title, body], i) => <View key={title} style={[styles.slide, { width: pane }]}
          accessibilityElementsHidden={page !== i} importantForAccessibility={page === i ? 'auto' : 'no-hide-descendants'}>
          <Illustration page={i} />
          <Text accessibilityRole="header" style={[styles.title, { color: p.text }]}>{title}</Text>
          <Text style={[styles.copy, { color: p.muted }]}>{body}</Text>
        </View>)}
      </ScrollView>
      <View style={styles.dots}>{scenes.map(([title], i) =>
        <Pressable key={title} accessibilityRole="button" accessibilityLabel={`Page ${i + 1} of 3, ${title}`}
          accessibilityState={{ selected: i === page }} onPress={() => select(i)} style={styles.dotButton}>
          <View style={{ width: page === i ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: page === i ? p.accent : p.line }} />
        </Pressable>)}</View>
    </View>
    <View style={styles.actions}>
      <Action label="Create an account" primary onPress={() => enter('signup')} />
      <Action label="Sign in" onPress={() => enter('signin')} />
    </View>
  </ScrollView>;
}
const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingVertical: 8, flexGrow: 1, justifyContent: 'space-between', gap: 20 },
  story: { flexGrow: 1, justifyContent: 'center' }, slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  art: { width: '100%', height: 220, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  grid: { width: 176, padding: 5, borderWidth: 1, borderRadius: 19, gap: 4, flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: 80, height: 80, borderRadius: 6, overflow: 'hidden' }, fill: { width: '100%', height: '100%' },
  check: { position: 'absolute', bottom: 4, right: 4, width: 23, height: 23, borderRadius: 12, borderColor: 'white', borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  print: { width: 164, height: 190, borderRadius: 18, borderWidth: 5 },
  stamp: { position: 'absolute', bottom: 4, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  title: { fontSize: 32, fontWeight: '700', letterSpacing: -1.1, textAlign: 'center' },
  copy: { fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 290, marginTop: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center' }, dotButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  actions: { gap: 10, paddingBottom: 6 },
});
