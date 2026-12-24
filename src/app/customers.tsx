import React, { useState } from 'react';
import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, back, Card, Empty, Field, IconBtn, Row, T } from '../ui/kit';
import { L, useStore } from '../store';
import { useTheme } from '../ui/theme';
import { rs, showPhone } from '../lib/core';
export default function Customers() {
  const t = useTheme(); const i = useSafeAreaInsets(); const { data, d } = useStore(); const [q, setQ] = useState(''); const k = q.trim().toLowerCase(); const dg = k.replace(/\D/g, '').replace(/^0/, ''); const list = data.customer.filter(c => !k || c.name.toLowerCase().includes(k) || (dg.length > 2 && c.phone.includes(dg)));
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}><Row style={{ paddingTop: i.top + 8, paddingHorizontal: 18, paddingBottom: 12 }}><IconBtn id="back" name="CaretLeft" label={L('ආපහු', 'Back')} onPress={back} /><T v="lg" w="b">{L('පාරිභෝගිකයෝ', 'Customers')}</T></Row>
      <View style={{ paddingHorizontal: 18, paddingBottom: 12 }}><Field placeholder={L('නම හෝ phone අංකය', 'Name or phone number')} value={q} onChange={setQ} /></View>
      <FlatList data={list} keyExtractor={c => c.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: i.bottom + 30 }} ListEmptyComponent={<Empty icon="Users" title={q ? L('හම්බවුණේ නෑ', 'Nobody found') : L('තවම කවුරුත් නෑ', 'Nobody yet')} text={L('Order එකක් දැම්මම customer මෙතනට එනවා.', 'Customers appear here once you add an order.')} />}
        renderItem={({ item: c }) => { const v = d.debt.get(c.id) || 0; return <Card id={`c-${c.name}`} onPress={() => router.push(`/customer/${c.id}`)} style={{ marginBottom: 9, paddingVertical: 13 }}><Row><Avatar name={c.name} /><View style={{ flex: 1 }}><T w="b" n={1}>{c.name}</T><T v="sm" c="sub">{c.phone ? showPhone(c.phone) : L('අංකයක් නෑ', 'No number')}</T></View>{v > 0 ? <T w="b" c="coral">{rs(v)}</T> : null}</Row></Card>; }} /></View>);
}
