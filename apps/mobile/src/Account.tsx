import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Action } from './Action';
import { usePalette } from './theme';

export function Account({ mode, back }: { mode: 'signup' | 'signin'; back: () => void }) {
  const p = usePalette();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const unavailable = () => setError('Sign-in is unavailable in this build.');
  const submit = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) setError('Enter a valid email address.');
    else unavailable();
  };
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12 }}>
      <Text accessibilityRole="header" style={{ color: p.text, fontSize: 32, fontWeight: '700', letterSpacing: -1.1, marginBottom: 12 }}>
        {mode === 'signup' ? 'Create your account.' : 'Sign in to continue'}
      </Text>
      <Action label="Continue with Apple" onPress={unavailable} />
      <Action label="Continue with Google" onPress={unavailable} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 }}>
        <View style={{ height: 1, backgroundColor: p.line, flex: 1 }} /><Text style={{ color: p.muted }}>or use email</Text>
        <View style={{ height: 1, backgroundColor: p.line, flex: 1 }} />
      </View>
      <Text style={{ color: p.text, fontSize: 14, fontWeight: '600' }}>Email address</Text>
      <TextInput accessibilityLabel="Email address" value={email} onChangeText={value => { setEmail(value); setError(''); }}
        autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" returnKeyType="go"
        onSubmitEditing={submit} placeholder="you@example.com" placeholderTextColor={p.muted}
        style={{ borderColor: p.line, borderWidth: 1, backgroundColor: p.raised, color: p.text, borderRadius: 12, padding: 14, fontSize: 16, minHeight: 50 }} />
      {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: p.danger }}>{error}</Text>}
      <Action label="Continue with email" primary onPress={submit} />
      <Action label="Back" onPress={back} />
    </ScrollView>
  </KeyboardAvoidingView>;
}
