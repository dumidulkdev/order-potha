import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { back, Btn, failed, Field, SheetPage, T } from '../../ui/kit';
import { getSnap, L } from '../../store';
import { parseMessage } from '../../lib/parse';
import { setDraft } from '../../draft';
import { today } from '../../actions';

export default function Paste() {
  const { into, shared } = useLocalSearchParams<{ into?: string; shared?: string }>(); const [text, setText] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { if (!shared || Platform.OS === 'web') return; try { const p = Sharing.getSharedPayloads().map(x => x.value ?? '').filter(Boolean).join('\n'); if (p) setText(p); Sharing.clearSharedPayloads(); } catch (e) { failed(e); } }, [shared]);
  const grab = async () => { try { const s = await Clipboard.getStringAsync(); if (s.trim()) { setText(s); setErr(''); } else setErr(L('Copy කරපු message එකක් නෑ. WhatsApp එකෙන් copy කරලා එන්න.', 'Nothing copied yet. Copy the message in WhatsApp first.')); } catch (e) { failed(e); } };
  const read = () => { if (!text.trim()) return setErr(L('Message එක මෙතන paste කරන්න', 'Paste the message here')); setDraft({ ...parseMessage(text, getSnap().data.product, today()), raw: text.trim() }); if (into === 'edit') back(); else router.replace('/order/edit'); };
  return (
    <SheetPage title={L('Customer එව්ව message එක', "Customer's message")}><View style={{ gap: 14 }}>
      <T c="sub">{L('නම, phone, address, බඩු ටික message එකෙන් අරගෙන form එකට දානවා. Save කරන්න කලින් හරිද බලන්න.', 'The name, phone, address and items are filled into the form. Check them before saving.')}</T>
      <Btn title={L('Copy කරපු එක ගන්න', 'Use what I copied')} icon="ClipboardText" kind="soft" onPress={grab} />
      <Field id="message" multiline value={text} onChange={x => { setText(x); setErr(''); }} error={err} placeholder={'නම: කසුන්\nAddress: 12, Temple Road, Maharagama\n077 123 4567\nChocolate cake x 1'} style={{ minHeight: 150 }} /><Btn id="read" title={L('Form එකට දාන්න', 'Fill the form')} onPress={read} /></View></SheetPage>);
}
