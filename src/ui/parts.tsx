import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient as SvgGrad, Path, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Btn, Chip, IconBtn, Pill, Row, Sheet, T, Tap, Thumb } from './kit';
import { Icon, type IconName } from './Icon';
import { font, useTheme } from './theme';
import { getSnap, L, useStore } from '../store';
import type { Order, Status } from '../lib/types';
import { balanceOf, isClosed, isOpen, itemsLine, nextStatus, orderTotal, rs, showPhone, qtyText, r2 } from '../lib/core';
import { addDays, addMonths, fmtDay, fmtMonth, fmtTime, monthOf, relDay, toDate, weekday } from '../lib/dates';
import { moveTo, statusName, stepName, today } from '../actions';
import { tap } from '../services';

// ---------- bottom bar with the notch ----------
export function TabBar({ index, go }: { index: number; go: (route: string) => void }) {
  const t = useTheme(); const { width: w } = useWindowDimensions(); const i = useSafeAreaInsets(); useStore(); const h = 68 + i.bottom; const c = w / 2;
  const tabs: [string, IconName, string][] = [['index', 'House', L('අද', 'Today')], ['orders', 'Notebook', L('ඕඩර්', 'Orders')], ['money', 'Wallet', L('සල්ලි', 'Money')], ['more', 'Storefront', L('කඩේ', 'Shop')]];
  const item = ([r, ic, name]: (typeof tabs)[number], k: number) => {
    const on = index === k; return (
      <Pressable key={r} testID={`tab-${r}`} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: on }} onPress={() => { tap(); go(r); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 68, gap: 2 }}>
        <Icon name={ic} size={25} color={on ? '#7FE3B4' : t.barFaint} weight={on ? 'fill' : 'regular'} /><Text maxFontSizeMultiplier={1.1} style={{ fontFamily: on ? font.b : font.m, fontSize: 11.5, lineHeight: 17, color: on ? '#fff' : t.barFaint }}>{name}</Text>
      </Pressable>);
  };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h }}>
      <Svg width={w} height={h} style={{ position: 'absolute' }}>
        <Path fill={t.bar} d={`M0 26 Q0 0 26 0 H${c - 58} C${c - 40} 0 ${c - 42} 36 ${c} 36 C${c + 42} 36 ${c + 40} 0 ${c + 58} 0 H${w - 26} Q${w} 0 ${w} 26 V${h} H0 Z`} />
      </Svg>
      <View style={{ flexDirection: 'row', height: 68, paddingHorizontal: 6 }}>{tabs.slice(0, 2).map(item)}<View style={{ width: 92 }} />{tabs.slice(2).map((x, k) => item(x, k + 2))}</View>
      <Tap id="new-order" label={L('අලුත් order එකක්', 'New order')} onPress={() => router.push('/order/edit')} style={{ position: 'absolute', left: c - 31, top: -33, width: 62, height: 62, borderRadius: 31, backgroundColor: '#1CA873', elevation: 6 }}>
        <View style={{ alignItems: 'center' }}><Icon name="Plus" size={29} color="#fff" weight="bold" /></View>
      </Tap>
    </View>
  );
}

