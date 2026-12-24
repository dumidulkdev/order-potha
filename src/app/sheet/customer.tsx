import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { attempt, back, Btn, Field, SheetPage } from '../../ui/kit';
import { getSnap, L, put } from '../../store';
import { findCustomerByPhone, normPhone, showPhone } from '../../lib/core';
import { success } from '../../services';

export default function CustomerSheet() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { data } = getSnap(); const c = data.customer.find(x => x.id === id); const [name, setName] = useState(c?.name ?? ''); const [phone, setPhone] = useState(showPhone(c?.phone ?? '')); const [address, setAddress] = useState(c?.address ?? ''); const [note, setNote] = useState(c?.note ?? ''); const [e, setE] = useState<{ n?: string; p?: string }>({});
  if (!c) return null;
  const save = () => {
    const other = findCustomerByPhone(data.customer, phone); const er = { n: name.trim() ? undefined : L('නම දාන්න', 'Enter a name'), p: other && other.id !== c.id ? L(`මේ අංකය ${other.name}ගේ`, `This number belongs to ${other.name}`) : phone.trim() && !normPhone(phone) ? L('අංකය හරිද බලන්න', 'Check this number') : undefined }; setE(er); if (er.n || er.p) return;
    // Open orders follow the corrected details; finished ones stay as they were.
    const open = data.order.filter(o => o.customerId === c.id && (o.status === 'new' || o.status === 'ready')).map(o => ({ ...o, name: name.trim(), phone: normPhone(phone) }));
    if (attempt(() => put({ ...c, name: name.trim(), phone: normPhone(phone), address: address.trim(), note: note.trim() }, ...open))) { success(); back(); }
  };
  return <SheetPage title={L('විස්තර වෙනස් කරන්න', 'Edit customer')}><View style={{ gap: 14 }}><Field label={L('නම', 'Name')} value={name} onChange={setName} error={e.n} /><Field label={L('Phone අංකය', 'Phone number')} keyboardType="phone-pad" value={phone} onChange={setPhone} error={e.p} /><Field label={L('ලිපිනය', 'Address')} multiline value={address} onChange={setAddress} /><Field label={L('සටහන', 'Note')} value={note} onChange={setNote} /><Btn id="save" title={L('Save කරන්න', 'Save')} onPress={save} /></View></SheetPage>;
}
