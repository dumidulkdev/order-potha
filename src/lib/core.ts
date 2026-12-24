import type { Data, Order, Payment, Status, Settings, Customer } from './types';
import { addDays, addMonths, daysBetween, fmtDay, fmtTime, monthOf, toDate, isTime, dayOf, type Lang } from './dates';

export const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const num = (s: string) => { const n = parseFloat(String(s).replace(/[^\d.]/g, '')); return Number.isFinite(n) ? r2(n) : 0; };
export const rs = (n: number) => {
  const v = r2(Math.abs(n)); const [i, d] = v.toFixed(2).split('.');
  return `${n < 0 && v ? '-' : ''}Rs ${i.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${d === '00' ? '' : '.' + d}`;
};
export const qtyText = (q: number) => String(r2(q));

/** Sri Lankan numbers become 94XXXXXXXXX. Foreign numbers keep their digits. '' when it isn't a phone number. */
export const normPhone = (s: string) => {
  let d = (s || '').replace(/[^\d+]/g, ''); const plus = d.startsWith('+'); d = d.replace(/\D/g, '');
  if (d.startsWith('0094')) d = d.slice(2);
  if (/^940\d{9}$/.test(d)) d = '94' + d.slice(3);
  if (/^94[1-9]\d{8}$/.test(d)) return d;
  if (/^0[1-9]\d{8}$/.test(d)) return '94' + d.slice(1);
  if (/^7\d{8}$/.test(d)) return '94' + d;
  return plus && d.length >= 8 && d.length <= 15 ? d : '';
};
export const showPhone = (s: string) => { const n = normPhone(s); return /^94\d{9}$/.test(n) ? `0${n.slice(2, 4)} ${n.slice(4, 7)} ${n.slice(7)}` : s; };

export const isClosed = (s: Status) => s === 'cancelled' || s === 'returned';
export const isOpen = (s: Status) => s === 'new' || s === 'ready';
export const itemsTotal = (o: Pick<Order, 'items'>) => r2(o.items.reduce((a, i) => a + r2(i.qty * i.price), 0));
export const orderTotal = (o: Pick<Order, 'items' | 'delivery' | 'discount'>) => Math.max(0, r2(itemsTotal(o) + (o.delivery || 0) - (o.discount || 0)));

export interface Derived {
  paid: Map<string, number>;          // orderId -> money received
  stock: Map<string, number>;         // productId -> left on the shelf
  debt: Map<string, number>;          // customerId -> owed for things already handed over + debt book lines
  creditBal: Map<string, number>;     // customerId -> debt book lines still unpaid
  coming: Map<string, number>;        // customerId -> still to collect on orders not handed over yet
  toRefund: Map<string, number>;      // customerId -> money kept from cancelled orders
  totalDebt: number; totalCod: number; totalComing: number;
}
export const balanceOf = (o: Order, d: Derived) => r2((isClosed(o.status) ? 0 : orderTotal(o)) - (d.paid.get(o.id) || 0));

export function derive(data: Data): Derived {
  const add = (m: Map<string, number>, k: string, v: number) => m.set(k, r2((m.get(k) || 0) + v));
  const d: Derived = { paid: new Map(), stock: new Map(), debt: new Map(), creditBal: new Map(), coming: new Map(), toRefund: new Map(), totalDebt: 0, totalCod: 0, totalComing: 0 };
  const orderIds = new Set(data.order.map(o => o.id));
  for (const p of data.payment) if (p.orderId && orderIds.has(p.orderId)) add(d.paid, p.orderId, p.amount); else add(d.creditBal, p.customerId, -p.amount);
  for (const c of data.credit) add(d.creditBal, c.customerId, c.amount);
  for (const [k, v] of d.creditBal) add(d.debt, k, v);
  for (const s of data.stock) add(d.stock, s.productId, s.delta);
  for (const o of data.order) {
    const b = balanceOf(o, d);
    if (isClosed(o.status)) { if (b < 0) add(d.toRefund, o.customerId, -b); continue; }
    for (const i of o.items) if (i.productId) add(d.stock, i.productId, -i.qty);
    if (o.status === 'done') add(d.debt, o.customerId, b);
    else { add(d.coming, o.customerId, b); if (o.status === 'sent') d.totalCod = r2(d.totalCod + Math.max(0, b)); else d.totalComing = r2(d.totalComing + Math.max(0, b)); }
  }
  for (const v of d.debt.values()) if (v > 0) d.totalDebt = r2(d.totalDebt + v);
  return d;
}

