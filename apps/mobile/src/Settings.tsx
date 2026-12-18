import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { Back, Icon, type Glyph } from './Chrome';
import { Action } from './Action';
import { Row, Sheet, byteSize } from './LibraryControls';
import { accents, usePalette, usePreferences } from './theme';
import type { Stored } from './libraryModel';

export function Settings({
  email,
  lockConfigured, enrollLock,
  files,
  trash,
  sessions,
  restore,
  logout,
  home,
}: {
  email: string;
  lockConfigured:boolean; enrollLock:()=>void;
  files: Stored[] | null;
  trash: Stored[];
  sessions: { current: boolean; createdAt: string }[];
  restore: (id: string) => Promise<void>;
  logout: () => void;
  home: () => void;
}) {
  const p = usePalette(),
    pref = usePreferences();
  const [page, setPage] = useState('Settings'),
    [sheet, setSheet] = useState(''),
    [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cached, setCached] = useState<number | null>(null);
  useEffect(() => {
    try {
      const size = ['DocumentPicker', 'ImagePicker'].reduce((sum, dir) => {
        const path = new Directory(Paths.cache, dir);
        return (
          sum +
          (path.exists
            ? path.list().reduce((total, f) => total + (f instanceof File ? f.size : 0), 0)
            : 0)
        );
      }, 0);
      setCached(size);
    } catch {
      setCached(null);
    }
  }, [page]);
  const used = files ? byteSize([...files, ...trash].reduce((n, f) => n + f.bytes, 0)) : undefined;
  const group = (title: string, children: React.ReactNode) => (
    <View style={{ gap: 8 }}>
      <Text style={{ color: p.muted, fontSize: 14, fontWeight: '600' }}>{title.toUpperCase()}</Text>
      <View style={{ backgroundColor: p.surface, borderRadius: 16, overflow: 'hidden' }}>
        {children}
      </View>
    </View>
  );
  const row = (label: string, icon: Glyph, detail?: string, action?: () => void) => (
    <Row label={label} icon={icon} detail={detail} onPress={action} minHeight={66} />
  );
  const detail = (s: string) => (
    <Text style={{ fontSize: 16, lineHeight: 24, color: p.muted }}>{s}</Text>
  );
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('Couldn’t save the change. Try again.');
    } finally {
      setBusy(false);
    }
  }
  function back() {
    if (page === 'Settings') home();
    else if (page === 'Where copies remain' || page === 'Supported files') setPage('Help');
    else setPage('Settings');
  }
  return (
    <>
      <ScrollView
        key={page}
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24, gap: 18 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: -10 }}>
          <Back label={page === 'Settings' ? 'Back to Home' : 'Back'} onPress={back} />
          <Text
            accessibilityRole="header"
            style={{ fontSize: 24, fontWeight: '600', color: p.text }}
          >
            {page}
          </Text>
        </View>
        {page === 'Settings' && (
          <>
            <View
              style={{
                backgroundColor: p.surface,
                borderRadius: 16,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: p.soft,
                }}
              >
                <Text style={{ fontSize: 21, color: p.accent }}>{email[0].toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.text, fontSize: 16, fontWeight: '600' }}>{email}</Text>
                <Text style={{ fontSize: 14, color: p.muted }}>Signed in with email</Text>
              </View>
            </View>
            {group(
              'Access',
              <>
                {row('App lock', 'lock', lockConfigured ? 'PIN enabled' : 'Off', () => enrollLock())}
                {row(
                  'Signed-in devices',
                  'shield',
                  sessions.length ? sessions.length + ' signed in' : undefined,
                  () => setPage('Signed-in devices'),
                )}
              </>,
            )}
            {group(
              'Storage',
              <>
                {row('Plan & storage', 'cloud', used ? used + ' used locally' : undefined, () =>
                  setPage('Plan & storage'),
                )}
                {row(
                  'On-device storage',
                  'drive',
                  cached === null ? undefined : byteSize(cached) + ' in picker cache',
                  () => setPage('On-device storage'),
                )}
                {row(
                  'Recently deleted',
                  'trash',
                  trash.length ? String(trash.length) : undefined,
                  () => setPage('Recently deleted'),
                )}
              </>,
            )}
            {group(
              'Preferences',
              <>
                {row('Photo backup', 'photo', 'Off · Manual imports only')}
                {row('Notifications', 'bell', 'Off')}
                {row('Appearance', 'settings', pref.mode, () => setSheet('Appearance'))}
              </>,
            )}
            {group(
              'Information',
              <>
                {row('Help', 'info', undefined, () => setPage('Help'))}
                {row('Privacy', 'shield', undefined, () => setPage('Privacy'))}
                {row('Terms of service', 'file', undefined, () => setPage('Terms of service'))}
              </>,
            )}
            {group(
              'Account',
              <>
                {row('Sign out', 'lock', undefined, () =>
                  setSheet('Are you sure you want to sign out?'),
                )}
                {row('Delete account', 'trash', 'Unavailable in this build')}
              </>,
            )}
          </>
        )}
        {page === 'Recently deleted' &&
          (trash.length
            ? trash.map((f) => (
                <View key={f.id} style={{ gap: 6 }}>
                  <Row label={f.name} icon="file" detail={byteSize(f.bytes)} />
                  <Action
                    label="Restore"
                    disabled={busy}
                    onPress={() => void run(() => restore(f.id))}
                  />
                </View>
              ))
            : detail(files ? 'No recently deleted files.' : 'Loading your files…'))}
        {page === 'Signed-in devices' &&
          sessions.map((s, i) => (
            <Row
              key={i}
              icon="shield"
              label={s.current ? 'This device' : 'Other session'}
              detail={'Signed in ' + new Date(s.createdAt).toLocaleString()}
            />
          ))}
        {page === 'Plan & storage' && (
          <>
            {group(
              'Storage',
              <Row icon="drive" label="Used storage" detail={used ?? 'Loading…'} />,
            )}
            {detail(
              'Files in this build are stored on your local server. Recently deleted files still use storage.',
            )}
          </>
        )}
        {page === 'On-device storage' &&
          detail(
            'The picker temporarily copies selected files onto this device. Veil clears those copies after upload or when you cancel the selection. Direct camera captures stay protected on this device until a cloud-verified copy is available. You can discard an interrupted capture from Transfers.',
          )}
        {page === 'Help' &&
          group(
            'Topics',
            <>
              {row('Where copies remain', 'photo', undefined, () => setPage('Where copies remain'))}
              {row('Supported files', 'file', undefined, () => setPage('Supported files'))}
            </>,
          )}
        {page === 'Where copies remain' &&
          detail(
            'Photos and documents stay where you selected them. A download or shared file creates a copy outside Veil.',
          )}
        {page === 'Supported files' &&
          detail(
            'Select photos and videos from Photos, or choose documents from Files. The local upload limit is 20 MiB per file.',
          )}
        {page === 'Terms of service' &&
          group(
            'Your files',
            detail(
              'You keep ownership of your files. Only upload lawful content you have the right to store. Veil processes it to provide storage, playback and recovery.',
            ),
          )}
        {page === 'Privacy' &&
          detail(
            'Your files are stored on the Mac running Veil’s local service. Signing out closes this session. Copies you share outside Veil stay with their recipients.',
          )}
        {!!error && !sheet && detail(error)}
      </ScrollView>
      {!!sheet && (
        <Sheet title={sheet} close={() => setSheet('')}>
          {sheet === 'Appearance' ? (
            <>
              {group(
                'Mode',
                <View style={{ flexDirection: 'row' }}>
                  {(['System', 'Light', 'Dark'] as const).map((m) => (
                    <Pressable
                      key={m}
                      accessibilityRole="button"
                      accessibilityLabel={m}
                      accessibilityState={{ selected: pref.mode === m }}
                      disabled={busy}
                      onPress={() => void run(() => pref.change({ mode: m }))}
                      style={{ flex: 1, alignItems: 'center', paddingVertical: 12, gap: 6 }}
                    >
                      <View
                        style={{
                          width: 48,
                          height: 40,
                          backgroundColor: m === 'Dark' ? '#242925' : '#f9faf8',
                          borderWidth: 2,
                          borderColor: pref.mode === m ? p.accent : p.line,
                          borderRadius: 8,
                          overflow: 'hidden',
                        }}
                      >
                        {m === 'System' && (
                          <View
                            style={{ height: '100%', width: '50%', backgroundColor: '#242925' }}
                          />
                        )}
                      </View>
                      <Text style={{ color: p.text }}>{m}</Text>
                    </Pressable>
                  ))}
                </View>,
              )}
              {group(
                'Accent',
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 6 }}>
                  {(Object.keys(accents) as (keyof typeof accents)[]).map((a) => (
                    <Pressable
                      key={a}
                      accessibilityRole="button"
                      accessibilityLabel={a}
                      accessibilityState={{ selected: pref.accent === a }}
                      disabled={busy}
                      onPress={() => void run(() => pref.change({ accent: a }))}
                      style={{
                        minHeight: 48,
                        minWidth: 48,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <View
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 15,
                          backgroundColor: accents[a][0],
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {a === pref.accent && <Icon name="check" color="white" size={16} />}
                      </View>
                    </Pressable>
                  ))}
                </View>,
              )}
              <Action primary label="Done" onPress={() => setSheet('')} />
            </>
          ) : (
            <>
              <Action label="Cancel" onPress={() => setSheet('')} />
              <Action
                primary
                label="Sign out"
                onPress={() => {
                  setSheet('');
                  logout();
                }}
              />
            </>
          )}
          {!!error && detail(error)}
        </Sheet>
      )}
    </>
  );
}
