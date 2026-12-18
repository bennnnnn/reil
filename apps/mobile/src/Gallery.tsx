import { endpoint, kind, type Stored } from './libraryModel';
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
import { Viewer } from './Viewer';
import { Row, Sheet, byteSize } from './LibraryControls';
import { Icon, type Glyph } from './Chrome';
import { Action } from './Action';
import { usePalette } from './theme';

const types = ['All', 'Photos', 'Videos', 'Files'] as const;
const symbols: Record<(typeof types)[number], Glyph> = {
  All: 'grid',
  Photos: 'photo',
  Videos: 'video',
  Files: 'file',
};
function dateLabel(value: string) {
  const date = new Date(value),
    today = new Date(),
    yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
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
  transferStatus,
  folders,
  mutate,
  newFolder,
  cookie,
  folder,
  add,
  openOptions,
  options,
  finishOptions,
}: {
  files: Stored[];
  transferStatus: React.ReactNode;
  folders: { id: string; name: string }[];
  mutate: (id: string, action: 'move' | 'trash', dest?: string | null) => Promise<void>;
  newFolder: (name: string) => Promise<{ id: string; name: string }>;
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
  const [date, setDate] = useState('');
  const dates = [...new Set(shown.map((f) => dateLabel(f.createdAt)))];
  const groups = new Map<string, Stored[]>();
  for (const f of shown) {
    const key = dateLabel(f.createdAt);
    if (date && date !== key) continue;
    groups.set(key, [...(groups.get(key) || []), f]);
  }
  if (folder && !current.length)
    return (
      <>
        {transferStatus}
        <View style={styles.empty}>
          <Text style={[styles.title, { color: p.text }]}>Empty folder</Text>
          <Action primary label="Add files" onPress={add} />
        </View>
      </>
    );
  if (!current.length && !query && !folder && !files.length)
    return (
      <>
        <View style={{ paddingTop: 9 }}>
          {transferStatus}
        </View>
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
      </>
    );
  const tile = Math.floor((width - 3 * (columns - 1)) / columns);
  return (
    <>
      {folder && transferStatus}
      <ScrollView keyboardShouldPersistTaps="handled">
        {!folder && (
          <View style={styles.controls}>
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
            {transferStatus}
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
        )}
        {Array.from(groups, ([date, items]) => (
          <View key={date}>
            {!folder && <Text style={[styles.date, { color: p.text }]}>{date}</Text>}
            <View style={styles.tiles}>
              {items.map((f) =>
                filter === 'Files' ? (
                  <View key={f.id} style={{ width: '100%' }}>
                    <Row
                      icon="file"
                      label={f.name}
                      detail={byteSize(f.bytes)}
                      onPress={() => setOpened(f)}
                    />
                  </View>
                ) : (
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
                ),
              )}
            </View>
          </View>
        ))}
        {!groups.size && (
          <Text style={[styles.date, { color: p.muted }]}>
            {query ? 'No matching files.' : 'No files in this view.'}
          </Text>
        )}
      </ScrollView>
      {opened && (
        <Viewer
          key={opened.id}
          file={opened}
          items={Array.from(groups.values()).flat()}
          cookie={cookie}
          folders={folders}
          mutate={mutate}
          newFolder={newFolder}
          browse={setOpened}
          close={() => setOpened(null)}
        />
      )}
      {options && (
        <Sheet title="Gallery options" close={finishOptions}>
          {filter !== 'Files' && (
            <>
              <Text style={{ color: p.text, fontSize: 16, fontWeight: '600' }}>Thumbnail size</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {['Large', 'Medium', 'Small'].map((label, i) => (
                  <View key={label} style={{ flex: 1 }}>
                    <Action
                      primary={columns === i + 2}
                      label={label}
                      onPress={() => setColumns(i + 2)}
                    />
                  </View>
                ))}
              </View>
            </>
          )}
          <Text style={{ color: p.text, fontSize: 16, fontWeight: '600' }}>Date</Text>
          {['', ...dates].map((d) => (
            <Row
              key={d}
              label={d || 'All dates'}
              selected={date === d}
              onPress={() => setDate(d)}
            />
          ))}
          <Action primary label="Done" onPress={finishOptions} />
        </Sheet>
      )}
    </>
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