/** Splits money a customer hands over: oldest delivered orders first, then the debt book, then orders still open. */
export function allocate(data: Data, d: Derived, customerId: string, amount: number): { orderId?: string; amount: number }[] {
  const out: { orderId?: string; amount: number }[] = []; let left = r2(amount);
  const rank = (s: Status) => (s === 'done' ? 0 : s === 'sent' ? 2 : 3);
  const mine = data.order.filter(o => o.customerId === customerId && !isClosed(o.status) && balanceOf(o, d) > 0)
    .sort((a, b) => rank(a.status) - rank(b.status) || (a.due < b.due ? -1 : a.due > b.due ? 1 : a.no - b.no));
  const pay = (o: Order) => { const x = Math.min(left, balanceOf(o, d)); if (x > 0) { out.push({ orderId: o.id, amount: r2(x) }); left = r2(left - x); } };
  mine.filter(o => o.status === 'done').forEach(pay);
  const book = Math.min(left, Math.max(0, d.creditBal.get(customerId) || 0));
  let loose = 0; if (book > 0) { loose = book; left = r2(left - book); }
  mine.filter(o => o.status !== 'done').forEach(pay);
  loose = r2(loose + left);
  if (loose > 0) out.push({ amount: loose });
  return out;
}

export const nextStatus = (o: Order): Status | null => (o.status === 'new' ? 'ready' : o.status === 'ready' ? (o.address ? 'sent' : 'done') : o.status === 'sent' ? 'done' : null);

export interface Report { sales: number; cost: number; otherIn: number; out: number; profit: number; cashIn: number; count: number; missingCost: string[]; top: { name: string; qty: number; amount: number }[]; byCat: { name: string; amount: number }[] }
/** Profit for a month. Sales count on the day the order is handed over; courier charges pass through and are left out. */
export function report(data: Data, month: string): Report {
  let sales = 0, cost = 0, otherIn = 0, out = 0, cashIn = 0, count = 0; const missing = new Set<string>();
  const top = new Map<string, { name: string; qty: number; amount: number }>(); const cat = new Map<string, number>();
  for (const o of data.order) {
    if (o.status !== 'done' || monthOf(o.doneOn || o.due) !== month) continue;
    count++; sales += Math.max(0, itemsTotal(o) - (o.discount || 0));
    for (const i of o.items) {
      if (i.cost == null) missing.add(i.name); else cost += i.qty * i.cost;
      const k = i.productId || i.name.trim().toLowerCase(); const t = top.get(k) || { name: i.name, qty: 0, amount: 0 };
      t.qty = r2(t.qty + i.qty); t.amount = r2(t.amount + i.qty * i.price); top.set(k, t);
    }
  }
  for (const m of data.money) if (monthOf(m.date) === month) { if (m.dir === 'in') otherIn += m.amount; else { out += m.amount; cat.set(m.category, r2((cat.get(m.category) || 0) + m.amount)); } }
  for (const p of data.payment) if (monthOf(p.date) === month) cashIn += p.amount;
  return {
    sales: r2(sales), cost: r2(cost), otherIn: r2(otherIn), out: r2(out), profit: r2(sales - cost + otherIn - out), cashIn: r2(cashIn + otherIn), count,
    missingCost: [...missing], top: [...top.values()].sort((a, b) => b.amount - a.amount).slice(0, 5),
    byCat: [...cat].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
  };
}
export const lastMonths = (month: string, n: number) => Array.from({ length: n }, (_, i) => addMonths(month, i - n + 1));

