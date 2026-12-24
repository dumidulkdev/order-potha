const p2 = (n: number) => String(n).padStart(2, '0');
/** Local calendar day as YYYY-MM-DD. */
export const dayOf = (d: Date | number) => { const x = new Date(d); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`; };
export const toDate = (day: string, time = '00:00') => {
  const [y, m, d] = day.split('-').map(Number); const [h, i] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h || 0, i || 0);
};
export const addDays = (day: string, n: number) => { const d = toDate(day); d.setDate(d.getDate() + n); return dayOf(d); };
export const daysBetween = (a: string, b: string) => Math.round((toDate(b, '12:00').getTime() - toDate(a, '12:00').getTime()) / 864e5);
export const monthOf = (day: string) => day.slice(0, 7);
export const addMonths = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
export const isTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

const siMon = ['ජන', 'පෙබ', 'මාර්', 'අප්‍රේ', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝ', 'සැප්', 'ඔක්', 'නොවැ', 'දෙසැ'];
const siMonL = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
const enMon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const enMonL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const siDay = ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'];
const enDay = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const siDayS = ['ඉ', 'ස', 'අ', 'බ', 'බ්‍ර', 'සි', 'සෙ'];
const enDayS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export type Lang = 'si' | 'en';
export const weekday = (day: string, l: Lang, short = false) => (l === 'si' ? (short ? siDayS : siDay) : (short ? enDayS : enDay))[toDate(day).getDay()];
export const fmtDay = (day: string, l: Lang) => { const d = toDate(day); return l === 'si' ? `${siMon[d.getMonth()]} ${d.getDate()}` : `${d.getDate()} ${enMon[d.getMonth()]}`; };
export const fmtMonth = (month: string, l: Lang, short = false) => {
  const [y, m] = month.split('-').map(Number);
  return short ? (l === 'si' ? siMon : enMon)[m - 1] : l === 'si' ? `${y} ${siMonL[m - 1]}` : `${enMonL[m - 1]} ${y}`;
};
export const fmtTime = (t: string, l: Lang) => {
  if (!isTime(t)) return ''; const [h, m] = t.split(':').map(Number); const h12 = h % 12 || 12; const mm = m ? `.${p2(m)}` : '';
  if (l === 'en') return `${h12}${mm.replace('.', ':')} ${h < 12 ? 'am' : 'pm'}`;
  const part = h < 4 ? 'රෑ' : h < 12 ? 'උදේ' : h < 15 ? 'දවල්' : h < 19 ? 'හවස' : 'රෑ';
  return `${part} ${h12}${mm}`;
};
/** Today / tomorrow / yesterday, else the weekday (within a week) or the date. */
export const relDay = (day: string, today: string, l: Lang) => {
  const n = daysBetween(today, day); const s = l === 'si';
  if (n === 0) return s ? 'අද' : 'Today'; if (n === 1) return s ? 'හෙට' : 'Tomorrow'; if (n === -1) return s ? 'ඊයේ' : 'Yesterday';
  if (n < 0) return s ? `දවස් ${-n}ක් පරක්කුයි` : `${-n} days late`;
  return n < 7 ? weekday(day, l) : fmtDay(day, l);
};
