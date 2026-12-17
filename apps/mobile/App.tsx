import { useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, DevSettings, StatusBar, Text, View, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LocalLibrary } from './src/LocalLibrary';
import { auth, localMailbox } from './src/auth';
import { Header } from './src/Chrome';
import { Action } from './src/Action';
import { Welcome } from './src/Welcome';
import { Account } from './src/Account';
import { Recovery, recovery } from './src/Recovery';
import { ThemeProvider, usePalette } from './src/theme';

type Route = 'welcome' | 'signup' | 'signin' | 'recovery';
export default function App() {
  const [route, setRoute] = useState<Route>(recovery?.available && recovery.openAtLaunch ? 'recovery' : 'welcome');
  const [identity, setIdentity] = useState('');
  const [sessionError, setSessionError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const sessionVersion = useRef(0);
  const logoutPending = useRef(false);
  const p = usePalette();
  useEffect(() => {
    if (!auth || route !== 'welcome') return;
    let active = true;
    const refresh = async () => {
      if (logoutPending.current) return;
      const current = ++sessionVersion.current;
      try {
        const result = await auth!.getSession();
        if (active && current === sessionVersion.current && !result.error) setIdentity(result.data?.user.emailVerified ? result.data.user.email : '');
      } catch { /* A network failure cannot establish identity. */ }
    };
    void refresh();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => { active = false; listener.remove(); };
  }, [route]);
  async function logout() {
    if (!auth || logoutPending.current) return;
    logoutPending.current = true;
    sessionVersion.current++;
    setSigningOut(true); setSessionError('');
    try {
      const result = await auth.signOut();
      if (result.error) throw new Error();
      setIdentity('');
    } catch { setSessionError('Couldn’t sign out. Try again.'); }
    finally {
      sessionVersion.current++;
      logoutPending.current = false;
      setSigningOut(false);
    }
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
    {!(identity && route === 'welcome' && localMailbox) && <Header />}
    {identity && route === 'welcome' && localMailbox ? <ThemeProvider key={identity} owner={identity}><LocalLibrary email={identity} logout={() => void logout()} signingOut={signingOut} sessionError={sessionError} /></ThemeProvider>
    : identity && route === 'welcome' ? <View style={{ flex: 1, padding: 24, gap: 12 }}>
      <Text accessibilityRole="header" style={{color:p.text,fontSize:32,fontWeight:"600"}}>Your account</Text>
      <Text style={{ color: p.muted, fontSize: 16 }}>Signed in with email</Text>
      <Text style={{ color: p.text, fontSize: 20, marginBottom: 14 }}>{identity}</Text>
      <Action label="Sign out" disabled={signingOut} onPress={() => void logout()} />
      {!!sessionError && <Text accessibilityRole="alert" style={{ color: p.danger }}>{sessionError}</Text>}
    </View> : route === 'welcome' ? <Welcome enter={setRoute} /> : route === 'recovery'
      ? <Recovery back={() => setRoute('welcome')} />
      : <Account key={route} mode={route} signedIn={email => { setIdentity(email); setSessionError(''); setRoute('welcome'); }} back={() => setRoute('welcome')} />}
  </SafeAreaView></SafeAreaProvider>;
}
