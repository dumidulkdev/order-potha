import React from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Card, Row, T, Tap } from '../../ui/kit';
import { HeroBg } from '../../ui/parts';
import { Icon, type IconName } from '../../ui/Icon';
import { font, useTheme } from '../../ui/theme';
import { L, useStore } from '../../store';
import { fmtDay, dayOf } from '../../lib/dates';
import { showPhone } from '../../lib/core';

export default function Shop() {
  const t = useTheme(); const i = useSafeAreaInsets(); const { width } = useWindowDimensions(); const { data, s, d } = useStore(); const low = data.product.filter(p => p.track && (d.stock.get(p.id) || 0) <= p.low).length;
  const link = (id: string, icon: IconName, title: string, sub: string, to: string, badge?: number) => <Tap id={id} onPress={() => router.push(to)} style={{ paddingVertical: 13 }}><Row style={{ gap: 14 }}><View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: t.mint, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={25} color={t.onMint} weight="duotone" /></View><View style={{ flex: 1 }}><T w="b">{title}</T><T v="sm" c="sub" n={1}>{sub}</T></View>{badge ? <View style={{ minWidth: 26, height: 26, borderRadius: 13, backgroundColor: '#C93A17', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 }}><Text style={{ color: '#fff', fontFamily: font.b, fontSize: 13, lineHeight: 19 }}>{badge}</Text></View> : null}<Icon name="CaretRight" size={18} color={t.faint} weight="bold" /></Row></Tap>;
  const stat = (n: number, title: string) => <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ color: '#fff', fontFamily: font.b, fontSize: 21, lineHeight: 30 }}>{n}</Text><Text style={{ color: '#A9E5C5', fontFamily: font.m, fontSize: 12.5, lineHeight: 19 }}>{title}</Text></View>;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: i.top + 12, paddingHorizontal: 18, paddingBottom: i.bottom + 128 }}>
      <View style={{ height: 204, borderRadius: 32, overflow: 'hidden', padding: 20, justifyContent: 'space-between' }}><HeroBg w={width - 36} h={204} a="#10231C" b="#0E5A41" />
        <Row style={{ gap: 14 }}><View style={{ width: 60, height: 60, borderRadius: 21, backgroundColor: '#1CA873', alignItems: 'center', justifyContent: 'center' }}><Icon name="Storefront" size={32} color="#fff" weight="duotone" /></View><View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: '#fff', fontFamily: font.b, fontSize: 21, lineHeight: 31 }}>{s.shop || L('මගේ කඩේ', 'My shop')}</Text><Text numberOfLines={1} style={{ color: '#A9E5C5', fontFamily: font.m, fontSize: 14, lineHeight: 21 }}>{s.phone ? showPhone(s.phone) : L('Phone අංකය settings වලින් දාන්න', 'Add your phone in settings')}</Text></View></Row>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, paddingVertical: 11 }}>{stat(data.order.length, 'Orders')}{stat(data.customer.length, L('පාරිභෝගිකයෝ', 'Customers'))}{stat(data.product.length, L('බඩු', 'Products'))}</View></View>
      <Card style={{ marginTop: 14, paddingVertical: 5 }}>
        {link('go-products', 'Package', L('බඩු සහ stock', 'Products and stock'), low ? L(`බඩු ${low}ක stock අඩුයි`, `${low} running low`) : L('මිල, වියදම, ඉතුරු ගණන', 'Price, cost and what is left'), '/products', low)}
        {link('go-customers', 'Users', L('පාරිභෝගිකයෝ', 'Customers'), L('කලින් orders, ණය, phone අංක', 'Past orders, debts, phone numbers'), '/customers')}
        {link('go-settings', 'GearSix', L('Settings සහ backup', 'Settings and backup'), s.lastBackup ? L(`අන්තිම backup එක ${fmtDay(dayOf(s.lastBackup), 'si')}`, `Last backup ${fmtDay(dayOf(s.lastBackup), 'en')}`) : L('තවම backup එකක් නෑ', 'No backup yet'), '/settings')}
      </Card>
    </ScrollView>);
}
