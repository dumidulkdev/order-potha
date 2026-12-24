import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ask, attempt, Avatar, Btn, Card, Empty, Head, IconBtn, Pill, Row, T, Tap } from '../../ui/kit';
import { HeroBg } from '../../ui/parts';
import { Icon } from '../../ui/Icon';
import { font, useTheme } from '../../ui/theme';
import { L, remove, useStore } from '../../store';
import { lastMonths, qtyText, report, rs } from '../../lib/core';
import { addMonths, fmtDay, fmtMonth, monthOf } from '../../lib/dates';
import { today } from '../../actions';
import { catName } from '../sheet/money';

export default function MoneyTab() {
  const t = useTheme(); const i = useSafeAreaInsets(); const [tab, setTab] = useState<'debt' | 'profit'>('debt'); useStore();
  const seg = (k: typeof tab, title: string) => <Pressable testID={`seg-${k}`} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={{ flex: 1, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === k ? (t.dark ? '#24614A' : t.bar) : 'transparent' }}><Text maxFontSizeMultiplier={1.2} style={{ fontFamily: tab === k ? font.b : font.m, fontSize: 15.5, lineHeight: 23, color: tab === k ? '#fff' : t.sub }}>{title}</Text></Pressable>;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: i.top + 12, paddingHorizontal: 18, paddingBottom: i.bottom + 128 }}>
      <T v="xl" w="b" style={{ marginBottom: 13, minHeight: 46, paddingTop: 7 }}>{L('සල්ලි', 'Money')}</T>
      <View style={{ flexDirection: 'row', backgroundColor: t.card, borderRadius: 20, padding: 4, marginBottom: 14 }}>{seg('debt', L('ණය පොත', 'Debt book'))}{seg('profit', L('ලාභය', 'Profit'))}</View>
      {tab === 'debt' ? <Debts /> : <Profit />}
    </ScrollView>);
}

function Debts() {
  const t = useTheme(); const { width } = useWindowDimensions(); const { data, d } = useStore();
  const list = useMemo(() => data.customer.map(c => ({ c, v: d.debt.get(c.id) || 0 })).filter(x => x.v > 0).sort((a, b) => b.v - a.v), [data]);
  const refund = data.customer.map(c => ({ c, v: d.toRefund.get(c.id) || 0 })).filter(x => x.v > 0);
  const mini = (title: string, v: number) => <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.13)', borderRadius: 18, padding: 13 }}><Text maxFontSizeMultiplier={1.15} style={{ color: '#CFF3E1', fontFamily: font.m, fontSize: 12.5, lineHeight: 19 }}>{title}</Text><Text maxFontSizeMultiplier={1.15} style={{ color: '#fff', fontFamily: font.b, fontSize: 17, lineHeight: 25 }}>{rs(v)}</Text></View>;
  return (<>
    <View style={{ height: 208, borderRadius: 30, overflow: 'hidden', padding: 20, justifyContent: 'space-between' }}><HeroBg w={width - 36} h={208} a={t.heroA} b={t.heroB} />
      <View><Text maxFontSizeMultiplier={1.15} style={{ color: '#CFF3E1', fontFamily: font.m, fontSize: 15, lineHeight: 23 }}>{L('ඔයාට ලැබෙන්න තියෙන ණය', 'Customers owe you')}</Text><Text testID="total-debt" maxFontSizeMultiplier={1.15} style={{ color: '#fff', fontFamily: font.b, fontSize: 35, lineHeight: 47 }}>{rs(d.totalDebt)}</Text></View>
      <Row>{mini(L('යවපු ඒවායේ (COD)', 'On the way (COD)'), d.totalCod)}{mini(L('තව දෙන්න ඒවායේ', 'Not handed over yet'), d.totalComing)}</Row></View>
    <Btn id="add-credit" title={L('ණයක් ලියන්න', 'Write down a debt')} icon="NotePencil" kind="soft" onPress={() => router.push('/sheet/credit')} style={{ marginTop: 14 }} />
    {refund.length ? <><Head>{L('ආපහු දෙන්න තියෙන', 'To give back')}</Head>{refund.map(({ c, v }) => <Card key={c.id} onPress={() => router.push(`/customer/${c.id}`)} style={{ marginBottom: 10 }}><Row><Avatar name={c.name} /><T w="s" n={1} style={{ flex: 1 }}>{c.name}</T><T w="b" c="amber">{rs(v)}</T></Row></Card>)}</> : null}
    {list.length ? <Head right={<T c="sub" w="m">{list.length === 1 ? L('එක්කෙනෙක්', '1 person') : L(`${list.length} දෙනෙක්`, `${list.length} people`)}</T>}>{L('ණය තියෙන අය', 'Who owes')}</Head> : <Empty icon="HandCoins" title={L('ණය මුකුත් නෑ', 'No debts')} text={L('දුන්න order එකක සල්ලි ඉතුරු වුණොත් මෙතනට එනවා.', 'When a delivered order still has money left to pay, it shows here.')} />}
    {list.map(({ c, v }) => (
      <Card key={c.id} id={`debt-${c.name}`} onPress={() => router.push(`/customer/${c.id}`)} style={{ marginBottom: 10 }}><Row><Avatar name={c.name} /><View style={{ flex: 1 }}><T w="b" n={1}>{c.name}</T><T w="b" c="coral">{rs(v)}</T></View>
        <Btn id={`pay-${c.name}`} small title={L('ගෙව්වා', 'Paid')} icon="Coins" kind="soft" onPress={() => router.push(`/sheet/pay?customer=${c.id}`)} /></Row></Card>))}
  </>);
}

