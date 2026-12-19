const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now);
}

export function yesterdayIso(now: Date = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return toIsoDate(d);
}

export function currentMonthIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

export function getPreviousMonthIso(monthIso: string): string {
  const [yStr, mStr] = monthIso.split('-');
  let y = Number(yStr);
  let m = Number(mStr) - 1;
  if (m === 0) {
    m = 12;
    y -= 1;
  }
  return `${y}-${pad2(m)}`;
}

export function formatMonthName(monthIso: string, includeYear = false): string {
  const [yStr, mStr] = monthIso.split('-');
  const m = Number(mStr) - 1;
  const name = MONTH_NAMES[m] ?? monthIso;
  return includeYear ? `${name} ${yStr}` : name;
}

export function formatTimeNow(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function formatHeaderDate(now: Date = new Date()): string {
  return `${WEEKDAYS[now.getDay()]}, ${now.getDate()} ${SHORT_MONTHS[now.getMonth()]}`;
}

export function formatDayHeading(isoDate: string, now: Date = new Date()): string {
  if (isoDate === todayIso(now)) return 'Today';
  if (isoDate === yesterdayIso(now)) return 'Yesterday';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${SHORT_MONTHS[m - 1]}`;
}

export function formatShortDate(isoDate: string, now: Date = new Date()): string {
  return formatDayHeading(isoDate, now);
}

export function isSameMonth(isoDate: string, monthIso: string): boolean {
  return isoDate.startsWith(`${monthIso}-`);
}

export function getLast7Days(now: Date = new Date()): { date: string; label: string; isToday: boolean }[] {
  const result: { date: string; label: string; isToday: boolean }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    result.push({
      date: toIsoDate(d),
      label: SHORT_WEEKDAYS[d.getDay()],
      isToday: i === 0,
    });
  }
  return result;
}
