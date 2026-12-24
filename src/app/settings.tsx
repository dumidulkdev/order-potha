import React, { useEffect, useRef, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { ask, attempt, Btn, Card, Chip, failed, Field, Head, Page, Row, T, toast, Toggle } from '../ui/kit';
import { TimePick } from '../ui/parts';
import { getSnap, L, setSettings, useStore } from '../store';
import { normPhone, showPhone } from '../lib/core';
import { askNotifications, notificationsOn, restoreBackup, saveBackup, shareBackup, shareCsv } from '../services';
import { dayOf, fmtDay } from '../lib/dates';

export default function SettingsPage() {
  const { s } = useStore(); const [shop, setShop] = useState(s.shop); const [phone, setPhone] = useState(showPhone(s.phone)); const [bank, setBank] = useState(s.bank); const [allowed, setAllowed] = useState(true); const [busy, setBusy] = useState('');
  useEffect(() => { const f = () => { notificationsOn().then(setAllowed).catch(() => {}); }; f(); const a = AppState.addEventListener('change', f); return () => a.remove(); }, []);
  // A field that still has the keyboard open hasn't blurred yet, so everything here keeps the typed text first.
  const typed = useRef({ shop, phone, bank }); typed.current = { shop, phone, bank };
  const keep = () => attempt(() => { const v = typed.current, now = getSnap().s; const x = { shop: v.shop.trim(), phone: normPhone(v.phone) || v.phone.trim(), bank: v.bank }; if (x.shop !== now.shop || x.phone !== now.phone || x.bank !== now.bank) setSettings(x); });
  useEffect(() => () => { keep(); }, []);
  const set = (x: Parameters<typeof setSettings>[0]) => attempt(() => setSettings(x)); const run = async (k: string, f: () => Promise<unknown>) => { if (!keep()) return; setBusy(k); try { return await f(); } catch (e) { failed(e); } finally { setBusy(''); } };
  const lock = async (on: boolean) => { try { if (!on) return void set({ lock: false }); if ((await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) return toast(L('මුලින්ම phone එකට PIN හෝ fingerprint එකක් දාන්න', 'Set a PIN or fingerprint on the phone first')); const r = await LocalAuthentication.authenticateAsync({ promptMessage: L('ඔයාමද කියලා බලන්න', "Check it's you") }); if (r.success) set({ lock: true }); } catch (e) { failed(e); } };
  const restore = () => ask({ title: L('Backup එකක් ගේන්නද?', 'Bring in a backup?'), text: L('Backup එකේ තියෙන දේවල් මෙතනට එකතු වෙනවා. මෙතන තියෙන මුකුත් මැකෙන්නේ නෑ.', 'What is in the backup is added here. Nothing on this phone is deleted.'), yes: L('File එක තෝරන්න', 'Choose the file'), onYes: () => { setBusy('restore'); restoreBackup().then(n => { if (n !== null) toast(n ? L(`අලුතෙන් ${n}ක් ආවා`, `${n} records added`) : L('අලුත් මුකුත් තිබුණේ නෑ', 'Nothing new in it')); }).catch(e => { console.warn(e); toast(L('මේක ඕඩර් පොතේ backup එකක් නෙවෙයි', "This isn't an Order Book backup")); }).finally(() => setBusy('')); } });
  return (
    <Page title={L('Settings සහ backup', 'Settings and backup')}>
      <Card style={{ gap: 10 }}><T w="b">Backup</T><T v="sm" c="sub">{L('Orders තියෙන්නේ මේ phone එකේ විතරයි. සතියකට සැරයක් Drive එකට හෝ WhatsApp එකෙන් ඔයාටම යවාගන්න.', 'Your orders are only on this phone. Once a week, send a copy to Drive or to yourself on WhatsApp.')}</T><T v="sm" w="s" c={s.lastBackup ? 'green' : 'coral'}>{s.lastBackup ? L(`අන්තිම එක: ${fmtDay(dayOf(s.lastBackup), 'si')}`, `Last one: ${fmtDay(dayOf(s.lastBackup), 'en')}`) : L('තවම එකක් නෑ', 'None yet')}</T>
        <Btn id="backup" icon="CloudArrowUp" title={L('Backup එක යවන්න', 'Send a backup')} busy={busy === 'share'} onPress={() => run('share', shareBackup)} /><Btn id="save-phone" icon="FloppyDisk" kind="soft" title={L('Phone එකේ save කරන්න', 'Save on this phone')} busy={busy === 'save'} onPress={() => run('save', async () => { if (await saveBackup()) toast(L('Backup එක save කළා', 'Backup saved')); })} /><Row><Btn small style={{ flex: 1 }} kind="plain" icon="DownloadSimple" title={L('Backup එකක් ගේන්න', 'Restore')} busy={busy === 'restore'} onPress={restore} /><Btn small style={{ flex: 1 }} id="csv" kind="plain" icon="FileCsv" title="Excel (CSV)" busy={busy === 'csv'} onPress={() => run('csv', shareCsv)} /></Row></Card>
      <Head>{L('Business එක', 'Your business')}</Head>
      <View style={{ gap: 13 }}><Field label={L('නම', 'Name')} value={shop} onChange={setShop} onBlur={keep} /><Field label={L('Phone අංකය', 'Phone number')} keyboardType="phone-pad" value={phone} onChange={setPhone} onBlur={keep} />
        <Field id="bank" multiline label={L('බැංකු විස්තර (බිලේ යනවා)', 'Bank details (shown on bills)')} value={bank} onChange={setBank} onBlur={keep} placeholder={L('බැංකුව, ශාඛාව, නම, ගිණුම් අංකය', 'Bank, branch, name, account number')} /></View>
      <Head right={<Toggle id="remind" label={L('මතක් කිරීම්', 'Reminders')} on={s.remind} onChange={async on => { set({ remind: on }); if (on) setAllowed(await askNotifications().catch(() => false)); }} />}>{L('මතක් කිරීම්', 'Reminders')}</Head>
      {s.remind ? <Card style={{ gap: 14 }}>{!allowed ? <View style={{ gap: 8 }}><T w="m" c="coral">{L('Phone එකෙන් notifications වලට ඉඩ දීලා නෑ.', 'The phone is blocking notifications.')}</T><Btn small kind="danger" title={L('Settings අරින්න', 'Open settings')} onPress={() => Linking.openSettings()} /></View> : null}
        <Row style={{ justifyContent: 'space-between' }}><T w="m" style={{ flex: 1 }}>{L('අද දෙන්න තියෙන ඒවා', "Today's orders")}</T><TimePick title=" " value={s.morning} onChange={morning => set({ morning })} /></Row><Row style={{ justifyContent: 'space-between' }}><T w="m" style={{ flex: 1 }}>{L('හෙට දෙන්න තියෙන ඒවා', "Tomorrow's orders")}</T><TimePick title=" " value={s.evening} onChange={evening => set({ evening })} /></Row><T v="sm" c="sub">{L('වෙලාවක් දාපු order එකකට පැය 2කට කලිනුත් කියනවා. Battery save වෙන්න phone එක විනාඩි කීපයක් පරක්කු කරන්න පුළුවන්.', 'Orders with a time also remind you 2 hours before. The phone may delay reminders a little to save battery.')}</T></Card> : null}
      <Head>{L('පෙනුම', 'Look')}</Head><Row><Chip id="lang-si" title="සිංහල" on={s.lang === 'si'} onPress={() => set({ lang: 'si' })} /><Chip id="lang-en" title="English" on={s.lang === 'en'} onPress={() => set({ lang: 'en' })} /></Row>
      <Row style={{ marginTop: 9, flexWrap: 'wrap' }}><Chip title={L('Phone එක වගේ', 'Same as phone')} on={s.theme === 'auto'} onPress={() => set({ theme: 'auto' })} /><Chip id="light" title={L('එළිය', 'Light')} on={s.theme === 'light'} onPress={() => set({ theme: 'light' })} /><Chip id="dark" title={L('අඳුරු', 'Dark')} on={s.theme === 'dark'} onPress={() => set({ theme: 'dark' })} /></Row>
      <Card style={{ marginTop: 22 }}><Row><View style={{ flex: 1 }}><T w="b">{L('App එක lock කරන්න', 'Lock the app')}</T><T v="sm" c="sub">{L('Fingerprint හෝ phone එකේ PIN එකෙන් අරින්න', 'Open with your fingerprint or phone PIN')}</T></View><Toggle id="lock" label={L('App එක lock කරන්න', 'Lock the app')} on={s.lock} onChange={lock} /></Row></Card>
      <T v="xs" c="sub" center style={{ marginTop: 24 }}>{L('ඕඩර් පොත', 'Order Book')} 1.0.0</T>
    </Page>);
}
