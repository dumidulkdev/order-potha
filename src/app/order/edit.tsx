import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Pressable, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { ask, attempt, back, Btn, Card, failed, Field, Head, IconBtn, MoneyField, Page, Row, Sheet, T, Tap, Thumb, toast } from '../../ui/kit';
import { Chips, DatePick, TimePick } from '../../ui/parts';
import { CustomerPick, resolveCustomer, type Who } from '../../ui/customer';
import { Icon } from '../../ui/Icon';
import { useTheme } from '../../ui/theme';
import { getSnap, L, nextNo, put, uid, useStore } from '../../store';
import { normPhone, num, orderTotal, qtyText, r2, rs, showPhone } from '../../lib/core';
import { addPhoto, deletePhoto, photoUri, success } from '../../services';
import { today } from '../../actions';
import { takeDraft } from '../../draft';
import type { Item, Order, Product } from '../../lib/types';

interface Line { key: string; productId?: string; name: string; qty: string; price: string; cost: string; showCost?: boolean }
const line = (x: Partial<Line> = {}): Line => ({ key: uid(), name: '', qty: '1', price: '', cost: '', ...x });
const fromItem = (i: Item) => line({ productId: i.productId, name: i.name, qty: qtyText(i.qty), price: i.price ? String(i.price) : '', cost: i.cost == null ? '' : String(i.cost) });

