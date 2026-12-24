import { router } from 'expo-router';
import type { Order, Payment, Status } from './lib/types';
import { getSnap, L, put, remove, uid } from './store';
import { balanceOf, isClosed, orderTotal, rs } from './lib/core';
import { dayOf } from './lib/dates';
import { ask, attempt, toast } from './ui/kit';
import { success } from './services';

export const statusName = (s: Status) => ({ new: L('ගත්තා', 'New'), ready: L('ලෑස්තියි', 'Ready'), sent: L('යැව්වා', 'Sent'), done: L('දුන්නා', 'Delivered'), cancelled: L('අවලංගුයි', 'Cancelled'), returned: L('ආපහු ආවා', 'Returned') })[s];
export const stepName = (s: Status) => ({ new: L('අලුත්', 'New'), ready: L('ලෑස්තියි', 'Mark ready'), sent: L('යැව්වා', 'Mark sent'), done: L('දුන්නා', 'Handed over'), cancelled: '', returned: '' })[s];
export const today = () => dayOf(Date.now());

function apply(o: Order, to: Status, pay?: Payment) {
  const next: Order = { ...o, status: to, doneOn: to === 'done' ? today() : undefined };
  if (!attempt(() => put(next, ...(pay ? [pay] : [])))) return;
  success();
  toast(`${o.name}: ${statusName(to)}`, () => attempt(() => { put(o); if (pay) remove(pay); }));
}
/** Moves an order along. Handing it over always asks about unpaid money, so it can't be forgotten. */
export function moveTo(order: Order, to: Status) {
  const { data, d } = getSnap(); const o = data.order.find(x => x.id === order.id) ?? order; const b = isClosed(o.status) ? 0 : balanceOf(o, d);
  if (to === 'done' && b > 0) return ask({
    title: L(`ඉතුරු ${rs(b)} ලැබුණද?`, `Did you get the ${rs(b)} balance?`), text: L('නෑ කිව්වොත් ඒ ගාන ණය පොතට යනවා.', "If not, it goes into the debt book."),
    yes: L('ඔව්, ලැබුණා', 'Yes, received'), no: L('නෑ, ණයට', 'No, on credit'),
    onYes: () => apply(o, to, { id: uid(), kind: 'payment', updatedAt: 0, customerId: o.customerId, orderId: o.id, amount: b, date: today(), method: o.status === 'sent' ? 'cod' : 'cash', createdAt: Date.now() }),
    onNo: () => apply(o, to),
  });
  if (to === 'done' && !orderTotal(o)) return ask({
    title: L('මේ order එකට ගාන දාලා නෑ', 'This order has no price'), text: L('ගාන නැතුව ලාභයට හෝ ණය පොතට එන්නේ නෑ.', "Without one it won't show in your profit or debt book."),
    yes: L('ගාන දාන්න', 'Add the price'), no: L('එහෙම්ම දුන්නා', 'Hand over anyway'), onYes: () => router.push(`/order/edit?id=${o.id}`), onNo: () => apply(o, to),
  });
  if (isClosed(to)) return ask({
    title: to === 'returned' ? L('Order එක ආපහු ආවද?', 'Did this order come back?') : L('Order එක අවලංගු කරනවද?', 'Cancel this order?'),
    text: L('බඩු ගණන ආපහු stock එකට එකතු වෙනවා.', 'The items go back into stock.') + ((d.paid.get(o.id) || 0) > 0 ? ' ' + L(`ගත්ත ${rs(d.paid.get(o.id)!)} ආපහු දෙන්න තියෙන විදිහට පෙන්නනවා.`, `The ${rs(d.paid.get(o.id)!)} you received will show as money to give back.`) : ''),
    yes: to === 'returned' ? L('ඔව්, ආපහු ආවා', 'Yes, it came back') : L('අවලංගු කරන්න', 'Cancel order'), no: L('නෑ', 'No'), danger: true, onYes: () => apply(o, to),
  });
  apply(o, to);
}
