import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fromNodeHeaders } from 'better-auth/node';

export const fileLimit = 20 * 1024 * 1024;
const base = '/api/local/files';
const fields = 'id, name, bytes, digest, folder_id AS "folderId", created_at AS "createdAt"';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export async function migrateLocalFiles(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS veil_local_file (
    id uuid PRIMARY KEY, account_id uuid NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    name text NOT NULL, bytes integer NOT NULL, digest text NOT NULL, encrypted bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now())`);
  await pool.query(`CREATE TABLE IF NOT EXISTS veil_local_folder (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), account_id uuid NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    name text NOT NULL, UNIQUE(account_id,name))`);
  await pool.query('ALTER TABLE veil_local_file ADD COLUMN IF NOT EXISTS deleted_at timestamptz');
  await pool.query(
    'ALTER TABLE veil_local_file ADD COLUMN IF NOT EXISTS folder_id uuid REFERENCES veil_local_folder(id)',
  );
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS veil_local_file_folder_copy ON veil_local_file
    (account_id,coalesce(folder_id,'00000000-0000-0000-0000-000000000000'::uuid),name,digest)`);
  await pool.query(
    'ALTER TABLE veil_local_file DROP CONSTRAINT IF EXISTS veil_local_file_account_id_name_digest_key',
  );
}

function respond(res, status, body) {
  res
    .writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    .end(JSON.stringify(body));
}
function seal(data, key, owner, id) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(owner + '/' + id));
  return Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]);
}
function open(data, key, owner, id) {
  const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
  cipher.setAAD(Buffer.from(owner + '/' + id));
  cipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]);
}

// Only the local decoder reads the original. It receives bytes on stdin and cannot open URLs or paths.
let previewsInFlight = 0;
const previewWaiters = [];
async function thumbnail(loadOriginal) {
  // Reserve a decoder before loading any original bytes into memory.
  if (previewsInFlight < 3) previewsInFlight++;
  else await new Promise((resolve) => previewWaiters.push(resolve));
  try {
    const data = await loadOriginal();
    if (!data) return null;
    return await new Promise((resolve, reject) => {
      const child = spawn(
        'ffmpeg',
        [
          '-nostdin',
          '-hide_banner',
          '-loglevel',
          'error',
          '-protocol_whitelist',
          'pipe',
          '-threads',
          '1',
          '-max_pixels',
          '42000000',
          '-i',
          'pipe:0',
          '-frames:v',
          '1',
          '-vf',
          'scale=512:512:force_original_aspect_ratio=decrease',
          '-threads',
          '1',
          '-f',
          'image2pipe',
          '-vcodec',
          'mjpeg',
          'pipe:1',
        ],
        { stdio: ['pipe', 'pipe', 'ignore'], timeout: 6500 },
      );
      const chunks = [];
      child.stdout.on('data', (chunk) => chunks.push(chunk));
      child.once('error', reject);
      child.once('close', (code) =>
        code === 0 && chunks.length
          ? resolve(Buffer.concat(chunks))
          : reject(new Error('No preview')),
      );
      child.stdin.on('error', () => {});
      child.stdin.end(data);
    });
  } finally {
    const next = previewWaiters.shift();
    if (next) next();
    else previewsInFlight--;
  }
}

