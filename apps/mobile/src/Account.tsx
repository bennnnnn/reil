import { useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { PhotoHeading, photos } from './PhotoHeading';
import { Action } from './Action';
import { auth, localMailbox } from './auth';
import { usePalette } from './theme';

export function TextAction({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const p = usePalette();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ color: p.accent, fontWeight: '600', fontSize: 16 }}>{label}</Text>
  </Pressable>;
}

type Props = { mode: 'signup' | 'signin'; back: () => void; signedIn: (email: string) => void };
export function Account({ mode, back, signedIn }: Props) {
  const p = usePalette();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [focused, setFocused] = useState(false);
  const address = email.trim().toLowerCase();
  async function submit(verify: boolean) {
    if (inFlight.current) return;
    setNotice(''); setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return setError('Enter a valid email address.');
    if (verify && !/^\d{6}$/.test(code)) return setError('Enter the six-digit code.');
    if (!auth) return setError('Email sign-in is unavailable. Please try again later.');
    if (localMailbox && !address.endsWith('@veil.test')) return setError('Use an address ending in @veil.test for this local test inbox.');
    inFlight.current = true; setBusy(true); Keyboard.dismiss();
    try {
      const result = verify ? await auth.signIn.emailOtp({ email: address, otp: code })
        : await auth.emailOtp.sendVerificationOtp({ email: address, type: 'sign-in' });
      if (result.error) {
        if (result.error.status === 429) setError('Too many requests. Please wait and try again.');
        else if (verify && result.error.status < 500) setError('That code is invalid or expired. Check the email or send another code.');
        else setError(verify ? 'Couldn’t verify the code. Try again.' : 'Couldn’t send the email. Try again.');
        return;
      }
      if (verify) {
        const session = await auth.getSession();
        if (!session.data?.user.emailVerified || session.data.user.email.toLowerCase() !== address) {
          setError('Couldn’t confirm your session. Request a new code.'); return;
        }
        signedIn(session.data.user.email);
      } else {
        setCode(''); setFocused(false);
        if (sent) setNotice('A new code was sent.');
        setSent(true);
      }
    } catch { setError('Couldn’t reach Veil. Check your connection and try again.'); }
    finally { inFlight.current = false; setBusy(false); }
  }
  const fieldStyle = [styles.field, { backgroundColor: p.raised, color: p.text, borderColor: error ? p.danger : focused ? p.accent : p.muted }];
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      {sent && <View style={[styles.emblem, { backgroundColor: p.soft }]}>
        <Svg width={32} height={32} viewBox="0 0 32 32" fill="none" stroke={p.accent} strokeWidth={2}>
          <Rect x={3} y={7} width={26} height={19} rx={4}/><Path d="m4 9 10 8a3 3 0 0 0 4 0l10-8"/>
        </Svg></View>}
      {sent ? <>
        <Text accessibilityRole="header" style={[styles.heading, { color: p.text }]}>Check your email.</Text>
        <Text style={[styles.description, { color: p.muted }]}>Enter the six-digit code for{'\n'}<Text style={{ color: p.text, fontWeight: '600' }}>{address}</Text></Text>
      </> : <View style={{ marginBottom: 12 }}><PhotoHeading image={mode === 'signup' ? photos.dunes : photos.coast}
        title={mode === 'signup' ? 'Create your account.' : 'Sign in to continue'} /></View>}
      <Text style={{ color: p.text, fontSize: 15, fontWeight: '600' }}>{sent ? 'Sign-in code' : 'Email address'}</Text>
      {sent ? <TextInput key="code" accessibilityLabel="Sign-in code" value={code} onChangeText={v => { setCode(v.replace(/\D/g, '')); setError(''); }}
        editable={!busy} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        secureTextEntry autoComplete="one-time-code" textContentType="oneTimeCode" keyboardType="number-pad" maxLength={6}
        placeholder="000000" placeholderTextColor={p.muted} style={[fieldStyle, styles.code]} /> :
        <TextInput key="email" accessibilityLabel="Email address" value={email} editable={!busy}
          onChangeText={v => { setEmail(v); setError(''); }} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="go"
          onSubmitEditing={() => void submit(false)} placeholder={localMailbox ? 'you@veil.test' : 'you@example.com'}
          placeholderTextColor={p.muted} style={fieldStyle} />}
      {!sent && localMailbox && <Text style={{ color: p.muted, fontSize: 14 }}>Use any @veil.test address. Your code arrives in the local test inbox.</Text>}
      {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: p.danger }}>{error}</Text>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={{ color: p.accent }}>{notice}</Text>}
      <Action primary disabled={busy} label={busy ? (sent ? 'Please wait…' : 'Sending…') : sent ? 'Continue' : 'Continue with email'} onPress={() => void submit(sent)} />
      {!sent && <>
        <View style={styles.separator}><View style={[styles.rule, { backgroundColor: p.line }]} />
          <Text style={{ color: p.muted }}>Other sign-in options</Text><View style={[styles.rule, { backgroundColor: p.line }]} /></View>
        <View style={styles.providers}>
          {(['Apple', 'Google'] as const).map(provider => <View key={provider} style={{ flex: 1 }}>
            <Action label={'Continue with ' + provider} disabled />
          </View>)}
        </View>
        <Text style={{ color: p.muted, fontSize: 14, textAlign: 'center' }}>Apple and Google sign-in are unavailable.</Text>
      </>}
      {sent && <TextAction label="Send another code" disabled={busy} onPress={() => void submit(false)} />}
      {sent && localMailbox && <TextAction label="Open local test inbox" onPress={() => void Linking.openURL('http://127.0.0.1:4383').catch(() => setError('Open the local test inbox on your Mac.'))} />}
      <TextAction label={sent ? 'Use a different email' : 'Back'} disabled={busy} onPress={() => {
        if (!sent) { back(); return; }
        setSent(false); setCode(''); setError(''); setNotice('');
      }} />
    </ScrollView>
  </KeyboardAvoidingView>;
}
const styles = StyleSheet.create({
  page: { flexGrow: 1, alignSelf: 'center', width: '100%', maxWidth: 490, paddingHorizontal: 24, paddingTop: 14, paddingBottom: 24, gap: 12 },
  heading: { fontSize: 34, lineHeight: 41, fontWeight: '600', letterSpacing: -1.4, marginBottom: 8 },
  description: { fontSize: 17, lineHeight: 25, marginBottom: 12 },
  providers: { flexDirection: 'row', gap: 10 },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 8 }, rule: { height: 1, flex: 1 },
  field: { minHeight: 52, fontSize: 17, paddingHorizontal: 15, paddingVertical: 12, borderRadius: 13, borderWidth: 1 },
  code: { fontVariant: ['tabular-nums'], letterSpacing: 7, fontSize: 23, textAlign: 'center' },
  emblem: { width: 62, height: 62, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
});
