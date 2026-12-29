import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MonthlyEntry, PlannerData, PlannerEvent } from '../types';
import {
  MONTHS_PT,
  fromDateKey,
  getMonthGrid,
  getOrderedWeekdayShorts,
  getTodayDateKey,
} from '../utils/dates';
import { HandwrittenText } from '../components/HandwrittenText';

interface MonthlyViewProps {
  data: PlannerData;
  selectedDate: string;
  onSelectDate: (dateKey: string, jumpToDaily?: boolean) => void;
  allEvents: PlannerEvent[];
  onUpdateMonthly: (monthKey: string, updater: (cur: MonthlyEntry) => MonthlyEntry) => void;
  onToggleHabitDay: (habitId: string, dateKey: string) => void;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({
  data,
  selectedDate,
  onSelectDate,
  allEvents,
  onToggleHabitDay,
}) => {
  const cur = fromDateKey(selectedDate);
  const year = cur.getFullYear();
  const monthIndex = cur.getMonth();
  const todayKey = getTodayDateKey();
  const todayDate = fromDateKey(todayKey);
  const isCurrentMonth = year === todayDate.getFullYear() && monthIndex === todayDate.getMonth();
  const cells = getMonthGrid(year, monthIndex, data.settings.weekStart);
  const weekdayShorts = getOrderedWeekdayShorts(data.settings.weekStart);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const shiftMonth = (delta: number) => {
    const next = new Date(year, monthIndex + delta, 1);
    const dk = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`;
    onSelectDate(dk, false);
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Editorial Month Header: "Janeiro   .01" (exact homage to Image 3!) */}
      <div className="planner-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => shiftMonth(-1)}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => shiftMonth(1)}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {!isCurrentMonth && (
            <button
              onClick={() => onSelectDate(todayKey, false)}
              className="px-3 h-8 rounded-full text-xs font-semibold cursor-pointer border"
              style={{
                background: 'var(--bg-card-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent)',
              }}
            >
              Hoje
            </button>
          )}
          <div className="flex items-baseline gap-3">
            <h1 className="font-editorial text-4xl sm:text-5xl font-semibold" style={{ color: 'var(--accent)' }}>
              {MONTHS_PT[monthIndex]}
            </h1>
            <span className="font-editorial text-3xl opacity-65" style={{ color: 'var(--accent)' }}>
              .{String(monthIndex + 1).padStart(2, '0')}
            </span>
          </div>
        </div>

        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {year} • Toque em um dia para abrir
        </div>
      </div>

      {/* Full Spacious Monthly Calendar Grid */}
      <div className="planner-card p-3 sm:p-5 overflow-x-auto">
        <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
          {weekdayShorts.map((wd) => (
            <div
              key={wd}
              className="text-center text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider py-1"
              style={{ color: 'var(--accent)' }}
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {cells.map((cell) => {
            const evs = allEvents.filter((e) => e.date === cell.dateKey);
            const taskCount = data.daily[cell.dateKey]?.tasks.length || 0;
            const isSelected = cell.dateKey === selectedDate;
            const isTodayCell = cell.dateKey === todayKey;
            return (
              <button
                key={cell.dateKey}
                onClick={() => onSelectDate(cell.dateKey, true)}
                className="min-h-[54px] sm:min-h-[86px] p-1.5 sm:p-2 rounded-xl sm:rounded-2xl text-left flex flex-col justify-between transition cursor-pointer border"
                style={{
                  background: isSelected
                    ? 'var(--blue-surface)'
                    : cell.inMonth
                    ? 'var(--bg-card)'
                    : 'var(--bg-card-soft)',
                  borderColor: isSelected || isTodayCell ? 'var(--accent)' : 'var(--border-subtle)',
                  boxShadow: isTodayCell ? 'inset 0 0 0 1px var(--accent)' : undefined,
                  opacity: cell.inMonth ? 1 : 0.45,
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className="text-[11px] sm:text-xs font-semibold flex items-center gap-1"
                    style={{ color: isSelected || isTodayCell ? 'var(--accent)' : 'var(--text-primary)' }}
                  >
                    <span>{cell.day}</span>
                    {isTodayCell && (
                      <span
                        className="hidden sm:inline-block text-[8px] uppercase tracking-wider px-1.5 py-0.2 rounded-full font-bold"
                        style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                      >
                        Hoje
                      </span>
                    )}
                  </span>
                  {taskCount > 0 && (
                    <span
                      className="hidden sm:inline-block text-[9px] px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                    >
                      {taskCount}
                    </span>
                  )}
                </div>

                {/* Compact dots on phone; event titles on tablet/desktop */}
                <div className="flex sm:hidden items-center gap-1 mt-1">
                  {evs.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent)' }} />
                  )}
                  {taskCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full opacity-55" style={{ background: 'var(--accent)' }} />
                  )}
                </div>

                <div className="hidden sm:block space-y-0.5 mt-1 w-full overflow-hidden">
                  {evs.slice(0, 2).map((ev) => (
                    <div
                      key={ev.id}
                      className="truncate px-1.5 py-0.5 rounded-md text-[11px]"
                      style={{
                        background: 'var(--bg-card-soft)',
                        borderLeft: '2px solid var(--accent)',
                      }}
                    >
                      <HandwrittenText
                        text={ev.title}
                        config={data.settings.handwriting}
                        theme={data.settings.theme}
                        enabled={data.settings.handwriting.enabledForCalendar}
                        sizePx={14}
                      />
                    </div>
                  ))}
                  {evs.length > 2 && (
                    <div className="text-[10px] pl-1" style={{ color: 'var(--text-muted)' }}>
                      +{evs.length - 2} mais
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom: Full-Width Proportional Habit Tracker */}
      <div className="planner-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
            Rastreador de Hábitos • {MONTHS_PT[monthIndex]}
          </div>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Toque nos dias concluídos
          </span>
        </div>

        <div className="space-y-4">
          {data.habits.map((h) => {
            const completedThisMonth = Array.from({ length: daysInMonth }, (_, i) => {
              const dk = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
              return h.completedDates[dk] ? 1 : 0;
            }).reduce<number>((sum, v) => sum + v, 0);

            return (
              <div key={h.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {h.name}
                  </span>
                  <span
                    className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--bg-card-soft)', color: 'var(--text-secondary)' }}
                  >
                    {completedThisMonth}/{daysInMonth}
                  </span>
                </div>

                <div
                  className="grid grid-cols-7 sm:grid-cols-11 md:grid-cols-[repeat(16,minmax(0,1fr))] xl:grid-cols-[repeat(var(--days),minmax(0,1fr))] gap-1.5 xl:gap-1"
                  style={{ ['--days' as string]: daysInMonth }}
                >
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const dk = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
                    const done = !!h.completedDates[dk];
                    return (
                      <button
                        key={dk}
                        onClick={() => onToggleHabitDay(h.id, dk)}
                        className="aspect-square rounded-lg border text-xs xl:text-[11px] font-medium flex items-center justify-center cursor-pointer transition"
                        style={{
                          borderColor: 'var(--border-strong)',
                          background: done ? 'var(--accent)' : 'transparent',
                          color: done ? 'var(--accent-text)' : 'var(--text-secondary)',
                        }}
                        title={`${h.name} — dia ${i + 1}`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
