import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Picker from 'expo-document-picker';
import * as Media from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { fetch as nativeFetch } from 'expo/fetch';
import Svg, { Path } from 'react-native-svg';
import { auth } from './auth';
import { Action } from './Action';
import { TextAction } from './Account';
import { Gallery, endpoint, type Stored } from './Gallery';
import { Header, Icon, type Glyph } from './Chrome';
import { usePalette } from './theme';

type Folder = { id: string; name: string };
type Asset = Picker.DocumentPickerAsset;
const limit = 20 * 1024 * 1024;
const bytesLabel = (n: number) =>
  n < 1024
    ? n + ' B'
    : n < 1048576
      ? (n / 1024).toFixed(1) + ' KiB'
      : (n / 1048576).toFixed(1) + ' MiB';

function discardCopies(assets: Asset[]) {
  const root = Paths.cache.uri.replace(/\/$/, '') + '/';
  for (const asset of assets) {
    if (!asset.uri.startsWith(root)) continue;
    const path = asset.uri.slice(root.length);
    if (
      path.includes('..') ||
      !/^(?:(?:DocumentPicker|ImagePicker)\/)?[A-Za-z0-9_.%-]+$/.test(path)
    )
      continue;
    try {
      new File(asset.uri).delete();
    } catch {
      /* The OS can evict a cached copy. */
    }
  }
}

