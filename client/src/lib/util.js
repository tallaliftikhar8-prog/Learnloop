export const THEMES = [
  { bg: '#5046A5', glyph: 'Aa' },
  { bg: '#3E6471', glyph: 'Aa+' },
  { bg: '#7B6285', glyph: 'Aa' },
  { bg: '#557264', glyph: '{ }' }
];
export const themeOf = (c) => THEMES[(c && c.theme) || 0] || THEMES[0];
export const CATEGORIES = ['Design', 'Development', 'Business', 'Science', 'Other'];
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const pad = (n) => String(n).padStart(2, '0');
export const first = (name = '') => name.split(' ')[0];
export const homeFor = (user) => (user?.role === 'instructor' ? '/instructor/courses' : '/student/dashboard');

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dmy = (d) => `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
export const fmtDateTime = (v) => { const d = new Date(v); return `${dmy(d)} · ${hm(d)}`; };
export function rel(v) {
  const d = new Date(v), now = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 864e5);
  if (diff <= 0) return `Today, ${hm(d)}`;
  if (diff === 1) return 'Yesterday';
  return dmy(d);
}
export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
