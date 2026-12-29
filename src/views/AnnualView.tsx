import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type { ImportantDate, PlannerData } from '../types';
import {
  MONTHS_SHORT_PT,
  fromDateKey,
  getMonthGrid,
  getOrderedWeekdayLetters,
  getTodayDateKey,
} from '../utils/dates';

interface AnnualViewProps {
  data: PlannerData;
  selectedDate: string;
  onSelectDate: (dateKey: string, jumpToDaily?: boolean) => void;
  onToggleAnnualGoal: (id: string) => void;
  onAddAnnualGoal: (text: string, quarter: string) => void;
  onAddImportantDate: (item: Omit<ImportantDate, 'id'>) => void;
  onDeleteImportantDate: (id: string) => void;
}

export const AnnualView: React.FC<AnnualViewProps> = ({
  data,
  selectedDate,
  onSelectDate,
  onToggleAnnualGoal,
  onAddAnnualGoal,
  onAddImportantDate,
  onDeleteImportantDate,
}) => {
  const todayKey = getTodayDateKey();
  const [year, setYear] = useState<number>(() => fromDateKey(selectedDate).getFullYear());
  const weekdayLetters = getOrderedWeekdayLetters(data.settings.weekStart);

  const [goalText, setGoalText] = useState('');
  const [dateTitle, setDateTitle] = useState('');
  const [dateValue, setDateValue] = useState(todayKey);

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalText.trim()) return;
    onAddAnnualGoal(goalText.trim(), String(year));
    setGoalText('');
  };

  const handleAddDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dateTitle.trim()) return;
    onAddImportantDate({
      title: dateTitle.trim(),
      date: dateValue,
      category: 'meta',
    });
    setDateTitle('');
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Editorial CALENDAR 2027 Sheet */}
      <div
        className="rounded-[26px] p-6 sm:p-8 shadow-sm border"
        style={{
          background: 'var(--annual-bg)',
          color: 'var(--annual-text)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 mb-6"
          style={{ borderColor: 'var(--border-strong)' }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer border"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--annual-text)' }}
              title="Ano anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h1 className="font-editorial text-3xl sm:text-5xl font-medium tracking-[0.05em] leading-none">
              CALENDAR {year}
            </h1>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer border"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--annual-text)' }}
              title="Próximo ano"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setYear(fromDateKey(todayKey).getFullYear());
                onSelectDate(todayKey, true);
              }}
              className="px-3 py-1 rounded-full text-xs font-semibold cursor-pointer border"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--annual-text)' }}
            >
              Ir para Hoje
            </button>
            <span className="hidden sm:inline text-[11px] uppercase tracking-[0.18em] opacity-75">
              Clique em qualquer dia
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {MONTHS_SHORT_PT.map((mShort, mIdx) => {
            const cells = getMonthGrid(year, mIdx, data.settings.weekStart);
            return (
              <div key={mShort} className="space-y-1.5">
                <button
                  onClick={() =>
                    onSelectDate(`${year}-${String(mIdx + 1).padStart(2, '0')}-01`, false)
                  }
                  className="text-xs font-bold tracking-[0.22em] uppercase cursor-pointer hover:underline"
                >
                  {mShort}
                </button>
                <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold opacity-65">
                  {weekdayLetters.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {cells.map((c) => {
                    const isTodayCell = c.inMonth && c.dateKey === todayKey;
                    return (
                      <button
                        key={c.dateKey}
                        onClick={() => onSelectDate(c.dateKey, true)}
                        disabled={!c.inMonth}
                        className="h-6 rounded-md text-[11px] flex items-center justify-center transition cursor-pointer hover:bg-[#b8c8d6] hover:text-[#2b080e] disabled:opacity-0 disabled:pointer-events-none"
                        style={
                          isTodayCell
                            ? { background: 'var(--accent)', color: 'var(--accent-text)', fontWeight: 700 }
                            : undefined
                        }
                      >
                        {c.day}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Annual Goals + Datas Importantes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="planner-card p-5 space-y-3">
          <div className="text-xs uppercase tracking-[0.18em] font-semibold" style={{ color: 'var(--accent)' }}>
            Metas de {year}
          </div>
          <form onSubmit={handleAddGoal} className="flex gap-2">
            <input
              type="text"
              value={goalText}
              onChange={(e) => setGoalText(e.target.value)}
              placeholder="Nova meta anual..."
              className="flex-1 px-3 py-2 rounded-xl text-sm focus:outline-none"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
          <div className="space-y-2.5 pt-1">
            {data.annualGoals.map((g) => (
              <button
                key={g.id}
                onClick={() => onToggleAnnualGoal(g.id)}
                className="w-full flex items-center gap-3 text-left text-sm cursor-pointer"
              >
                <span
                  className="w-4 h-4 rounded-full border-[1.7px] shrink-0"
                  style={{
                    borderColor: 'var(--accent)',
                    background: g.done ? 'var(--accent)' : 'transparent',
                  }}
                />
                <span className={`flex-1 ${g.done ? 'line-through opacity-55' : ''}`}>
                  {g.text}
                </span>
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--bg-card-soft)', color: 'var(--text-muted)' }}
                >
                  {g.quarter}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="planner-card p-5 space-y-3">
          <div className="text-xs uppercase tracking-[0.18em] font-semibold" style={{ color: 'var(--accent)' }}>
            Datas Importantes
          </div>
          <form onSubmit={handleAddDate} className="flex flex-wrap gap-2">
            <input
              type="date"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs focus:outline-none"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
            />
            <input
              type="text"
              value={dateTitle}
              onChange={(e) => setDateTitle(e.target.value)}
              placeholder="Aniversário, viagem, evento..."
              className="flex-1 min-w-[140px] px-3 py-2 rounded-xl text-sm focus:outline-none"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
          <div className="space-y-2 pt-1 max-h-64 overflow-y-auto">
            {data.importantDates
              .slice()
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl"
                  style={{ background: 'var(--bg-card-soft)' }}
                >
                  <button
                    onClick={() => onSelectDate(d.date, true)}
                    className="flex items-center gap-3 text-left cursor-pointer"
                  >
                    <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                      {d.date.split('-').reverse().slice(0, 2).join('/')}
                    </span>
                    <span className="text-sm">{d.title}</span>
                  </button>
                  <button
                    onClick={() => onDeleteImportantDate(d.id)}
                    className="p-1 opacity-55 hover:opacity-100 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
