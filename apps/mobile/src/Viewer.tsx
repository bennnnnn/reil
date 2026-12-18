import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VideoView, useVideoPlayer } from 'expo-video';
import { requireOptionalNativeModule } from 'expo';
import { Back, Icon, type Glyph } from './Chrome';
import { Action } from './Action';
import { Row, SheetBody, byteSize } from './LibraryControls';
import { usePalette } from './theme';
import { endpoint, kind, type Stored } from './libraryModel';

const sharing = requireOptionalNativeModule<{
  shareLocalFile(id: string, name: string, cookie: string): Promise<void>;
}>('VeilRecovery');
type Folder = { id: string; name: string };
function Movie({
  file,
  cookie,
  paused,
  report,
}: {
  file: Stored;
  cookie: string;
  paused: boolean;
  report: (n: number) => void;
}) {
  const player = useVideoPlayer({
    uri: endpoint + '/' + file.id,
    headers: { Cookie: cookie },
    contentType: 'progressive',
  });
  useEffect(() => {
    if (paused) player.pause();
  }, [paused, player]);
  useEffect(() => {
    const sub = player.addListener('sourceLoad', (e) => report(e.duration));
    if (player.duration > 0) report(player.duration);
    return () => sub.remove();
  }, [player, report]);
  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      style={{ width: '100%', height: '85%' }}
    />
  );
}
export function Viewer({
  file,
  items,
  cookie,
  folders,
  close,
  browse,
  mutate,
  newFolder,
}: {
  file: Stored;
  items: Stored[];
  cookie: string;
  folders: Folder[];
  close: () => void;
  browse: (file: Stored) => void;
  mutate: (id: string, action: 'move' | 'trash', dest?: string | null) => Promise<void>;
  newFolder: (name: string) => Promise<Folder>;
}) {
  const p = usePalette(),
    insets = useSafeAreaInsets(),
    { width, height } = useWindowDimensions();
  const [chrome, setChrome] = useState(true),
    [sheet, setSheet] = useState(''),
    [error, setError] = useState(''),
    [name, setName] = useState(''),
    [busy, setBusy] = useState(false),
    [active, setActive] = useState(AppState.currentState === 'active'),
    [duration, setDuration] = useState(0);
  const [imageFailed, setImageFailed] = useState(false),
    [zoom, setZoom] = useState(1);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null),
    start = useRef({ x: 0, y: 0 }),
    lastTap = useRef(0),
    ignorePictureTouchesUntil = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileKind = kind(file.name),
    media = fileKind !== 'Files',
    ink = media ? '#f5f8f3' : p.text;
  const index = items.findIndex((item) => item.id === file.id);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => {
      sub.remove();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  function step(delta: number) {
    if (items[index + delta]) browse(items[index + delta]);
  }
  function gestureEnd(x: number, y: number) {
    if (Date.now() < ignorePictureTouchesUntil.current) return;
    if (
      zoom <= 1.01 &&
      Math.abs(x - start.current.x) > 50 &&
      Math.abs(x - start.current.x) > Math.abs(y - start.current.y)
    ) {
      step(x < start.current.x ? 1 : -1);
      return;
    }
    if (zoom <= 1.01 && y - start.current.y > 85 && Math.abs(x - start.current.x) < 45) {
      close();
      return;
    }
    if (Math.hypot(x - start.current.x, y - start.current.y) > 10) return;
    const now = Date.now();
    if (now - lastTap.current < 290 && fileKind === 'Photos' && Platform.OS === 'ios') {
      if (timer.current) clearTimeout(timer.current);
      const w = zoom > 1.01 ? width : width / 2,
        h = zoom > 1.01 ? height : height / 2;
      scroll.current?.getScrollResponder()?.scrollResponderZoomTo({
        x: Math.max(0, Math.min(width - w, x - w / 2)),
        y: Math.max(0, Math.min(height - h, y - h / 2)),
        width: w,
        height: h,
        animated: true,
      });
      lastTap.current = 0;
      return;
    }
    lastTap.current = now;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setChrome((old) => !old), 290);
  }
  function open(s: string) {
    setSheet(s);
    setError('');
  }
  async function act(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  const footer = (label: string, icon: Glyph, fn: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={fn}
      style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 5 }}
    >
      <Icon name={icon} color={ink} size={22} />
      <Text style={{ fontSize: 13, fontWeight: '500', color: ink }}>{label}</Text>
    </Pressable>
  );
  async function share() {
    if (!sharing?.shareLocalFile) throw new Error('Sharing is unavailable on this device.');
    ignorePictureTouchesUntil.current = Infinity;
    try {
      await sharing.shareLocalFile(file.id, file.name, cookie);
    } finally {
      ignorePictureTouchesUntil.current = Date.now() + 450;
      if (timer.current) clearTimeout(timer.current);
      setChrome(true);
    }
  }
  const shareAction = () => void act(share);
  const move = (id: string | null) =>
    void act(async () => {
      await mutate(file.id, 'move', id);
      close();
    });
  const location = file.folderId
    ? (folders.find((f) => f.id === file.folderId)?.name ?? 'Folder')
    : 'Home';
  const btn = (label: string, fn: () => void) => (
    <Action label={label} onPress={fn} disabled={busy} />
  );
  function videoTime(n: number) {
    return Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  }
  return (
    <Modal
      presentationStyle="fullScreen"
      animationType="fade"
      onRequestClose={() => (sheet ? open('') : close())}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: media ? '#0b0e0c' : p.background,
          justifyContent: 'center',
        }}
      >
        <StatusBar barStyle={media ? 'light-content' : 'dark-content'} />
        <View style={StyleSheet.absoluteFill} accessibilityElementsHidden={!!sheet}>
          <View
            style={{ flex: 1, justifyContent: 'center' }}
            onTouchStart={(e) => {
              start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
            }}
            onTouchEnd={(e) => {
              if (!sheet && media && e.nativeEvent.touches.length === 0)
                gestureEnd(e.nativeEvent.pageX, e.nativeEvent.pageY);
            }}
            accessibilityActions={[
              { name: 'increment', label: 'Next item' },
              { name: 'decrement', label: 'Previous item' },
            ]}
            onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          >
            {fileKind === 'Photos' && !imageFailed ? (
              <ScrollView
                ref={scroll}
                minimumZoomScale={1}
                maximumZoomScale={4}
                bouncesZoom={false}
                scrollEnabled={zoom > 1}
                onScroll={(e) => setZoom(e.nativeEvent.zoomScale ?? 1)}
                scrollEventThrottle={16}
                contentContainerStyle={{ width, height }}
              >
                <Image
                  accessibilityLabel={file.name}
                  source={{
                    uri: endpoint + '/' + file.id,
                    headers: { Cookie: cookie },
                    cache: 'reload',
                  }}
                  onError={() => setImageFailed(true)}
                  resizeMode="contain"
                  style={{ width, height }}
                />
              </ScrollView>
            ) : fileKind === 'Videos' ? (
              <Movie file={file} cookie={cookie} paused={!active || !!sheet} report={setDuration} />
            ) : (
              <View style={{ alignItems: 'center', gap: 14, padding: 24 }}>
                <Icon name="file" color={ink} size={48} />
                <Text style={{ color: ink, fontSize: 18 }}>{file.name}</Text>
                <Text style={{ color: ink }}>Preview unavailable</Text>
                {btn('Download', () => open('Download'))}
              </View>
            )}
          </View>
          {chrome && (
            <>
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  paddingTop: insets.top,
                  paddingHorizontal: 10,
                  backgroundColor: media ? '#0008' : p.background,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Back label="Close viewer" color={ink} onPress={close} />
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    fontSize: 16,
                    fontWeight: '600',
                    color: ink,
                  }}
                >
                  {file.name}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="More options"
                  onPress={() => open('More options')}
                  style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Icon name="more" color={ink} />
                </Pressable>
              </View>
              {media && (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    flexDirection: 'row',
                    paddingTop: 12,
                    paddingBottom: Math.max(insets.bottom, 16),
                    backgroundColor: '#000a',
                  }}
                >
                  {footer('Share', 'upload', shareAction)}
                  {footer('Move to folder', 'folder', () => open('Move to'))}
                  {footer('Trash', 'trash', () => open('Move to trash?'))}
                </View>
              )}
            </>
          )}
          {!!error && !sheet && (
            <Text
              accessibilityRole="alert"
              style={{
                position: 'absolute',
                top: insets.top + 54,
                alignSelf: 'center',
                padding: 8,
                color: ink,
                backgroundColor: '#555',
              }}
            >
              {error}
            </Text>
          )}
        </View>
        {!!sheet && (
          <SheetBody
            title={sheet}
            close={() => {
              if (!busy) open('');
            }}
          >
            {sheet === 'More options' && (
              <>
                {!media && (
                  <>
                    {btn('Move to folder', () => open('Move to'))}
                    {btn('Download', () => open('Download'))}
                    {btn('Trash', () => open('Move to trash?'))}
                  </>
                )}
                <Row
                  label={media ? 'About' : 'Details'}
                  icon="info"
                  onPress={() => open(media ? 'About' : 'Details')}
                />
              </>
            )}
            {(sheet === 'About' || sheet === 'Details') && (
              <>
                {Object.entries({
                  Name: file.name,
                  Type:
                    (media ? (fileKind === 'Videos' ? 'Video' : 'Photo') : 'File') +
                    ' · ' +
                    (file.name.split('.').pop() ?? '').toUpperCase(),
                  Size: byteSize(file.bytes),
                  'Date added': new Date(file.createdAt).toLocaleString(),
                  ...(duration > 0 ? { Duration: videoTime(duration) } : {}),
                  Location: location,
                }).map(([k, v]) => (
                  <View key={k} style={{ flexDirection: 'row', gap: 12, paddingVertical: 6 }}>
                    <Text style={{ color: p.muted, width: 90 }}>{k}</Text>
                    <Text style={{ color: p.text, flex: 1 }}>{v}</Text>
                  </View>
                ))}
                <Action primary label="Done" onPress={() => open('')} />
              </>
            )}
            {sheet === 'Move to' && (
              <>
                {folders
                  .filter((f) => f.id !== file.folderId)
                  .map((f) => (
                    <Row key={f.id} label={f.name} icon="folder" onPress={() => move(f.id)} />
                  ))}
                {!folders.length && <Text style={{ color: p.muted }}>No folders yet</Text>}
                <Row
                  label="New folder"
                  icon="plus"
                  onPress={() => {
                    setName('');
                    open('New folder');
                  }}
                />
                {!!file.folderId && btn('Move to Home', () => move(null))}
              </>
            )}
            {sheet === 'New folder' && (
              <>
                <TextInput
                  accessibilityLabel="Folder name"
                  placeholder="Folder name"
                  placeholderTextColor={p.muted}
                  style={{
                    color: p.text,
                    backgroundColor: p.surface,
                    padding: 14,
                    borderRadius: 12,
                  }}
                  defaultValue={name}
                  autoCorrect={false}
                  spellCheck={false}
                  onChangeText={setName}
                />
                <Action
                  primary
                  label="Create folder"
                  disabled={!name.trim() || busy}
                  onPress={() =>
                    void act(async () => {
                      const dest = await newFolder(name.trim());
                      open('Move to');
                      await mutate(file.id, 'move', dest.id);
                      close();
                    })
                  }
                />
              </>
            )}
            {sheet === 'Move to trash?' && (
              <>
                <Text style={{ color: p.muted, fontSize: 16 }}>
                  You can restore this item from Recently deleted.
                </Text>
                <Action
                  primary
                  disabled={busy}
                  label="Move to trash"
                  onPress={() =>
                    void act(async () => {
                      await mutate(file.id, 'trash');
                      close();
                    })
                  }
                />
                {btn('Cancel', () => open(''))}
              </>
            )}
            {sheet === 'Download' && (
              <>
                <Text style={{ color: p.muted }}>Save a copy outside Veil?</Text>
                {btn(
                  'Continue',
                  () =>
                    void act(async () => {
                      await share();
                      open('');
                    }),
                )}
              </>
            )}
            {!!error && (
              <Text accessibilityRole="alert" style={{ color: p.danger }}>
                {error}
              </Text>
            )}
          </SheetBody>
        )}
        {!active && (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: p.background }]}
            accessibilityLabel="Veil"
          />
        )}
      </View>
    </Modal>
  );
}
