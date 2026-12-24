import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import { Btn, Chip, failed, Field, Page, T } from '../../ui/kit';
import { Bill, Chips } from '../../ui/parts';
import { L, useStore } from '../../store';
import { balanceOf, isClosed, message, type MsgKind } from '../../lib/core';
import { shareImage, whatsapp } from '../../services';

export default function Message() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { data, d, s } = useStore(); const o = data.order.find(x => x.id === id); const first: MsgKind = o?.status === 'ready' ? 'ready' : o?.status === 'sent' ? 'sent' : 'bill';
  const [kind, setKind] = useState<MsgKind | 'image'>(first); const [text, setText] = useState(() => (o ? message(first, o, d, s) : '')); const [busy, setBusy] = useState(false); const bill = useRef<any>(null);
  if (!o) return <Page title=""><T>{L('Order එක නෑ', 'Order not found')}</T></Page>;
  const pick = (k: MsgKind | 'image') => { setKind(k); if (k !== 'image') setText(message(k, o, d, s)); };
  const send = async () => { setBusy(true); try { if (kind === 'image') await shareImage(await captureRef(bill, { format: 'png', quality: 1, result: 'tmpfile' })); else await whatsapp(o.phone, text); } catch (e) { failed(e); } finally { setBusy(false); } };
  const c = (k: MsgKind | 'image', title: string) => <Chip key={k} id={`k-${k}`} title={title} on={kind === k} onPress={() => pick(k)} />;
  return (
    <Page title={L('Customer ට යවන්න', 'Send to customer')} footer={<Btn id="send" kind="wa" icon={kind === 'image' ? 'ShareNetwork' : 'WhatsappLogo'} busy={busy} title={kind === 'image' ? L('බිල් photo එක යවන්න', 'Share the bill picture') : L('WhatsApp එකෙන් යවන්න', 'Open in WhatsApp')} onPress={send} />}>
      <Chips>{c('bill', L('බිල', 'Bill'))}{c('image', L('බිල් photo එක', 'Bill picture'))}{isClosed(o.status) ? null : c('ready', L('ලෑස්තියි', 'Ready'))}{isClosed(o.status) ? null : c('sent', L('යැව්වා', 'Sent'))}{balanceOf(o, d) > 0 ? c('remind', L('සල්ලි මතක් කරන්න', 'Payment reminder')) : null}</Chips>
      <View style={{ marginTop: 16 }}>{kind === 'image' ? <View style={{ borderRadius: 26, overflow: 'hidden' }}><View ref={bill} collapsable={false}><Bill o={o} /></View></View> : <><Field id="text" multiline value={text} onChange={setText} scrollEnabled={false} />
        <T v="sm" c="sub" style={{ marginTop: 10 }}>{o.phone ? L('මෙතනින් වෙනස් කරන්න පුළුවන්. WhatsApp එකේදී ඔයාම send කරන්න ඕන.', 'You can edit this here. You press send yourself in WhatsApp.') : L('මේ order එකේ phone අංකයක් නෑ. WhatsApp එකෙන් කෙනෙක්ව තෝරන්න.', 'This order has no phone number, so pick the person in WhatsApp.')}</T></>}</View>
    </Page>);
}
