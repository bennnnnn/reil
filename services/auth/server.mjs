import { migrateLocalFiles, handleLocalFiles } from './local-files.mjs';
import { createServer } from 'node:http';
import { betterAuth } from 'better-auth';
import { toNodeHandler } from 'better-auth/node';
import { getMigrations } from 'better-auth/db/migration';
import { emailOTP } from 'better-auth/plugins';
import { expo } from '@better-auth/expo';
import { Pool } from 'pg';
import nodemailer from 'nodemailer';

const env = process.env;
const origin = new URL(env.BETTER_AUTH_URL);
const local = env.VEIL_LOCAL_MAIL === '1';
if (local && (origin.origin !== 'http://127.0.0.1:4381' || env.NODE_ENV === 'production')) {
  throw new Error('Local mail requires the loopback development service.');
}
if (!local && (origin.protocol !== 'https:' || !env.RESEND_API_KEY || !env.VEIL_EMAIL_FROM)) {
  throw new Error('Configure the HTTPS service URL, Resend key and verified sender.');
}
if (!env.DATABASE_URL || !env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
  throw new Error('Configure a dedicated database and auth secret.');
}
if (local && !/^[a-f0-9]{64}$/i.test(env.VEIL_LOCAL_STORAGE_KEY || '')) {
  throw new Error('Configure a persistent 32-byte hex key for local file storage.');
}
const storageKey = local ? Buffer.from(env.VEIL_LOCAL_STORAGE_KEY, 'hex') : null;
const pool = new Pool({ connectionString: env.DATABASE_URL });
const mailbox = local ? nodemailer.createTransport({ host: '127.0.0.1', port: 4382, ignoreTLS: true }) : null;
const auth = betterAuth({
  appName: 'Veil', baseURL: origin.origin, secret: env.BETTER_AUTH_SECRET, database: pool,
  trustedOrigins: ['dev.veil.mobile://'],
  advanced: { database: { generateId: 'uuid' }, ipAddress: { ipAddressHeaders: ['x-veil-peer-ip'] } },
  account: { accountLinking: { enabled: false } },
  rateLimit: { enabled: true, storage: 'database' },
  plugins: [expo(), emailOTP({
    otpLength: 6, expiresIn: 300, allowedAttempts: 5, storeOTP: 'hashed',
    async sendVerificationOTP({ email, otp, type }) {
      if (type !== 'sign-in') throw new Error('Unsupported mail purpose.');
      const message = { to: email, subject: 'Your Veil sign-in code', text: `Your Veil sign-in code is ${otp}. It expires in five minutes.` };
      if (mailbox) {
        if (!email.endsWith('@veil.test')) throw new Error('Use a Veil test mailbox on the local service.');
        await mailbox.sendMail({ from: 'Veil <signin@veil.test>', ...message });
        return;
      }
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: env.VEIL_EMAIL_FROM, ...message }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error('Email delivery unavailable.');
    },
  })],
});
if (process.argv.includes('--migrate')) {
  const migration = await getMigrations(auth.options);
  await migration.runMigrations();
  if (local) await migrateLocalFiles(pool);
  await pool.end();
} else {
  const handle = toNodeHandler(auth);
  const paths = new Set(['get-session', 'sign-out', 'sign-in/email-otp', 'email-otp/send-verification-otp']
    .map(path => '/api/auth/' + path));
  createServer((request, response) => {
    // Set the rate-limit identity from the socket. Client-supplied forwarding headers are untrusted.
    request.headers['x-veil-peer-ip'] = request.socket.remoteAddress;
    if (local && (request.url === '/api/local/files' || request.url.startsWith('/api/local/files/'))) {
      return handleLocalFiles(request, response, auth, pool, storageKey);
    }
    if (!paths.has(request.url.split('?')[0])) { response.writeHead(404).end(); return; }
    return handle(request, response);
  }).listen(Number(env.PORT || 4381), local ? '127.0.0.1' : '0.0.0.0');
}
