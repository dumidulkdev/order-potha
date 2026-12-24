import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ask, attempt, back, Btn, Card, failed, Field, MoneyField, Page, Row, T, Tap, Thumb, toast, Toggle, IconBtn } from '../../ui/kit';
import { getSnap, L, put, remove, uid, useStore } from '../../store';
import { num, qtyText, rs } from '../../lib/core';
import { addPhoto, deletePhoto, success } from '../../services';
import { today } from '../../actions';
import type { Product } from '../../lib/types';

export default function ProductPage() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { d } = useStore(); const [old] = useState(() => getSnap().data.product.find(p => p.id === id)); const [name, setName] = useState(old?.name ?? ''); const [price, setPrice] = useState(old?.price ? String(old.price) : ''); const [cost, setCost] = useState(old?.cost == null ? '' : String(old.cost)); const [track, setTrack] = useState(old?.track ?? false); const [low, setLow] = useState(String(old?.low ?? 3)); const [count, setCount] = useState(''); const [photo, setPhoto] = useState(old?.photo); const [err, setErr] = useState<string>();
  const pick = async (f: 'camera' | 'library') => { try { const r = await addPhoto(f, 800); if (r === 'denied') toast(L('Camera එකට ඉඩ දෙන්න: phone Settings > Apps', 'Allow the camera in phone Settings > Apps')); else if (r) setPhoto(r); } catch (e) { failed(e); } };
  const save = () => {
    const n = name.trim(); if (!n) return setErr(L('නම දාන්න', 'Enter a name')); if (getSnap().data.product.some(p => p.id !== old?.id && p.name.toLowerCase() === n.toLowerCase())) return setErr(L('මේ නමින් එකක් තියෙනවා', 'You already have one with this name'));
    const p: Product = { id: old?.id ?? uid(), kind: 'product', updatedAt: 0, name: n, price: num(price), cost: cost.trim() ? num(cost) : null, track, low: num(low), photo };
    // Orders written before the count started must not eat into it, so the first count sets the shelf to exactly this number.
    const first = track && !old?.track; const delta = num(count) - (getSnap().d.stock.get(p.id) || 0);
    if (attempt(() => put(p, ...(first && delta ? [{ id: uid(), kind: 'stock' as const, updatedAt: 0, productId: p.id, delta, note: 'set', date: today(), createdAt: Date.now() }] : [])))) { if (old?.photo && old.photo !== photo) deletePhoto(old.photo); success(); back(); }
  };
  const profit = num(price) - num(cost);
  return (
    <Page title={old ? old.name : L('අලුත් බඩුවක්', 'New product')} right={old ? <IconBtn name="Trash" label={L('මකන්න', 'Delete')} onPress={() => ask({ title: L(`${old.name} මකන්නද?`, `Delete ${old.name}?`), text: L('පරණ orders වල නම සහ ගාන එහෙම්ම තියෙනවා.', 'Past orders keep its name and price.'), yes: L('මකන්න', 'Delete'), danger: true, onYes: () => { if (attempt(() => remove(old))) back(); } })} /> : undefined} footer={<Btn id="save" title={L('Save කරන්න', 'Save')} icon="Check" onPress={save} />}>
      <Row style={{ gap: 16, marginBottom: 18 }}><Tap label={L('Photo එක', 'Photo')} onPress={() => pick('library')}><Thumb photo={photo} size={112} icon="Images" /></Tap><View style={{ flex: 1, gap: 8 }}><Btn small id="camera" kind="plain" icon="Camera" title={L('Photo එකක් ගන්න', 'Take a photo')} onPress={() => pick('camera')} /><Btn small id="gallery" kind="plain" icon="Images" title={L('Gallery එකෙන්', 'From gallery')} onPress={() => pick('library')} /></View></Row>
      <View style={{ gap: 14 }}><Field id="pname" label={L('නම', 'Name')} value={name} error={err} onChange={x => { setName(x); setErr(undefined); }} />
        <Row style={{ alignItems: 'flex-start' }}><MoneyField id="price" style={{ flex: 1 }} label={L('විකුණන ගාන', 'Selling price')} value={price} onChange={setPrice} /><MoneyField id="cost" style={{ flex: 1 }} label={L('ඔයාට ගිය ගාන', 'What it costs you')} value={cost} onChange={setCost} /></Row>
        {cost && price ? <T v="sm" w="m" c={profit < 0 ? 'coral' : 'green'}>{profit < 0 ? L(`එකකින් ${rs(-profit)} පාඩුයි`, `You lose ${rs(-profit)} on each`) : L(`එකකින් ලාභය ${rs(profit)}`, `${rs(profit)} profit on each`)}</T> : <T v="sm" c="sub">{L('ගිය ගාන දැම්මොත් හරියටම ලාභය පෙන්නනවා.', 'Add your cost and the app can show your real profit.')}</T>}
        <Card><Row style={{ justifyContent: 'space-between' }}><View style={{ flex: 1 }}><T w="b">{L('Stock ගණන් තියාගන්න', 'Keep count of stock')}</T><T v="sm" c="sub">{L('Order වලට හදන ඒවාට මේක ඕන නෑ.', 'Not needed for things you make to order.')}</T></View><Toggle id="track" label={L('Stock ගණන් තියාගන්න', 'Keep count of stock')} on={track} onChange={setTrack} /></Row>
          {track ? <View style={{ marginTop: 14, gap: 12 }}>{old?.track ? <Row style={{ justifyContent: 'space-between' }}><T v="xl" w="b">{L(`${qtyText(d.stock.get(old.id) || 0)}ක් තියෙනවා`, `${qtyText(d.stock.get(old.id) || 0)} left`)}</T><Btn small id="stock-change" kind="soft" title={L('වෙනස් කරන්න', 'Change')} onPress={() => router.push(`/sheet/stock?product=${old.id}`)} /></Row> : <MoneyField id="count" label={L('දැන් තියෙන ගණන', 'How many you have now')} value={count} onChange={setCount} />}<MoneyField label={L('මේ ගණනට අඩු වුණොත් කියන්න', 'Warn me at this number')} value={low} onChange={setLow} /></View> : null}</Card></View>
    </Page>);
}
