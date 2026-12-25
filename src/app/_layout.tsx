import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import * as LocalAuthentication from 'expo-local-authentication';
import { useFonts } from 'expo-font';
import { Yaldevi_400Regular } from '@expo-google-fonts/yaldevi/400Regular';
import { Yaldevi_500Medium } from '@expo-google-fonts/yaldevi/500Medium';
import { Yaldevi_600SemiBold } from '@expo-google-fonts/yaldevi/600SemiBold';
import { Yaldevi_700Bold } from '@expo-google-fonts/yaldevi/700Bold';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Btn, Overlays, T } from '../ui/kit';
import { Parcels } from '../ui/parts';
import { useTheme } from '../ui/theme';
import { getSnap, L, useStore } from '../store';
import { onNotificationTap, startReminders } from '../services';

SplashScreen.preventAutoHideAsync().catch(() => {});
export const unstable_settings = { anchor: '(tabs)' };

export default function Root() {
  const [ready, err] = useFonts({ Yaldevi_400Regular, Yaldevi_500Medium, Yaldevi_600SemiBold, Yaldevi_700Bold }); const t = useTheme(); const { s } = useStore();
  const [locked, setLocked] = useState(() => getSnap().s.lock); const left = useRef(0); const asking = useRef(false);
  const unlock = useCallback(async () => {
    if (asking.current) return; asking.current = true;
    try {
      // No fingerprint or PIN on this phone any more: don't shut the owner out of their own book.
      if ((await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) return setLocked(false);
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: L('ඕඩර් පොත අරින්න', 'Open your order book') }); if (r.success) setLocked(false);
    } catch (e) { console.warn(e); } finally { asking.current = false; }
  }, []);
  useEffect(() => { if (ready || err) SplashScreen.hideAsync().catch(() => {}); }, [ready, err]);
  useEffect(() => { SystemUI.setBackgroundColorAsync(t.bg).catch(() => {}); }, [t.bg]);
  // Android can put the old icon colour back while the screens repaint, so say it again once they have settled.
  useEffect(() => { const k = [60, 600].map(ms => setTimeout(() => StatusBar.setStyle(t.dark || !s.welcomed ? 'light' : 'dark'), ms)); return () => k.forEach(clearTimeout); }, [t.dark, s.welcomed]);
  useEffect(() => { if (locked) unlock(); }, [locked]);
  useEffect(() => { const a = AppState.addEventListener('change', x => { if (x === 'background') left.current = Date.now(); else if (x === 'active' && left.current && getSnap().s.lock && Date.now() - left.current > 60000) setLocked(true); }); return () => a.remove(); }, []);
  useEffect(() => { const a = startReminders(); const b = onNotificationTap(id => { if (getSnap().data.order.some(o => o.id === id)) router.push(`/order/${id}`); }); return () => { a(); b(); }; }, []);
  if (!ready && !err) return null;
  const sheet = { presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } } as const;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}><SafeAreaProvider><KeyboardProvider>
      {/* Remounted on a theme change: updating the prop alone left the old icon colour. */}<StatusBar key={t.dark ? 'd' : 'l'} style={t.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_right' }}>
        <Stack.Protected guard={s.welcomed}>
          <Stack.Screen name="(tabs)" /><Stack.Screen name="order/edit" options={{ animation: 'slide_from_bottom' }} />
          {['sheet/pay', 'sheet/credit', 'sheet/money', 'sheet/stock', 'sheet/paste', 'sheet/customer'].map(n => <Stack.Screen key={n} name={n} options={sheet} />)}
        </Stack.Protected>
        <Stack.Protected guard={!s.welcomed}><Stack.Screen name="welcome" options={{ animation: 'fade' }} /></Stack.Protected>
      </Stack>
      <Overlays />
      {locked ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 30 }}><Parcels size={170} /><T v="xl" w="b" style={{ marginVertical: 22 }}>{s.shop || 'ඕඩර් පොත'}</T><Btn title={L('අරින්න', 'Unlock')} icon="Fingerprint" onPress={unlock} style={{ alignSelf: 'stretch' }} /></View> : null}
    </KeyboardProvider></SafeAreaProvider></GestureHandlerRootView>
  );
}
