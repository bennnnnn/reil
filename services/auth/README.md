# Veil authentication

The Node service uses Better Auth, PostgreSQL, Expo and six-digit email codes. The first verified email creates the account. Subsequent verifications reopen the same account. The mobile client stores its session cookie with Expo SecureStore.

## Local iPhone development

Install Node 26, PostgreSQL and Mailpit. Use a dedicated local database. From this directory run:

```sh
npm ci
createdb veil_auth_local
(umask 077 && { echo 'BETTER_AUTH_URL=http://127.0.0.1:4381'; echo 'DATABASE_URL=postgresql:///veil_auth_local?host=/tmp'; echo 'VEIL_LOCAL_MAIL=1'; printf 'BETTER_AUTH_SECRET='; openssl rand -hex 48; } > .env)
npm run migrate
```

Start Mailpit with `mailpit --listen 127.0.0.1:4383 --smtp 127.0.0.1:4382` and start the auth service with `npm start` in a separate terminal. Set `EXPO_PUBLIC_AUTH_URL=http://127.0.0.1:4381` in `apps/mobile/.env.local` before bundling the iOS simulator app. Select Create an account, enter a synthetic address ending in `@veil.test`, and open the local test inbox from the code screen or at `http://127.0.0.1:4383` on the Mac. Enter the delivered code, sign out and sign back in with the same address. Local mail stays on this Mac. Anyone with local access to this development inbox can read its test mail.

With both processes running, `node --test test-local.mjs` verifies signup, returning login, wrong and reused codes, stable account ID and session revocation. To exercise the same account flow in the simulator, run `TEST_RUNNER_VEIL_LOCAL_AUTH=1 bash scripts/test-iphone.sh` from `apps/mobile`.

## Internet email delivery

Configure a dedicated PostgreSQL role and database via `DATABASE_URL`, a fresh `BETTER_AUTH_SECRET`, an HTTPS `BETTER_AUTH_URL`, `RESEND_API_KEY` and a verified sender in `VEIL_EMAIL_FROM`. Leave `VEIL_LOCAL_MAIL` unset. Run the migration before starting the service and build the mobile app with the HTTPS origin in `EXPO_PUBLIC_AUTH_URL`. Never place server credentials in an Expo public variable. Apple and Google provider registration, live email delivery verification and production deployment are pending.
