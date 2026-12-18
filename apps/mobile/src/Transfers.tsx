import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from './Chrome';
import { Action } from './Action';
import { byteSize, Row, Sheet } from './LibraryControls';
import { usePalette } from './theme';

export type Job = {
  uri: string;
  name: string;
  bytes: number;
  sent: number;
  state: 'Queued' | 'Uploading' | 'Saving' | 'Saved locally' | 'Interrupted' | 'Cancelled';
};
export function Transfers({
  jobs,
  open,
  show,
  close,
  retry,
  cancel,
  clear,
  canDiscardCapture,
  discardCapture,
}: {
  jobs: Job[];
  open: boolean;
  show: () => void;
  close: () => void;
  retry: () => void;
  cancel: () => void;
  clear: () => void;
  canDiscardCapture: boolean;
  discardCapture: () => void;
}) {
  const p = usePalette();
  useEffect(() => {
    if (jobs.length && jobs.every((job) => job.state === 'Saved locally')) {
      const timer = setTimeout(clear, 3000);
      return () => clearTimeout(timer);
    }
  }, [jobs, clear]);
  if (!jobs.length) return null;
  const failed = jobs.find((j) => j.state === 'Interrupted'),
    cancelled = jobs.some((j) => j.state === 'Cancelled');
  const active = jobs.find((j) => j.state === 'Uploading' || j.state === 'Saving') ??
    jobs.find((j) => j.state === 'Queued');
  const size = jobs.reduce((n, j) => n + j.bytes, 0),
    sent = jobs.reduce((n, j) => n + j.sent, 0);
  const percent = size ? Math.floor((100 * sent) / size) : 0;
  const title = active
    ? active.state === 'Saving' ? 'Saving local copy' : 'Uploading'
    : failed ? 'Upload interrupted'
      : cancelled ? 'Upload cancelled' : 'Saved locally';
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'View transfers, ' + title}
        onPress={show}
        style={{
          marginHorizontal: 18,
          marginVertical: 8,
          backgroundColor: p.surface,
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        <View style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: p.soft,
            }}
          >
            <Icon
              name={active ? 'upload' : failed || cancelled ? 'info' : 'check'}
              color={p.accent}
            />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: p.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
            <Text numberOfLines={1} style={{ color: p.muted, fontSize: 14 }}>
              {active?.name ||
                failed?.name ||
                jobs.length + ' ' + (jobs.length === 1 ? 'file' : 'files')}
            </Text>
          </View>
          {active && (
            <Text style={{ color: p.text, fontVariant: ['tabular-nums'] }}>{percent}%</Text>
          )}
          <Icon name="chevron" size={16} color={p.muted} />
        </View>
        {active && (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Upload progress"
            accessibilityValue={{ min: 0, max: 100, now: percent }}
            style={{ height: 3, backgroundColor: p.line }}
          >
            <View style={{ height: 3, width: `${percent}%`, backgroundColor: p.accent }} />
          </View>
        )}
      </Pressable>
      {open && (
        <Sheet title="Transfers" close={close}>
          {jobs.map((j) => (
            <Row
              key={j.uri}
              icon={j.state === 'Saved locally' ? 'check' : 'file'}
              label={j.name}
              detail={j.state + ' · ' + byteSize(j.sent) + ' / ' + byteSize(j.bytes)}
            />
          ))}
          {failed && <Action primary label="Retry" onPress={retry} />}
          {failed && canDiscardCapture && <Action label="Discard capture" onPress={discardCapture} />}
          {active || failed ? (
            <Action label="Cancel upload" onPress={cancel} />
          ) : (
            <Action label="Done" primary onPress={clear} />
          )}
        </Sheet>
      )}
    </>
  );
}
