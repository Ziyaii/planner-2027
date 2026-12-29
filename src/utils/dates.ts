import type { WeekStart } from '../types';

export const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const MONTHS_SHORT_PT = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

export const WEEKDAYS_FULL_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const WEEKDAYS_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const WEEKDAYS_LETTER_PT = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  return toDateKey(new Date());
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function addDays(dateKey: string, delta: number): string {
  const d = fromDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getWeekDates(anchorDateKey: string, weekStart: WeekStart): string[] {
  const d = fromDateKey(anchorDateKey);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const diff = weekStart === 0 ? -dow : dow === 0 ? -6 : 1 - dow;
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return toDateKey(cur);
  });
}

export function getWeekNumber(dateKey: string, weekStart: WeekStart): number {
  const d = fromDateKey(dateKey);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const firstWeekStart = fromDateKey(getWeekDates(toDateKey(yearStart), weekStart)[0]);
  const diffDays = Math.floor((d.getTime() - firstWeekStart.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.floor(diffDays / 7) + 1);
}

export function getWeekKey(dateKey: string, weekStart: WeekStart): string {
  const d = fromDateKey(dateKey);
  const w = getWeekNumber(dateKey, weekStart);
  return `${d.getFullYear()}-W${String(w).padStart(2, '0')}`;
}

export interface CalendarCell {
  dateKey: string;
  day: number;
  inMonth: boolean;
}

export function getMonthGrid(
  year: number,
  monthIndex: number,
  weekStart: WeekStart
): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const firstDow = firstDay.getDay();
  const leading = weekStart === 0 ? firstDow : firstDow === 0 ? 6 : firstDow - 1;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - leading + 1;
    const cellDate = new Date(year, monthIndex, dayNum);
    cells.push({
      dateKey: toDateKey(cellDate),
      day: cellDate.getDate(),
      inMonth: cellDate.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function getOrderedWeekdayLetters(weekStart: WeekStart): string[] {
  if (weekStart === 0) return ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  return ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
}

export function getOrderedWeekdayShorts(weekStart: WeekStart): string[] {
  if (weekStart === 0) return ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
}

export function formatDayHeader(dateKey: string) {
  const d = fromDateKey(dateKey);
  return {
    dayNumber: String(d.getDate()).padStart(2, '0'),
    weekday: WEEKDAYS_FULL_PT[d.getDay()],
    weekdayShort: WEEKDAYS_SHORT_PT[d.getDay()],
    monthName: MONTHS_PT[d.getMonth()],
    monthIndex: d.getMonth(),
    year: d.getFullYear(),
  };
}

export const SCHEDULE_HOURS = Array.from({ length: 18 }, (_, i) => {
  const h = i + 6; // 06:00 to 23:00
  return `${String(h).padStart(2, '0')}:00`;
});
