import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { attempt, back, Btn, Chip, MoneyField, Row, SheetPage, T, toast } from '../../ui/kit';
import { L, put, uid, useStore } from '../../store';
import { num, qtyText, r2 } from '../../lib/core';
import { today } from '../../actions';
import { success } from '../../services';

export default function StockSheet() {
  const { product } = useLocalSearchParams<{ product: string }>(); const { data, d } = useStore(); const p = data.product.find(x => x.id === product); const have = d.stock.get(product) || 0;
  const [mode, setMode] = useState<'add' | 'set'>('add'); const [n, setN] = useState(''); const [err, setErr] = useState(''); const next = mode === 'add' ? r2(have + num(n)) : num(n);
  const save = () => { if (!n || (mode === 'add' && num(n) <= 0)) return setErr(L('ගණන දාන්න', 'Enter a number')); const delta = r2(next - have); if (!delta) return back(); if (attempt(() => put({ id: uid(), kind: 'stock', updatedAt: 0, productId: product, delta, note: mode, date: today(), createdAt: Date.now() }))) { success(); back(); toast(L(`${p?.name}: දැන් ${qtyText(next)}ක්`, `${p?.name}: now ${qtyText(next)}`)); } };
  return (
    <SheetPage title={p?.name ?? ''}><View style={{ gap: 16 }}><T c="sub">{L(`දැන් තියෙන්නේ ${qtyText(have)}ක්`, `${qtyText(have)} in stock now`)}</T>
      <Row><Chip id="st-add" title={L('අලුතෙන් ආවා', 'New stock came')} on={mode === 'add'} onPress={() => setMode('add')} /><Chip id="st-set" title={L('ගණන් කරලා හදන්න', 'I counted it')} on={mode === 'set'} onPress={() => setMode('set')} /></Row>
      <MoneyField id="amount" big autoFocus label={mode === 'add' ? L('කීයක් ආවද?', 'How many came?') : L('දැන් තියෙන ගණන', 'How many are there?')} value={n} onChange={x => { setN(x); setErr(''); }} error={err} hint={n ? L(`ඊට පස්සේ ${qtyText(next)}ක්`, `Will be ${qtyText(next)}`) : undefined} />
      <Btn id="save" title={L('Save කරන්න', 'Save')} onPress={save} /></View></SheetPage>);
}