// ---------- the road an order travels ----------
const road = (o: Pick<Order, 'address' | 'status'>): Status[] => (o.address || o.status === 'sent' ? ['new', 'ready', 'sent', 'done'] : ['new', 'ready', 'done']);
export function Track({ o, big }: { o: Order; big?: boolean }) {
  const t = useTheme(); if (isClosed(o.status)) return null; const steps = road(o); const at = steps.indexOf(o.status); const s = big ? 30 : 18;
  const icon: Record<string, IconName> = { new: 'NotePencil', ready: 'Package', sent: 'Truck', done: 'Check' }; const on = t.dark ? '#2FA876' : '#17A06D';
  return (
    <View accessible accessibilityLabel={statusName(o.status)}>
      <Row style={{ gap: 0 }}>{steps.map((x, k) => (
        <React.Fragment key={x}>
          {k ? <View style={{ flex: 1, height: big ? 4 : 3, marginHorizontal: 3, borderRadius: 2, backgroundColor: k <= at ? on : t.line }} /> : null}
          <View style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: k <= at ? on : t.sunk, alignItems: 'center', justifyContent: 'center' }}>
            {big ? <Icon name={icon[x]} size={16} color={k <= at ? '#fff' : t.faint} weight="bold" /> : k < at || (k === at && x === 'done') ? <Icon name="Check" size={11} color="#fff" weight="bold" /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: k === at ? '#fff' : t.faint }} />}
          </View>
        </React.Fragment>))}</Row>
      {big ? <Row style={{ justifyContent: 'space-between', marginTop: 7, gap: 0 }}>{steps.map((x, k) => <T key={x} v="xs" w={k === at ? 'b' : 'm'} c={k <= at ? 'ink' : 'faint'}>{statusName(x)}</T>)}</Row> : null}
    </View>
  );
}
const getLang = () => getSnap().s.lang;
export const duePill = (o: Order) => {
  const s = getLang(); if (isClosed(o.status)) return <Pill text={statusName(o.status)} tone="gray" icon={o.status === 'returned' ? 'ArrowUUpLeft' : 'Prohibit'} />;
  if (!isOpen(o.status)) return <Pill text={o.status === 'done' ? fmtDay(o.doneOn || o.due, s) : statusName(o.status)} tone={o.status === 'done' ? 'green' : 'blue'} icon={o.status === 'done' ? 'Check' : 'Truck'} />;
  const d = today(); const time = o.time ? ` · ${fmtTime(o.time, s)}` : ''; return <Pill text={relDay(o.due, d, s) + (o.due < d ? '' : time)} tone={o.due < d ? 'coral' : o.due === d ? 'amber' : 'gray'} icon="Clock" />;
};


export const OrderCard = React.memo(function OrderCard({ o }: { o: Order }) {
  const { data, d } = useStore(); const bal = balanceOf(o, d); const nx = nextStatus(o); const p = data.product.find(x => x.photo && o.items.some(i => i.productId === x.id));
  return (
    <Tap id={`order-${o.no}`} label={`${o.name}, ${itemsLine(o)}`} onPress={() => router.push(`/order/${o.id}`)} style={{ marginBottom: 12, backgroundColor: useTheme().card, borderRadius: 26 }}>
      <View style={{ padding: 15 }}>
        <Row style={{ alignItems: 'flex-start', gap: 12 }}>
          <Thumb photo={p?.photo ?? o.photos[0]} size={54} icon={o.address ? 'Package' : 'ShoppingBag'} />
          <View style={{ flex: 1 }}><T w="b" n={1} style={{ fontSize: 17, lineHeight: 25 }}>{o.name}</T><T v="sm" c="sub" n={1}>{itemsLine(o) || L('Photo එකේ තියෙනවා', 'See the photo')}</T></View>
          <View style={{ alignItems: 'flex-end' }}><T w="b" style={{ fontSize: 16.5 }}>{rs(orderTotal(o))}</T><T v="xs" w="s" c={isClosed(o.status) ? 'sub' : !orderTotal(o) ? 'amber' : bal > 0 ? 'coral' : 'green'}>{isClosed(o.status) ? `#${o.no}` : !orderTotal(o) ? L('ගාන දාලා නෑ', 'No price yet') : bal > 0 ? (bal < orderTotal(o) ? L(`ඉතුරු ${rs(bal)}`, `${rs(bal)} left`) : L('ගෙවලා නෑ', 'Unpaid')) : L('ගෙව්වා', 'Paid')}</T></View>
        </Row>
        {isClosed(o.status) ? null : <View style={{ marginTop: 14 }}><Track o={o} /></View>}
        <Row style={{ marginTop: 13, justifyContent: 'space-between', minHeight: 40 }}>{duePill(o)}{nx ? <Btn small id={`next-${o.no}`} title={stepName(nx)} icon={nx === 'ready' ? 'Package' : nx === 'sent' ? 'Truck' : 'Check'} kind="soft" onPress={() => moveTo(o, nx)} /> : null}</Row>
      </View>
    </Tap>
  );
});

