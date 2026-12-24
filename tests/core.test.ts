import test from 'node:test'; import assert from 'node:assert/strict';
import * as c from '../src/lib/core'; import { parseMessage, findDate, findTime } from '../src/lib/parse'; import { defaultSettings, type Data, type Order } from '../src/lib/types'; import { relDay, addMonths, addDays } from '../src/lib/dates';
const T = '2026-12-25';
const order = (x: Partial<Order>): Order => ({ id: 'o' + (x.no ?? 1), kind: 'order', updatedAt: 1, no: 1, customerId: 'c1', name: 'නිමල්', phone: '94712345678', address: '', items: [{ name: 'Cake', qty: 1, price: 1000, cost: 400 }], delivery: 0, discount: 0, due: T, time: '', status: 'new', note: '', photos: [], createdAt: 1, ...x });
const data = (x: Partial<Data>): Data => ({ order: [], payment: [], customer: [], credit: [], product: [], stock: [], money: [], settings: defaultSettings, ...x });
const pay = (amount: number, orderId?: string, date = T) => ({ id: 'p' + Math.random(), kind: 'payment' as const, updatedAt: 1, customerId: 'c1', orderId, amount, date, method: 'cash' as const, createdAt: 1 });
const prod = (name: string, price: number) => ({ id: name, kind: 'product' as const, updatedAt: 1, name, price, cost: 100, track: true, low: 2 });

