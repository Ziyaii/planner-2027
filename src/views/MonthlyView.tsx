import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { MonthlyEntry, PlannerData, PlannerEvent } from '../types';
import {
  MONTHS_PT,
  fromDateKey,
  getMonthGrid,
  getOrderedWeekdayShorts,
  toMonthKey,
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
  onUpdateMonthly,
  onToggleHabitDay,
}) => {
  const cur = fromDateKey(selectedDate);
  const year = cur.getFullYear();
  const monthIndex = cur.getMonth();
  const monthKey = toMonthKey(year, monthIndex);
  const entry = data.monthly[monthKey] || { intention: '', goals: [], notes: '' };
  const cells = getMonthGrid(year, monthIndex, data.settings.weekStart);
  const weekdayShorts = getOrderedWeekdayShorts(data.settings.weekStart);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const [newGoal, setNewGoal] = useState('');

  const shiftMonth = (delta: number) => {
    const next = new Date(year, monthIndex + delta, 1);
    const dk = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`;
    onSelectDate(dk, false);
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoal.trim()) return;
    onUpdateMonthly(monthKey, (m) => ({
      ...m,
      goals: [...m.goals, { id: `mg-${Date.now()}`, text: newGoal.trim(), done: false }],
    }));
    setNewGoal('');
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
                  borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                  opacity: cell.inMonth ? 1 : 0.45,
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className="text-[11px] sm:text-xs font-semibold"
                    style={{ color: isSelected ? 'var(--blue-surface-text)' : 'var(--text-primary)' }}
                  >
                    {cell.day}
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

      {/* Bottom: Habit Mini-Tracker + Monthly Goals (directly inspired by bottom of Image 3's January .01 page!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 planner-card p-5 space-y-3 overflow-x-auto">
          <div className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
            Rastreador de Hábitos • {MONTHS_PT[monthIndex]}
          </div>
          <div className="min-w-[520px] space-y-2">
            {data.habits.map((h) => (
              <div key={h.id} className="flex items-center gap-2">
                <span className="w-28 sm:w-32 shrink-0 truncate text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                  {h.name}
                </span>
                <div className="flex-1 grid gap-0.5" style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))` }}>
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const dk = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
                    const done = !!h.completedDates[dk];
                    return (
                      <button
                        key={dk}
                        onClick={() => onToggleHabitDay(h.id, dk)}
                        className="h-5 rounded-[4px] border text-[8px] flex items-center justify-center cursor-pointer transition"
                        style={{
                          borderColor: 'var(--border-strong)',
                          background: done ? 'var(--accent)' : 'transparent',
                          color: done ? 'var(--accent-text)' : 'var(--text-muted)',
                        }}
                        title={`${h.name} — dia ${i + 1}`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 planner-card p-5 space-y-3">
          <div className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
            Checklist do Mês
          </div>
          <form onSubmit={handleAddGoal} className="flex gap-2">
            <input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder="Adicionar meta de janeiro..."
              className="flex-1 px-3 py-1.5 rounded-xl text-sm focus:outline-none"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
            />
            <button
              type="submit"
              className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
          <div className="space-y-2">
            {entry.goals.map((g) => (
              <button
                key={g.id}
                onClick={() =>
                  onUpdateMonthly(monthKey, (m) => ({
                    ...m,
                    goals: m.goals.map((item) =>
                      item.id === g.id ? { ...item, done: !item.done } : item
                    ),
                  }))
                }
                className="w-full flex items-center gap-2.5 text-left text-sm cursor-pointer"
              >
                <span
                  className="w-4 h-4 rounded-full border-[1.6px] shrink-0"
                  style={{
                    borderColor: 'var(--accent)',
                    background: g.done ? 'var(--accent)' : 'transparent',
                  }}
                />
                <span className={g.done ? 'line-through opacity-55' : ''}>{g.text}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
