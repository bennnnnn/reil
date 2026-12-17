import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { fetch as nativeFetch } from 'expo/fetch';
import Svg, { Path } from 'react-native-svg';
import { auth } from './auth';
import { Action } from './Action';
import { TextAction } from './Account';
import { PhotoHeading, photos } from './PhotoHeading';
import { usePalette } from './theme';

type Stored = { id: string; name: string; bytes: number };
type Asset = Picker.DocumentPickerAsset;
const endpoint = 'http://127.0.0.1:4381/api/local/files';
const limit = 20 * 1024 * 1024;
const bytesLabel = (n: number) => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KiB' : (n / 1048576).toFixed(1) + ' MiB';

function discardCopies(assets: Asset[]) {
  const prefix = Paths.cache.uri.replace(/\/$/, '') + '/DocumentPicker/';
  for (const asset of assets) {
    if (!asset.uri.startsWith(prefix)) continue;
    try { new File(asset.uri).delete(); } catch { /* The OS can evict a cached copy. */ }
  }
}

export function LocalLibrary({ email, logout, signingOut, sessionError }: {
  email: string; logout: () => void; signingOut: boolean; sessionError: string;
}) {
  const p = usePalette();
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
    if (alive.current) setFiles(data.files);
  }
  useEffect(() => {
    alive.current = true;
    void list().catch(() => { if (alive.current) setError('Couldn’t load your files. Try again.'); });
    return () => { alive.current = false; discardCopies(copies.current); };
  }, []);
  async function choose() {
    if (working.current) return;
    working.current = true; setBusy(true); setProgress(''); setError('');
    try {
      const session = await auth!.getSession();
      if (session.data?.user.email !== email) throw new Error('Your session changed. Sign in again.');
      owner.current = session.data.user.id;
      const result = await Picker.getDocumentAsync({ multiple: true, type: '*/*', copyToCacheDirectory: true });
      if (result.canceled) return;
      if (!alive.current) { discardCopies(result.assets); return; }
      if (result.assets.some(f => (f.size ?? new File(f.uri).size) > limit)) {
        discardCopies(result.assets); throw new Error('Choose files up to 20 MiB each.');
      }
      discardCopies(copies.current); copies.current = result.assets; setPicked(result.assets);
    } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : 'Couldn’t open Files.'); }
    finally { working.current = false; if (alive.current) setBusy(false); }
  }
  async function upload() {
    if (working.current || !copies.current.length) return;
    working.current = true; setBusy(true); setError('');
    const count = copies.current.length;
    try {
      for (const asset of [...copies.current]) {
        if (!alive.current) return;
        setProgress('Uploading ' + asset.name + '…');
        const cookie = await auth!.getCookie();
        const r = await nativeFetch(endpoint, { method: 'POST', credentials: 'omit',
          headers: { 'Content-Type': 'application/octet-stream', 'X-Veil-Name': encodeURIComponent(asset.name),
            'X-Veil-Account': owner.current, Cookie: cookie }, body: new File(asset.uri) });
        if (!r.ok) throw new Error(r.status === 413 ? 'Choose files up to 20 MiB each.' : 'Upload interrupted. Try again.');
        const saved: Stored = await r.json();
        copies.current = copies.current.filter(f => f !== asset);
        discardCopies([asset]);
        if (alive.current) {
          setPicked([...copies.current]);
          setFiles(old => [saved, ...(old || []).filter(f => f.id !== saved.id)]);
        }
      }
      if (alive.current) setProgress(count === 1 ? '1 file uploaded to this Mac.' : count + ' files uploaded to this Mac.');
      await list();
    } catch (e) {
      if (alive.current) { setProgress(''); setError(e instanceof Error ? e.message : 'Upload interrupted. Try again.'); }
    } finally { working.current = false; if (alive.current) setBusy(false); }
  }
  function row(name: string, size: number, key: string) {
    return <View key={key} style={[styles.row, { borderBottomColor: p.line }]}>
      <View style={[styles.icon, { backgroundColor: p.soft }]}><Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={p.accent} strokeWidth={1.6} strokeLinejoin="round"><Path d="M6 3h8l4 4v14H6z M14 3v5h4 M9 13h6 M9 16h5"/></Svg></View>
      <Text style={{ color: p.text, flex: 1, fontSize: 16, fontWeight: '600' }}>{name}</Text>
      <Text style={{ color: p.muted }}>{bytesLabel(size)}</Text>
    </View>;
  }
  return <ScrollView contentContainerStyle={styles.page}>
    <PhotoHeading image={photos.mountain} title="Your files" />
    <Text style={{ color: p.muted, fontSize: 15 }}>{email}</Text>
    <Text accessibilityRole="header" style={[styles.title, { color: p.text }]}>{picked.length ? 'Ready to upload' : 'On this Mac'}</Text>
    {picked.length ? <>
      {picked.map(f => row(f.name, f.size ?? 0, f.uri))}
      <Action primary label={picked.length === 1 ? 'Upload 1 file' : 'Upload ' + picked.length + ' files'} disabled={busy} onPress={() => void upload()} />
      <TextAction label="Cancel selection" disabled={busy} onPress={() => { discardCopies(copies.current); copies.current = []; setPicked([]); setError(''); }} />
    </> : <>
      {files?.map(f => row(f.name, f.bytes, f.id))}
      {files?.length === 0 && <Text style={[styles.hint, { color: p.muted }]}>Files you upload here are stored on this Mac. Your originals stay on your phone.</Text>}
      {files === null && !error && <Text style={{ color: p.muted }}>Loading files…</Text>}
      <Action label="Add files" primary disabled={busy || signingOut} onPress={() => void choose()} />
    </>}
    {!!progress && <Text accessibilityLiveRegion="polite" style={{ color: p.accent }}>{progress}</Text>}
    {!!(error || sessionError) && <Text accessibilityRole="alert" style={{ color: p.danger }}>{error || sessionError}</Text>}
    {files === null && !!error && <TextAction label="Reload files" onPress={() => { setError(''); void list().catch(() => setError('Couldn’t load your files. Try again.')); }} />}
    <TextAction label="Sign out" disabled={busy || signingOut} onPress={logout} />
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '600', letterSpacing: -0.7, marginTop: 12 },
  hint: { fontSize: 16, lineHeight: 24, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth },
  icon: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
});