// Mounted only by the loopback development service. Each operation checks the current server session.
export async function handleLocalFiles(req, res, auth, pool, key) {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session?.user.emailVerified) return respond(res, 401, { error: 'Sign in to continue.' });
    const owner = session.user.id;
    if (req.url === base + '/folders' && req.method === 'POST') {
      if (req.headers['x-veil-account'] !== owner)
        return respond(res, 403, { error: 'Your session changed.' });
      let name;
      try {
        name = decodeURIComponent(req.headers['x-veil-name'] || '').trim();
      } catch {
        /* Invalid name. */
      }
      if (!name || name.length > 100) return respond(res, 400, { error: 'Enter a folder name.' });
      const result = await pool.query(
        'INSERT INTO veil_local_folder(account_id,name) VALUES ($1,$2) ON CONFLICT(account_id,name) DO NOTHING RETURNING id,name',
        [owner, name],
      );
      if (!result.rowCount) return respond(res, 409, { error: 'Folder already exists.' });
      return respond(res, 201, result.rows[0]);
    }
    const action = req.url.match(/^\/api\/local\/files\/([a-f0-9-]+)\/(move|trash|restore)$/);
    if (action && uuid.test(action[1]) && req.method === 'POST') {
      if (req.headers['x-veil-account'] !== owner)
        return respond(res, 403, { error: 'Your session changed.' });
      const [, id, command] = action;
      const params = [owner, id];
      let assignment;
      if (command === 'move') {
        const folder = req.headers['x-veil-folder'] || null;
        if (
          folder &&
          (!uuid.test(folder) ||
            !(
              await pool.query('SELECT id FROM veil_local_folder WHERE account_id=$1 AND id=$2', [
                owner,
                folder,
              ])
            ).rowCount)
        )
          return respond(res, 404, { error: 'Folder unavailable.' });
        params.push(folder);
        assignment = 'folder_id=$3';
      } else assignment = command === 'trash' ? 'deleted_at=now()' : 'deleted_at=NULL';
      const source = command === 'restore' ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL';
      const result = await pool.query(
        'UPDATE veil_local_file SET ' +
          assignment +
          ' WHERE account_id=$1 AND id=$2 AND ' +
          source +
          ' RETURNING id',
        params,
      );
      return respond(
        res,
        result.rowCount ? 200 : 404,
        result.rows[0] || { error: 'File unavailable.' },
      );
    }
    if (req.url === base && req.method === 'GET') {
      const list = await pool.query(
        'SELECT ' +
          fields +
          ', deleted_at AS "deletedAt" FROM veil_local_file WHERE account_id=$1 ORDER BY created_at DESC, id',
        [owner],
      );
      const folders = await pool.query(
        'SELECT id,name FROM veil_local_folder WHERE account_id=$1 ORDER BY name',
        [owner],
      );
      const sessions = await pool.query(
        'SELECT id=$2 AS current, "createdAt" FROM session WHERE "userId"=$1 AND "expiresAt">now() ORDER BY "createdAt" DESC',
        [owner, session.session.id],
      );
      return respond(res, 200, {
        sessions: sessions.rows,
        files: list.rows.filter((f) => !f.deletedAt),
        trash: list.rows.filter((f) => f.deletedAt),
        folders: folders.rows,
      });
    }
    if (req.url === base && req.method === 'POST') {
      if (req.headers['x-veil-account'] !== owner)
        return respond(res, 403, { error: 'Your session changed.' });
      if (req.headers['content-type'] !== 'application/octet-stream')
        return respond(res, 415, { error: 'Select a file.' });
      let name;
      try {
        name = decodeURIComponent(req.headers['x-veil-name'] || '');
      } catch {
        /* Invalid filename. */
      }
      if (!name || name.length > 255 || /[\u0000-\u001f/\\]/u.test(name))
        return respond(res, 400, { error: 'Unsupported filename.' });
      const folder = req.headers['x-veil-folder'] || null;
      if (
        folder &&
        (!uuid.test(folder) ||
          !(
            await pool.query('SELECT 1 FROM veil_local_folder WHERE account_id=$1 AND id=$2', [
              owner,
              folder,
            ])
          ).rowCount)
      )
        return respond(res, 404, { error: 'Folder unavailable.' });
      const tooLarge = () => respond(res, 413, { error: 'Choose files up to 20 MiB each.' });
      if (Number(req.headers['content-length']) > fileLimit) return tooLarge();
      let bytes = 0;
      const chunks = [];
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > fileLimit) return tooLarge();
        chunks.push(chunk);
      }
      const data = Buffer.concat(chunks);
      const digest = createHash('sha256').update(data).digest('hex');
      const id = randomUUID();
      const inserted = await pool.query(
        `INSERT INTO veil_local_file(id,account_id,name,bytes,digest,encrypted,folder_id)
        VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING RETURNING ` + fields,
        [id, owner, name, bytes, digest, seal(data, key, owner, id), folder],
      );
      if (inserted.rowCount) return respond(res, 201, inserted.rows[0]);
      const existing = await pool.query(
        'SELECT ' +
          fields +
          ' FROM veil_local_file WHERE deleted_at IS NULL AND account_id=$1 AND name=$2 AND digest=$3 AND folder_id IS NOT DISTINCT FROM $4',
        [owner, name, digest, folder],
      );
      return existing.rowCount
        ? respond(res, 200, existing.rows[0])
        : respond(res, 409, { error: 'Restore this file from Recently deleted first.' });
    }
    const preview = req.url.endsWith('/preview');
    const id = req.url.slice(base.length + 1, preview ? -8 : undefined);
    if (req.method === 'GET' && req.url.startsWith(base + '/') && uuid.test(id)) {
      const loadFile = async () =>
        (
          await pool.query(
            'SELECT encrypted, name FROM veil_local_file WHERE deleted_at IS NULL AND account_id=$1 AND id=$2',
            [owner, id],
          )
        ).rows[0];
      if (preview) {
        const image = await thumbnail(async () => {
          if (res.destroyed) return null;
          const file = await loadFile();
          return file ? open(file.encrypted, key, owner, id) : null;
        });
        if (!image) return respond(res, 404, { error: 'File not found.' });
        res
          .writeHead(200, {
            'Content-Type': 'image/jpeg',
            'Cache-Control': 'no-store',
            'Content-Length': image.length,
          })
          .end(image);
        return;
      }
      const file = await loadFile();
      if (!file) return respond(res, 404, { error: 'File not found.' });
      const data = open(file.encrypted, key, owner, id);
      const ext = file.name.split('.').pop().toLowerCase();
      const mediaType = {
        mp4: 'video/mp4',
        mov: 'video/quicktime',
        m4v: 'video/mp4',
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
      }[ext];
      const headers = {
        'Content-Type': mediaType || 'application/octet-stream',
        'Accept-Ranges': 'bytes',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
        'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(file.name),
      };
      if (req.headers.range) {
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
        const start = range ? Number(range[1]) : -1;
        const end = range?.[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
        if (start < 0 || start > end || start >= data.length) {
          res.writeHead(416, { 'Content-Range': 'bytes */' + data.length }).end();
          return;
        }
        const part = data.subarray(start, end + 1);
        res
          .writeHead(206, {
            ...headers,
            'Content-Length': part.length,
            'Content-Range': `bytes ${start}-${end}/${data.length}`,
          })
          .end(part);
      } else res.writeHead(200, { ...headers, 'Content-Length': data.length }).end(data);
      return;
    }
    return respond(res, 404, { error: 'File not found.' });
  } catch (error) {
    if (error.code === '23505')
      return respond(res, 409, { error: 'This folder already contains that file.' });
    if (!res.headersSent) return respond(res, 503, { error: 'Local storage is unavailable.' });
    res.end();
  }
}