// ---------- parcels drawing for the green card ----------
export const Parcels = ({ size = 150 }: { size?: number }) => {
  const box = (x: number, y: number, s: number, a: string, b: string, c: string, tape: string) => (
    <G transform={`translate(${x} ${y}) scale(${s})`}><Path d="M0 18 L40 0 L80 18 L40 36Z" fill={a} /><Path d="M0 18 L40 36 V84 L0 66Z" fill={b} /><Path d="M80 18 L40 36 V84 L80 66Z" fill={c} /><Path d="M16 10.8 L56 28.8 V45 L64 41.4 V25.2 L24 7.2Z" fill={tape} /></G>);
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160">
      <Path d="M14 128 L80 98 L150 129 L84 159Z" fill="#06281D" opacity={0.35} />
      {box(8, 62, 0.82, '#F6D9A8', '#DDB071', '#C49352', '#F2603C')}
      {box(68, 58, 1, '#E9FBF2', '#B8E8D0', '#8CD2B1', '#0E7A53')}
      {box(44, 8, 0.78, '#FFE9C4', '#EFC583', '#D7A55C', '#0E3B2E')}
      <Circle cx={134} cy={26} r={15} fill="#FFE9C4" /><Path d="M127 26 l5 5.4 9 -10" stroke="#0E3B2E" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>);
};
export const HeroBg = ({ w, h, r = 30, a, b }: { w: number; h: number; r?: number; a: string; b: string }) => (
  <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}><Defs><SvgGrad id="hg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></SvgGrad></Defs>
    <Rect width={w} height={h} rx={r} fill="url(#hg)" /><Circle cx={w - 60} cy={h * 0.55} r={h * 0.52} fill="#fff" opacity={0.07} /><Circle cx={w - 60} cy={h * 0.55} r={h * 0.36} fill="#fff" opacity={0.07} /></Svg>);