test('money', () => { assert.equal(c.rs(1234567.5), 'Rs 1,234,567.50'); assert.equal(c.rs(-20), '-Rs 20'); assert.equal(c.rs(0), 'Rs 0'); assert.equal(c.orderTotal(order({ items: [{ name: 'x', qty: 3, price: 0.1 }], delivery: 0.2 })), 0.5); assert.equal(c.num('1,250.50'), 1250.5); });
test('phones', () => { for (const p of ['0712345678', '071 234 5678', '+94 71 234 5678', '0094712345678', '712345678', '940712345678']) assert.equal(c.normPhone(p), '94712345678', p); assert.equal(c.normPhone('12345'), ''); assert.equal(c.normPhone('+971501234567'), '971501234567'); assert.equal(c.showPhone('94712345678'), '071 234 5678'); });
test('debt only counts what was handed over', () => {
  const d = c.derive(data({ order: [order({ no: 1, status: 'done' }), order({ no: 2, status: 'new' }), order({ no: 3, status: 'sent' })], payment: [pay(300, 'o1'), pay(100, 'o2')] }));
  assert.equal(d.debt.get('c1'), 700); assert.equal(d.totalComing, 900); assert.equal(d.totalCod, 1000); assert.equal(d.totalDebt, 700);
});
test('cancelled order: advance is to be refunded, stock comes back', () => {
  const it = [{ productId: 'k', name: 'k', qty: 2, price: 500 }]; const st = { id: 's', kind: 'stock' as const, updatedAt: 1, productId: 'k', delta: 10, note: '', date: T, createdAt: 1 };
  const live = data({ order: [order({ items: it })], stock: [st], payment: [pay(200, 'o1')] }); assert.equal(c.derive(live).stock.get('k'), 8);
  const dead = data({ ...live, order: [order({ items: it, status: 'cancelled' })] }); const d = c.derive(dead); assert.equal(d.stock.get('k'), 10); assert.equal(d.toRefund.get('c1'), 200); assert.equal(d.totalDebt, 0);
});
test('customer payment is split oldest first and never loses money', () => {
  const D = data({ order: [order({ no: 1, status: 'done', due: '2026-12-02' }), order({ no: 2, status: 'done', due: '2026-12-01' }), order({ no: 3, status: 'new' })], credit: [{ id: 'k', kind: 'credit', updatedAt: 1, customerId: 'c1', amount: 500, note: '', date: T, createdAt: 1 }] });
  const a = c.allocate(D, c.derive(D), 'c1', 2700); assert.deepEqual(a, [{ orderId: 'o2', amount: 1000 }, { orderId: 'o1', amount: 1000 }, { orderId: 'o3', amount: 200 }, { amount: 500 }]);
  const after = c.derive({ ...D, payment: a.map(x => pay(x.amount, x.orderId)) }); assert.equal(after.totalDebt, 0); assert.equal(after.totalComing, 800);
  assert.equal(c.allocate(D, c.derive(D), 'c1', 9999).reduce((s, x) => s + x.amount, 0), 9999);
});
test('payment of a deleted order stays with the customer', () => { const d = c.derive(data({ payment: [pay(300, 'gone')] })); assert.equal(d.debt.get('c1'), -300); assert.equal(d.totalDebt, 0); });
test('profit', () => {
  const m = (dir: 'in' | 'out', amount: number, date = T) => ({ id: Math.random() + '', kind: 'money' as const, updatedAt: 1, dir, amount, category: 'x', note: '', date, createdAt: 1 });
  const r = c.report(data({ order: [order({ no: 1, status: 'done', doneOn: T, delivery: 350, discount: 100 }), order({ no: 2, status: 'done', doneOn: '2026-11-30' }), order({ no: 3, status: 'sent' })], money: [m('out', 150), m('in', 50), m('out', 999, '2026-11-01')], payment: [pay(1250, 'o1')] }), '2026-12');
  assert.equal(r.sales, 900); assert.equal(r.cost, 400); assert.equal(r.profit, 400); assert.equal(r.count, 1); assert.equal(r.cashIn, 1300);
});
test('reminders', () => {
  const now = new Date(2026, 11, 25, 6, 0).getTime(); const s = { ...defaultSettings, lang: 'en' as const };
  const r = c.planReminders(data({ order: [order({ no: 1, time: '16:00' }), order({ no: 2, due: '2026-12-26' }), order({ no: 3, status: 'sent' })] }), s, now);
  const at = (x: number) => { const d = new Date(x); return `${d.getDate()} ${d.getHours()}:${d.getMinutes()}`; };
  assert.deepEqual(r.slice(0, 3).map(x => at(x.at) + ' ' + x.title), ['25 7:30 1 order due today', '25 14:0 4 pm: නිමල්', '25 19:0 1 order tomorrow']);
  assert.equal(at(r.at(-1)!.at), '29 7:30'); assert.equal(c.planReminders(data({ order: [order({})] }), { ...s, remind: false }, now).length, 0);
});
test('labelled message', () => {
  const p = parseMessage('Name: Kasun Perera\nAddress: No 12/3, Temple Road,\nMaharagama\nPhone: 077 123 4567\nItem: Chocolate Cake x 2, Cupcake - 12\nDate: 28/12 3pm\nadvance 1,000', [prod('Chocolate Cake', 2500)], T);
  assert.equal(p.name, 'Kasun Perera'); assert.equal(p.address, 'No 12/3, Temple Road, Maharagama'); assert.equal(p.phone, '94771234567'); assert.equal(p.due, '2026-12-28'); assert.equal(p.time, '15:00'); assert.equal(p.advance, 1000);
  assert.deepEqual(p.items.map(i => [i.name, i.qty, i.price]), [['Chocolate Cake', 2, 2500], ['Cupcake', 12, 0]]);
});
test('Sinhala message', () => {
  const p = parseMessage('නම: සඳුනි\nලිපිනය: 45/A ගාලු පාර\nමොරටුව\nදුරකථන අංකය: 0771234567\nඕන දවස: හෙට හවස 4', [], T);
  assert.deepEqual([p.name, p.address, p.phone, p.due, p.time], ['සඳුනි', '45/A ගාලු පාර, මොරටුව', '94771234567', '2026-12-26', '16:00']);
});
test('unlabelled message', () => {
  const p = parseMessage('Hi\nDilini Silva\n28/12 Lake Road\nKandy\n0711112222 / 0112223334\n2 x Candle 1500/=\nThanks', [], T);
  assert.equal(p.name, 'Dilini Silva'); assert.equal(p.address, '28/12 Lake Road, Kandy'); assert.equal(p.due, ''); assert.equal(p.phone, '94711112222'); assert.match(p.note, /0112223334/); assert.deepEqual([p.items[0].name, p.items[0].qty, p.items[0].price], ['Candle', 2, 1500]);
});
test('name does not eat words like "Noel" and total fills a single item', () => { const p = parseMessage('Noel Fernando\n0711112222\nItem: Gown\nTotal: Rs. 7,500', [], T); assert.equal(p.name, 'Noel Fernando'); assert.equal(p.items[0].price, 7500); });
test('dates and times', () => { assert.equal(findDate('Jan 5', T), '2027-01-05'); assert.equal(findDate('31/02', T), ''); assert.equal(findDate('friday', T), '2027-01-01'); assert.equal(findDate('දෙසැම්බර් 30', T), '2026-12-30'); assert.equal(findTime('උදේ 10'), '10:00'); assert.equal(findTime('දවල් 12'), '12:00'); assert.equal(findTime('9.30 am'), '09:30'); assert.equal(relDay('2026-12-23', T, 'en'), '2 days late'); assert.equal(addMonths('2026-12', 1), '2027-01'); assert.equal(addDays('2026-12-31', 1), '2027-01-01'); });
test('CSV is safe to open', () => { const D = data({ order: [order({ name: '=HYPERLINK("x")', note: 'a,b' })] }); const s = c.ordersCsv(D, c.derive(D)); assert.ok(s.includes(`"'=HYPERLINK(""x"")"`)); assert.ok(s.includes('"a,b"')); });
test('search', () => { const l = [order({ no: 12 }), order({ no: 3, name: 'Kasun', phone: '94771234567' })]; assert.equal(c.searchOrders(l, '12').length, 1); assert.equal(c.searchOrders(l, '077 123').length, 1); assert.equal(c.searchOrders(l, 'cake').length, 2); });