export function LocalLibrary({
  email,
  logout,
  signingOut,
  sessionError,
}: {
  email: string;
  logout: () => void;
  signingOut: boolean;
  sessionError: string;
}) {
  const p = usePalette();
  const [screen, setScreen] = useState<'Home' | 'Add' | 'Settings' | 'Folders'>('Home');
  const [folder, setFolder] = useState<Folder | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [folderName, setFolderName] = useState('');
  const [options, setOptions] = useState(false);
  const [credential, setCredential] = useState('');
  const [files, setFiles] = useState<Stored[] | null>(null);
  const [picked, setPicked] = useState<Asset[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const copies = useRef<Asset[]>([]);
  const owner = useRef('');
  const working = useRef(false);
  const alive = useRef(true);
  async function list() {
    const cookie = await auth!.getCookie();
    const r = await fetch(endpoint, { headers: { Cookie: cookie }, credentials: 'omit' });
    if (!r.ok) throw new Error('Couldn’t load your files. Try again.');
    const data = await r.json();
    if (alive.current) {
      setCredential(cookie);
      setFiles(data.files);
      setFolders(data.folders || []);
    }
  }
  useEffect(() => {
    alive.current = true;
    // Recover only Veil's picker cache after a terminated selection.
    for (const name of ['DocumentPicker', 'ImagePicker']) {
      const cache = new Directory(Paths.cache, name);
      if (cache.exists)
        for (const item of cache.list()) {
          if (item instanceof File) {
            try {
              item.delete();
            } catch {
              /* Already evicted. */
            }
          }
        }
    }
    void list().catch(() => {
      if (alive.current) setError('Couldn’t load your files. Try again.');
    });
    return () => {
      alive.current = false;
      discardCopies(copies.current);
    };
  }, []);
  async function choose(photos = false) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setProgress('');
    setError('');
    try {
      const session = await auth!.getSession();
      if (session.data?.user.email !== email)
        throw new Error('Your session changed. Sign in again.');
      owner.current = session.data.user.id;
      let selected: Asset[];
      if (photos) {
        const result = await Media.launchImageLibraryAsync({
          mediaTypes: ['images', 'videos'],
          allowsMultipleSelection: true,
          quality: 1,
          preferredAssetRepresentationMode:
            Media.UIImagePickerPreferredAssetRepresentationMode.Current,
          videoExportPreset: Media.VideoExportPreset.Passthrough,
        });
        if (result.canceled) return;
        selected = result.assets.map((a) => ({
          uri: a.uri,
          name: a.fileName || a.uri.split('/').pop() || 'Photo',
          size: a.fileSize,
          lastModified: Date.now(),
        }));
      } else {
        const result = await Picker.getDocumentAsync({
          multiple: true,
          type: '*/*',
          copyToCacheDirectory: true,
        });
        if (result.canceled) return;
        selected = result.assets;
      }
      if (!alive.current) {
        discardCopies(selected);
        return;
      }
      if (selected.some((f) => (f.size ?? new File(f.uri).size) > limit)) {
        discardCopies(selected);
        throw new Error('Choose files up to 20 MiB each.');
      }
      discardCopies(copies.current);
      copies.current = selected;
      setPicked(selected);
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : 'Couldn’t open Files.');
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function upload() {
    if (working.current || !copies.current.length) return;
    working.current = true;
    setBusy(true);
    setError('');
    const count = copies.current.length;
    try {
      for (const asset of [...copies.current]) {
        if (!alive.current) return;
        setProgress('Uploading ' + asset.name + '…');
        const cookie = await auth!.getCookie();
        const r = await nativeFetch(endpoint, {
          method: 'POST',
          credentials: 'omit',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Veil-Name': encodeURIComponent(asset.name),
            'X-Veil-Account': owner.current,
            ...(folder ? { 'X-Veil-Folder': folder.id } : {}),
            Cookie: cookie,
          },
          body: new File(asset.uri),
        });
        if (!r.ok)
          throw new Error(
            r.status === 413 ? 'Choose files up to 20 MiB each.' : 'Upload interrupted. Try again.',
          );
        const saved: Stored = await r.json();
        copies.current = copies.current.filter((f) => f !== asset);
        discardCopies([asset]);
        if (alive.current) {
          setPicked([...copies.current]);
          setFiles((old) => [saved, ...(old || []).filter((f) => f.id !== saved.id)]);
        }
      }
      if (alive.current)
        setProgress(
          count === 1 ? '1 file uploaded to this Mac.' : count + ' files uploaded to this Mac.',
        );
      await list();
      if (alive.current) setScreen('Home');
    } catch (e) {
      if (alive.current) {
        setProgress('');
        setError(e instanceof Error ? e.message : 'Upload interrupted. Try again.');
      }
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  function row(name: string, size: number, key: string) {
    return (
      <View key={key} style={[styles.row, { borderBottomColor: p.line }]}>
        <View style={[styles.icon, { backgroundColor: p.soft }]}>
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            fill="none"
            stroke={p.accent}
            strokeWidth={1.6}
            strokeLinejoin="round"
          >
            <Path d="M6 3h8l4 4v14H6z M14 3v5h4 M9 13h6 M9 16h5" />
          </Svg>
        </View>
        <Text style={{ color: p.text, flex: 1, fontSize: 16, fontWeight: '600' }}>{name}</Text>
        <Text style={{ color: p.muted }}>{bytesLabel(size)}</Text>
      </View>
    );
  }
  function nav(next: typeof screen) {
    if (busy) return;
    discardCopies(copies.current);
    copies.current = [];
    setPicked([]);
    setError('');
    setProgress('');
    setOptions(false);
    if (next === 'Home' || next === 'Folders') setFolder(null);
    setScreen(next);
  }
  async function createFolder() {
    if (!folderName.trim() || working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      const session = await auth!.getSession();
      if (session.data?.user.email !== email) throw new Error('Your session changed.');
      const r = await fetch(endpoint + '/folders', {
        method: 'POST',
        credentials: 'omit',
        headers: {
          Cookie: await auth!.getCookie(),
          'X-Veil-Name': encodeURIComponent(folderName.trim()),
          'X-Veil-Account': session.data.user.id,
        },
      });
      if (!r.ok)
        throw new Error(
          r.status === 409 ? 'Folder already exists.' : 'Couldn’t create the folder.',
        );
      setFolderName('');
      await list();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t create the folder.');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  const showSources = screen === 'Add' && !picked.length;
  const gallery = (screen === 'Home' || showSources) && !picked.length;
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={showSources}
        importantForAccessibility={showSources ? 'no-hide-descendants' : 'auto'}
      >
        <Header>
          {gallery && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Folders"
                onPress={() => nav('Folders')}
                style={styles.headerAction}
              >
                <Icon name="folder" color={p.accent} size={19} />
                <Text style={{ color: p.accent, fontWeight: '600' }}>Folders</Text>
              </Pressable>
              <View
                accessible
                accessibilityLabel="App lock unavailable"
                style={styles.headerAction}
              >
                <Icon name="lock" size={19} color={p.muted} />
              </View>
            </>
          )}
        </Header>
        <View style={{ flex: 1 }}>
          {gallery && files !== null && (
            <Gallery
              key={folder?.id || 'home'}
              files={files}
              folder={folder}
              cookie={credential}
              add={() => nav('Add')}
              openOptions={() => setOptions(true)}
              options={options}
              finishOptions={() => setOptions(false)}
            />
          )}
          {gallery && files === null && !error && (
            <Text style={{ padding: 18, color: p.muted }}>Loading files…</Text>
          )}
          {screen === 'Settings' && (
            <ScrollView contentContainerStyle={styles.page}>
              <Text accessibilityRole="header" style={[styles.title, { color: p.text }]}>
                Settings
              </Text>
              <Text style={{ color: p.muted }}>Account</Text>
              <Text style={{ color: p.text, fontSize: 17 }}>{email}</Text>
              <TextAction label="Sign out" disabled={signingOut} onPress={logout} />
            </ScrollView>
          )}
          {screen === 'Folders' && (
            <ScrollView contentContainerStyle={styles.page}>
              <Text accessibilityRole="header" style={[styles.title, { color: p.text }]}>
                Folders
              </Text>
              {folders.map((f) => (
                <Action
                  label={f.name}
                  key={f.id}
                  onPress={() => {
                    setFolder(f);
                    setScreen('Home');
                  }}
                />
              ))}
              {!folders.length && <Text style={{ color: p.muted }}>No folders yet</Text>}
              <TextInput
                accessibilityLabel="Folder name"
                placeholder="Folder name"
                placeholderTextColor={p.muted}
                value={folderName}
                onChangeText={setFolderName}
                style={{
                  color: p.text,
                  borderColor: p.line,
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 14,
                }}
              />
              <Action
                label="Create folder"
                primary
                disabled={!folderName.trim() || busy}
                onPress={() => void createFolder()}
              />
            </ScrollView>
          )}
          {screen === 'Add' && !!picked.length && (
            <ScrollView contentContainerStyle={styles.page}>
              <Text accessibilityRole="header" style={[styles.title, { color: p.text }]}>
                Review selected files
              </Text>
              {picked.map((f) => row(f.name, f.size ?? 0, f.uri))}
              <Action
                primary
                label={picked.length === 1 ? 'Upload 1 file' : 'Upload ' + picked.length + ' files'}
                disabled={busy}
                onPress={() => void upload()}
              />
              <Text style={{ color: p.muted }}>
                Copies are saved on this Mac. Originals stay on your phone.
              </Text>
              <TextAction label="Cancel selection" disabled={busy} onPress={() => nav('Home')} />
            </ScrollView>
          )}
          {!!progress && (
            <Text accessibilityLiveRegion="polite" style={{ padding: 12, color: p.accent }}>
              {progress}
            </Text>
          )}
          {!!(error || sessionError) && (
            <Text accessibilityRole="alert" style={{ padding: 12, color: p.danger }}>
              {error || sessionError}
            </Text>
          )}
          {files === null && !!error && (
            <TextAction
              label="Reload files"
              onPress={() => void list().catch(() => setError('Couldn’t load your files.'))}
            />
          )}
        </View>
        <View style={[styles.nav, { borderColor: p.line }]}>
          {(['Home', 'Add', 'Settings'] as const).map((label, i) => {
            const selected = label === screen || (label === 'Home' && screen === 'Folders');
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                disabled={busy}
                style={styles.tab}
                onPress={() => nav(label)}
              >
                <View
                  style={{
                    paddingVertical: 5,
                    paddingHorizontal: 13,
                    borderRadius: 13,
                    backgroundColor: selected ? p.soft : 'transparent',
                  }}
                >
                  <Icon
                    name={(['grid', 'plus', 'settings'] as Glyph[])[i]}
                    size={20}
                    color={selected ? p.accent : p.muted}
                  />
                </View>
                <Text
                  style={{
                    fontSize: 12,
                    color: selected ? p.accent : p.muted,
                    fontWeight: selected ? '600' : '400',
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {showSources && (
        <View
          accessibilityViewIsModal
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#121b1865', justifyContent: 'flex-end' },
          ]}
        >
          <Pressable
            accessible={false}
            disabled={busy}
            style={{ flex: 1 }}
            onPress={() => nav('Home')}
          />
          <View
            style={{
              backgroundColor: p.raised,
              borderTopLeftRadius: 25,
              borderTopRightRadius: 25,
              paddingHorizontal: 21,
              paddingBottom: 12,
            }}
          >
            <View
              style={{
                alignSelf: 'center',
                width: 32,
                height: 4,
                borderRadius: 2,
                backgroundColor: p.line,
                marginTop: 9,
                marginBottom: 14,
              }}
            />
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                minHeight: 52,
              }}
            >
              <Text
                accessibilityRole="header"
                style={[styles.title, { color: p.text, marginTop: 0 }]}
              >
                Import files
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close dialog"
                disabled={busy}
                onPress={() => nav('Home')}
                style={styles.headerAction}
              >
                <Icon name="close" color={p.muted} />
              </Pressable>
            </View>
            {(['Photos & videos', 'Files', 'Camera'] as const).map((label, i) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                disabled={busy || i === 2}
                accessibilityState={{ disabled: busy || i === 2 }}
                onPress={() => void choose(i === 0)}
                style={{
                  minHeight: 53,
                  flexDirection: 'row',
                  gap: 14,
                  alignItems: 'center',
                  borderBottomWidth: i === 2 ? 0 : StyleSheet.hairlineWidth,
                  borderColor: p.line,
                  opacity: i === 2 ? 0.5 : 1,
                }}
              >
                <Icon
                  name={(['photo', 'file', 'camera'] as Glyph[])[i]}
                  color={p.muted}
                  size={20}
                />
                <Text style={{ fontSize: 16, color: p.text }}>{label}</Text>
              </Pressable>
            ))}
            {!!error && (
              <Text accessibilityRole="alert" style={{ color: p.danger }}>
                {error}
              </Text>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  headerAction: {
    minHeight: 46,
    minWidth: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  nav: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  tab: { flex: 1, minHeight: 53, alignItems: 'center', gap: 2 },
  page: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '600', letterSpacing: -0.7, marginTop: 12 },
  hint: { fontSize: 16, lineHeight: 24, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  icon: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
});
