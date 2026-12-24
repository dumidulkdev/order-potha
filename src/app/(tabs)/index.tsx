import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Btn, Card, Empty, Head, IconBtn, Row, T } from '../../ui/kit';
import { HeroBg, OrderCard, Parcels } from '../../ui/parts';
import { Icon } from '../../ui/Icon';
import { font, useTheme } from '../../ui/theme';
import { L, useStore } from '../../store';
import { balanceOf, isOpen, rs, sortByDue, qtyText } from '../../lib/core';
import { addDays, fmtDay, relDay, weekday } from '../../lib/dates';
import { today } from '../../actions';
import { tap } from '../../services';

export default function Today() {
  const t = useTheme(); const { data, d, s } = useStore(); const i = useSafeAreaInsets(); const { width } = useWindowDimensions(); const w = width - 36;
  const [now, setNow] = useState(today()); const [day, setDay] = useState(now);
  useEffect(() => { const f = () => { const n = today(); if (n !== now) { setNow(n); setDay(n); } }; const a = AppState.addEventListener('change', f); const k = setInterval(f, 60000); return () => { a.remove(); clearInterval(k); }; }, [now]);
  const open = useMemo(() => data.order.filter(o => isOpen(o.status)).sort(sortByDue), [data]);
  const late = open.filter(o => o.due < now), mine = open.filter(o => o.due === day), todays = open.filter(o => o.due === now); const doneToday = data.order.filter(o => o.status === 'done' && o.doneOn === now).length;
  const collect = todays.reduce((a, o) => a + Math.max(0, balanceOf(o, d)), 0); const next = day === now ? open.filter(o => o.due > addDays(now, 6)).slice(0, 3) : [];
  const low = data.product.filter(p => p.track && (d.stock.get(p.id) || 0) <= p.low); const old = data.order.length >= 5 && Date.now() - (s.lastBackup || Math.min(...data.order.map(o => o.createdAt))) > 7 * 864e5;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: i.top + 12, paddingHorizontal: 18, paddingBottom: i.bottom + 128 }}>
      <Row style={{ marginBottom: 16 }}><View style={{ flex: 1 }}><T v="sm" w="m" c="sub">{weekday(now, s.lang)}, {fmtDay(now, s.lang)}</T><T v="xl" w="b" n={1}>{s.shop || L('ඕඩර් පොත', 'Order book')}</T></View>
        <IconBtn id="search" name="MagnifyingGlass" label={L('හොයන්න', 'Search')} onPress={() => router.push('/orders?focus=1')} /></Row>
      <View style={{ height: 176, borderRadius: 30, overflow: 'hidden' }}><HeroBg w={w} h={176} a={t.heroA} b={t.heroB} /><View style={{ position: 'absolute', right: 2, bottom: -4 }}><Parcels size={162} /></View>
        <View style={{ padding: 20, flex: 1, justifyContent: 'space-between', width: w - 128 }}>
          <View><Text maxFontSizeMultiplier={1.1} style={{ color: '#CFF3E1', fontFamily: font.m, fontSize: 15, lineHeight: 23 }}>{L('අද දෙන්න තියෙන', 'Due today')}</Text>
            <Text maxFontSizeMultiplier={1.1} style={{ color: '#fff', fontFamily: font.b, fontSize: 33, lineHeight: 45 }}>{todays.length ? L(`Orders ${todays.length}ක්`, `${todays.length} order${todays.length > 1 ? 's' : ''}`) : doneToday ? L('ඔක්කොම ඉවරයි', 'All done') : L('මුකුත් නෑ', 'Nothing')}</Text></View>
          <View><Text maxFontSizeMultiplier={1.1} style={{ color: '#CFF3E1', fontFamily: font.m, fontSize: 13.5, lineHeight: 20 }}>{todays.length ? L('අද ගන්න තියෙන සල්ලි', 'To collect today') : L('අද දුන්නා', 'Handed over today')}</Text><Text maxFontSizeMultiplier={1.1} style={{ color: '#fff', fontFamily: font.b, fontSize: 19, lineHeight: 28 }}>{todays.length ? rs(collect) : doneToday}</Text></View>
        </View></View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>{Array.from({ length: 7 }, (_, k) => addDays(now, k)).map(x => {
        const n = open.filter(o => o.due === x).length, on = x === day; return (
          <Pressable key={x} testID={`week-${x}`} accessibilityRole="button" accessibilityLabel={`${relDay(x, now, s.lang)}, ${n} orders`} accessibilityState={{ selected: on }} onPress={() => { tap(); setDay(x); }} style={{ flex: 1, height: 78, borderRadius: 20, backgroundColor: on ? (t.dark ? '#24614A' : t.bar) : t.card, alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ fontFamily: font.m, fontSize: 12, lineHeight: 18, color: on ? '#A9E5C5' : t.sub }}>{weekday(x, s.lang, true)}</Text><Text allowFontScaling={false} style={{ fontFamily: font.b, fontSize: 18, lineHeight: 24, color: on ? '#fff' : t.ink }}>{+x.slice(8)}</Text>
            <View style={{ height: 8, flexDirection: 'row', gap: 3, alignItems: 'center' }}>{Array.from({ length: Math.min(n, 3) }, (_, j) => <View key={j} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: on ? '#7FE3B4' : '#F2603C' }} />)}</View>
          </Pressable>); })}</View>
      {old ? <Card onPress={() => router.push('/settings')} style={{ marginTop: 14, backgroundColor: t.amberBg }}><Row><Icon name="CloudArrowUp" color={t.amber} weight="duotone" size={28} /><View style={{ flex: 1 }}><T w="b" c="amber">{L('Backup එකක් ගන්න', 'Make a backup')}</T><T v="sm" c="amber">{L('Phone එක නැති වුණොත් orders ඔක්කොම යනවා.', 'If this phone is lost, so are your orders.')}</T></View></Row></Card> : null}
      {late.length ? <><Head right={<T w="b" c="coral">{late.length}</T>}>{L('පරක්කු වුණ ඒවා', 'Late')}</Head>{late.map(o => <OrderCard key={o.id} o={o} />)}</> : null}
      {mine.length || day !== now || !data.order.length || !late.length ? <Head>{relDay(day, now, s.lang)}</Head> : null}
      {mine.map(o => <OrderCard key={o.id} o={o} />)}
      {!mine.length && (day !== now || !late.length) ? (data.order.length ? <Card><Row><Icon name="CheckCircle" size={28} color={t.green} weight="duotone" /><T c="sub" style={{ flex: 1 }}>{L('මේ දවසට දෙන්න orders නෑ.', 'No orders due this day.')}</T></Row></Card>
        : <Empty icon="Notebook" title={L('පළවෙනි order එක ලියමු', 'Write your first order')} text={L('Customer එව්ව message එක paste කරන්නත් පුළුවන්.', "You can also paste a customer's message.")} action={<Btn title={L('Order එකක් දාන්න', 'Add an order')} icon="Plus" onPress={() => router.push('/order/edit')} />} />) : null}
      {next.length ? <><Head>{L('ඊට පස්සේ', 'Later')}</Head>{next.map(o => <OrderCard key={o.id} o={o} />)}</> : null}
      {low.length ? <><Head right={<Btn small kind="plain" title={L('ඔක්කොම', 'See all')} onPress={() => router.push('/products')} />}>{L('Stock අඩුයි', 'Running low')}</Head><Card style={{ paddingVertical: 6 }}>{low.slice(0, 4).map(p => <Pressable key={p.id} onPress={() => router.push(`/product/${p.id}`)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 }}><T w="m" n={1} style={{ flex: 1 }}>{p.name}</T><T w="b" c="coral">{L(`${qtyText(d.stock.get(p.id) || 0)}ක්`, `${qtyText(d.stock.get(p.id) || 0)} left`)}</T></Pressable>)}</Card></> : null}
    </ScrollView>);
}
