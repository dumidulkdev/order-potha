import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Card, Chip, Empty, IconBtn, Row, T } from '../../ui/kit';
import { Chips, MonthCal, OrderCard } from '../../ui/parts';
import { Icon } from '../../ui/Icon';
import { font, useTheme } from '../../ui/theme';
import { L, useStore } from '../../store';
import { balanceOf, isClosed, isOpen, searchOrders, sortByDue } from '../../lib/core';
import { relDay } from '../../lib/dates';
import { today } from '../../actions';
import type { Order } from '../../lib/types';

type F = 'open' | 'sent' | 'unpaid' | 'done' | 'closed' | 'all';
export default function Orders() {
  const t = useTheme(); const { data, d, s } = useStore(); const i = useSafeAreaInsets(); const { focus } = useLocalSearchParams<{ focus?: string }>(); const [q, setQ] = useState(''); const [f, setF] = useState<F>('open'); const [cal, setCal] = useState(false); const [day, setDay] = useState(today()); const input = useRef<TextInputInstance>(null);
  useEffect(() => { if (focus) { setCal(false); const k = setTimeout(() => input.current?.focus(), 250); router.setParams({ focus: '' }); return () => clearTimeout(k); } }, [focus]);
  const pick: Record<F, (o: Order) => boolean> = { open: o => isOpen(o.status), sent: o => o.status === 'sent', unpaid: o => !isClosed(o.status) && balanceOf(o, d) > 0, done: o => o.status === 'done', closed: o => isClosed(o.status), all: () => true };
  const list = useMemo(() => { if (cal) return data.order.filter(o => o.due === day && !isClosed(o.status)).sort(sortByDue); const l = q.trim() ? searchOrders(data.order, q) : data.order.filter(pick[f]); return [...l].sort((a, b) => (!q.trim() && (f === 'open' || f === 'sent') ? sortByDue(a, b) : b.no - a.no)); }, [data, q, f, cal, day]);
  const counts = useMemo(() => { const m = new Map<string, number>(); data.order.forEach(o => { if (!isClosed(o.status)) m.set(o.due, (m.get(o.due) || 0) + 1); }); return m; }, [data]);
  const chip = (k: F, title: string) => <Chip key={k} id={`f-${k}`} title={title} on={f === k} count={k === 'all' || k === 'done' || k === 'closed' ? undefined : data.order.filter(pick[k]).length} onPress={() => setF(k)} />;
  const top = (
    <View style={{ gap: 13, marginBottom: 16 }}>
      <Row><T v="xl" w="b" style={{ flex: 1 }}>{L('ඕඩර්', 'Orders')}</T><IconBtn id="toggle-cal" name={cal ? 'List' : 'CalendarBlank'} label={cal ? L('ලැයිස්තුව', 'List') : L('කැලැන්ඩරය', 'Calendar')} onPress={() => setCal(!cal)} /></Row>
      {cal ? <><Card style={{ padding: 12 }}><MonthCal value={day} onPick={setDay} counts={counts} /></Card><T v="lg" w="b" style={{ marginTop: 6 }}>{relDay(day, today(), s.lang)}</T></> : <>
        <Row style={{ backgroundColor: t.card, borderRadius: 18, paddingLeft: 15, paddingRight: 5, height: 54 }}><Icon name="MagnifyingGlass" size={21} color={t.sub} weight="bold" /><TextInput ref={input} testID="search-box" value={q} onChangeText={setQ} placeholder={L('නම, phone, බඩුව හෝ #අංකය', 'Name, phone, item or #number')} placeholderTextColor={t.faint} selectionColor={t.green} maxFontSizeMultiplier={1.25} style={{ flex: 1, fontFamily: font.m, fontSize: 15.5, color: t.ink, height: 54, padding: 0, outlineWidth: 0 } as object} />{q ? <IconBtn name="X" label={L('මකන්න', 'Clear')} size={42} onPress={() => setQ('')} /> : null}</Row>
        {q.trim() ? <T v="sm" c="sub">{L(`හම්බවුණේ ${list.length}ක්`, `${list.length} found`)}</T> : <Chips>{chip('open', L('කරන්න තියෙන', 'To do'))}{chip('sent', L('යවපු', 'Sent'))}{chip('unpaid', L('ගෙවලා නැති', 'Unpaid'))}{chip('done', L('දුන්න', 'Delivered'))}{chip('closed', L('අවලංගු', 'Cancelled'))}{chip('all', L('ඔක්කොම', 'All'))}</Chips>}</>}
    </View>);
  return <FlatList data={list} keyExtractor={o => o.id} renderItem={({ item }) => <OrderCard o={item} />} ListHeaderComponent={top} initialNumToRender={8} windowSize={9} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: i.top + 12, paddingHorizontal: 18, paddingBottom: i.bottom + 128 }}
    ListEmptyComponent={<Empty icon={q ? 'MagnifyingGlass' : 'Package'} title={q ? L('හම්බවුණේ නෑ', 'Nothing found') : L('මෙතන orders නෑ', 'No orders here')} text={q ? L('වෙන නමකින් හෝ phone අංකයෙන් බලන්න.', 'Try another name or the phone number.') : L('යට + එකෙන් අලුත් එකක් දාන්න.', 'Tap + below to add one.')} />} />;
}