// ---------- calendar ----------
export function MonthCal({ value, onPick, counts }: { value: string; onPick: (d: string) => void; counts?: Map<string, number> }) {
  const t = useTheme(); const { s } = useStore(); const [m, setM] = useState(monthOf(value)); const now = today();
  const days = useMemo(() => { const f = `${m}-01`; const start = addDays(f, -((toDate(f).getDay() + 6) % 7)); return Array.from({ length: 42 }, (_, i) => addDays(start, i)); }, [m]); const rows = days[35].startsWith(m) ? 6 : days[28].startsWith(m) ? 5 : 4;
  return (
    <View>
      <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><IconBtn name="CaretLeft" label={L('කලින් මාසේ', 'Previous month')} size={42} onPress={() => setM(addMonths(m, -1))} /><T w="b">{fmtMonth(m, s.lang)}</T><IconBtn id="month-next" name="CaretRight" label={L('ඊළඟ මාසේ', 'Next month')} size={42} onPress={() => setM(addMonths(m, 1))} /></Row>
      <View style={{ flexDirection: 'row' }}>{days.slice(0, 7).map(d => <View key={d} style={{ flex: 1 }}><T v="xs" w="s" c="sub" center>{weekday(d, s.lang, true)}</T></View>)}</View>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>{days.slice(r * 7, r * 7 + 7).map(d => {
          const on = d === value, n = counts?.get(d) || 0, inM = d.startsWith(m); return (
            <Pressable key={d} testID={`day-${d}`} accessibilityRole="button" accessibilityLabel={fmtDay(d, s.lang) + (n ? `, ${n} orders` : '')} onPress={() => { tap(); onPick(d); }} style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 40, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (t.dark ? t.green : t.brand) : d === now ? t.mint : 'transparent' }}>
                <Text allowFontScaling={false} style={{ fontFamily: on || d === now ? font.b : font.m, fontSize: 15.5, lineHeight: 21, color: on ? t.onGreen : inM ? t.ink : t.faint }}>{+d.slice(8)}</Text>
                {counts ? <View style={{ height: 6, flexDirection: 'row', gap: 2 }}>{Array.from({ length: Math.min(3, n) }, (_, i) => <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: on ? t.onGreen : '#F2603C' }} />)}</View> : null}
              </View></Pressable>);
        })}</View>))}
    </View>
  );
}
export function DatePick({ value, onChange, past }: { value: string; onChange: (d: string) => void; past?: boolean }) {
  const { s } = useStore(); const [open, setOpen] = useState(false); const n = today(); const quick = past ? [n, addDays(n, -1)] : [n, addDays(n, 1), addDays(n, 2)];
  return (<>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{quick.map((d, k) => <Chip key={d} id={`quick-${k}`} title={!past && k === 2 ? L('අනිද්දා', weekday(d, 'en')) : relDay(d, n, s.lang)} on={value === d} onPress={() => onChange(d)} />)}
      <Chip id="other-day" icon="CalendarBlank" title={quick.includes(value) ? L('වෙන දවසක්', 'Other day') : `${weekday(value, s.lang)}, ${fmtDay(value, s.lang)}`} on={!quick.includes(value)} onPress={() => setOpen(true)} /></View>
    <Sheet open={open} onClose={() => setOpen(false)}><MonthCal value={value} onPick={d => { onChange(d); setOpen(false); }} /></Sheet>
  </>);
}
export function TimePick({ value, onChange, title }: { value: string; onChange: (t: string) => void; title?: string }) {
  const t = useTheme(); const { s } = useStore(); const [open, setOpen] = useState(false); const [h, setH] = useState(9); const [m, setM] = useState(0); const [pm, setPm] = useState(false);
  const show = () => { const [a, b] = (value || '10:00').split(':').map(Number); setH(a % 12 || 12); setM(b); setPm(a >= 12); setOpen(true); };
  const cell = (k: string, text: string, on: boolean, f: () => void, w: string) => <View key={k} style={{ width: w as `${number}%`, padding: 4 }}><Tap label={text} onPress={f} style={{ height: 46, borderRadius: 14, backgroundColor: on ? (t.dark ? t.green : t.brand) : t.card }}><Text style={{ textAlign: 'center', fontFamily: on ? font.b : font.m, fontSize: 15.5, lineHeight: 23, color: on ? t.onGreen : t.ink }}>{text}</Text></Tap></View>;
  return (<>
    <Chip id="time" icon="Clock" title={value ? fmtTime(value, s.lang) : title ?? L('වෙලාවක් දාන්න', 'Add a time')} on={!!value} onPress={show} />
    <Sheet open={open} onClose={() => setOpen(false)} title={L('වෙලාව', 'Time')}>
      <View style={{ flexDirection: 'row' }}>{cell('am', L('උදේ (AM)', 'AM'), !pm, () => setPm(false), '50%')}{cell('pm', L('හවස (PM)', 'PM'), pm, () => setPm(true), '50%')}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>{[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(x => cell('h' + x, String(x), h === x, () => setH(x), '16.66%'))}</View>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>{[0, 15, 30, 45].map(x => cell('m' + x, ':' + String(x).padStart(2, '0'), m === x, () => setM(x), '25%'))}</View>
      <Row style={{ marginTop: 16 }}>{value && !title ? <Btn style={{ flex: 1 }} kind="plain" title={L('අයින් කරන්න', 'Remove')} onPress={() => { onChange(''); setOpen(false); }} /> : null}
        <Btn id="time-ok" style={{ flex: 2 }} title={L('හරි', 'Done')} onPress={() => { onChange(`${String((h % 12) + (pm ? 12 : 0)).padStart(2, '0')}:${String(m).padStart(2, '0')}`); setOpen(false); }} /></Row>
    </Sheet></>);
}
export const Chips = ({ children }: { children: React.ReactNode }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -18, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>{children}</ScrollView>;

// ---------- the bill picture sent to the customer. Always light: it leaves the app. ----------
export function Bill({ o }: { o: Order }) {
  const { d, s } = useStore(); const bal = balanceOf(o, d), paid = d.paid.get(o.id) || 0; const ink = '#10201A', sub = '#566A61';
  const X = ({ a, b, bold, color = ink }: { a: string; b: string; bold?: boolean; color?: string }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 4 }}><Text allowFontScaling={false} style={{ flex: 1, fontFamily: bold ? font.b : font.m, fontSize: bold ? 17 : 14.5, lineHeight: bold ? 26 : 22, color }}>{a}</Text><Text allowFontScaling={false} style={{ fontFamily: bold ? font.b : font.s, fontSize: bold ? 17 : 14.5, lineHeight: bold ? 26 : 22, color }}>{b}</Text></View>;
  return (
    <View style={{ backgroundColor: '#fff', overflow: 'hidden' }}>
      <View style={{ backgroundColor: '#0E3B2E', padding: 22, paddingBottom: 26 }}><Text allowFontScaling={false} style={{ fontFamily: font.b, fontSize: 23, lineHeight: 33, color: '#fff' }}>{s.shop || L('බිල', 'Bill')}</Text>{s.phone ? <Text allowFontScaling={false} style={{ fontFamily: font.m, fontSize: 13.5, lineHeight: 20, color: '#A9E5C5' }}>{showPhone(s.phone)}</Text> : null}</View>
      <View style={{ marginTop: -14, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 22 }}>
        <X a={o.name} b={`#${o.no}`} bold /><Text allowFontScaling={false} style={{ fontFamily: font.m, fontSize: 13.5, lineHeight: 20, color: sub }}>{L('දෙන දවස', 'Due')}: {fmtDay(o.due, s.lang)} {fmtTime(o.time, s.lang)}</Text>
        <View style={{ height: 1.5, backgroundColor: '#DFE8E3', marginVertical: 13 }} />
        {o.items.map((i, k) => <X key={k} a={`${i.name}  × ${qtyText(i.qty)}`} b={rs(r2(i.qty * i.price))} />)}{o.delivery ? <X a="Delivery" b={rs(o.delivery)} /> : null}{o.discount ? <X a={L('අඩු කළා', 'Discount')} b={`-${rs(o.discount)}`} /> : null}
        <View style={{ height: 1.5, backgroundColor: '#DFE8E3', marginVertical: 13 }} />
        <X a={L('එකතුව', 'Total')} b={rs(orderTotal(o))} bold />{paid ? <X a={L('ගෙව්වා', 'Paid')} b={rs(paid)} color="#0F7A54" /> : null}{bal > 0 ? <X a={L('ඉතුරු', 'Balance')} b={rs(bal)} bold color="#C93A17" /> : null}
        {bal > 0 && s.bank.trim() ? <View style={{ backgroundColor: '#F1F6F3', borderRadius: 14, padding: 13, marginTop: 12 }}><Text allowFontScaling={false} style={{ fontFamily: font.s, fontSize: 13, lineHeight: 21, color: ink }}>{s.bank.trim()}</Text></View> : null}
        <Text allowFontScaling={false} style={{ fontFamily: font.m, fontSize: 13.5, lineHeight: 21, color: sub, textAlign: 'center', marginTop: 18 }}>{L('ස්තූතියි!', 'Thank you!')}</Text>
      </View>
    </View>
  );
}
