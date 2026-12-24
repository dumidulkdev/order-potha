import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { attempt, back, Btn, Chip, Field, MoneyField, SheetPage, T, toast } from '../../ui/kit';
import { DatePick } from '../../ui/parts';
import { getSnap, L, put, uid } from '../../store';
import { num } from '../../lib/core';
import { today } from '../../actions';
import { success } from '../../services';

const names: Record<string, [string, string]> = { stock: ['බඩු / අමුද්‍රව්‍ය', 'Materials'], packing: ['Packing', 'Packing'], delivery: ['Delivery / ගමන්', 'Delivery / travel'], bills: ['බිල්පත්', 'Bills'], ads: ['දැන්වීම්', 'Ads'], wages: ['පඩි', 'Wages'], sales: ['කඩේ විකුණුම්', 'Counter sales'], other: ['වෙනත්', 'Other'] };
export const catName = (k: string) => (names[k] ? L(...names[k]) : k);
export default function MoneySheet() {
  const { dir } = useLocalSearchParams<{ dir: 'in' | 'out' }>(); const out = dir !== 'in'; const cats = out ? ['stock', 'packing', 'delivery', 'bills', 'ads', 'wages', 'other'] : ['sales', 'other'];
  const [amount, setA] = useState(''); const [cat, setC] = useState(cats[0]); const [note, setN] = useState(''); const [date, setD] = useState(today()); const [err, setE] = useState('');
  const save = () => { const a = num(amount); if (a <= 0) return setE(L('ගාන දාන්න', 'Enter an amount')); if (attempt(() => put({ id: uid(), kind: 'money', updatedAt: 0, dir: out ? 'out' : 'in', amount: a, category: cat, note: note.trim(), date, createdAt: Date.now() }))) { success(); back(); toast(L('ලියාගත්තා', 'Saved')); } };
  return (
    <SheetPage title={out ? L('වියදමක් ලියන්න', 'Add an expense') : L('ආදායමක් ලියන්න', 'Add income')}><View style={{ gap: 16 }}>
      <MoneyField id="amount" label={L('ගාන (Rs)', 'Amount (Rs)')} big autoFocus value={amount} onChange={x => { setA(x); setE(''); }} error={err} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{cats.map(c => <Chip key={c} id={`cat-${c}`} title={catName(c)} on={cat === c} onPress={() => setC(c)} />)}</View>
      {out && cat === 'stock' && getSnap().data.product.some(p => p.cost) ? <T v="sm" c="sub">{L('බඩුවේ "ගිය ගාන" දාලා තියෙන ඒවාට මෙතන ආයෙ ලියන්න එපා. දෙපාරක් අඩු වෙනවා.', 'Skip this for products that already have a cost price, or it is counted twice.')}</T> : null}
      <DatePick past value={date} onChange={setD} /><Field label={L('සටහන', 'Note')} value={note} onChange={setN} /><Btn id="save" title={L('Save කරන්න', 'Save')} onPress={save} /></View></SheetPage>);
}
