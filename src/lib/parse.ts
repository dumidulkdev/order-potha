import type { Item, Product } from './types';
import { normPhone, num, r2 } from './core';
import { addDays, dayOf, daysBetween, toDate } from './dates';

export interface Parsed { name: string; phone: string; address: string; items: Item[]; due: string; time: string; advance: number; total: number; note: string }

const LABEL: [keyof Parsed | 'item', RegExp][] = [
  ['name', /^(customer\s*name|full\s*name|name|nama|නම)\s*[:\-–=]\s*/i],
  ['phone', /^(phone|tel|telephone|mobile|contact|whatsapp|number|no|දුරකථන(?:\s*අංකය)?|අංකය|නම්බර්(?:\s*එක)?|ෆෝන්)(\s*(no|number|num))?\.?\s*\d?\s*[:\-–=]\s*(?=\+?[\d(])/i],
  ['address', /^(delivery\s*address|address|adress|addres|addr|lipinaya|ලිපිනය|ඇඩ්‍රස්(?:\s*එක)?)\s*[:\-–=]\s*/i],
  ['due', /^(date|due|need(ed)?\s*(by|on)|delivery\s*date|දිනය|දවස|ඕන\s*දවස)\s*[:\-–=]\s*/i],
  ['time', /^(time|වෙලාව)\s*[:\-–=]\s*/i],
  ['advance', /^(advance|paid|ඇඩ්වාන්ස්|අත්තිකාරම්)\s*[:\-–=]?\s*(?=(rs|රු|lkr)?\.?\s*\d)/i],
  ['total', /^(total|cod(\s*amount)?|amount|price|මුළු\s*ගාන|එකතුව|ගාන)\s*[:\-–=]?\s*(?=(rs|රු|lkr)?\.?\s*\d)/i],
  ['item', /^(items?|orders?|products?|බඩු|භාණ්ඩ|ඕඩර්(?:\s*එක)?)\s*[:\-–=]\s*/i],
  ['note', /^(note|remarks?|සටහන)\s*[:\-–=]\s*/i],
];
const ADDR = /(^|\s)(no\.?\s*\d|\d+\s*\/\s*\d*[a-z]?\b)|\b(road|rd|lane|street|st|mawatha|mw|para|gama|junction|place|avenue|flats?|apartments?|watta|watte)\b|(පාර|මාවත|පටුමග|හන්දිය|වීදිය|ගම|වත්ත)(\s|,|\.|$)/i;
const PHONE = /(?:\+|00)?\d[\d\s\-()]{7,16}\d/g;
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const SIMON = ['ජන', 'පෙබ', 'මාර්', 'අප්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝ', 'සැප්', 'ඔක්', 'නොවැ', 'දෙසැ'];
const DAYS: [RegExp, number][] = [[/\bsun(day)?\b|ඉරිදා/i, 0], [/\bmon(day)?\b|සඳුදා/i, 1], [/\btue(s|sday)?\b|අඟහරුවාදා/i, 2], [/\bwed(nesday)?\b|බදාදා/i, 3], [/\bthu(rs|rsday)?\b|බ්‍රහස්පතින්දා/i, 4], [/\bfri(day)?\b|සිකුරාදා/i, 5], [/\bsat(urday)?\b|සෙනසුරාදා/i, 6]];

export function findDate(s: string, today: string): string {
  if (/අනිද්දා|day after tomorrow|aniddha?/i.test(s)) return addDays(today, 2);
  if (/හෙට|tomorrow|\bheta\b/i.test(s)) return addDays(today, 1);
  if (/අද(?=\s|$|[,.])|\btoday\b|\bada\b/i.test(s)) return today;
  const mk = (y: number, m: number, d: number, fixed: boolean) => {
    const t = new Date(y, m - 1, d); if (t.getMonth() !== m - 1 || t.getDate() !== d) return '';
    if (!fixed && daysBetween(today, dayOf(t)) < -30) t.setFullYear(y + 1); return dayOf(t);
  };
  const ty = toDate(today).getFullYear();
  let m = s.match(/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/); if (m) return mk(+m[1], +m[2], +m[3], true);
  m = s.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](20\d\d|\d\d))?\b/); if (m) return mk(m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : ty, +m[2], +m[1], !!m[3]);
  m = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/i); if (m) return mk(ty, MON.indexOf(m[2].toLowerCase()) + 1, +m[1], false);
  m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})\b/i); if (m) return mk(ty, MON.indexOf(m[1].toLowerCase()) + 1, +m[2], false);
  for (let i = 0; i < 12; i++) { const x = s.match(new RegExp(`${SIMON[i]}[^\\s\\d]*\\s*(\\d{1,2})(?!\\d)`)); if (x) return mk(ty, i + 1, +x[1], false); }
  for (const [re, n] of DAYS) if (re.test(s)) { const k = (n - toDate(today).getDay() + 7) % 7 || 7; return addDays(today, k); }
  return '';
}
export function findTime(s: string): string {
  const f = (h: number, m: number) => (h < 24 && m < 60 ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` : '');
  let m = s.match(/\b(\d{1,2})(?:[:.](\d\d))?\s*(am|pm|a\.m|p\.m)\b/i); if (m && +m[1] >= 1 && +m[1] <= 12) return f((+m[1] % 12) + (/p/i.test(m[3]) ? 12 : 0), +(m[2] || 0));
  m = s.match(/(උදේ|දවල්|හවස|රෑ|\bude\b|\bhawasa?\b)\s*(\d{1,2})(?:[:.](\d\d))?/i);
  if (m && +m[2] >= 1 && +m[2] <= 12) { const am = /උදේ|ude/i.test(m[1]); const h = +m[2] % 12; const day = /දවල්/.test(m[1]); return f(am ? h : day && h >= 9 ? h : h + 12, +(m[3] || 0)); }
  m = s.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/); return m ? f(+m[1], +m[2]) : '';
}
const money = (s: string) => { const m = s.match(/\d[\d,]*(?:\.\d{1,2})?\s*k?\b/i); if (!m) return 0; const v = num(m[0]); return /k$/i.test(m[0].trim()) ? r2(v * 1000) : v; };
const PRICE = /(?:[-–=@:]\s*)?(?:(?:rs|lkr|රු)\.?\s*(\d[\d,]*(?:\.\d{1,2})?)(?:\s*\/[-=])?|(\d[\d,]*(?:\.\d{1,2})?)\s*\/[-=]|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs|රු)\b)/i;

function readItem(line: string, products: Product[]): Item | null {
  let s = line.replace(/^[\s•*\-–]+/, '').trim(); if (!s) return null; let price = 0;
  const p = s.match(PRICE); if (p) { price = num(p[1] || p[2] || p[3]); s = s.replace(p[0], ' ').trim(); }
  let qty = 0; let m = s.match(/^(\d+(?:\.\d+)?)\s*(?:[x×*]\s*|(?:pcs?|kg|packs?)\s+(?:of\s+)?|\s)(?=\D)/i); if (m) { qty = +m[1]; s = s.slice(m[0].length); }
  if (!qty) { m = s.match(/\s*(?:[x×*]\s*|[-–=]\s*)(\d+(?:\.\d+)?)\s*(?:pcs?|packs?)?\s*$/i) || s.match(/\s+(\d{1,3}(?:\.\d+)?)\s*(?:pcs?|packs?)?\s*$/i) || s.match(/\s+(\d+)ක්?\s*$/); if (m) { qty = +m[1]; s = s.slice(0, m.index); } }
  s = s.replace(/[\s,\-–:]+$/, '').trim(); if (!s) return null;
  const low = s.toLowerCase(); const hit = products.filter(x => x.name.trim()).sort((a, b) => b.name.length - a.name.length).find(x => low === x.name.toLowerCase() || low.includes(x.name.toLowerCase()));
  const n = qty > 0 ? qty : 1;
  return hit ? { productId: hit.id, name: hit.name, qty: n, price: price || hit.price, cost: hit.cost } : { name: s, qty: n, price, cost: null };
}

/** Reads a customer's message. It only fills in what it can recognise; the seller checks the form before saving. */
export function parseMessage(text: string, products: Product[], today: string): Parsed {
  const out: Parsed = { name: '', phone: '', address: '', items: [], due: '', time: '', advance: 0, total: 0, note: '' };
  const addr: string[] = [], rest: string[] = [], notes: string[] = []; let mode: 'address' | 'item' | '' = '';
  const lines = text.replace(/\u200e|\u200f/g, '').split(/\r?\n/).map(l => l.replace(/^\[[^\]]*\d[^\]]*\]\s*[^:]{1,40}:\s*/, '').replace(/\*/g, '').trim());
  for (const raw of lines) {
    if (!raw) { mode = ''; continue; }
    const hit = LABEL.find(([, re]) => re.test(raw)); const v = hit ? raw.replace(hit[1], '').trim() : raw;
    if (hit) {
      mode = ''; const k = hit[0];
      if (k === 'name') out.name = v; else if (k === 'address') { if (v) addr.push(v); mode = 'address'; }
      else if (k === 'due') { out.due = findDate(v, today); out.time = findTime(v) || out.time; if (!out.due) notes.push(raw); }
      else if (k === 'time') { out.time = findTime(v); if (!out.time) notes.push(raw); }
      else if (k === 'advance') out.advance = money(v); else if (k === 'total') out.total = money(v);
      else if (k === 'item') { v.split(/,(?!\d{3}\b)/).forEach(x => { const i = readItem(x, products); if (i) out.items.push(i); }); mode = 'item'; }
      else if (k === 'phone') { const ph = (v.match(PHONE) || []).map(normPhone).filter(Boolean); if (ph.length && !out.phone) out.phone = ph[0]; else notes.push(raw); }
      else notes.push(v);
      continue;
    }
    const phones = (raw.match(PHONE) || []).filter(x => normPhone(x));
    if (phones.length) {
      if (!out.phone) out.phone = normPhone(phones[0]); else if (normPhone(phones[0]) !== out.phone) notes.push(phones[0].trim());
      if (phones[1] && normPhone(phones[1]) !== out.phone) notes.push(phones[1].trim());
      const left = phones.reduce((a, x) => a.replace(x, ' '), raw).replace(/^[\s,:/\-–]+|[\s,:/\-–]+$/g, '').trim();
      if (left && !/^(tel|phone|mobile|contact|no|wa|whatsapp)\.?$/i.test(left)) rest.push(left); mode = ''; continue;
    }
    if (mode === 'address' && !PRICE.test(raw)) { addr.push(raw); continue; }
    if (mode === 'item') { const i = readItem(raw, products); if (i) out.items.push(i); continue; }
    rest.push(raw);
  }
  for (const l of rest) {
    const known = products.some(p => p.name.trim() && l.toLowerCase().includes(p.name.trim().toLowerCase()));
    const itemish = /^\d+(\.\d+)?\s*[x×*]\s*\D|\D\s*[x×*]\s*\d+\s*$/i.test(l) || PRICE.test(l);
    if (known || itemish) {
      l.split(/,(?!\d{3}\b)|\s\+\s/).forEach(x => { const i = readItem(x, products); if (i) out.items.push(i); });
      const d = findDate(l, today); if (d && known && !out.due) out.due = d; continue;
    }
    if (ADDR.test(l)) { addr.push(l); continue; }
    const d = findDate(l, today), t = findTime(l);
    if (d || t) { out.due ||= d; out.time ||= t; if (l.split(/\s+/).length > 4) notes.push(l); continue; }
    if (!out.name && !addr.length && !/\d/.test(l) && l.split(/\s+/).length <= 4 && !/^(hi|hello|hey|helo|හෙලෝ|හායි|ආයුබෝවන්|thanks?|thank you|ස්තූතියි)/i.test(l)) { out.name = l.replace(/[,.]+$/, ''); continue; }
    if (addr.length && l.split(/\s+/).length <= 4 && !/^(thanks?|thank you|ස්තූතියි)/i.test(l)) { addr.push(l); continue; }
    if (!/^(hi|hello|hey|helo|හෙලෝ|හායි|ආයුබෝවන්|thanks?|thank you|ස්තූතියි)[\s!.,]*$/i.test(l)) notes.push(l);
  }
  out.address = addr.map(a => a.replace(/[,\s]+$/, '')).join(', '); out.note = notes.join('\n');
  if (out.total && out.items.length === 1 && !out.items[0].price) out.items[0].price = r2(out.total / out.items[0].qty);
  return out;
}
