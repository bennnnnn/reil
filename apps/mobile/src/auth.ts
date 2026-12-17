import { createAuthClient } from 'better-auth/client';
import { emailOTPClient } from 'better-auth/client/plugins';
import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';

const baseURL = process.env.EXPO_PUBLIC_AUTH_URL;
export const localMailbox = baseURL === 'http://127.0.0.1:4381';
export const auth = baseURL && (localMailbox || baseURL.startsWith('https://')) ? createAuthClient({
  baseURL,
  fetchOptions: { timeout: 12000 },
  plugins: [
    emailOTPClient(),
    expoClient({ scheme: 'dev.veil.mobile', storage: SecureStore, storagePrefix: 'veil-auth', disableCache: true }),
  ],
}) : null;
