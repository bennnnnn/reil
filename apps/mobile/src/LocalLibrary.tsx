import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Picker from 'expo-document-picker';
import * as Media from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { Settings } from './Settings';
import { AppLock } from './AppLock';
import { Transfers, type Job } from './Transfers';
import { Row, Sheet, byteSize } from './LibraryControls';
import { auth } from './auth';
import { Action } from './Action';
import { TextAction } from './Account';
import { Gallery } from './Gallery';
import { endpoint, type Stored } from './libraryModel';
import { Back, Header, Icon, type Glyph } from './Chrome';
import { usePalette } from './theme';
import { recovery } from './Recovery';

type Folder = { id: string; name: string };
type Asset = Picker.DocumentPickerAsset & { veilUnstaged?: boolean };
const limit = 20 * 1024 * 1024;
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
  const [lockConfigured, setLockConfigured] = useState(false);
  const [lockRequest, setLockRequest] = useState(0);
  const [screen, setScreen] = useState<'Home' | 'Add' | 'Settings' | 'Folders'>('Home');
  const [folder, setFolder] = useState<Folder | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [folderName, setFolderName] = useState('');
  const [folderForm, setFolderForm] = useState(false);
  const [options, setOptions] = useState(false);
  const [credential, setCredential] = useState('');
  const [files, setFiles] = useState<Stored[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [transfers, setTransfers] = useState(false);
  const [trash, setTrash] = useState<Stored[]>([]);
  const [sessions, setSessions] = useState<{ current: boolean; createdAt: string }[]>([]);
  const [source, setSource] = useState<'Photos & videos' | 'Choose files' | 'Camera'>(
    'Choose files',
  );
  const [cameraChoice, setCameraChoice] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const destinations = useRef(new Map<string, string | null>());
  const copies = useRef<Asset[]>([]);
  const pendingCaptureUris = useRef(new Set<string>());
  const unstagedCameraUris = useRef(new Set<string>());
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
      setTrash(data.trash ?? []);
      setSessions(data.sessions ?? []);
      setFolders(data.folders || []);
    }
  }
  useEffect(() => {
    alive.current = true;
    // Recover only Veil's picker cache after a terminated selection.
    for (const name of ['DocumentPicker']) {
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
    void auth!.getSession().then(async (session) => {
      if (session.data?.user.email !== email) return;
      owner.current = session.data.user.id;
      if (!recovery?.listPendingCaptures) return;
      const pending = await recovery.listPendingCaptures(owner.current);
      if (!alive.current || !pending.length) return;
      const restored: Asset[] = pending.map((item) => ({
        uri: item.uri, name: item.name, size: item.size, lastModified: item.lastModified,
        ...(item.unstaged ? { veilUnstaged: true } : {}),
      }));
      const existing = new Set(copies.current.map((item) => item.uri));
      const additions = restored.filter((item) => !existing.has(item.uri));
      additions.forEach((item) => {
        pendingCaptureUris.current.add(item.uri);
        if (item.veilUnstaged) unstagedCameraUris.current.add(item.uri);
        if (!destinations.current.has(item.uri))
          destinations.current.set(item.uri, pending.find((capture) => capture.uri === item.uri)?.folderId ?? null);
      });
      copies.current = [...copies.current, ...additions];
      setJobs((old) => {
        const existingJobs = new Set(old.map((job) => job.uri));
        return [...old, ...additions.filter((item) => !existingJobs.has(item.uri)).map((item) => ({
          uri: item.uri, name: item.name, bytes: item.size ?? 0, sent: 0, state: 'Interrupted' as const,
        }))];
      });
    }).catch(() => {});
    return () => {
      alive.current = false;
      controller.current?.abort();
      discardCopies(copies.current);
    };
  }, []);
  async function choose(photos = false) {
    if (working.current) return;
    working.current = true;
    setBusy(true);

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
      selected.forEach((asset) => destinations.current.set(asset.uri, folder?.id ?? null));
      copies.current = [...copies.current, ...selected];
      setSource(photos ? 'Photos & videos' : 'Choose files');
      setScreen('Home');
      setTimeout(() => void upload(false, selected), 0);
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : 'Couldn’t open Files.');
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function chooseCamera(video: boolean) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    let captures: Asset[] = [];
    const savedBySource = new Map<string, Asset>();
    const captureFolderId = folder?.id ?? null;
    try {
      const session = await auth!.getSession();
      if (session.data?.user.email !== email) throw new Error('Your session changed. Sign in again.');
      owner.current = session.data.user.id;
      if (!recovery?.storePendingCapture) throw new Error('Protected camera capture is unavailable.');
      const permission = await Media.requestCameraPermissionsAsync();
      if (!permission.granted) throw new Error('Allow camera access to capture into Veil.');
      const result = await Media.launchCameraAsync({
        mediaTypes: video ? ['videos'] : ['images'],
        quality: 1,
        videoMaxDuration: 60,
      });
      if (result.canceled) return;
      captures = result.assets.map((a) => ({
        uri: a.uri,
        name: a.fileName || 'Veil capture.' + (video ? 'mp4' : 'jpg'),
        size: a.fileSize,
        lastModified: Date.now(),
      }));
      const selected: Asset[] = [];
      for (const capture of captures) {
        const saved = await recovery.storePendingCapture(capture.uri, owner.current, capture.name, captureFolderId);
        const asset: Asset = {
          uri: saved.uri, name: saved.name, size: saved.size, lastModified: saved.lastModified,
          ...(saved.unstaged ? { veilUnstaged: true } : {}),
        };
        selected.push(asset);
        savedBySource.set(capture.uri, asset);
        pendingCaptureUris.current.add(saved.uri);
        if (saved.unstaged) unstagedCameraUris.current.add(saved.uri);
        else discardCopies([capture]);
      }
      selected.forEach((asset) => destinations.current.set(asset.uri, captureFolderId));
      copies.current = [...copies.current, ...selected];
      setSource('Camera');
      setCameraChoice(false);
      setScreen('Home');
      setTimeout(() => void upload(false, selected), 0);
    } catch (e) {
      if (captures.length && alive.current) {
        const recoveryAssets = captures.map((capture) => {
          const saved = savedBySource.get(capture.uri);
          if (saved) return saved;
          pendingCaptureUris.current.add(capture.uri);
          unstagedCameraUris.current.add(capture.uri);
          return { ...capture, veilUnstaged: true };
        });
        recoveryAssets.forEach((asset) => destinations.current.set(asset.uri, captureFolderId));
        copies.current = [...copies.current, ...recoveryAssets];
        setJobs((old) => [...old, ...recoveryAssets.map((asset) => ({
          uri: asset.uri, name: asset.name, bytes: asset.size ?? 0, sent: 0, state: 'Interrupted' as const,
        }))]);
        setCameraChoice(false);
        setScreen('Home');
      }
      if (alive.current) setError(e instanceof Error ? e.message : 'Couldn’t open the camera.');
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function mutate(
    id: string,
    action: 'move' | 'trash' | 'restore',
    destination?: string | null,
  ) {
    const session = await auth!.getSession();
    if (session.data?.user.email !== email) throw new Error('Your session changed.');
    const r = await fetch(endpoint + '/' + id + '/' + action, {
      method: 'POST',
      credentials: 'omit',
      headers: {
        Cookie: await auth!.getCookie(),
        'X-Veil-Account': session.data.user.id,
        ...(destination ? { 'X-Veil-Folder': destination } : {}),
      },
    });
    if (!r.ok) throw new Error('Couldn’t update the file. Try again.');
    await list();
  }
  function updateJob(uri: string, patch: Partial<Job>) {
    if (alive.current)
      setJobs((previous) => previous.map((j) => (j.uri === uri ? { ...j, ...patch } : j)));
  }
  async function upload(retry = false, requested?: Asset[]) {
    const batch = requested ?? copies.current;
    if (working.current || !batch.length) return;
    const batchUris = new Set(batch.map((asset) => asset.uri));
    working.current = true;
    setBusy(true);
    setError('');
    const abort = new AbortController();
    controller.current = abort;
    if (!retry) {
      setJobs((previous) => [
        ...previous.filter((job) => !batchUris.has(job.uri)),
        ...batch.map((a) => ({
          uri: a.uri,
          name: a.name,
          bytes: a.size ?? new File(a.uri).size,
          sent: 0,
          state: 'Queued' as const,
        })),
      ]);
    }
    setTransfers(false);
    setScreen('Home');
    let current = '';
    try {
      for (const a of [...batch]) {
        current = a.uri;
        const file = new File(a.uri);
        const bytes = a.size ?? file.size;
        if (bytes > limit) throw new Error('Choose files up to 20 MiB each.');
        updateJob(current, { state: 'Uploading', sent: 0 });
        const result = await file
          .createUploadTask(endpoint, {
            sessionType: 'foreground',
            signal: abort.signal,
            headers: {
              'Content-Type': 'application/octet-stream',
              Cookie: await auth!.getCookie(),
              'X-Veil-Name': encodeURIComponent(a.name),
              'X-Veil-Account': owner.current,
              ...(destinations.current.get(a.uri)
                ? { 'X-Veil-Folder': destinations.current.get(a.uri)! }
                : {}),
            },
            onProgress: ({ bytesSent, totalBytes }) =>
              updateJob(a.uri, {
                sent: Math.min(bytesSent, a.size ?? totalBytes),
                state: bytesSent >= totalBytes ? 'Saving' : 'Uploading',
              }),
          })
          .uploadAsync();
        if (result.status !== 200 && result.status !== 201) throw new Error('Upload interrupted.');
        const stored: Stored = JSON.parse(result.body);
        updateJob(current, { sent: stored.bytes, state: 'Saved locally' });
        copies.current = copies.current.filter((x) => x !== a);
        const folderId = destinations.current.get(a.uri) ?? null;
        destinations.current.delete(a.uri);
        let keepCameraCache = unstagedCameraUris.current.has(a.uri);
        if (pendingCaptureUris.current.has(a.uri)) {
          try {
            let retained = a.uri;
            if (unstagedCameraUris.current.has(a.uri)) {
              const stageCapture = recovery?.storePendingCapture;
              if (!stageCapture) throw new Error('Protected camera staging is unavailable.');
              const staged = await stageCapture(a.uri, owner.current, a.name, folderId);
              retained = staged.uri;
              keepCameraCache = !!staged.unstaged;
            }
            if (!recovery?.markPendingCaptureUploaded)
              throw new Error('Could not record the local capture receipt.');
            await recovery.markPendingCaptureUploaded(owner.current, retained, stored.id);
            pendingCaptureUris.current.delete(a.uri);
            unstagedCameraUris.current.delete(a.uri);
          } catch { /* Retain the camera original if its local receipt cannot be recorded. */ }
        }
        if (!keepCameraCache) discardCopies([a]);
        if (alive.current)
          setFiles((old) =>
            old === null ? null : [stored, ...old.filter((f) => f.id !== stored.id)],
          );
      }
    } catch (cause) {
      if (abort.signal.aborted) {
        if (alive.current)
          setJobs((old) =>
            old.map((j) => batchUris.has(j.uri) && j.state !== 'Saved locally'
              ? { ...j, state: 'Cancelled' } : j),
          );
        const retained = copies.current.filter((asset) =>
          !batchUris.has(asset.uri) || pendingCaptureUris.current.has(asset.uri),
        );
        const transient = copies.current.filter((asset) =>
          batchUris.has(asset.uri) && !pendingCaptureUris.current.has(asset.uri),
        );
        discardCopies(transient);
        copies.current = retained;
        if (retained.length && alive.current)
          setJobs((old) => old.map((job) =>
            batchUris.has(job.uri) && pendingCaptureUris.current.has(job.uri) && job.state !== 'Saved locally'
              ? { ...job, state: 'Interrupted' } : job,
          ));
      } else {
        updateJob(current, { state: 'Interrupted' });
        if (alive.current && cause instanceof Error) setError(cause.message);
      }
    } finally {
      controller.current = null;
      working.current = false;
      if (alive.current) {
        setBusy(false);
        void list().catch(() => setError('Couldn’t refresh your library.'));
      }
    }
  }
  function cancelTransfer() {
    if (controller.current) {
      controller.current.abort();
      return;
    }
    setJobs((old) =>
      old.map((j) => (j.state === 'Saved locally' ? j : { ...j, state: 'Cancelled' })),
    );
    const retained = copies.current.filter((asset) => pendingCaptureUris.current.has(asset.uri));
    discardCopies(copies.current.filter((asset) => !pendingCaptureUris.current.has(asset.uri)));
    copies.current = retained;
    if (retained.length)
      setJobs((old) => old.map((job) => pendingCaptureUris.current.has(job.uri)
        ? { ...job, state: 'Interrupted' } : job));
  }
  function discardFailedCapture() {
    const failed = jobs.find((job) => job.state === 'Interrupted' && pendingCaptureUris.current.has(job.uri));
    const deleteCapture = recovery?.deletePendingCapture;
    if (!failed || !deleteCapture) return;
    Alert.alert(
      'Discard camera capture?',
      'This removes the only Veil copy of this capture from this device.',
      [
        { text: 'Keep capture', style: 'cancel' },
        {
          text: 'Discard capture',
          style: 'destructive',
          onPress: () => {
            void deleteCapture(owner.current, failed.uri).then(() => {
              pendingCaptureUris.current.delete(failed.uri);
              destinations.current.delete(failed.uri);
              copies.current = copies.current.filter((asset) => asset.uri !== failed.uri);
              setJobs((old) => old.filter((job) => job.uri !== failed.uri));
            }).catch(() => setError('Couldn’t discard this capture. Try again.'));
          },
        },
      ],
    );
  }
  function nav(next: typeof screen) {
    if (busy && next === 'Add') return;
    setError('');

    setOptions(false);
    if (next === 'Home' || next === 'Folders') setFolder(null);
    setScreen(next);
  }
  async function createFolder(name: string): Promise<Folder> {
    const session = await auth!.getSession();
    if (session.data?.user.email !== email) throw new Error('Your session changed.');
    const r = await fetch(endpoint + '/folders', {
      method: 'POST',
      credentials: 'omit',
      headers: {
        Cookie: await auth!.getCookie(),
        'X-Veil-Name': encodeURIComponent(name),
        'X-Veil-Account': session.data.user.id,
      },
    });
    if (!r.ok)
      throw new Error(r.status === 409 ? 'Folder already exists.' : 'Couldn’t create the folder.');
    const created: Folder = await r.json();
    await list();
    return created;
  }
  async function saveFolder() {
    if (working.current || !folderName.trim()) return;
    working.current = true;
    setBusy(true);
    setError('');
    try {
      await createFolder(folderName.trim());
      setFolderForm(false);
      setFolderName('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t create the folder.');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  const showSources = screen === 'Add' && !busy;
  const gallery = screen === 'Home';
  const transferStatus = (
    <Transfers
      jobs={jobs}
      open={transfers}
      show={() => setTransfers(true)}
      close={() => setTransfers(false)}
      retry={() => void upload(true)}
      cancel={cancelTransfer}
      canDiscardCapture={jobs.some((job) => job.state === 'Interrupted' && pendingCaptureUris.current.has(job.uri))}
      discardCapture={discardFailedCapture}
      clear={() => {
        setTransfers(false);
        setJobs([]);
      }}
    />
  );
  return (
    <AppLock owner={email} enrollRequest={lockRequest} onConfigured={setLockConfigured}>
      <View style={{ flex: 1 }}>
        <View
          style={{ flex: 1 }}
          accessibilityElementsHidden={showSources}
          importantForAccessibility={showSources ? 'no-hide-descendants' : 'auto'}
        >
          {gallery && !folder && (
            <Header>
              {gallery && !folder && (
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
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={lockConfigured ? 'App lock settings' : 'Set up app lock'}
                    onPress={() => nav('Settings')}
                    style={styles.headerAction}
                  >
                    <Icon name="lock" size={19} color={lockConfigured ? p.accent : p.muted} />
                  </Pressable>
                </>
              )}
            </Header>
          )}
          <View style={{ flex: 1 }}>
            {gallery && folder && (
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
                <Back label="Back to Folders" onPress={() => nav('Folders')} />
                <Text style={[styles.title, { flex: 1, color: p.text, marginTop: 0 }]}>
                  {folder.name}
                </Text>
              </View>
            )}
            {gallery && files !== null && (
              <Gallery
                key={folder?.id || 'home'}
                files={files}
                folders={folders}
                mutate={mutate}
                newFolder={createFolder}
                transferStatus={transferStatus}
                folder={folder}
                cookie={credential}
                add={() => nav('Add')}
                openOptions={() => setOptions(true)}
                options={options}
                finishOptions={() => setOptions(false)}
              />
            )}
            {gallery && files === null && (
              <>
                <View style={{ paddingTop: 9 }}>{transferStatus}</View>
                {!error && <Text style={{ padding: 18, color: p.muted }}>Loading your files…</Text>}
              </>
            )}
            {screen === 'Settings' && (
              <Settings
                email={email}
                lockConfigured={lockConfigured}
                enrollLock={() => setLockRequest((value) => value + 1)}
                files={files}
                trash={trash}
                sessions={sessions}
                restore={(id) => mutate(id, 'restore')}
                logout={logout}
                home={() => nav('Home')}
              />
            )}
            {screen === 'Folders' && (
              <View style={{ flex: 1, paddingHorizontal: 18 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Back label="Back to Home" onPress={() => nav('Home')} />
                  <Text style={[styles.title, { flex: 1, color: p.text, marginTop: 0 }]}>
                    Folders
                  </Text>
                  {!!folders.length && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="New folder"
                      style={styles.headerAction}
                      onPress={() => setFolderForm(true)}
                    >
                      <Icon name="plus" color={p.accent} />
                    </Pressable>
                  )}
                </View>
                {files === null ? (
                  <Text style={{ color: p.muted }}>Loading your files…</Text>
                ) : !folders.length ? (
                  <View
                    style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}
                  >
                    <Text style={[styles.title, { color: p.text }]}>No folders yet</Text>
                    <Action primary label="New folder" onPress={() => setFolderForm(true)} />
                  </View>
                ) : (
                  <ScrollView
                    contentContainerStyle={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      paddingTop: 16,
                    }}
                  >
                    {folders.map((f) => (
                      <Pressable
                        key={f.id}
                        accessibilityRole="button"
                        accessibilityLabel={f.name}
                        onPress={() => {
                          setFolder(f);
                          setScreen('Home');
                        }}
                        style={{ width: '33%', alignItems: 'center', padding: 6, gap: 8 }}
                      >
                        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                          <Icon name="folder" size={60} color={p.accent} />
                          <Text
                            style={{
                              position: 'absolute',
                              color: p.text,
                              top: 24,
                              fontWeight: '600',
                            }}
                          >
                            {files.filter((x) => x.folderId === f.id).length}
                          </Text>
                        </View>
                        <Text style={{ color: p.text }}>{f.name}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
                {folderForm && (
                  <Sheet
                    title="New folder"
                    close={() => {
                      setFolderForm(false);
                      setError('');
                    }}
                  >
                    <TextInput
                      accessibilityLabel="Folder name"
                      placeholder="Folder name"
                      defaultValue={folderName}
                      autoCorrect={false}
                      spellCheck={false}
                      onChangeText={setFolderName}
                      style={{
                        color: p.text,
                        padding: 14,
                        backgroundColor: p.surface,
                        borderRadius: 12,
                      }}
                    />
                    <Action
                      label="Create folder"
                      primary
                      disabled={!folderName.trim() || busy}
                      onPress={() => void saveFolder()}
                    />
                    {!!error && <Text style={{ color: p.danger }}>{error}</Text>}
                  </Sheet>
                )}
              </View>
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
                  disabled={busy && label === 'Add'}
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
        {cameraChoice && (
          <Sheet title="Camera" close={() => setCameraChoice(false)}>
            <Action label="Photo" onPress={() => void chooseCamera(false)} />
            <Action label="Video" onPress={() => void chooseCamera(true)} />
          </Sheet>
        )}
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
                  {folder ? 'Import to ' + folder.name : 'Import files'}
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
                  disabled={busy}
                  accessibilityState={{ disabled: busy }}
                  onPress={() => (i === 2 ? setCameraChoice(true) : void choose(i === 0))}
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
    </AppLock>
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
