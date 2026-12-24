import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { StatusBar } from 'expo-status-bar';
import { attempt, Btn, Chip, failed, Field, Row, T, toast } from '../ui/kit';
import { HeroBg, Parcels } from '../ui/parts';
import { useTheme } from '../ui/theme';
import { L, setSettings, useStore } from '../store';
import { askNotifications, restoreBackup } from '../services';

export default function Welcome() {
  const t = useTheme(); const { s } = useStore(); const i = useSafeAreaInsets(); const { width: w } = useWindowDimensions(); const [shop, setShop] = useState(s.shop); const h = 372 + i.top;
  const start = async () => { if (!attempt(() => setSettings({ shop: shop.trim(), welcomed: true }))) return; await askNotifications().catch(() => false); };
  const restore = async () => { try { const n = await restoreBackup(); if (n === null) return; setSettings({ welcomed: true }); toast(L('Backup එක ආවා', 'Backup restored')); } catch (e) { failed(e); } };
  return (
    <KeyboardAwareScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ flexGrow: 1, paddingBottom: i.bottom + 24 }} keyboardShouldPersistTaps="handled" bottomOffset={110}>
      <StatusBar style="light" />
      <View style={{ height: h, borderBottomLeftRadius: 44, borderBottomRightRadius: 44, overflow: 'hidden', paddingTop: i.top + 22, paddingHorizontal: 24 }}><HeroBg w={w} h={h} r={0} a={t.heroA} b={t.heroB} />
        <T v="xxl" w="b" style={{ color: '#fff', fontSize: 38, lineHeight: 50 }}>{L('පොත වෙනුවට\nphone එක.', 'Your order book,\non your phone.')}</T><View style={{ alignItems: 'flex-end', marginTop: 4 }}><Parcels size={196} /></View></View>
      <View style={{ padding: 24, gap: 18, flex: 1 }}>
        <T c="sub">{L('Orders, ඉතුරු සල්ලි, stock ඔක්කොම මේ phone එකේ. Internet, login මුකුත් ඕන නෑ.', 'Orders, money owed and stock, all on this phone. No internet or login needed.')}</T>
        <Row><Chip id="lang-si" title="සිංහල" on={s.lang === 'si'} onPress={() => setSettings({ lang: 'si' })} /><Chip id="lang-en" title="English" on={s.lang === 'en'} onPress={() => setSettings({ lang: 'en' })} /></Row>
        <Field id="shop" label={L('කඩේ / business එකේ නම', 'Your business name')} value={shop} onChange={setShop} placeholder={L('උදා: සඳුනි Cakes', 'e.g. Sanduni Cakes')} returnKeyType="done" />
        <View style={{ flex: 1 }} /><Btn id="start" title={L('පටන් ගමු', "Let's start")} onPress={start} /><Btn title={L('පරණ backup එකක් තියෙනවා', 'I have a backup')} kind="plain" icon="DownloadSimple" onPress={restore} />
      </View>
    </KeyboardAwareScrollView>);
}
