import React, { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Defs, LinearGradient, Path, Pattern, Circle, Rect, Stop } from 'react-native-svg';
import { Image } from 'expo-image';
import { ask, attempt, back, Btn, Card, Empty, Head, IconBtn, Page, Row, Sheet, T, toast } from '../../ui/kit';
import { duePill, Parcels, Track } from '../../ui/parts';
import { useTheme } from '../../ui/theme';
import { L, put, remove, useStore } from '../../store';
import { balanceOf, isClosed, nextStatus, orderTotal, qtyText, r2, rs, showPhone } from '../../lib/core';
import { fmtDay } from '../../lib/dates';
import { moveTo, statusName, stepName } from '../../actions';
import { call, photoUri } from '../../services';

export default function OrderPage() {
  const t = useTheme(); const i = useSafeAreaInsets(); const { width: w } = useWindowDimensions(); const { id } = useLocalSearchParams<{ id: string }>(); const { data, d, s } = useStore(); const [menu, setMenu] = useState(false); const [view, setView] = useState<string | null>(null); const [raw, setRaw] = useState(false);
  const o = data.order.find(x => x.id === id); if (!o) return <Page title=""><Empty icon="Package" title={L('මේ order එක නෑ', 'This order is gone')} text={L('මකලා වෙන්න ඇති.', 'It may have been deleted.')} /></Page>;
  const total = orderTotal(o), paid = d.paid.get(o.id) || 0, bal = balanceOf(o, d), nx = nextStatus(o), closed = isClosed(o.status); const pays = data.payment.filter(p => p.orderId === o.id).sort((a, b) => a.createdAt - b.createdAt);
  const pic = data.product.find(x => x.photo && o.items.some(k => k.productId === x.id))?.photo ?? o.photos[0]; const H = 288 + i.top, ny = H - 88, nw = 196;
  const del = () => { setMenu(false); ask({ title: L('Order එක මකන්නද?', 'Delete this order?'), text: paid > 0 ? L(`ලැබුණ ${rs(paid)} වාර්තාවත් මැකෙනවා. Customer එපා කිව්වා නම් "අවලංගු" පාවිච්චි කරන්න.`, `The ${rs(paid)} payment record goes too. If the customer changed their mind, use Cancel instead.`) : undefined, yes: L('මකන්න', 'Delete'), danger: true, onYes: () => { if (attempt(() => remove(o, ...pays))) { back(); toast(L('මැකුවා', 'Deleted'), () => attempt(() => put(o, ...pays))); } } }); };
  const step = (title: string, icon: React.ComponentProps<typeof Btn>['icon'], f: () => void, danger?: boolean, tid?: string) => <Btn id={tid} title={title} icon={icon} kind={danger ? 'danger' : 'plain'} onPress={() => { setMenu(false); f(); }} />;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 26 }}>
        <View style={{ height: H }}>
          <Svg width={w} height={H} style={{ position: 'absolute' }}><Defs><LinearGradient id="g" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={t.dark ? '#12261E' : '#E3F6EC'} /><Stop offset="1" stopColor={t.dark ? '#1A4A37' : '#A9E5C5'} /></LinearGradient><Pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><Circle cx="2" cy="2" r="1.3" fill={t.dark ? '#3D8B6C' : '#5DBE92'} opacity={0.5} /></Pattern></Defs>
            <Path id="hero" fill="url(#g)" d={`M0 0 H${w} V${H - 34} Q${w} ${H} ${w - 34} ${H} H${nw + 26} Q${nw} ${H} ${nw} ${H - 26} V${ny + 28} Q${nw} ${ny} ${nw - 28} ${ny} H26 Q0 ${ny} 0 ${ny - 26} Z`} /><Rect x={w * 0.56} y={i.top + 62} width={w * 0.44} height={H - i.top - 110} fill="url(#dots)" /></Svg>
          <View style={{ position: 'absolute', right: 20, bottom: 26 }}>{pic ? <Image source={{ uri: photoUri(pic) }} style={{ width: 156, height: 156, borderRadius: 40 }} contentFit="cover" /> : <Parcels size={172} />}</View>
          <Row style={{ paddingTop: i.top + 8, paddingHorizontal: 18 }}><IconBtn id="back" name="CaretLeft" label={L('ආපහු', 'Back')} onPress={back} /><View style={{ flex: 1 }} /><IconBtn id="edit" name="PencilSimple" label={L('වෙනස් කරන්න', 'Edit')} onPress={() => router.push(`/order/edit?id=${o.id}`)} /><IconBtn id="menu" name="DotsThree" label={L('තව', 'More')} onPress={() => setMenu(true)} /></Row>
          <View style={{ paddingHorizontal: 22, marginTop: 14, width: w - 150 }}><T v="xl" w="b" n={2} style={{ fontSize: 25, lineHeight: 34 }}>{o.name}</T><T v="sm" w="m" c="sub" style={{ marginBottom: 6 }}>Order #{o.no}</T>{duePill(o)}</View>
          <View style={{ position: 'absolute', left: 22, top: ny + 12, width: nw - 34 }}><T v="sm" w="m" c="sub">{L('එකතුව', 'Total')}</T><T v="xl" w="b" n={1} style={{ fontSize: 25, lineHeight: 35 }}>{rs(total)}</T></View>
        </View>
        <View style={{ paddingHorizontal: 18, paddingTop: 16 }}>
          {closed ? <Card><Row style={{ justifyContent: 'space-between' }}><T w="b">{statusName(o.status)}</T><Btn small kind="soft" title={L('ආයෙ අරින්න', 'Reopen')} onPress={() => attempt(() => put({ ...o, status: 'new', doneOn: undefined }))} /></Row></Card> : <Card style={{ paddingVertical: 18 }}><Track o={o} big /></Card>}
          <Row style={{ marginTop: 12 }}><Btn style={{ flex: 1 }} kind="wa" icon="WhatsappLogo" id="message" title={L('Bill / Message', 'Bill / Message')} onPress={() => router.push(`/order/message?id=${o.id}`)} />{o.phone ? <IconBtn name="Phone" size={56} label={L('Call එකක් ගන්න', 'Call')} onPress={() => call(o.phone)} /> : null}</Row>
          <Head>{L('සල්ලි', 'Money')}</Head>
          <Card style={{ gap: 10 }}>
            <Row style={{ justifyContent: 'space-between' }}><View><T v="sm" c="sub">{bal < 0 ? L('ආපහු දෙන්න', 'To give back') : L('ඉතුරු', 'Left to pay')}</T><T v="xl" w="b" c={bal > 0 ? 'coral' : bal < 0 || (!total && !closed) ? 'amber' : 'green'}>{bal === 0 ? (closed ? L('බේරලා ඉවරයි', 'Settled') : !total ? L('ගාන දාලා නෑ', 'No price yet') : L('ඔක්කොම ගෙව්වා', 'All paid')) : rs(Math.abs(bal))}</T></View>{!total && !closed ? <Btn small id="set-price" kind="soft" icon="PencilSimple" title={L('ගාන දාන්න', 'Add price')} onPress={() => router.push(`/order/edit?id=${o.id}`)} /> : null}{bal !== 0 ? <Btn small id="pay" kind="soft" icon="Coins" title={bal > 0 ? L('සල්ලි ලැබුණා', 'Money in') : L('ආපහු දුන්නා', 'Gave back')} onPress={() => router.push(`/sheet/pay?order=${o.id}`)} /> : null}</Row>
            {pays.map(p => <Pressable key={p.id} accessibilityRole="button" onPress={() => ask({ title: rs(p.amount), text: L('මේ ගෙවීම මකන්නද?', 'Delete this payment?'), yes: L('මකන්න', 'Delete'), danger: true, onYes: () => attempt(() => remove(p)) })} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderTopWidth: 1, borderColor: t.line }}><T v="sm" c="sub">{fmtDay(p.date, s.lang)} · {p.method === 'cod' ? 'COD' : p.method === 'bank' ? L('බැංකුවට', 'Bank') : L('අතට', 'Cash')}</T><T v="sm" w="b">{rs(p.amount)}</T></Pressable>)}
          </Card>
          {o.items.length ? <><Head>{L('බඩු', 'Items')}</Head><Card style={{ gap: 11 }}>{o.items.map((x, k) => <Row key={k}><View style={{ minWidth: 36, height: 32, borderRadius: 11, paddingHorizontal: 7, backgroundColor: t.mint, alignItems: 'center', justifyContent: 'center' }}><T v="sm" w="b" c="onMint">{qtyText(x.qty)}</T></View><T w="m" style={{ flex: 1 }}>{x.name}</T><T w="b">{rs(r2(x.qty * x.price))}</T></Row>)}{o.delivery ? <Row style={{ justifyContent: 'space-between' }}><T c="sub">Delivery</T><T w="s">{rs(o.delivery)}</T></Row> : null}{o.discount ? <Row style={{ justifyContent: 'space-between' }}><T c="sub">{L('අඩු කළා', 'Discount')}</T><T w="s">−{rs(o.discount)}</T></Row> : null}</Card></> : null}
          {o.photos.length ? <><Head>Photos</Head><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{o.photos.map(p => <Pressable key={p} accessibilityRole="imagebutton" accessibilityLabel="Photo" onPress={() => setView(p)}><Image source={{ uri: photoUri(p) }} style={{ width: 104, height: 104, borderRadius: 22, backgroundColor: t.sunk }} contentFit="cover" /></Pressable>)}</View></> : null}
          <Head>{L('විස්තර', 'Details')}</Head>
          <Card style={{ gap: 13 }}><Pressable accessibilityRole="button" onPress={() => router.push(`/customer/${o.customerId}`)}><T v="sm" c="sub">{L('පාරිභෝගිකයා', 'Customer')}</T><T w="b" c="green">{o.name}{o.phone ? ` · ${showPhone(o.phone)}` : ''}</T></Pressable>{o.address ? <View><T v="sm" c="sub">{L('ලිපිනය', 'Address')}</T><T w="m" >{o.address}</T></View> : null}{o.note ? <View><T v="sm" c="sub">{L('සටහන', 'Note')}</T><T w="m">{o.note}</T></View> : null}{o.rawText ? <Pressable accessibilityRole="button" onPress={() => setRaw(!raw)}><T w="s" c="green">{raw ? L('මුල් message එක හංගන්න', 'Hide the original message') : L('මුල් message එක බලන්න', 'See the original message')}</T>{raw ? <T v="sm" c="sub" style={{ marginTop: 6 }}>{o.rawText}</T> : null}</Pressable> : null}</Card>
        </View>
      </ScrollView>
      {nx ? <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: Math.max(i.bottom, 12) + 6 }}><Btn id="advance-status" title={stepName(nx)} icon={nx === 'ready' ? 'Package' : nx === 'sent' ? 'Truck' : 'Check'} onPress={() => moveTo(o, nx)} /></View> : <View style={{ height: i.bottom }} />}
      <Sheet open={menu} onClose={() => setMenu(false)}><View style={{ gap: 10 }}>
        {o.status === 'ready' ? step(nx === 'sent' ? L('අතින්ම දුන්නා', 'Handed over in person') : L('Courier එකෙන් යැව්වා', 'Sent by courier'), nx === 'sent' ? 'Check' : 'Truck', () => moveTo(o, nx === 'sent' ? 'done' : 'sent')) : null}
        {o.status === 'new' ? step(L('කෙලින්ම දුන්නා', 'Already handed over'), 'Check', () => moveTo(o, 'done')) : null}
        {step(L('මේ වගේම තව එකක්', 'Order again'), 'NotePencil', () => router.push(`/order/edit?copy=${o.id}`))}
        {!closed ? step(o.status === 'sent' || o.status === 'done' ? L('Order එක ආපහු ආවා', 'It came back') : L('අවලංගු කරන්න', 'Cancel order'), o.status === 'sent' || o.status === 'done' ? 'ArrowUUpLeft' : 'Prohibit', () => moveTo(o, o.status === 'sent' || o.status === 'done' ? 'returned' : 'cancelled'), false, 'cancel-order') : null}
        {step(L('මකන්න', 'Delete'), 'Trash', del, true, 'delete-order')}</View></Sheet>
      {view ? <Pressable accessibilityLabel={L('වහන්න', 'Close')} onPress={() => setView(null)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000' }}><ScrollView maximumZoomScale={4} contentContainerStyle={{ flexGrow: 1 }}><Image source={{ uri: photoUri(view) }} style={{ flex: 1 }} contentFit="contain" /></ScrollView></Pressable> : null}
    </View>);
}