function Profit() {
  const t = useTheme(); const { data, s } = useStore(); const cur = monthOf(today()); const [m, setM] = useState(cur); const [all, setAll] = useState(false);
  const r = useMemo(() => report(data, m), [data, m]); const months = lastMonths(cur, 6); const bars = useMemo(() => months.map(x => ({ m: x, v: report(data, x).profit })), [data, cur]); const max = Math.max(1, ...bars.map(b => Math.abs(b.v)));
  const book = data.money.filter(x => monthOf(x.date) === m).sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
  const line = (a: string, v: number, sign: '+' | '-' | '=') => <Row style={{ justifyContent: 'space-between', paddingVertical: 9 }}><T w={sign === '=' ? 'b' : 'm'} c={sign === '=' ? 'ink' : 'sub'} style={{ flex: 1 }}>{a}</T><T w="b" c={sign === '=' ? (v < 0 ? 'coral' : 'green') : 'ink'}>{sign === '-' && v ? '−' : ''}{rs(v)}</T></Row>;
  return (<>
    <Card style={{ padding: 18 }}>
      <Row style={{ justifyContent: 'space-between' }}><IconBtn name="CaretLeft" label={L('කලින් මාසේ', 'Previous month')} size={42} bg={t.sunk} onPress={() => setM(addMonths(m, -1))} /><T w="b">{fmtMonth(m, s.lang)}</T>{m < cur ? <IconBtn name="CaretRight" label={L('ඊළඟ මාසේ', 'Next month')} size={42} bg={t.sunk} onPress={() => setM(addMonths(m, 1))} /> : <View style={{ width: 42 }} />}</Row>
      <T c="sub" center style={{ marginTop: 16 }}>{r.profit < 0 ? L('පාඩුව', 'Loss') : L('ලාභය', 'Profit')}</T><T v="xxl" w="b" c={r.profit < 0 ? 'coral' : 'green'} center>{rs(Math.abs(r.profit))}</T><T v="sm" c="sub" center>{L(`දුන්න orders ${r.count}ක් · අතට ආපු සල්ලි ${rs(r.cashIn)}`, `${r.count} delivered · ${rs(r.cashIn)} received`)}</T>
      <View style={{ flexDirection: 'row', gap: 8, height: 132, alignItems: 'flex-end', marginTop: 20 }}>{bars.map(b => { const on = b.m === m; return (
        <Pressable key={b.m} accessibilityRole="button" accessibilityLabel={`${fmtMonth(b.m, s.lang)}: ${rs(b.v)}`} onPress={() => setM(b.m)} style={{ flex: 1, alignItems: 'center', height: 132, justifyContent: 'flex-end' }}>
          <View style={{ width: '78%', height: Math.max(6, (Math.abs(b.v) / max) * 98), borderRadius: 12, backgroundColor: b.v < 0 ? (on ? t.coral : t.coralBg) : on ? (t.dark ? t.green : '#17A06D') : t.mint }} /><T v="xs" w={on ? 'b' : 'm'} c={on ? 'ink' : 'sub'} style={{ marginTop: 7 }}>{fmtMonth(b.m, s.lang, true)}</T></Pressable>); })}</View>
    </Card>
    <Card style={{ marginTop: 12, paddingVertical: 9 }}>{line(L('විකුණුම්', 'Sales'), r.sales, '+')}{r.otherIn ? line(L('වෙනත් ආදායම', 'Other income'), r.otherIn, '+') : null}{line(L('විකුණපු බඩුවල වියදම', 'Cost of items sold'), r.cost, '-')}{line(L('වෙනත් වියදම්', 'Other expenses'), r.out, '-')}<View style={{ height: 1.5, backgroundColor: t.line, marginVertical: 4 }} />{line(r.profit < 0 ? L('පාඩුව', 'Loss') : L('ලාභය', 'Profit'), r.profit, '=')}</Card>
    {r.missingCost.length ? <Card style={{ marginTop: 12, backgroundColor: t.amberBg }}><Row style={{ alignItems: 'flex-start' }}><Icon name="WarningCircle" size={24} color={t.amber} weight="duotone" /><T v="sm" w="m" c="amber" style={{ flex: 1 }}>{L(`${r.missingCost.slice(0, 3).join(', ')}${r.missingCost.length > 3 ? ` සහ තව ${r.missingCost.length - 3}` : ''}: හදන්න/ගන්න ගිය ගාන දාලා නෑ. ඒ නිසා ලාභය ඇත්තට වඩා වැඩියි.`, `${r.missingCost.slice(0, 3).join(', ')}${r.missingCost.length > 3 ? ` and ${r.missingCost.length - 3} more` : ''} have no cost price, so this profit is higher than the real one.`)}</T></Row></Card> : null}
    <Row style={{ marginTop: 14 }}><Btn id="add-out" style={{ flex: 1 }} title={L('වියදමක්', 'Expense')} icon="Minus" onPress={() => router.push('/sheet/money?dir=out')} /><Btn id="add-in" style={{ flex: 1 }} title={L('ආදායමක්', 'Income')} icon="Plus" kind="soft" onPress={() => router.push('/sheet/money?dir=in')} /></Row>
    {r.top.length ? <><Head>{L('වැඩියෙන්ම විකුණුනේ', 'Best sellers')}</Head><Card style={{ gap: 14 }}>{r.top.map(x => <View key={x.name}><Row style={{ justifyContent: 'space-between' }}><T w="s" n={1} style={{ flex: 1 }}>{x.name}</T><T v="sm" c="sub">× {qtyText(x.qty)}</T><T w="b">{rs(x.amount)}</T></Row><View style={{ height: 7, borderRadius: 4, backgroundColor: t.sunk, marginTop: 6 }}><View style={{ height: 7, borderRadius: 4, width: `${Math.max(4, (x.amount / (r.top[0].amount || 1)) * 100)}%`, backgroundColor: '#1CA873' }} /></View></View>)}</Card></> : null}
    {book.length ? <><Head>{L('වියදම් සහ ආදායම්', 'Expenses and income')}</Head>{(all ? book : book.slice(0, 8)).map(x => (
      <Card key={x.id} onPress={() => ask({ title: `${catName(x.category)} · ${rs(x.amount)}`, text: L('මේක මකන්නද?', 'Delete this entry?'), yes: L('මකන්න', 'Delete'), danger: true, onYes: () => attempt(() => remove(x)) })} style={{ marginBottom: 9, paddingVertical: 12 }}><Row><View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: x.dir === 'in' ? t.mint : t.coralBg, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.dir === 'in' ? 'ArrowDown' : 'ArrowUp'} size={20} color={x.dir === 'in' ? t.onMint : t.coral} weight="bold" /></View><View style={{ flex: 1 }}><T w="s" n={1}>{catName(x.category)}</T><T v="xs" c="sub" n={1}>{fmtDay(x.date, s.lang)}{x.note ? ` · ${x.note}` : ''}</T></View><T w="b" c={x.dir === 'in' ? 'green' : 'ink'}>{x.dir === 'in' ? '+' : '−'}{rs(x.amount)}</T></Row></Card>))}{!all && book.length > 8 ? <Btn kind="plain" title={L('ඔක්කොම පෙන්නන්න', 'Show all')} onPress={() => setAll(true)} /> : null}</> : null}
    <T v="xs" c="sub" style={{ marginTop: 16 }}>{L('Order එක දුන්න දවසට විකුණුම ගණන් ගන්නවා. Delivery ගාස්තු සහ ණය පොතට කෙලින්ම ලියපු ගාන ලාභයට ගණන් ගන්නේ නෑ.', 'A sale counts on the day the order is handed over. Delivery charges and debts written straight in the book are not part of the profit.')}</T>
  </>);
}