export const sortByDue = (a: Order, b: Order) => (a.due !== b.due ? (a.due < b.due ? -1 : 1) : (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : a.no - b.no);
export const itemsLine = (o: Pick<Order, 'items'>) => o.items.map(i => (i.qty === 1 ? i.name : `${i.name} × ${qtyText(i.qty)}`)).join(', ');
export const searchOrders = (list: Order[], q: string) => {
  const s = q.trim().toLowerCase(); if (!s) return list; const digits = s.replace(/\D/g, '').replace(/^0/, '');
  return list.filter(o => [o.name, o.address, o.note, itemsLine(o)].some(x => x.toLowerCase().includes(s)) || (digits.length > 0 && /^[#\d\s+-]+$/.test(s) && (String(o.no) === digits || (digits.length > 2 && o.phone.includes(digits)))));
};
export const findCustomerByPhone = (list: Customer[], phone: string) => { const n = normPhone(phone); return n ? list.find(c => normPhone(c.phone) === n) : undefined; };

export interface Reminder { at: number; title: string; body: string; orderId?: string }
/** The phone notifications to have queued, given what is in the book right now. */
export function planReminders(data: Data, s: Settings, now: number, days = 40, cap = 60): Reminder[] {
  if (!s.remind) return []; const si = s.lang === 'si'; const l: Lang = s.lang; const out: Reminder[] = []; const today = dayOf(now);
  const open = data.order.filter(o => isOpen(o.status)).sort(sortByDue); if (!open.length) return [];
  const names = (x: Order[]) => x.slice(0, 3).map(o => `${o.name}${o.time ? ` (${fmtTime(o.time, l)})` : ''}`).join(', ') + (x.length > 3 ? (si ? ` සහ තව ${x.length - 3}` : ` and ${x.length - 3} more`) : '');
  for (let i = 0; i <= days; i++) {
    const day = addDays(today, i); const due = open.filter(o => o.due === day); const late = open.filter(o => o.due < day && daysBetween(o.due, day) <= 3);
    if ((due.length || late.length) && isTime(s.morning)) {
      const t = due.length ? (si ? `අද දෙන්න orders ${due.length}ක්` : `${due.length} order${due.length > 1 ? 's' : ''} due today`) : (si ? `Orders ${late.length}ක් පරක්කුයි` : `${late.length} order${late.length > 1 ? 's' : ''} late`);
      out.push({ at: toDate(day, s.morning).getTime(), title: t, body: names(due.length ? due : late) + (due.length && late.length ? (si ? ` · පරක්කු ${late.length}ක්` : ` · ${late.length} late`) : '') });
    }
    const next = open.filter(o => o.due === addDays(day, 1));
    if (next.length && isTime(s.evening)) out.push({ at: toDate(day, s.evening).getTime(), title: si ? `හෙට orders ${next.length}ක්` : `${next.length} order${next.length > 1 ? 's' : ''} tomorrow`, body: names(next) });
    for (const o of due) if (isTime(o.time)) out.push({ at: toDate(day, o.time).getTime() - 2 * 36e5, title: si ? `${fmtTime(o.time, l)}ට: ${o.name}` : `${fmtTime(o.time, l)}: ${o.name}`, body: itemsLine(o), orderId: o.id });
  }
  return out.filter(r => r.at > now + 5000).sort((a, b) => a.at - b.at).slice(0, cap);
}

export type MsgKind = 'bill' | 'ready' | 'sent' | 'remind';
export function message(kind: MsgKind, o: Order, d: Derived, s: Settings): string {
  const si = s.lang === 'si'; const bal = balanceOf(o, d); const paid = d.paid.get(o.id) || 0; const L = (a: string, b: string) => (si ? a : b);
  const hi = L(`ආයුබෝවන් ${o.name},`, `Hello ${o.name},`); const sign = s.shop ? `\n\n${s.shop}` : ''; const bank = bal > 0 && s.bank.trim() ? `\n\n${L('බැංකු විස්තර', 'Bank details')}:\n${s.bank.trim()}` : '';
  if (kind === 'ready') return `${hi}\n${L('ඔබේ order එක ලෑස්තියි', 'Your order is ready')} (#${o.no}): ${itemsLine(o)}.${bal > 0 ? `\n${L('ගෙවන්න ඉතුරු', 'Balance')}: ${rs(bal)}` : ''}${bank}${sign}`;
  if (kind === 'sent') return `${hi}\n${L('ඔබේ order එක යැව්වා', 'Your order is on its way')} (#${o.no}): ${itemsLine(o)}.${bal > 0 ? `\n${L('ලැබුණාම ගෙවන්න', 'Pay on delivery')}: ${rs(bal)}` : ''}${sign}`;
  if (kind === 'remind') return `${hi}\n${L(`${fmtDay(o.due, 'si')} order එකේ (#${o.no}) ඉතුරු ${rs(bal)} තවම ගෙවලා නෑ. පුළුවන් ඉක්මනින් ගෙවනවද?`, `There is ${rs(bal)} left to pay on your ${fmtDay(o.due, 'en')} order (#${o.no}). Could you settle it when you can?`)}${bank}${sign}`;
  const lines = o.items.map(i => `• ${i.name} × ${qtyText(i.qty)} = ${rs(r2(i.qty * i.price))}`);
  if (o.delivery) lines.push(`• ${L('Delivery', 'Delivery')} = ${rs(o.delivery)}`); if (o.discount) lines.push(`• ${L('අඩු කළා', 'Discount')} = -${rs(o.discount)}`);
  return `${s.shop ? `*${s.shop}*\n` : ''}${L('බිල', 'Bill')} #${o.no} · ${o.name}\n\n${lines.join('\n')}\n\n*${L('එකතුව', 'Total')}: ${rs(orderTotal(o))}*${paid ? `\n${L('ගෙව්වා', 'Paid')}: ${rs(paid)}` : ''}${bal > 0 ? `\n${L('ඉතුරු', 'Balance')}: ${rs(bal)}` : ''}\n${L('දෙන දවස', 'Due')}: ${fmtDay(o.due, s.lang)}${o.time ? ` ${fmtTime(o.time, s.lang)}` : ''}${bank}`;
}
export function debtMessage(name: string, amount: number, s: Settings) {
  const si = s.lang === 'si'; const bank = s.bank.trim() ? `\n\n${si ? 'බැංකු විස්තර' : 'Bank details'}:\n${s.bank.trim()}` : '';
  return `${si ? `ආයුබෝවන් ${name},\nඔබේ ගිණුමේ ගෙවන්න ඉතුරු ${rs(amount)} තියෙනවා. පුළුවන් ඉක්මනින් ගෙවනවද?` : `Hello ${name},\nYou have ${rs(amount)} left to pay. Could you settle it when you can?`}${bank}${s.shop ? `\n\n${s.shop}` : ''}`;
}

const cell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function ordersCsv(data: Data, d: Derived) {
  const head = ['No', 'Due', 'Time', 'Status', 'Name', 'Phone', 'Address', 'Items', 'Delivery', 'Discount', 'Total', 'Paid', 'Balance', 'Note'];
  const rows = [...data.order].sort((a, b) => a.no - b.no).map(o => [o.no, o.due, o.time, o.status, o.name, showPhone(o.phone), o.address, itemsLine(o), o.delivery, o.discount, orderTotal(o), d.paid.get(o.id) || 0, balanceOf(o, d), o.note]);
  return '\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
}
export type NewPayment = Omit<Payment, 'updatedAt'>;
