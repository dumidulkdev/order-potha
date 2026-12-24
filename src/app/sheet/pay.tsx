import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { attempt, back, Btn, Chip, MoneyField, Row, SheetPage, T, toast } from '../../ui/kit';
import { DatePick } from '../../ui/parts';
import { getSnap, L, put, remove, uid, useStore } from '../../store';
import { allocate, balanceOf, num, r2, rs } from '../../lib/core';
import { today } from '../../actions';
import { success } from '../../services';
import type { Method, Payment } from '../../lib/types';

/** Money in for one order, or for a customer (split over what they owe). On a cancelled order it is money going back. */
export default function PaySheet() {
  const p = useLocalSearchParams<{ order?: string; customer?: string }>(); const { data, d } = useStore(); const o = data.order.find(x => x.id === p.order); const c = data.customer.find(x => x.id === (o?.customerId ?? p.customer));
  const refund = !!o && balanceOf(o, d) < 0; const owed = o ? Math.abs(balanceOf(o, d)) : Math.max(0, d.debt.get(p.customer ?? '') || 0);
  const [amount, setA] = useState(owed ? String(owed) : ''); const [method, setM] = useState<Method>(o?.status === 'sent' ? 'cod' : 'cash'); const [date, setD] = useState(today()); const [err, setE] = useState('');
  if (!c) return <SheetPage title={L('හම්බවුණේ නෑ', 'Not found')}><T>{' '}</T></SheetPage>;
  const save = () => {
    const a = num(amount); if (a <= 0) return setE(L('ගාන දාන්න', 'Enter an amount')); if (refund && a > owed) return setE(L(`ආපහු දෙන්න තියෙන්නේ ${rs(owed)} විතරයි`, `Only ${rs(owed)} to give back`));
    const make = (x: { orderId?: string; amount: number }): Payment => ({ id: uid(), kind: 'payment', updatedAt: 0, customerId: c.id, orderId: x.orderId, amount: x.amount, date, method, createdAt: Date.now() });
    const list = refund ? [make({ orderId: o!.id, amount: -a })] : o ? [make({ orderId: o.id, amount: a })] : allocate(getSnap().data, getSnap().d, c.id, a).map(make);
    if (attempt(() => put(...list))) { success(); back(); toast(refund ? L(`${rs(a)} ආපහු දුන්නා`, `${rs(a)} given back`) : L(`${rs(a)} ලැබුණා`, `${rs(a)} received`), () => attempt(() => remove(...list))); }
  };
  const left = r2(owed - num(amount));
  return (
    <SheetPage title={refund ? L('සල්ලි ආපහු දෙන්න', 'Give money back') : L('සල්ලි ලැබුණා', 'Money received')}><View style={{ gap: 16 }}>
      <Row style={{ justifyContent: 'space-between' }}><T w="s" style={{ flex: 1 }} n={1}>{c.name}{o ? ` · #${o.no}` : ''}</T><T w="b" c="coral">{rs(owed)}</T></Row>
      <MoneyField id="amount" big autoFocus selectTextOnFocus label={L('ගාන (Rs)', 'Amount (Rs)')} value={amount} onChange={x => { setA(x); setE(''); }} error={err} hint={refund || !num(amount) ? undefined : left > 0 ? L(`තව ඉතුරු ${rs(left)}`, `${rs(left)} still left`) : left < 0 ? L(`${rs(-left)}ක් වැඩියි. ඊළඟට අඩු වෙනවා.`, `${rs(-left)} extra, kept for next time`) : L('සම්පූර්ණයෙන්ම ගෙවලා', 'Fully paid')} />
      <Row>{([['cash', L('අතට', 'Cash')], ['bank', L('බැංකුවට', 'Bank')], ['cod', 'COD']] as [Method, string][]).map(([k, n]) => <Chip key={k} id={`m-${k}`} title={n} on={method === k} onPress={() => setM(k)} />)}</Row>
      <DatePick past value={date} onChange={setD} /><Btn id="save" title={L('Save කරන්න', 'Save')} onPress={save} /></View></SheetPage>);
}
