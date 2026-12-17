import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Icon, type Glyph } from './Chrome';
import { Action } from './Action';
import { usePalette } from './theme';

export type Stored = {
  id: string;
  name: string;
  bytes: number;
  createdAt: string;
  folderId: string | null;
};
export const endpoint = 'http://127.0.0.1:4381/api/local/files';
const types = ['All', 'Photos', 'Videos', 'Files'] as const;
const symbols: Record<(typeof types)[number], Glyph> = {
  All: 'grid',
  Photos: 'photo',
  Videos: 'video',
  Files: 'file',
};
const kind = (name: string) =>
  /\.(png|jpe?g|heic|heif|webp|gif|avif)$/i.test(name)
    ? 'Photos'
    : /\.(mp4|mov|m4v|webm)$/i.test(name)
      ? 'Videos'
      : 'Files';
function dateLabel(value: string) {
  const date = new Date(value),
    today = new Date(),
    yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
function Movie({ file, cookie }: { file: Stored; cookie: string }) {
  const player = useVideoPlayer({
    uri: endpoint + '/' + file.id,
    headers: { Cookie: cookie },
    contentType: 'progressive',
  });
  return <VideoView player={player} nativeControls style={{ height: 320, width: '100%' }} />;
}
function Thumb({ file, cookie }: { file: Stored; cookie: string }) {
  const p = usePalette();
  const [failed, setFailed] = useState(false);
  if (kind(file.name) === 'Files' || failed)
    return (
      <View
        style={{ flex: 1, padding: 16, alignItems: 'center', justifyContent: 'center', gap: 10 }}
      >
        <Icon name={symbols[kind(file.name)]} color={p.muted} />
        <Text numberOfLines={3} style={{ color: p.text }}>
          {file.name}
        </Text>
      </View>
    );
  return (
    <Image
      accessible={false}
      source={{
        uri: endpoint + '/' + file.id + '/preview',
        headers: { Cookie: cookie },
        cache: 'reload',
      }}
      onError={() => setFailed(true)}
      style={StyleSheet.absoluteFill}
      resizeMode="cover"
    />
  );
}
export function Gallery({
  files,
  cookie,
  folder,
  add,
  openOptions,
  options,
  finishOptions,
}: {
  files: Stored[];
  cookie: string;
  folder: { id: string; name: string } | null;
  add: () => void;
  openOptions: () => void;
  options: boolean;
  finishOptions: () => void;
}) {
  const p = usePalette(),
    { width } = useWindowDimensions();
  const [filter, setFilter] = useState<(typeof types)[number]>('All'),
    [query, setQuery] = useState(''),
    [columns, setColumns] = useState(2);
  const [opened, setOpened] = useState<Stored | null>(null);
  const current = files.filter((f) =>
    folder ? f.folderId === folder.id : query.trim() || !f.folderId,
  );
  const shown = current.filter(
    (f) =>
      (!query.trim() || f.name.toLowerCase().includes(query.trim().toLowerCase())) &&
      (filter === 'All' || kind(f.name) === filter),
  );
  const groups = new Map<string, Stored[]>();
  for (const f of shown) {
    const key = dateLabel(f.createdAt);
    groups.set(key, [...(groups.get(key) || []), f]);
  }
  if (opened)
    return (
      <ScrollView contentContainerStyle={styles.panel}>
        <Action label="Back" onPress={() => setOpened(null)} />
        <Text style={[styles.title, { color: p.text }]}>{opened.name}</Text>
        {kind(opened.name) === 'Videos' ? (
          <Movie file={opened} cookie={cookie} />
        ) : kind(opened.name) === 'Photos' ? (
          <Image
            source={{ uri: endpoint + '/' + opened.id, headers: { Cookie: cookie } }}
            resizeMode="contain"
            style={{ width: '100%', height: 360 }}
          />
        ) : (
          <Icon name="file" color={p.muted} size={48} />
        )}
        <Text style={{ color: p.muted }}>{opened.bytes.toLocaleString()} bytes</Text>
      </ScrollView>
    );
  if (options)
    return (
      <View style={styles.panel}>
        <Text style={[styles.title, { color: p.text }]}>Gallery options</Text>
        <Text style={{ color: p.muted }}>Thumbnail size</Text>
        {['Large', 'Medium', 'Small'].map((label, i) => (
          <Action
            label={label}
            key={label}
            primary={columns === i + 2}
            onPress={() => setColumns(i + 2)}
          />
        ))}
        <Action label="Done" onPress={finishOptions} />
      </View>
    );
  if (!current.length && !query && !folder && !files.length)
    return (
      <View style={styles.empty}>
        <View style={styles.kinds}>
          {(['photo', 'video', 'file'] as const).map((n) => (
            <Icon key={n} name={n} color={p.muted} size={19} />
          ))}
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.text }]}>
          No files yet
        </Text>
        <Action label="Add photos, videos or files" primary onPress={add} />
      </View>
    );
  const tile = Math.floor((width - 3 * (columns - 1)) / columns);
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View style={styles.controls}>
        {folder && <Text style={[styles.title, { color: p.text }]}>{folder.name}</Text>}
        <View style={styles.searchRow}>
          <View style={[styles.search, { backgroundColor: p.surface, borderColor: p.line }]}>
            <Icon name="search" color={p.muted} size={19} />
            <TextInput
              accessibilityLabel="Search all files"
              placeholder="Search all files"
              placeholderTextColor={p.muted}
              value={query}
              onChangeText={setQuery}
              style={{ flex: 1, fontSize: 16, letterSpacing: 0, color: p.text }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Gallery options"
            onPress={openOptions}
            style={[styles.option, { backgroundColor: p.surface, borderColor: p.line }]}
          >
            <Icon name="layout" color={p.muted} />
          </Pressable>
        </View>
        <View style={styles.filters}>
          {types.map((t) => (
            <Pressable
              key={t}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === t }}
              onPress={() => setFilter(t)}
              style={[
                styles.chip,
                {
                  borderColor: filter === t ? p.accent : 'transparent',
                  backgroundColor: filter === t ? p.soft : 'transparent',
                },
              ]}
            >
              <Icon name={symbols[t]} color={filter === t ? p.accent : p.muted} size={16} />
              <Text
                style={{
                  color: filter === t ? p.accent : p.muted,
                  fontWeight: filter === t ? '600' : '400',
                }}
              >
                {t}
              </Text>
            </Pressable>
          ))}
        </View>
        {!folder && (
          <Text style={{ color: p.muted, fontSize: 14 }}>
            {query
              ? 'Search results include Home and folders.'
              : 'Home shows unfiled items. Search includes folders.'}
          </Text>
        )}
      </View>
      {Array.from(groups, ([date, items]) => (
        <View key={date}>
          <Text style={[styles.date, { color: p.text }]}>{date}</Text>
          <View style={styles.tiles}>
            {items.map((f) => (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                accessibilityLabel={f.name}
                onPress={() => setOpened(f)}
                style={{ width: tile, height: tile * 1.09, backgroundColor: p.surface }}
              >
                <Thumb file={f} cookie={cookie} />
                {kind(f.name) === 'Videos' && (
                  <View style={styles.badge}>
                    <Icon name="play" size={15} color="#fff" />
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      {!groups.size && (
        <Text style={[styles.date, { color: p.muted }]}>
          {query ? 'No matching files.' : 'No files in this view.'}
        </Text>
      )}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  panel: { padding: 18, gap: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 20 },
  kinds: { flexDirection: 'row', gap: 11 },
  title: { fontSize: 24, fontWeight: '600', letterSpacing: -0.8 },
  controls: { paddingHorizontal: 18, paddingTop: 9, gap: 10 },
  searchRow: { flexDirection: 'row', gap: 8 },
  search: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 13,
    gap: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 13,
    borderWidth: 1,
  },
  option: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1,
  },
  filters: { flexDirection: 'row', justifyContent: 'space-between', gap: 2 },
  chip: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1.5,
    borderRadius: 22,
  },
  date: { fontSize: 15, fontWeight: '600', marginHorizontal: 18, marginVertical: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  badge: {
    position: 'absolute',
    bottom: 7,
    right: 7,
    backgroundColor: '#16221ccc',
    borderRadius: 5,
    padding: 4,
  },
});
