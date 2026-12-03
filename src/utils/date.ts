/**
 * Date Formatting, Local Month & ISO Week Utilities for Recapt
 */

export function getTodayISO(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthISO(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function shiftMonth(ym: string, delta: number): string {
  const [yStr, mStr] = ym.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIdx)) {
    return getCurrentMonthISO();
  }
  const d = new Date(year, monthIdx + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthDateBounds(ym: string): { start: string; nextStart: string } {
  return {
    start: `${ym}-01`,
    nextStart: `${shiftMonth(ym, 1)}-01`,
  };
}

export function getTrailingMonths(endMonth: string, count: number): string[] {
  const safeCount = Math.max(1, count);
  const result: string[] = [];
  for (let i = safeCount - 1; i >= 0; i--) {
    result.push(shiftMonth(endMonth, -i));
  }
  return result;
}

export function formatMonthLabel(ym: string, short: boolean = false): string {
  const [yStr, mStr] = ym.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIdx)) return ym;
  const d = new Date(year, monthIdx, 1);
  return new Intl.DateTimeFormat('id-ID', {
    month: short ? 'short' : 'long',
    year: 'numeric',
  }).format(d);
}

export function getCurrentISOString(): string {
  return new Date().toISOString();
}

export function formatDateShort(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateRelative(dateString: string): string {
  if (!dateString) return '';
  const today = getTodayISO();
  if (dateString === today) return 'Hari ini';

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayISO = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (dateString === yesterdayISO) return 'Kemarin';

  return formatDateShort(dateString);
}

export function getISOWeekString(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
