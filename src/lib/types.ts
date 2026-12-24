/** Every record has these. `updatedAt` + `deleted` + `dirty` are what a later cloud sync needs. */
export interface Rec { id: string; kind: Kind; updatedAt: number; deleted?: boolean }
export type Kind = 'order' | 'payment' | 'customer' | 'credit' | 'product' | 'stock' | 'money' | 'settings';

export type Status = 'new' | 'ready' | 'sent' | 'done' | 'cancelled' | 'returned';
export interface Item { productId?: string; name: string; qty: number; price: number; cost?: number | null }

export interface Order extends Rec {
  kind: 'order'; no: number; customerId: string; name: string; phone: string; address: string;
  items: Item[]; delivery: number; discount: number; due: string; time: string; status: Status;
  note: string; photos: string[]; createdAt: number; doneOn?: string; rawText?: string;
}
export type Method = 'cash' | 'bank' | 'cod';
export interface Payment extends Rec { kind: 'payment'; customerId: string; orderId?: string; amount: number; date: string; method: Method; createdAt: number }
export interface Customer extends Rec { kind: 'customer'; name: string; phone: string; address: string; note: string }
/** Something written straight in the debt book, without an order. */
export interface Credit extends Rec { kind: 'credit'; customerId: string; amount: number; note: string; date: string; createdAt: number }
export interface Product extends Rec { kind: 'product'; name: string; price: number; cost: number | null; track: boolean; low: number; photo?: string }
export interface StockMove extends Rec { kind: 'stock'; productId: string; delta: number; note: string; date: string; createdAt: number }
export interface Money extends Rec { kind: 'money'; dir: 'in' | 'out'; amount: number; category: string; note: string; date: string; createdAt: number }
export interface Settings extends Rec {
  kind: 'settings'; shop: string; phone: string; bank: string; lang: 'si' | 'en'; theme: 'auto' | 'light' | 'dark';
  remind: boolean; morning: string; evening: string; lock: boolean; welcomed: boolean; lastBackup: number;
}
export type AnyRec = Order | Payment | Customer | Credit | Product | StockMove | Money | Settings;

export interface Data {
  order: Order[]; payment: Payment[]; customer: Customer[]; credit: Credit[]; product: Product[];
  stock: StockMove[]; money: Money[]; settings: Settings;
}
export const defaultSettings: Settings = {
  id: 'settings', kind: 'settings', updatedAt: 0, shop: '', phone: '', bank: '', lang: 'si', theme: 'auto',
  remind: true, morning: '07:30', evening: '19:00', lock: false, welcomed: false, lastBackup: 0,
};
