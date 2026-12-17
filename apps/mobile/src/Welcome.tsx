import { useCallback, useEffect, useRef, useState } from 'react';
import { Easing, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { photos } from './PhotoHeading';
import { Action } from './Action';
import { useWelcomeMotion } from './useWelcomeMotion';
import { usePalette } from './theme';

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const scenes = [
  ['Choose what to move', 'Pick photos and videos together from your phone.'],
  ['Keep the full original', 'Veil verifies the cloud copy, down to the last byte.'],
  ['Decide what stays', 'Keep the original in Photos or give permission to remove it.'],
];
const pictures = [photos.mountain, photos.dunes, photos.flowers, photos.coast];

function Illustration({ page }: { page: number }) {
  const p = usePalette();
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.art}>
    {page === 0 ? <View style={[styles.grid, { backgroundColor: p.raised, borderColor: p.line }]}>
      {[pictures.slice(0, 2), pictures.slice(2)].map((row, rowIndex) =>
        <View key={rowIndex} style={styles.photoRow}>{row.map((image, column) =>
          <View key={column} style={styles.tile}>
            <Image source={image} style={styles.fill} />
            {rowIndex === 0 && column === 1 && <View style={[styles.check, { backgroundColor: p.accent }]}>
              <Svg width={14} height={14} viewBox="0 0 16 16" fill="none" stroke={p.onAccent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Path d="m3 8 3 3 7-7"/>
              </Svg>
            </View>}
          </View>)}</View>)}

    </View> : <>
      <View style={[styles.print, { backgroundColor: p.raised, borderColor: p.raised }]}>
        <Image source={pictures[1]} style={[styles.fill, { borderRadius: 13 }]} />
      </View>
      {page === 1 ? <View style={[styles.stamp, { borderColor: p.line, backgroundColor: p.raised }]}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={p.accent} strokeWidth={1.8} strokeLinecap="round">
          <Path d="M6 18a5 5 0 0 1-.3-10 6.5 6.5 0 0 1 12.4 0A5 5 0 0 1 18 18 M9 17l2 2 4-4"/>
        </Svg><Text allowFontScaling={false} style={{ color: p.text, fontWeight: '600' }}>Original verified</Text>
      </View> : <View style={[styles.prompt, { backgroundColor: p.raised, borderColor: p.line }]}>
        <Text allowFontScaling={false} style={{ color: p.text, fontWeight: '600', textAlign: 'center', padding: 12 }}>Remove from Photos?</Text>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: p.line }}>
          <Text allowFontScaling={false} style={[styles.choice, { color: p.muted }]}>Keep</Text>
          <Text allowFontScaling={false} style={[styles.choice, { color: p.text, borderLeftWidth: 1, borderColor: p.line }]}>Remove</Text>
        </View>
      </View>}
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
  const offset = useRef(0);
  const frame = useRef<number | null>(null);
  const [touching, setTouching] = useState(false);
  const [focused, setFocused] = useState(false);
  const { reduceMotion, active, autoAdvance } = useWelcomeMotion();
  const stop = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);
  const select = useCallback((index: number) => {
    stop();
    setPage(index);
    const from = offset.current;
    const to = pane * index;
    const scroll = (x: number) => {
      offset.current = x;
      pager.current?.scrollTo({ x, animated: false });
    };
    // As in the prototype, wrap directly instead of sliding across the middle scene.
    if (reduceMotion || Math.abs(from - to) > pane * 1.5) { scroll(to); return; }
    const start = performance.now();
    const tick = () => {
      const t = Math.min((performance.now() - start) / 400, 1);
      scroll(from + (to - from) * ease(t));
      frame.current = t < 1 ? requestAnimationFrame(tick) : null;
    };
    frame.current = requestAnimationFrame(tick);
  }, [pane, reduceMotion, stop]);
  useEffect(() => {
    if (!autoAdvance || focused || touching || !width) return;
    const timer = setTimeout(() => select((page + 1) % scenes.length), 5000);
    return () => clearTimeout(timer);
  }, [autoAdvance, focused, page, select, touching, width]);
  useEffect(() => {
    if (!active || reduceMotion || focused) {
      stop();
      offset.current = page * pane;
      pager.current?.scrollTo({ x: offset.current, animated: false });
    }
  }, [active, focused, page, pane, reduceMotion, stop]);
  useEffect(() => stop, [stop]);
  return <ScrollView contentContainerStyle={styles.body}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
    <View style={styles.story} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView ref={pager} style={{ flexGrow: 0 }} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => { offset.current = pane * page; pager.current?.scrollTo({ x: offset.current, animated: false }); }}
        onTouchStart={() => { stop(); setTouching(true); }}
        onTouchEnd={() => setTouching(false)} onTouchCancel={() => setTouching(false)}
        onScrollBeginDrag={() => { stop(); setTouching(true); }}
        onScroll={e => { offset.current = e.nativeEvent.contentOffset.x; }} scrollEventThrottle={16}
        onMomentumScrollEnd={e => {
          setTouching(false);
          if (frame.current === null) setPage(Math.max(0, Math.min(2, Math.round(e.nativeEvent.contentOffset.x / pane))));
        }}>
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
  story: { flexGrow: 1, justifyContent: 'center', gap: 12 }, slide: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  art: { width: '100%', height: 280, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  grid: { width: '93%', maxWidth: 352, aspectRatio: 1.36, boxShadow: '0 6px 18px #00000018', padding: 5, borderWidth: 1, borderRadius: 19, gap: 4 },
  photoRow: { flex: 1, flexDirection: 'row', gap: 4 },
  tile: { flex: 1, borderRadius: 10, overflow: 'hidden' }, fill: { width: '100%', height: '100%' },
  check: { position: 'absolute', bottom: 4, right: 4, width: 23, height: 23, borderRadius: 12, borderColor: 'white', borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  print: { width: '79%', maxWidth: 285, height: 234, transform: [{ rotate: '-2deg' }], boxShadow: '0 6px 20px #00000020', borderRadius: 18, borderWidth: 5 },
  choice: { flex: 1, textAlign: 'center', padding: 9 },
  prompt: { position: 'absolute', bottom: 4, borderRadius: 14, borderWidth: 1, width: 212, boxShadow: '0 5px 18px #00000018' },
  stamp: { flexDirection: 'row', gap: 7, boxShadow: '0 5px 18px #00000018', position: 'absolute', bottom: 4, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  title: { fontSize: 32, fontWeight: '600', letterSpacing: -1.1, textAlign: 'center' },
  copy: { fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 290, marginTop: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center' }, dotButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  actions: { gap: 10, paddingBottom: 6 },
});
