import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { fromNodeHeaders } from 'better-auth/node';

export const fileLimit = 20 * 1024 * 1024;
const base = '/api/local/files';
const fields = 'id, name, bytes, digest, created_at AS "createdAt"';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export async function migrateLocalFiles(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS veil_local_file (
    id uuid PRIMARY KEY, account_id uuid NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    name text NOT NULL, bytes integer NOT NULL, digest text NOT NULL, encrypted bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(account_id, name, digest))`);
}

function respond(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(body));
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

// Mounted only by the loopback development service. Each operation checks the current server session.
export async function handleLocalFiles(req, res, auth, pool, key) {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session?.user.emailVerified) return respond(res, 401, { error: 'Sign in to continue.' });
    const owner = session.user.id;
    if (req.url === base && req.method === 'GET') {
      const list = await pool.query('SELECT ' + fields + ' FROM veil_local_file WHERE account_id=$1 ORDER BY created_at DESC, id', [owner]);
      return respond(res, 200, { files: list.rows });
    }
    if (req.url === base && req.method === 'POST') {
      if (req.headers['x-veil-account'] !== owner) return respond(res, 403, { error: 'Your session changed.' });
      if (req.headers['content-type'] !== 'application/octet-stream') return respond(res, 415, { error: 'Select a file.' });
      let name;
      try { name = decodeURIComponent(req.headers['x-veil-name'] || ''); } catch { /* Invalid filename. */ }
      if (!name || name.length > 255 || /[\u0000-\u001f/\\]/u.test(name)) return respond(res, 400, { error: 'Unsupported filename.' });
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
      const inserted = await pool.query(`INSERT INTO veil_local_file(id,account_id,name,bytes,digest,encrypted)
        VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(account_id,name,digest) DO NOTHING RETURNING ` + fields,
        [id, owner, name, bytes, digest, seal(data, key, owner, id)]);
      if (inserted.rowCount) return respond(res, 201, inserted.rows[0]);
      const existing = await pool.query('SELECT ' + fields + ' FROM veil_local_file WHERE account_id=$1 AND name=$2 AND digest=$3', [owner, name, digest]);
      return respond(res, 200, existing.rows[0]);
    }
    const id = req.url.slice(base.length + 1);
    if (req.method === 'GET' && req.url.startsWith(base + '/') && uuid.test(id)) {
      const file = (await pool.query('SELECT encrypted, name FROM veil_local_file WHERE account_id=$1 AND id=$2', [owner, id])).rows[0];
      if (!file) return respond(res, 404, { error: 'File not found.' });
      const data = open(file.encrypted, key, owner, id);
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': data.length,
        'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store',
        'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(file.name) }).end(data);
      return;
    }
    return respond(res, 404, { error: 'File not found.' });
  } catch {
    if (!res.headersSent) return respond(res, 503, { error: 'Local storage is unavailable.' });
    res.end();
  }
}
