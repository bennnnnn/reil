import { useEffect, useState } from 'react';
import { AppState, BackHandler, DevSettings, StatusBar, Text, View, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { auth } from './src/auth';
import { Action } from './src/Action';
import { Welcome } from './src/Welcome';
import { Account } from './src/Account';
import { Recovery, recovery } from './src/Recovery';
import { usePalette } from './src/theme';

type Route = 'welcome' | 'signup' | 'signin' | 'recovery';
export default function App() {
  const [route, setRoute] = useState<Route>(recovery?.available && recovery.openAtLaunch ? 'recovery' : 'welcome');
  const [identity, setIdentity] = useState('');
  const [sessionError, setSessionError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const p = usePalette();
  useEffect(() => {
    if (!auth || route !== 'welcome') return;
    let active = true;
    let latest = 0;
    const refresh = async () => {
      const current = ++latest;
      try {
        const result = await auth!.getSession();
        if (active && current === latest && !result.error) setIdentity(result.data?.user.emailVerified ? result.data.user.email : '');
      } catch { /* A network failure cannot establish identity. */ }
    };
    void refresh();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => { active = false; listener.remove(); };
  }, [route]);
  async function logout() {
    if (!auth || signingOut) return;
    setSigningOut(true); setSessionError('');
    try {
      const result = await auth.signOut();
      if (result.error) throw new Error();
      setIdentity('');
    } catch { setSessionError('Couldn’t sign out. Try again.'); }
    finally { setSigningOut(false); }
  }
  const dark = useColorScheme() === 'dark';
  useEffect(() => {
    if (__DEV__ && recovery?.available) DevSettings.addMenuItem('Veil recovery check', () => setRoute('recovery'));
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route === 'welcome') return false;
      setRoute('welcome');
      return true;
    });
    return () => sub.remove();
  }, [route]);
  return <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: p.background }}>
    <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
    <View accessible accessibilityLabel="Veil" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 10 }}>
      <Svg width={27} height={27} viewBox="0 0 24 24" fill="none" stroke={p.accent} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
        <Path d="m12 3 8 3v6c0 4-3.7 7-8 9-4.3-2-8-5-8-9V6l8-3Z M8.5 12l2.3 2.3 4.7-4.8" />
      </Svg>
      <Text style={{ color: p.text, fontSize: 24, fontWeight: '700', letterSpacing: -1 }}>veil</Text>
    </View>
    {identity && route === 'welcome' ? <View style={{ flex: 1, padding: 24, gap: 12 }}>
      <Text accessibilityRole="header" style={{ color: p.text, fontSize: 34, fontWeight: '600', letterSpacing: -1 }}>Your account</Text>
      <Text style={{ color: p.muted, fontSize: 16 }}>Signed in with email</Text>
      <Text style={{ color: p.text, fontSize: 20, marginBottom: 14 }}>{identity}</Text>
      <Action label="Sign out" disabled={signingOut} onPress={() => void logout()} />
      {!!sessionError && <Text accessibilityRole="alert" style={{ color: p.danger }}>{sessionError}</Text>}
    </View> : route === 'welcome' ? <Welcome enter={setRoute} /> : route === 'recovery'
      ? <Recovery back={() => setRoute('welcome')} />
      : <Account key={route} mode={route} signedIn={email => { setIdentity(email); setSessionError(''); setRoute('welcome'); }} back={() => setRoute('welcome')} />}
  </SafeAreaView></SafeAreaProvider>;
}
