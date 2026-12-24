import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Avatar, Field, Row, T } from './kit';
import { useTheme } from './theme';
import { getSnap, L, uid, useStore } from '../store';
import { findCustomerByPhone, normPhone, showPhone } from '../lib/core';
import type { Customer } from '../lib/types';

export interface Who { id?: string; name: string; phone: string; address?: string }
/** Same phone = same customer. A matching name alone is never merged: two people called Nimal must not share a debt. */
export function resolveCustomer(w: Who): { customer: Customer; changed: boolean } {
  const { data } = getSnap(); const phone = normPhone(w.phone) || w.phone.trim(); const byPhone = findCustomerByPhone(data.customer, w.phone); const picked = data.customer.find(c => c.id === w.id);
  const hit = byPhone ?? (picked && (!phone || !picked.phone || normPhone(picked.phone) === normPhone(phone)) ? picked : undefined);
  if (!hit) return { changed: true, customer: { id: uid(), kind: 'customer', updatedAt: 0, name: w.name.trim(), phone, address: (w.address ?? '').trim(), note: '' } };
  const next = { ...hit, phone: hit.phone || phone, address: (w.address ?? '').trim() || hit.address }; return { customer: next, changed: next.phone !== hit.phone || next.address !== hit.address };
}
export function CustomerPick({ who, onChange, fixed, error, phoneError }: { who: Who; onChange: (w: Who) => void; fixed?: boolean; error?: string; phoneError?: string }) {
  const t = useTheme(); const { data } = useStore(); const [open, setOpen] = useState(false); const q = who.name.trim().toLowerCase();
  const list = open && !who.id && q ? data.customer.filter(c => c.name.toLowerCase().includes(q)).slice(0, 4) : [];
  if (fixed) return <Row><Avatar name={who.name} /><View style={{ flex: 1 }}><T w="b">{who.name}</T>{who.phone ? <T v="sm" c="sub">{showPhone(who.phone)}</T> : null}</View></Row>;
  return (
    <View style={{ gap: 14 }}>
      <View><Field id="name" label={L('නම', 'Name')} value={who.name} error={error} autoCapitalize="words" onFocus={() => setOpen(true)} onChange={name => { setOpen(true); onChange({ ...who, id: undefined, name }); }} />
        {list.length ? <View style={{ backgroundColor: t.card, borderRadius: 18, marginTop: 6, paddingVertical: 5 }}>{list.map(c => <Pressable key={c.id} testID={`pick-${c.name}`} onPress={() => { setOpen(false); onChange({ id: c.id, name: c.name, phone: showPhone(c.phone), address: who.address || c.address }); }} style={{ paddingHorizontal: 13, paddingVertical: 9 }}><Row><Avatar name={c.name} size={36} /><View style={{ flex: 1 }}><T w="s" n={1}>{c.name}</T>{c.phone ? <T v="xs" c="sub">{showPhone(c.phone)}</T> : null}</View></Row></Pressable>)}</View> : null}</View>
      <Field id="phone" label={L('Phone අංකය', 'Phone number')} value={who.phone} error={phoneError} keyboardType="phone-pad" placeholder="071 234 5678" onChange={phone => onChange({ ...who, phone })} />
    </View>);
}
