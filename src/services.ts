import { Linking, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Notifications from 'expo-notifications';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { everything, getSnap, merge, setSettings, subscribe, uid } from './store';
import { normPhone, ordersCsv, planReminders } from './lib/core';
import { dayOf } from './lib/dates';

const web = Platform.OS === 'web';
export const tap = () => { if (!web) Haptics.selectionAsync().catch(() => {}); };
export const success = () => { if (!web) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); };

// ---------- photos ----------
const webPhotos = new Map<string, string>();
const photoDir = () => { const d = new Directory(Paths.document, 'photos'); if (!d.exists) d.create({ intermediates: true, idempotent: true }); return d; };
export const photoUri = (id: string) => (web ? webPhotos.get(id) || '' : new File(Paths.document, 'photos', `${id}.jpg`).uri);
export const deletePhoto = (id: string) => { if (web) return; try { const f = new File(Paths.document, 'photos', `${id}.jpg`); if (f.exists) f.delete(); } catch { /* already gone */ } };

/** Takes or picks a photo, shrinks it and keeps a private copy. null = cancelled, 'denied' = no camera permission. */
export async function addPhoto(from: 'camera' | 'library', size = 1600): Promise<string | null | 'denied'> {
  if (from === 'camera') { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) return 'denied'; }
  const r = from === 'camera' ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (r.canceled || !r.assets?.[0]) return null; const a = r.assets[0]; const id = uid();
  if (web) { webPhotos.set(id, a.uri); return id; }
  const ctx = ImageManipulator.manipulate(a.uri); if (Math.max(a.width, a.height) > size) ctx.resize(a.width >= a.height ? { width: size } : { height: size });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.75 });
  photoDir(); await new File(out.uri).move(new File(Paths.document, 'photos', `${id}.jpg`)); return id;
}

// ---------- talking to customers ----------
export const call = (phone: string) => Linking.openURL(`tel:+${normPhone(phone) || phone}`);
/** Opens WhatsApp (or WhatsApp Business) with the text ready. The seller presses send. */
export async function whatsapp(phone: string, text: string) {
  const q = `text=${encodeURIComponent(text)}`; const n = normPhone(phone);
  try { await Linking.openURL(`whatsapp://send?${n ? `phone=${n}&` : ''}${q}`); }
  catch { await Linking.openURL(n ? `https://wa.me/${n}?${q}` : `https://wa.me/?${q}`); }
}
export const shareImage = (uri: string) => Sharing.shareAsync(uri, { mimeType: 'image/png' });

// ---------- backup ----------
const stamp = () => dayOf(Date.now());
async function backupBytes() {
  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = { 'data.json': strToU8(JSON.stringify({ app: 'order-potha', version: 1, at: Date.now(), records: everything() })) };
  const used = new Set<string>(); for (const o of getSnap().data.order) o.photos.forEach(p => used.add(p)); for (const p of getSnap().data.product) if (p.photo) used.add(p.photo);
  for (const id of used) { const f = new File(Paths.document, 'photos', `${id}.jpg`); if (f.exists) files[`photos/${id}.jpg`] = [await f.bytes(), { level: 0 }]; }
  return zipSync(files);
}
async function tempFile(name: string, content: Uint8Array | string) { const f = new File(Paths.cache, name); if (f.exists) f.delete(); f.create(); await f.write(content); return f; }
export async function shareBackup() {
  const f = await tempFile(`order-potha-${stamp()}.zip`, await backupBytes());
  await Sharing.shareAsync(f.uri, { mimeType: 'application/zip' }); setSettings({ lastBackup: Date.now() });
}
export async function saveBackup(): Promise<boolean> {
  let dir: Directory; try { dir = await Directory.pickDirectoryAsync(); } catch { return false; }
  const f = dir.createFile(`order-potha-${stamp()}`, 'application/zip'); await f.write(await backupBytes()); setSettings({ lastBackup: Date.now() }); return true;
}
export async function shareCsv() { const { data, d } = getSnap(); const f = await tempFile(`orders-${stamp()}.csv`, ordersCsv(data, d)); await Sharing.shareAsync(f.uri, { mimeType: 'text/csv' }); }
/** Returns how many records came in, or null when nothing was picked. Throws when the file isn't one of our backups. */
export async function restoreBackup(): Promise<number | null> {
  const r = await File.pickFileAsync(); if (r.canceled || !r.result) return null;
  const zip = unzipSync(await r.result.bytes()); if (!zip['data.json']) throw new Error('not a backup');
  const j = JSON.parse(strFromU8(zip['data.json'])); if (j.app !== 'order-potha' || !Array.isArray(j.records)) throw new Error('not a backup');
  photoDir();
  for (const [name, bytes] of Object.entries(zip)) { const m = name.match(/^photos\/([a-z0-9-]+)\.jpg$/); if (!m) continue; const f = new File(Paths.document, 'photos', `${m[1]}.jpg`); if (!f.exists) { f.create(); await f.write(bytes); } }
  return merge(j.records);
}

// ---------- reminders ----------
const CHANNEL = 'orders';
if (!web) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
export async function askNotifications(): Promise<boolean> {
  if (web) return true;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Orders', importance: Notifications.AndroidImportance.HIGH });
  const p = await Notifications.getPermissionsAsync(); if (p.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}
export const notificationsOn = async () => web || (await Notifications.getPermissionsAsync()).granted;
let busy = false, again = false, timer: ReturnType<typeof setTimeout> | undefined;
export async function syncReminders() {
  if (web) return; if (busy) { again = true; return; } busy = true;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Orders', importance: Notifications.AndroidImportance.HIGH });
    await Notifications.cancelAllScheduledNotificationsAsync(); const { data, s } = getSnap();
    for (const r of planReminders(data, s, Date.now())) await Notifications.scheduleNotificationAsync({ content: { title: r.title, body: r.body, data: { orderId: r.orderId || '' } }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL } });
  } catch (e) { console.warn('reminders', e); } finally { busy = false; if (again) { again = false; syncReminders(); } }
}
export function startReminders() { syncReminders(); return subscribe(() => { clearTimeout(timer); timer = setTimeout(syncReminders, 1200); }); }
export function onNotificationTap(go: (orderId: string) => void) {
  if (web) return () => {}; const h = (r: Notifications.NotificationResponse | null) => { if (!r) return; const id = r.notification.request.content.data?.orderId; if (typeof id === 'string' && id) go(id); Notifications.clearLastNotificationResponseAsync().catch(() => {}); };
  Notifications.getLastNotificationResponseAsync().then(h).catch(() => {}); const s = Notifications.addNotificationResponseReceivedListener(h); return () => s.remove();
}
