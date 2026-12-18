# Veil authentication

The Node service uses Better Auth, PostgreSQL, Expo and six-digit email codes. The first verified email creates the account. Subsequent verifications reopen the same account. The mobile client stores its session cookie with Expo SecureStore.

## Local iPhone development

Install Node 26, PostgreSQL, FFmpeg (gallery previews) and Mailpit. Use a dedicated local database. From this directory run:

```sh
npm ci
createdb veil_auth_local
(umask 077 && { echo 'BETTER_AUTH_URL=http://127.0.0.1:4381'; echo 'DATABASE_URL=postgresql:///veil_auth_local?host=/tmp'; echo 'VEIL_LOCAL_MAIL=1'; printf 'BETTER_AUTH_SECRET='; openssl rand -hex 48; printf 'VEIL_LOCAL_STORAGE_KEY='; openssl rand -hex 32; } > .env)
npm run migrate
```

Install FFmpeg on the local service host to generate photo and video thumbnails. Start Mailpit with `mailpit --listen 127.0.0.1:4383 --smtp 127.0.0.1:4382` and start the auth service with `npm start` in a separate terminal. Set `EXPO_PUBLIC_AUTH_URL=http://127.0.0.1:4381` in `apps/mobile/.env.local` before bundling the iOS simulator app. Select Create an account, enter a synthetic address ending in `@veil.test`, and open the local test inbox from the code screen or at `http://127.0.0.1:4383` on the Mac. Enter the delivered code, sign out and sign back in with the same address. Local mail stays on this Mac. Anyone with local access to this development inbox can read its test mail.

With both processes running, `node --test test-local.mjs` verifies signup, returning login, wrong and reused codes, stable account ID and session revocation. `bash scripts/test-iphone.sh` also runs the simulator signup, Files upload, logout and returning-login flow when it can reach both local services; otherwise XCTest skips that integration case.

## Local file uploads

On the signed-in iPhone, open **Add** and choose **Files** or **Photos & videos**. Selecting items starts the upload immediately. The transfer row appears between search and the All / Photos / Videos / Files filters; it opens transfer details and disappears shortly after local save completes. The original stays in its source location. Home displays authenticated previews of uploaded media in a date-grouped gallery. The server accepts files up to 20 MiB each and stores the original bytes encrypted in local PostgreSQL. Keep the 32-byte storage key across restarts. The authenticated file list and original-download endpoints are scoped to the signed-in account. Retrying an identical upload under the same filename returns its existing entry. The development service binds to this Mac only. R2 is pending.

For the opt-in iPhone upload test, put the bundled recovery PNG and MP4 under **On My iPhone → Veil samples** as **Veil landscape.png** and **Veil clip.mp4**. The test uses the native Files picker to select them and verifies their presence after signing in again.

## Internet email delivery

Configure a dedicated PostgreSQL role and database via `DATABASE_URL`, a fresh `BETTER_AUTH_SECRET`, an HTTPS `BETTER_AUTH_URL`, `RESEND_API_KEY` and a verified sender in `VEIL_EMAIL_FROM`. Leave `VEIL_LOCAL_MAIL` unset. Run the migration before starting the service and build the mobile app with the HTTPS origin in `EXPO_PUBLIC_AUTH_URL`. Never place server credentials in an Expo public variable. The rate limiter uses the socket peer address. A reverse proxy shares that bucket until its trusted client-address forwarding is configured and verified. Apple and Google provider registration, live email delivery verification and production deployment are pending.

### Reproduce upload progress and retry on the simulator

Use the local test account and add an 18 MiB file named **Transfer sample.bin** under **On My iPhone → Veil samples**. For this test, run the local service with `PORT=4384 npm start` and run `VEIL_FIRST_UPLOAD_FAIL=1 node test-upload-link.mjs` in a second terminal. The QA link occupies port 4381, rejects the first upload of that sample, and limits subsequent large uploads to about 1.25 MB/s. It sends successful requests to the same storage service as the ordinary development build.

Run `testLiveUploadProgressAndCancellation` on the dedicated simulator while the QA link is on port 4381. XCTest detects that loopback test link automatically. It opens Files, observes the transfer row directly on Home, retries the interrupted request when enabled, then cancels the active request. Stop the QA link and the alternate-port service after testing, then return to `npm start` on port 4381.
