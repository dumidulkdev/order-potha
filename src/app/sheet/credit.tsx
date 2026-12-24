import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { attempt, back, Btn, Field, MoneyField, SheetPage, toast } from '../../ui/kit';
import { DatePick } from '../../ui/parts';
import { CustomerPick, resolveCustomer, type Who } from '../../ui/customer';
import { getSnap, L, put, uid } from '../../store';
import { num } from '../../lib/core';
import { today } from '../../actions';
import { success } from '../../services';

export default function CreditSheet() {
  const { customer } = useLocalSearchParams<{ customer?: string }>(); const c = getSnap().data.customer.find(x => x.id === customer);
  const [who, setWho] = useState<Who>({ id: c?.id, name: c?.name ?? '', phone: c?.phone ?? '' }); const [amount, setA] = useState(''); const [note, setN] = useState(''); const [date, setD] = useState(today()); const [e, setE] = useState<{ name?: string; amount?: string }>({});
  const save = () => {
    const a = num(amount); const er = { name: who.name.trim() ? undefined : L('නම දාන්න', 'Enter a name'), amount: a > 0 ? undefined : L('ගාන දාන්න', 'Enter an amount') }; setE(er); if (er.name || er.amount) return;
    if (attempt(() => { const { customer: cu, changed } = resolveCustomer(who); put(...(changed ? [cu] : []), { id: uid(), kind: 'credit', updatedAt: 0, customerId: cu.id, amount: a, note: note.trim(), date, createdAt: Date.now() }); })) { success(); back(); toast(L('ණය පොතේ ලිව්වා', 'Added to the debt book')); }
  };
  return (
    <SheetPage title={L('ණයක් ලියන්න', 'Write down a debt')}><View style={{ gap: 16 }}>
      <CustomerPick who={who} onChange={setWho} fixed={!!c} error={e.name} /><MoneyField id="amount" label={L('ගාන (Rs)', 'Amount (Rs)')} big value={amount} onChange={setA} error={e.amount} />
      <Field id="note" label={L('මොනවටද?', 'What for?')} value={note} onChange={setN} placeholder={L('උදා: සීනි 2kg, පාන්', 'e.g. 2kg sugar, bread')} /><DatePick past value={date} onChange={setD} /><Btn id="save" title={L('Save කරන්න', 'Save')} onPress={save} /></View></SheetPage>);
}
