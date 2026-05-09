import { SessionsConfig } from './types';

export const SESSIONS: SessionsConfig = {
  weekday: [
    { start: '07:00', end: '09:00', label: 'Morning' },
    { start: '18:00', end: '22:00', label: 'Evening' }
  ],
  weekend: [
    { start: '07:00', end: '13:00', label: 'Morning' },
    { start: '17:00', end: '23:00', label: 'Evening' }
  ]
};

export const ADMIN_PIN = '9876';
export const AUTO_CANCEL_MINS = 60;

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(m: number): string {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function formatTime12h(t: string): string {
  const [hStr, mStr] = t.split(':');
  let h = parseInt(hStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
}

export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric',
    month: 'short', year: 'numeric'
  });
}

export function formatPlayerText(count: number): string {
  return count + ' ' + (count === 1 ? 'player' : 'players');
}

export function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDayType(dateStr: string): 'weekday' | 'weekend' {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  return (day === 0 || day === 6) ? 'weekend' : 'weekday';
}

export function getSessions(dateStr: string): import('./types').Session[] {
  return SESSIONS[getDayType(dateStr)];
}

export function getSessionForTime(dateStr: string, timeStr: string) {
  const sessions = getSessions(dateStr);
  const tMin = timeToMinutes(timeStr);
  for (const s of sessions) {
    const sMin = timeToMinutes(s.start);
    const eMin = timeToMinutes(s.end);
    if (tMin >= sMin && tMin < eMin) return s;
  }
  return null;
}
