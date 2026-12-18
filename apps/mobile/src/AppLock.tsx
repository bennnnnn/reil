import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import { Action } from './Action';
import { usePalette } from './theme';

export function AppLock({ owner, children, enrollRequest, onConfigured }: { owner: string; children: React.ReactNode; enrollRequest: number; onConfigured:(value:boolean)=>void }) {
  const p = usePalette();
  const key = 'veil.lock.' + Array.from(owner, c => c.codePointAt(0)!.toString(16)).join('.');
  const [hash, setHash] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [pin, setPin] = useState('');
  const [draft, setDraft] = useState('');
  const [enroll, setEnroll] = useState(0);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [bio, setBio] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const consumedEnrollRequest = useRef(0);

  useEffect(() => {
    let live = true;
    void Promise.all([
      SecureStore.getItemAsync(key),
      SecureStore.getItemAsync(key + '.attempts'),
      SecureStore.getItemAsync(key + '.cooldown-until'),
    ]).then(([value, storedAttempts, storedDeadline]) => {
      if (!live) return;
      const deadline = Number(storedDeadline) || 0;
      const remaining = Math.ceil(Math.max(0, deadline - Date.now()) / 1000);
      setHash(value);
      setLocked(!!value);
      setAttempts(remaining ? 0 : Math.min(4, Math.max(0, Number(storedAttempts) || 0)));
      setCooldownUntil(remaining ? deadline : 0);
      setCooldown(remaining);
      onConfigured(!!value);
      setReady(true);
    }).catch(() => {
      if (live) { setLocked(true); setLoadError(true); setReady(true); }
    });
    return () => { live = false; };
  }, [key, loadAttempt]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') {
        if (enroll) { setEnroll(0); setDraft(''); setPin(''); setError(''); }
        if (hash) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [hash, enroll]);
  useEffect(() => {
    if (enrollRequest > 0 && ready && consumedEnrollRequest.current !== enrollRequest) {
      consumedEnrollRequest.current = enrollRequest;
      setEnroll(hash ? 3 : 1);
      setPin('');
      setError('');
    }
  }, [enrollRequest, hash, ready]);
  useEffect(() => {
    void SecureStore.getItemAsync(key + '.bio').then(v => setBio(v === '1')).catch(() => {});
  }, [key]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setInterval(() => {
      const remaining = Math.ceil(Math.max(0, cooldownUntil - Date.now()) / 1000);
      setCooldown(remaining);
      if (remaining === 0) {
        setCooldownUntil(0);
        setAttempts(0);
        void Promise.all([
          SecureStore.deleteItemAsync(key + '.attempts'),
          SecureStore.deleteItemAsync(key + '.cooldown-until'),
        ]).catch(() => { setLocked(true); setLoadError(true); });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown, cooldownUntil, key]);

  async function submitDigit(value: string) {
    if (cooldown) return;
    if (value === '⌫') { setPin(current => current.slice(0, -1)); return; }
    const next = pin + value;
    setPin(next);
    setError('');
    if (next.length !== 6) return;
    setPin('');
    const computed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, next + key);
    if (enroll === 3 && computed === hash) {
      try {
        await SecureStore.deleteItemAsync(key + '.attempts');
        await SecureStore.deleteItemAsync(key + '.cooldown-until');
        setAttempts(0); setCooldown(0); setCooldownUntil(0);
        setDraft(''); setEnroll(1); setError('');
      } catch { setLoadError(true); }
      return;
    }
    if (enroll === 1) { setDraft(computed); setEnroll(2); return; }
    if (enroll === 2) {
      if (computed !== draft) { setEnroll(1); setError('PINs don’t match. Try again.'); return; }
      await SecureStore.setItemAsync(key, computed);
      await SecureStore.deleteItemAsync(key + '.attempts');
      await SecureStore.deleteItemAsync(key + '.cooldown-until');
      setHash(computed); onConfigured(true); setDraft(''); setEnroll(0); return;
    }
    if (computed === hash) {
      try {
        await SecureStore.deleteItemAsync(key + '.attempts');
        await SecureStore.deleteItemAsync(key + '.cooldown-until');
        setLocked(false); setAttempts(0); setCooldown(0); setCooldownUntil(0);
      } catch { setLoadError(true); }
      return;
    }
    const count = attempts + 1;
    try {
      if (count >= 5) {
        const deadline = Date.now() + 30_000;
        await SecureStore.setItemAsync(key + '.cooldown-until', String(deadline));
        await SecureStore.setItemAsync(key + '.attempts', '0');
        setCooldownUntil(deadline);
        setCooldown(30);
        setAttempts(0);
        setError('Incorrect PIN.');
      } else {
        await SecureStore.setItemAsync(key + '.attempts', String(count));
        setAttempts(count);
        setError('Incorrect PIN.');
      }
    } catch { setLoadError(true); }
  }
  async function enableBiometric() {
    const available = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!available || !enrolled) throw new Error('Device authentication is unavailable.');
    const result = await LocalAuthentication.authenticateAsync({promptMessage:'Enable Veil unlock'});
    if (!result.success) throw new Error('Authentication was cancelled.');
    await SecureStore.setItemAsync(key + '.bio','1');
    setBio(true);
  }
  async function biometric() {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Veil',
      cancelLabel: 'Use PIN',
    });
    if (result.success) {
      try {
        await SecureStore.deleteItemAsync(key + '.attempts');
        await SecureStore.deleteItemAsync(key + '.cooldown-until');
        setAttempts(0); setCooldown(0); setCooldownUntil(0); setLocked(false);
      } catch { setLoadError(true); }
    }
  }
  if (!ready) return null;
  if (loadError) return (
    <View style={{ flex: 1, backgroundColor: p.background, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text accessibilityRole="header" style={{ textAlign: 'center', fontSize: 25, color: p.text, fontWeight: '600' }}>Veil is locked</Text>
      <Text accessibilityLiveRegion="polite" style={{ textAlign: 'center', color: p.muted }}>Couldn’t verify your app lock. Try again.</Text>
      <Action label="Retry" onPress={() => { setReady(false); setLoadError(false); setLoadAttempt(value => value + 1); }} primary />
    </View>
  );
  if (locked) return (
    <View style={{ flex: 1, backgroundColor: p.background, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text accessibilityRole="header" style={{ textAlign: 'center', fontSize: 25, color: p.text, fontWeight: '600' }}>Veil is locked</Text>
      <Text accessibilityLiveRegion="polite" style={{ textAlign: 'center', color: p.muted }}>
        {cooldown ? 'Try again in ' + cooldown + ' seconds' : error || 'Enter your six-digit PIN'}
      </Text>
      {bio && <Action label="Unlock with Face ID" onPress={() => void biometric()} />}
      <PinPad pin={pin} digit={submitDigit} color={p.text} />
    </View>
  );
  return <View style={{ flex: 1 }}>
    {children}
    {enroll > 0 && <View style={{ position: 'absolute', inset: 0, justifyContent: 'center', padding: 24, backgroundColor: p.background, gap: 16 }}>
      <Text accessibilityRole="header" style={{ textAlign: 'center', fontSize: 23, color: p.text, fontWeight: '600' }}>
        {enroll === 3 ? 'Enter your current PIN' : enroll === 1 ? 'Choose a six-digit PIN' : 'Repeat your PIN'}
      </Text>
      <Text style={{ textAlign: 'center', color: p.muted }}>{error || pin.replace(/./g, '●').padEnd(6, '○')}</Text>
      <PinPad pin={pin} digit={submitDigit} color={p.text} />
    </View>}
  </View>;
}
function PinPad({ pin, digit, color }: { pin: string; digit: (value: string) => void; color: string }) {
  return <View style={{ alignSelf: 'center', width: '90%', maxWidth: 340, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
    {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((value, index) => (
      <Pressable key={index} accessibilityRole="button" accessibilityLabel={value === '⌫' ? 'Delete last digit' : value || 'Empty'} disabled={!value}
        onPress={() => digit(value)} style={{ width: '32%', height: 70, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 26, color }}>{value}</Text>
      </Pressable>
    ))}
  </View>;
}
