import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ask, attempt, Avatar, back, Btn, Card, Empty, Head, IconBtn, Page, Row, T } from '../../ui/kit';
import { OrderCard } from '../../ui/parts';
import { L, remove, useStore } from '../../store';
import { debtMessage, r2, rs, showPhone } from '../../lib/core';
import { fmtDay } from '../../lib/dates';
import { call, whatsapp } from '../../services';

export default function CustomerPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { data, d, s } = useStore(); const c = data.customer.find(x => x.id === id); if (!c) return <Page title=""><Empty icon="User" title={L('හම්බවුණේ නෑ', 'Not found')} text="" /></Page>;
  const debt = d.debt.get(id) || 0, coming = r2(d.coming.get(id) || 0), orders = data.order.filter(o => o.customerId === id).sort((a, b) => b.no - a.no);
  const book = [...data.credit.filter(x => x.customerId === id).map(x => ({ r: x, date: x.date, at: x.createdAt, v: x.amount, name: x.note || L('ණයට ගත්තා', 'On credit') })), ...data.payment.filter(x => x.customerId === id && !x.orderId).map(x => ({ r: x, date: x.date, at: x.createdAt, v: -x.amount, name: L('ගෙව්වා', 'Paid') }))].sort((a, b) => b.at - a.at);
  const canDelete = !orders.length && !book.length;
  return (
    <Page title="" right={<><IconBtn name="PencilSimple" label={L('වෙනස් කරන්න', 'Edit')} onPress={() => router.push(`/sheet/customer?id=${id}`)} />{canDelete ? <IconBtn name="Trash" label={L('මකන්න', 'Delete')} onPress={() => ask({ title: L(`${c.name}ව මකන්නද?`, `Delete ${c.name}?`), yes: L('මකන්න', 'Delete'), danger: true, onYes: () => { if (attempt(() => remove(c))) back(); } })} /> : null}</>}>
      <View style={{ alignItems: 'center', marginBottom: 18 }}><Avatar name={c.name} size={84} /><T v="xl" w="b" center style={{ marginTop: 10 }}>{c.name}</T>{c.phone ? <T c="sub">{showPhone(c.phone)}</T> : null}{c.address ? <T v="sm" c="sub" center>{c.address}</T> : null}{c.note ? <T v="sm" center>{c.note}</T> : null}</View>
      <Card><Row style={{ justifyContent: 'space-between' }}><View style={{ flex: 1 }}><T v="sm" c="sub">{debt < 0 ? L('වැඩිපුර ගෙවලා', 'Paid extra') : L('ණය', 'Owes')}</T><T v="xl" w="b" c={debt > 0 ? 'coral' : 'green'}>{rs(Math.abs(debt))}</T></View>{coming > 0 ? <View style={{ alignItems: 'flex-end' }}><T v="sm" c="sub">{L('දෙන්න තියෙන ඒවායේ', 'On open orders')}</T><T w="b">{rs(coming)}</T></View> : null}</Row>
        <Row style={{ marginTop: 14 }}><Btn small style={{ flex: 1 }} id="cust-pay" icon="Coins" title={L('සල්ලි ලැබුණා', 'Money in')} onPress={() => router.push(`/sheet/pay?customer=${id}`)} /><Btn small style={{ flex: 1 }} icon="NotePencil" kind="soft" title={L('ණයක් ලියන්න', 'Add debt')} onPress={() => router.push(`/sheet/credit?customer=${id}`)} /></Row></Card>
      <Row style={{ marginTop: 12 }}>{c.phone ? <Btn small style={{ flex: 1 }} kind="plain" icon="Phone" title="Call" onPress={() => call(c.phone)} /> : null}<Btn small style={{ flex: 2 }} kind="wa" icon="WhatsappLogo" title={debt > 0 ? L('සල්ලි මතක් කරන්න', 'Remind to pay') : 'WhatsApp'} onPress={() => whatsapp(c.phone, debt > 0 ? debtMessage(c.name, debt, s) : '')} /></Row>
      {book.length ? <><Head>{L('ණය පොත', 'Debt book')}</Head><Card style={{ paddingVertical: 6 }}>{book.map(x => <Row key={x.r.id} style={{ paddingVertical: 8 }}><View style={{ flex: 1 }}><T w="m">{x.name}</T><T v="xs" c="sub">{fmtDay(x.date, s.lang)}</T></View><T w="b" c={x.v > 0 ? 'coral' : 'green'}>{x.v > 0 ? '+' : '−'}{rs(Math.abs(x.v))}</T><IconBtn name="X" size={38} bg="transparent" label={L('මකන්න', 'Delete')} onPress={() => ask({ title: L('මේක මකන්නද?', 'Delete this line?'), text: `${x.name} · ${rs(Math.abs(x.v))}`, yes: L('මකන්න', 'Delete'), danger: true, onYes: () => attempt(() => remove(x.r)) })} /></Row>)}</Card></> : null}
      <Head right={<Btn small kind="soft" icon="Plus" title={L('අලුත්', 'New')} onPress={() => router.push(`/order/edit?customer=${id}`)} />}>Orders</Head>{orders.length ? orders.map(o => <OrderCard key={o.id} o={o} />) : <T c="sub">{L('Orders නෑ', 'No orders')}</T>}
    </Page>);
}
