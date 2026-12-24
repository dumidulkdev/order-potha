import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Empty, Page, Pill, Row, T, Thumb } from '../ui/kit';
import { L, useStore } from '../store';
import { qtyText, rs } from '../lib/core';
export default function Products() {
  const { data, d } = useStore(); const list = data.product;
  return (
    <Page title={L('බඩු සහ stock', 'Products and stock')} footer={<Btn id="add-product" icon="Plus" title={L('බඩුවක් දාන්න', 'Add a product')} onPress={() => router.push('/product/new')} />}>
      {!list.length ? <Empty icon="Package" title={L('විකුණන බඩු ටික දාන්න', 'Add what you sell')} text={L('ඊට පස්සේ order එකකට දාන්න ඕන තට්ටුවක් විතරයි.', 'Then adding one to an order is a single tap.')} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{list.map(p => { const n = d.stock.get(p.id) || 0; return <Card key={p.id} id={`prod-${p.name}`} onPress={() => router.push(`/product/${p.id}`)} style={{ width: '48%', flexGrow: 1, maxWidth: '49%', padding: 11 }}><View style={{ height: 118, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}><Thumb name={p.name} photo={p.photo} size={118} /></View><T w="b" n={1} style={{ marginTop: 9 }}>{p.name}</T><Row style={{ justifyContent: 'space-between', marginTop: 2 }}><T w="s" c="green">{rs(p.price)}</T>{p.track ? <Pill tone={n <= p.low ? 'coral' : 'gray'} text={L(`${qtyText(n)}ක්`, `${qtyText(n)} left`)} /> : null}</Row></Card>; })}</View>
    </Page>);
}
