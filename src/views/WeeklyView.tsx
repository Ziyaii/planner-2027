import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { PlannerData, PlannerEvent, WeeklyEntry } from '../types';
import {
  addDays,
  formatDayHeader,
  getTodayDateKey,
  getWeekDates,
  getWeekKey,
  getWeekNumber,
} from '../utils/dates';
import { HandwrittenText } from '../components/HandwrittenText';

interface WeeklyViewProps {
  data: PlannerData;
  selectedDate: string;
  onSelectDate: (dateKey: string, jumpToDaily?: boolean) => void;
  allEvents: PlannerEvent[];
  onToggleWeekStart: () => void;
  onUpdateWeekly: (weekKey: string, updater: (cur: WeeklyEntry) => WeeklyEntry) => void;
}

export const WeeklyView: React.FC<WeeklyViewProps> = ({
  data,
  selectedDate,
  onSelectDate,
  allEvents,
  onToggleWeekStart,
  onUpdateWeekly,
}) => {
  const weekDates = getWeekDates(selectedDate, data.settings.weekStart);
  const weekNum = getWeekNumber(selectedDate, data.settings.weekStart);
  const weekKey = getWeekKey(selectedDate, data.settings.weekStart);
  const todayKey = getTodayDateKey();
  const isCurrentWeek = weekDates.includes(todayKey);
  const entry = data.weekly[weekKey] || { focus: '', notes: '', chores: [] };

  const firstH = formatDayHeader(weekDates[0]);
  const lastH = formatDayHeader(weekDates[6]);

  const [newChore, setNewChore] = useState('');

  const addChore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChore.trim()) return;
    onUpdateWeekly(weekKey, (cur) => ({
      ...cur,
      chores: [...(cur.chores || []), { id: `wc-${Date.now()}`, text: newChore.trim(), done: false }],
    }));
    setNewChore('');
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Header */}
      <div className="planner-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onSelectDate(addDays(selectedDate, -7), false)}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectDate(addDays(selectedDate, 7), false)}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {!isCurrentWeek && (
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
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
              Planejamento Semanal • {firstH.dayNumber} {firstH.monthName.slice(0, 3)} {firstH.year} – {lastH.dayNumber} {lastH.monthName.slice(0, 3)} {lastH.year}
            </div>
            <h1 className="font-editorial text-3xl font-semibold" style={{ color: 'var(--accent)' }}>
              Semana {String(weekNum).padStart(2, '0')}
            </h1>
          </div>
        </div>

        <button
          onClick={onToggleWeekStart}
          className="px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer"
          style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
        >
          Início: <strong>{data.settings.weekStart === 0 ? 'Domingo' : 'Segunda'}</strong>
        </button>
      </div>

      {/* 8-Box Editorial Grid (7 Days + Task Dump — inspired by the bottom-center page of Image 3!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {weekDates.map((dk) => {
          const h = formatDayHeader(dk);
          const dayEvs = allEvents.filter((e) => e.date === dk);
          const dayTasks = data.daily[dk]?.tasks || [];
          const isSelected = dk === selectedDate;

          return (
            <div
              key={dk}
              onClick={() => onSelectDate(dk, true)}
              className="planner-card p-4 min-h-[195px] flex flex-col justify-between transition hover:-translate-y-0.5 cursor-pointer"
              style={{
                borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                borderWidth: isSelected ? '1.8px' : '1px',
              }}
            >
              <div>
                <div className="flex items-center justify-between pb-2 mb-2.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: 'var(--accent)' }}
                    />
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                      {h.weekdayShort}
                    </span>
                  </div>
                  <span
                    className="font-editorial text-xl font-semibold"
                    style={{ color: 'var(--accent)' }}
                  >
                    {h.dayNumber}
                  </span>
                </div>

                {/* Events in handwriting */}
                <div className="space-y-1.5">
                  {dayEvs.map((ev) => (
                    <div
                      key={ev.id}
                      className="px-2 py-1 rounded-lg text-xs"
                      style={{ background: 'var(--bg-card-soft)' }}
                    >
                      {ev.startTime && (
                        <span className="text-[10px] font-semibold mr-1.5" style={{ color: 'var(--accent)' }}>
                          {ev.startTime}
                        </span>
                      )}
                      <HandwrittenText
                        text={ev.title}
                        config={data.settings.handwriting}
                        theme={data.settings.theme}
                        enabled={data.settings.handwriting.enabledForCalendar}
                        sizePx={16}
                      />
                    </div>
                  ))}

                  {dayTasks.slice(0, 3).map((t) => (
                    <div key={t.id} className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <span
                        className="w-2.5 h-2.5 rounded-full border shrink-0"
                        style={{
                          borderColor: 'var(--accent)',
                          background: t.done ? 'var(--accent)' : 'transparent',
                        }}
                      />
                      <span className={`truncate ${t.done ? 'line-through opacity-55' : ''}`}>
                        {t.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-[10px] pt-2 text-right" style={{ color: 'var(--text-muted)' }}>
                Abrir dia →
              </div>
            </div>
          );
        })}

        {/* 8th Box: Task Dump / Foco da Semana */}
        <div className="planner-card p-4 min-h-[195px] flex flex-col justify-between">
          <div>
            <div
              className="text-[11px] uppercase tracking-[0.2em] font-semibold mb-2"
              style={{ color: 'var(--accent)' }}
            >
              Despejo &amp; Foco Semanal
            </div>
            <textarea
              value={entry.focus}
              onChange={(e) =>
                onUpdateWeekly(weekKey, (cur) => ({ ...cur, focus: e.target.value }))
              }
              rows={5}
              placeholder="Prioridades soltas desta semana..."
              className="w-full bg-transparent resize-none text-sm focus:outline-none placeholder:opacity-50"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Row: Weekly Chores Checklist + Notes (from Image 3 bottom-center!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 planner-card p-5 space-y-3">
          <div className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
            Rotina &amp; Tarefas da Semana
          </div>
          <form onSubmit={addChore} className="flex gap-2">
            <input
              type="text"
              value={newChore}
              onChange={(e) => setNewChore(e.target.value)}
              placeholder="Adicionar item..."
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
            {(entry.chores || []).map((c) => (
              <button
                key={c.id}
                onClick={() =>
                  onUpdateWeekly(weekKey, (cur) => ({
                    ...cur,
                    chores: (cur.chores || []).map((item) =>
                      item.id === c.id ? { ...item, done: !item.done } : item
                    ),
                  }))
                }
                className="w-full flex items-center gap-2.5 text-left text-sm cursor-pointer"
              >
                <span
                  className="w-4 h-4 rounded-full border-[1.6px] shrink-0"
                  style={{
                    borderColor: 'var(--accent)',
                    background: c.done ? 'var(--accent)' : 'transparent',
                  }}
                />
                <span className={c.done ? 'line-through opacity-55' : ''}>{c.text}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 planner-card p-5 space-y-2">
          <div className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
            Notas da Semana
          </div>
          <textarea
            value={entry.notes}
            onChange={(e) =>
              onUpdateWeekly(weekKey, (cur) => ({ ...cur, notes: e.target.value }))
            }
            rows={4}
            placeholder="Anotações livres ou use a caneta do tablet..."
            className="w-full rounded-2xl p-3 paper-lined resize-none focus:outline-none text-sm"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          />
        </div>
      </div>
    </div>
  );
};
