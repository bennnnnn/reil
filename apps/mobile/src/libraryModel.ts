export type Stored = {
  id: string;
  name: string;
  bytes: number;
  createdAt: string;
  folderId: string | null;
};
export const endpoint = 'http://127.0.0.1:4381/api/local/files';
export const kind = (name: string) =>
  /\.(png|jpe?g|heic|heif|webp|gif|avif)$/i.test(name)
    ? 'Photos'
    : /\.(mp4|mov|m4v|webm)$/i.test(name)
      ? 'Videos'
      : 'Files';