export default function Edit() {
  const t = useTheme(); const { data, d } = useStore(); const { id, customer, copy } = useLocalSearchParams<{ id?: string; customer?: string; copy?: string }>(); const [old] = useState(() => getSnap().data.order.find(o => o.id === id)); const [cp] = useState(() => getSnap().data.order.find(o => o.id === copy)); const [cu] = useState(() => getSnap().data.customer.find(c => c.id === (customer ?? cp?.customerId)));
  const [who, setWho] = useState<Who>(old ? { id: old.customerId, name: old.name, phone: showPhone(old.phone) } : cu ? { id: cu.id, name: cu.name, phone: showPhone(cu.phone) } : { name: '', phone: '' });
  const [address, setAddress] = useState(old?.address ?? cp?.address ?? cu?.address ?? ''); const [lines, setLines] = useState<Line[]>((old ?? cp)?.items.map(fromItem) ?? []); const [due, setDue] = useState(old?.due ?? today()); const [time, setTime] = useState(old?.time ?? '');
  const [advance, setAdvance] = useState(''); const [delivery, setDelivery] = useState((old ?? cp)?.delivery ? String((old ?? cp)!.delivery) : ''); const [discount, setDiscount] = useState(old?.discount ? String(old.discount) : ''); const [note, setNote] = useState(old?.note ?? ''); const [photos, setPhotos] = useState<string[]>(old?.photos ?? []);
  const [raw, setRaw] = useState(old?.rawText); const [err, setErr] = useState<{ name?: string; phone?: string; items?: string; total?: string }>({}); const [cam, setCam] = useState(false); const dirty = useRef(false); const saved = useRef(false); const fresh = useRef<string[]>([]);
  const ch = <A,>(f: (a: A) => void) => (a: A) => { dirty.current = true; f(a); };

  useFocusEffect(useCallback(() => {
    const p = takeDraft(); if (!p) return; dirty.current = true;
    setWho(w => ({ id: undefined, name: p.name || w.name, phone: p.phone ? showPhone(p.phone) : w.phone })); if (p.address) setAddress(p.address); if (p.items.length) setLines(p.items.map(fromItem)); if (p.due) setDue(p.due); if (p.time) setTime(p.time); if (p.advance) setAdvance(String(p.advance)); if (p.note) setNote(p.note); setRaw(p.raw); setErr({});
    toast(L('Message එකෙන් ගත්තා. හරිද කියලා බලන්න.', 'Filled in. Please check it.'));
  }, []));
  const leave = () => { const go = () => { fresh.current.forEach(deletePhoto); back(); }; if (!dirty.current || saved.current) return go(); ask({ title: L('Save නොකර යනවද?', 'Leave without saving?'), text: L('ලියපු ටික මැකෙනවා.', 'What you wrote will be lost.'), yes: L('ඔව්, යන්න', 'Leave'), no: L('දිගටම ලියන්න', 'Keep writing'), danger: true, onYes: go }); };
  useFocusEffect(useCallback(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => { leave(); return true; }); return () => h.remove(); }, []));
  useEffect(() => { if (!old && !lines.length && !data.product.length) setLines([line()]); }, []);

  const set = (key: string, x: Partial<Line>) => { dirty.current = true; setLines(l => l.map(i => (i.key === key ? { ...i, ...x } : i))); };
  const bump = (l: Line, n: number) => { const v = r2(num(l.qty) + n); if (v <= 0) { dirty.current = true; setLines(x => x.filter(i => i.key !== l.key)); } else set(l.key, { qty: qtyText(v) }); };
  const add = (p: Product) => { dirty.current = true; setErr(e => ({ ...e, items: undefined })); setLines(l => { const hit = l.find(i => i.productId === p.id); return hit ? l.map(i => (i === hit ? { ...i, qty: qtyText(num(i.qty) + 1) } : i)) : [...l.filter(i => i.name.trim()), line({ productId: p.id, name: p.name, price: String(p.price || ''), cost: p.cost == null ? '' : String(p.cost) })]; }); };
  const items: Item[] = lines.filter(l => l.name.trim() && num(l.qty) > 0).map(l => { const p = l.productId ? undefined : data.product.find(x => x.name.trim().toLowerCase() === l.name.trim().toLowerCase()); return { productId: l.productId ?? p?.id, name: l.name.trim(), qty: num(l.qty), price: num(l.price), cost: l.cost.trim() ? num(l.cost) : p?.cost ?? null }; });
  const total = orderTotal({ items, delivery: num(delivery), discount: num(discount) }); const bal = r2(total - (old ? d.paid.get(old.id) || 0 : num(advance)));
  const photo = async (from: 'camera' | 'library') => { setCam(false); try { const r = await addPhoto(from); if (r === 'denied') return toast(L('Camera එකට ඉඩ දෙන්න: phone Settings > Apps > ඕඩර් පොත', 'Allow the camera in phone Settings > Apps')); if (r) { dirty.current = true; fresh.current.push(r); setPhotos(p => [...p, r]); setErr(e => ({ ...e, items: undefined })); } } catch (e) { failed(e); } };

  const save = () => {
    if (saved.current) return; const e = { name: who.name.trim() ? undefined : L('නම දාන්න', 'Enter a name'), phone: who.phone.trim() && !normPhone(who.phone) ? L('අංකය හරිද බලන්න', 'Check this number') : undefined, items: items.length || photos.length ? undefined : L('බඩුවක් හෝ photo එකක් දාන්න', 'Add an item or a photo'), total: num(discount) > r2(items.reduce((a, i) => a + i.qty * i.price, 0) + num(delivery)) ? L('අඩු කරපු ගාන එකතුවට වඩා වැඩියි', 'The discount is more than the total') : undefined };
    setErr(e); const first = e.name || e.phone || e.items || e.total; if (first) { Keyboard.dismiss(); return toast(first); }
    const oid = old?.id ?? uid();
    if (!attempt(() => {
      const { customer: c, changed } = resolveCustomer({ ...who, address }); const latest = old && getSnap().data.order.find(o => o.id === old.id);
      const o: Order = { ...(latest ?? { no: nextNo(), status: 'new' as const, createdAt: Date.now() }), id: oid, kind: 'order', updatedAt: 0, customerId: c.id, name: who.name.trim(), phone: normPhone(who.phone), address: address.trim(), items, delivery: num(delivery), discount: num(discount), due, time, note: note.trim(), photos, rawText: raw };
      // The customer changed on an order that already has payments: the payments go with it.
      const moved = old && old.customerId !== c.id ? getSnap().data.payment.filter(p => p.orderId === old.id).map(p => ({ ...p, customerId: c.id })) : [];
      const adv = !old && num(advance) > 0 ? [{ id: uid(), kind: 'payment' as const, updatedAt: 0, customerId: c.id, orderId: oid, amount: num(advance), date: today(), method: 'cash' as const, createdAt: Date.now() }] : [];
      put(...(changed ? [c] : []), o, ...adv, ...moved);
    })) return;
    saved.current = true; success(); fresh.current.filter(p => !photos.includes(p)).forEach(deletePhoto); if (old) { old.photos.filter(p => !photos.includes(p)).forEach(deletePhoto); back(); } else router.replace(`/order/${oid}`);
  };

  return (
    <Page title={old ? L(`Order #${old.no}`, `Order #${old.no}`) : L('අලුත් order එකක්', 'New order')} closeIcon onBack={leave} footer={<Row style={{ gap: 14 }}><View style={{ flex: 1 }}><T v="xs" c="sub">{bal < total && bal > 0 ? L(`ඉතුරු ${rs(bal)}`, `${rs(bal)} left to pay`) : L('එකතුව', 'Total')}</T><T v="xl" w="b" n={1}>{rs(total)}</T></View><Btn id="save-order" title={L('Save කරන්න', 'Save')} icon="Check" onPress={save} style={{ minWidth: 168 }} /></Row>}>
      {!old ? <Row style={{ marginBottom: 18 }}>
        <Tap id="paste" onPress={() => router.push('/sheet/paste?into=edit')} style={{ flex: 1, backgroundColor: t.mint, borderRadius: 22, padding: 14 }}><Icon name="ClipboardText" size={29} color={t.onMint} weight="duotone" /><T w="b" c="onMint" style={{ marginTop: 7 }}>{L('Message එක paste', 'Paste message')}</T></Tap>
        <Tap id="photo" onPress={() => setCam(true)} style={{ flex: 1, backgroundColor: t.amberBg, borderRadius: 22, padding: 14 }}><Icon name="Camera" size={29} color={t.amber} weight="duotone" /><T w="b" c="amber" style={{ marginTop: 7 }}>{L('පොතේ photo එක', 'Photo of the book')}</T></Tap></Row> : null}
      <CustomerPick who={who} onChange={w => { dirty.current = true; setWho(w); if (w.address && !address) setAddress(w.address); }} error={err.name} phoneError={err.phone} />
      <Head right={<Btn id="add-line" small kind="soft" icon="Plus" title={L('බඩුවක්', 'Item')} onPress={() => setLines(l => [...l, line()])} />}>{L('මොනවද ඕන?', 'What do they want?')}</Head>
      {data.product.length ? <View style={{ marginBottom: 12 }}><Chips>{data.product.map(p => { const n = lines.find(l => l.productId === p.id); return <Tap key={p.id} id={`p-${p.name}`} label={p.name} onPress={() => add(p)} style={{ width: 112, backgroundColor: t.card, borderRadius: 22, borderWidth: 2, borderColor: n ? '#1CA873' : t.card }}><View style={{ padding: 9 }}><Thumb name={p.name} photo={p.photo} size={90} /><T v="sm" w="s" n={1} style={{ marginTop: 6 }}>{p.name}</T><T v="xs" c="sub">{rs(p.price)}</T></View></Tap>; })}</Chips></View> : null}
      {lines.map(l => { const p = data.product.find(x => x.id === l.productId); const have = p?.track ? r2((d.stock.get(p.id) || 0) + (old?.items.filter(i => i.productId === p.id).reduce((a, i) => a + i.qty, 0) || 0)) : null; return (
        <Card key={l.key} style={{ marginBottom: 10, padding: 12, gap: 10 }}>
          <Row><Field style={{ flex: 1 }} id="item-name" placeholder={L('බඩුවේ නම', 'Item name')} value={l.name} onChange={name => set(l.key, { name, productId: undefined })} /><IconBtn name="Trash" label={L('අයින් කරන්න', 'Remove')} size={44} bg={t.sunk} color={t.sub} weight="regular" onPress={() => { dirty.current = true; setLines(x => x.filter(i => i.key !== l.key)); }} /></Row>
          <Row><Row style={{ backgroundColor: t.sunk, borderRadius: 16, gap: 0, padding: 3 }}><IconBtn name="Minus" label={L('අඩු කරන්න', 'Less')} size={44} bg="transparent" onPress={() => bump(l, -1)} /><Field id="item-qty" style={{ width: 62 }} value={l.qty} keyboardType="decimal-pad" textAlign="center" selectTextOnFocus accessibilityLabel={L('ගණන', 'Quantity')} onChange={x => set(l.key, { qty: x.replace(/[^\d.]/g, '') })} /><IconBtn name="Plus" label={L('වැඩි කරන්න', 'More')} size={44} bg="transparent" onPress={() => bump(l, 1)} /></Row><MoneyField id="item-price" style={{ flex: 1 }} value={l.price} placeholder={L('එකක ගාන', 'Price each')} accessibilityLabel={L('එකක ගාන', 'Price each')} onChange={price => set(l.key, { price })} /></Row>
          {have != null && num(l.qty) > have ? <T v="sm" w="m" c="coral">{L(`Stock එකේ තියෙන්නේ ${qtyText(have)}ක් විතරයි`, `Only ${qtyText(have)} in stock`)}</T> : null}
          {l.productId ? null : l.showCost || l.cost ? <MoneyField label={L('ඔයාට එකකට ගිය ගාන (ලාභය බලන්න)', 'What one costs you (for profit)')} value={l.cost} onChange={cost => set(l.key, { cost, showCost: true })} /> : l.name.trim() ? <Pressable onPress={() => set(l.key, { showCost: true })} style={{ paddingVertical: 6, paddingHorizontal: 4 }}><T v="sm" w="s" c="green">{L('+ ගිය ගාන දාන්න', '+ Add your cost')}</T></Pressable> : null}
        </Card>); })}
      {err.items ? <T v="sm" w="m" c="coral">{err.items}</T> : null}
      {photos.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>{photos.map(p => <View key={p}><Image source={{ uri: photoUri(p) }} style={{ width: 104, height: 104, borderRadius: 22, backgroundColor: t.sunk }} contentFit="cover" /><View style={{ position: 'absolute', right: 5, top: 5 }}><IconBtn name="X" label={L('Photo එක අයින් කරන්න', 'Remove photo')} size={36} onPress={() => { dirty.current = true; setPhotos(x => x.filter(y => y !== p)); }} /></View></View>)}</View> : null}
      <Head>{L('කවද්ද දෙන්න ඕන?', 'When is it due?')}</Head><DatePick value={due} onChange={ch(setDue)} /><View style={{ flexDirection: 'row', marginTop: 9 }}><TimePick value={time} onChange={ch(setTime)} /></View>
      <Head>{L('සල්ලි', 'Money')}</Head>
      {old ? null : <MoneyField id="advance" label={L('දැන් ලැබුණ advance එක (Rs)', 'Advance received now (Rs)')} value={advance} onChange={ch(setAdvance)} />}
      <Row style={{ marginTop: old ? 0 : 14, alignItems: 'flex-start' }}><MoneyField id="delivery" style={{ flex: 1 }} label="Delivery (Rs)" value={delivery} onChange={ch(setDelivery)} /><MoneyField id="discount" style={{ flex: 1 }} label={L('අඩු කළ ගාන (Rs)', 'Discount (Rs)')} value={discount} error={err.total} onChange={ch(setDiscount)} /></Row>
      <Head>{L('යවන තැන සහ සටහන්', 'Address and notes')}</Head>
      <Field id="address" multiline label={L('ලිපිනය', 'Address')} value={address} onChange={ch(setAddress)} hint={L('ගෙනියන්න එනවා නම් හිස්ව තියන්න', 'Leave empty if they will pick it up')} /><Field id="note" style={{ marginTop: 14 }} multiline label={L('සටහන', 'Note')} value={note} onChange={ch(setNote)} placeholder={L('උදා: කේක් එකේ නම, මිනුම්, පාට', 'e.g. name on the cake, sizes, colour')} />
      {old ? <Btn style={{ marginTop: 16 }} kind="plain" icon="Camera" title={L('Photo එකක් අමුණන්න', 'Attach a photo')} onPress={() => setCam(true)} /> : null}
      <Sheet open={cam} onClose={() => setCam(false)} title={L('Photo එක', 'Photo')}><View style={{ gap: 10 }}><Btn title={L('දැන් ගන්න', 'Take one now')} icon="Camera" onPress={() => photo('camera')} /><Btn title={L('Gallery එකෙන්', 'Choose from gallery')} icon="Images" kind="plain" onPress={() => photo('library')} /></View></Sheet>
    </Page>);
}
