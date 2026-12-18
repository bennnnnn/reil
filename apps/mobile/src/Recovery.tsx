import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { Back } from './Chrome';
import { Action } from './Action';
import { usePalette } from './theme';

type RecoveryBridge = {
  available: boolean;
  openAtLaunch: boolean;
  stage(): Promise<string>;
  verify(): Promise<string>;
  pick?: () => Promise<string>;
  storePendingCapture?: (source: string, owner: string, name: string, folderId?: string | null) => Promise<{
    uri: string; name: string; size: number; lastModified: number; folderId?: string | null; unstaged?: boolean;
  }>;
  listPendingCaptures?: (owner: string) => Promise<Array<{
    uri: string; name: string; size: number; lastModified: number; folderId?: string | null; unstaged?: boolean;
  }>>;
  deletePendingCapture?: (owner: string, uri: string) => Promise<void>;
  markPendingCaptureUploaded?: (owner: string, uri: string, recordId: string) => Promise<void>;
};
export const recovery = requireOptionalNativeModule<RecoveryBridge>('VeilRecovery');

export function Recovery({ back }: { back: () => void }) {
  const p = usePalette();
  const [report, setReport] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (operation: () => Promise<string>) => {
    setBusy(true);
    try { setReport(await operation()); }
    catch { setReport('Could not verify the fixture pair. Check that both original test files are present.'); }
    finally { setBusy(false); }
  };
  if (!recovery?.available) return null;
  return <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
    <Text accessibilityRole="header" style={{ color: p.text, fontSize: 32, fontWeight: '700' }}>Recovery check</Text>
    <Text style={{ color: p.muted, fontSize: 16 }}>Stage the supplied photo and video. Relaunch Veil and verify their byte counts and hashes.</Text>
    <Action label="Stage test pair" disabled={busy} onPress={() => run(() => recovery.stage())} primary />
    {recovery.pick && <Action label="Select test pair from Photos" disabled={busy} onPress={() => run(() => recovery.pick!())} />}
    <Action label="Verify staged originals" disabled={busy} onPress={() => run(() => recovery.verify())} />
    {!!report && <Text selectable accessibilityLiveRegion="polite" style={{ color: p.text }}>{report}</Text>}
    <Back onPress={back} />
  </ScrollView>;
}
