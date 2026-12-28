import React, { useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { DailyEntry, PlannerData, PlannerEvent } from '../types';
import {
  SCHEDULE_HOURS,
  addDays,
  formatDayHeader,
  getWeekDates,
} from '../utils/dates';
import { HandwrittenText } from '../components/HandwrittenText';
import { buildGoogleCalendarQuickAddUrl } from '../utils/googleCalendar';

interface DailyViewProps {
  data: PlannerData;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  dayEvents: PlannerEvent[];
  onUpdateDaily: (dateKey: string, updater: (cur: DailyEntry) => DailyEntry) => void;
  onAddEvent: (ev: Omit<PlannerEvent, 'id' | 'source'>) => Promise<void>;
  onDeleteEvent: (id: string) => void;
  onToggleHourly: () => void;
  onToggleTaskFont: () => void;
  onToggleCalendarFont: () => void;
  onSyncGoogle: () => void;
  isSyncing: boolean;
}

const EMPTY_DAILY: DailyEntry = {
  focus: ['', '', ''],
  tasks: [],
  mood: 0,
  rating: 0,
  water: 0,
  gratitude: '',
  notes: '',
};

export const DailyView: React.FC<DailyViewProps> = ({
  data,
  selectedDate,
  onSelectDate,
  dayEvents,
  onUpdateDaily,
  onAddEvent,
  onDeleteEvent,
  onToggleHourly,
  onToggleTaskFont,
  onToggleCalendarFont,
  onSyncGoogle,
  isSyncing,
}) => {
  const entry = data.daily[selectedDate] || EMPTY_DAILY;
  const header = formatDayHeader(selectedDate);
  const weekDates = getWeekDates(selectedDate, data.settings.weekStart);

  const [newTask, setNewTask] = useState('');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('');
  const [addingEvent, setAddingEvent] = useState(false);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newTask.trim();
    if (!text) return;
    onUpdateDaily(selectedDate, (cur) => ({
      ...cur,
      tasks: [
        ...cur.tasks,
        { id: `t-${Date.now()}`, text, done: false },
      ],
    }));
    setNewTask('');
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newEventTitle.trim();
    if (!title) return;
    setAddingEvent(true);
    try {
      await onAddEvent({
        title,
        date: selectedDate,
        startTime: newEventTime || undefined,
        allDay: !newEventTime,
      });
      setNewEventTitle('');
      setNewEventTime('');
    } finally {
      setAddingEvent(false);
    }
  };

  const focusItems = [
    entry.focus[0] || '',
    entry.focus[1] || '',
    entry.focus[2] || '',
  ];

  // Ensure at least 10 visual bubble rows for stylus writing too!
  const blankBubbleCount = Math.max(0, 7 - entry.tasks.length);
  const hasCustomHandwriting =
    data.settings.handwriting.source === 'drawn' ||
    data.settings.handwriting.source === 'uploaded' ||
    Boolean(data.settings.handwriting.presetEnabled);
  const usingHandwritingForTasks =
    data.settings.handwriting.enabledForTasks && hasCustomHandwriting;
  const usingHandwritingForCalendar =
    data.settings.handwriting.enabledForCalendar && hasCustomHandwriting;

  return (
    <div className="space-y-5 pb-24">
      {/* Top Day Header (Inspired by Rosé daily layout in Image 2 + Editorial Burgundy & Blue) */}
      <div className="planner-card p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                onClick={() => onSelectDate(addDays(selectedDate, -1))}
                className="w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                title="Dia anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => onSelectDate(addDays(selectedDate, 1))}
                className="w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                title="Próximo dia"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-baseline gap-3">
              <span
                className="font-editorial text-5xl font-semibold leading-none"
                style={{ color: 'var(--accent)' }}
              >
                {header.dayNumber}
              </span>
              <div>
                <div className="text-base font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>
                  {header.weekday}
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {header.monthName} .{String(header.monthIndex + 1).padStart(2, '0')} • {header.year}
                </div>
              </div>
            </div>
          </div>

          {/* Right action pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onToggleHourly}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              title="Alternar entre diário livre (sem horários) e com grade horária"
            >
              <Clock className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>{data.settings.showHourlySchedule ? 'Com horários' : 'Livre (sem horários)'}</span>
            </button>

            <button
              onClick={onSyncGoogle}
              disabled={isSyncing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              title="Sincronizar compromissos do Google Agenda"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} style={{ color: 'var(--accent)' }} />
              <span>Sincronizar</span>
            </button>

            <a
              href={buildGoogleCalendarQuickAddUrl(selectedDate)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition"
              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
              title="Abrir este dia no Google Agenda"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Google Agenda</span>
              <ExternalLink className="w-3 h-3 opacity-75" />
            </a>
          </div>
        </div>

        {/* Interactive 7-day Mini Week Strip (Domingo -> Sábado by default) */}
        <div className="grid grid-cols-7 gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          {weekDates.map((dk) => {
            const h = formatDayHeader(dk);
            const isSel = dk === selectedDate;
            return (
              <button
                key={dk}
                onClick={() => onSelectDate(dk)}
                className="py-2 rounded-xl flex flex-col items-center transition cursor-pointer"
                style={{
                  background: isSel ? 'var(--accent)' : 'var(--bg-card-soft)',
                  color: isSel ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                <span className="text-[10px] uppercase tracking-wider opacity-80">
                  {h.weekdayShort}
                </span>
                <span className="text-sm font-semibold mt-0.5">{h.dayNumber}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Adaptive Tablet Spread (Portrait stacks nicely; Landscape side-by-side) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: Burgundy Top Priorities + Checklist com Bolinhas + Wellness */}
        <div className="lg:col-span-6 space-y-5">
          {/* Priorities Card (100% Monochromatic) */}
          <div className="planner-card p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] font-semibold opacity-85">
                Prioridades do Dia
              </span>
              <span className="text-[11px] opacity-70">Top 3</span>
            </div>
            {focusItems.map((val, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2.5 border-b pb-1.5"
                style={{ borderColor: 'var(--highlight-border)' }}
              >
                <span
                  className="w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-semibold shrink-0"
                  style={{ borderColor: 'var(--highlight-text)' }}
                >
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    onUpdateDaily(selectedDate, (cur) => {
                      const nextFocus = [cur.focus[0] || '', cur.focus[1] || '', cur.focus[2] || ''];
                      nextFocus[idx] = nextVal;
                      return { ...cur, focus: nextFocus };
                    });
                  }}
                  placeholder={`Prioridade ${idx + 1}...`}
                  className="w-full bg-transparent text-sm focus:outline-none placeholder:opacity-50"
                  style={{ color: 'var(--highlight-text)' }}
                />
              </div>
            ))}
          </div>

          {/* CHECKLIST DO DIA COM BOLINHAS ○ (requested specifically by the user!) */}
          <div className="planner-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
                  Checklist do Dia
                </h3>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Toque na bolinha para preencher ou pinte direto com a S Pen
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTaskFont}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full border transition cursor-pointer"
                  style={{
                    background: usingHandwritingForTasks ? 'var(--accent)' : 'var(--bg-card-soft)',
                    color: usingHandwritingForTasks ? 'var(--accent-text)' : 'var(--accent)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  title="Alternar entre fonte normal e sua letra na checklist"
                >
                  {usingHandwritingForTasks ? 'Letra: Minha Letra' : 'Letra: Normal'}
                </button>
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-full"
                  style={{ background: 'var(--bg-card-soft)', color: 'var(--accent)' }}
                >
                  {entry.tasks.filter((t) => t.done).length}/{entry.tasks.length}
                </span>
              </div>
            </div>

            <form onSubmit={handleAddTask} className="flex items-center gap-2">
              <input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Adicionar tarefa na checklist..."
                className="flex-1 px-3.5 py-2 rounded-xl text-sm focus:outline-none"
                style={{
                  background: 'var(--bg-card-soft)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="submit"
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                title="Adicionar tarefa"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {/* Task rows with crisp fillable bubbles ○ */}
            <div className="divide-y" style={{ borderColor: 'var(--paper-line)' }}>
              {entry.tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 py-2.5 group"
                  style={{ borderColor: 'var(--paper-line)' }}
                >
                  <button
                    onClick={() =>
                      onUpdateDaily(selectedDate, (cur) => ({
                        ...cur,
                        tasks: cur.tasks.map((t) =>
                          t.id === task.id ? { ...t, done: !t.done } : t
                        ),
                      }))
                    }
                    className="w-5 h-5 rounded-full border-[1.8px] flex items-center justify-center shrink-0 transition cursor-pointer"
                    style={{
                      borderColor: 'var(--accent)',
                      background: task.done ? 'var(--accent)' : 'transparent',
                    }}
                    title="Preencher / desmarcar bolinha"
                  >
                    {task.done && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: 'var(--accent-text)' }}
                      />
                    )}
                  </button>

                  <div className={`flex-1 min-w-0 ${task.done ? 'line-through opacity-55' : ''}`}>
                    <HandwrittenText
                      text={task.text}
                      config={data.settings.handwriting}
                      theme={data.settings.theme}
                      enabled={data.settings.handwriting.enabledForTasks}
                      sizePx={19}
                    />
                  </div>

                  <button
                    onClick={() =>
                      onUpdateDaily(selectedDate, (cur) => ({
                        ...cur,
                        tasks: cur.tasks.filter((t) => t.id !== task.id),
                      }))
                    }
                    className="opacity-0 group-hover:opacity-70 hover:opacity-100 p-1 cursor-pointer transition"
                    style={{ color: 'var(--text-muted)' }}
                    title="Remover"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {/* Extra blank bubble lines specifically for freehand S Pen writing! */}
              {Array.from({ length: blankBubbleCount }).map((_, idx) => (
                <div
                  key={`blank-${idx}`}
                  className="flex items-center gap-3 py-3"
                  style={{ borderColor: 'var(--paper-line)' }}
                >
                  <span
                    className="w-5 h-5 rounded-full border-[1.6px] shrink-0 opacity-65"
                    style={{ borderColor: 'var(--accent)' }}
                  />
                  <span className="h-4 flex-1" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Agenda do Dia (Sem horários livre OU Com horários) + Notas */}
        <div className="lg:col-span-6 space-y-5">
          {/* Compromissos / Agenda do Dia */}
          <div className="planner-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
                  {data.settings.showHourlySchedule
                    ? 'Agenda com Horários'
                    : 'Compromissos & Rotina Livre'}
                </h3>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Eventos do Google Agenda e compromissos do dia
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleCalendarFont}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full border transition cursor-pointer"
                  style={{
                    background: usingHandwritingForCalendar ? 'var(--accent)' : 'var(--bg-card-soft)',
                    color: usingHandwritingForCalendar ? 'var(--accent-text)' : 'var(--accent)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  title="Alternar entre fonte normal e sua letra nos compromissos"
                >
                  {usingHandwritingForCalendar ? 'Letra: Minha Letra' : 'Letra: Normal'}
                </button>
                <span
                  className="text-[11px] px-2.5 py-1 rounded-full font-medium"
                  style={{ background: 'var(--blue-surface)', color: 'var(--blue-surface-text)' }}
                >
                  {dayEvents.length} {dayEvents.length === 1 ? 'evento' : 'eventos'}
                </span>
              </div>
            </div>

            {/* Quick Add Event (saves locally + pushes to Google Calendar if connected!) */}
            <form onSubmit={handleCreateEvent} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                type="text"
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="Novo compromisso..."
                className="flex-1 min-w-[160px] px-3.5 py-2 rounded-xl text-sm focus:outline-none"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              />
              <input
                type="time"
                value={newEventTime}
                onChange={(e) => setNewEventTime(e.target.value)}
                className="w-28 px-2.5 py-2 rounded-xl text-xs focus:outline-none"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                title="Horário (opcional)"
              />
              <button
                type="submit"
                disabled={addingEvent}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
                style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                + Adicionar
              </button>
            </form>

            {!data.settings.showHourlySchedule ? (
              /* FREE / UNTIMED DAILY VIEW (Default per user preference!) */
              <div className="space-y-2.5">
                {dayEvents.length === 0 ? (
                  <div
                    className="rounded-2xl p-5 paper-grid min-h-[160px] flex flex-col justify-between"
                    style={{ background: 'var(--bg-card-soft)' }}
                  >
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Sem compromissos marcados para este dia. Espaço livre para escrever com a caneta ou adicionar eventos acima.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dayEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border-l-4 group"
                        style={{
                          background: 'var(--bg-card-soft)',
                          borderLeftColor: 'var(--accent)',
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <HandwrittenText
                            text={ev.title}
                            config={data.settings.handwriting}
                            theme={data.settings.theme}
                            enabled={data.settings.handwriting.enabledForCalendar}
                            sizePx={21}
                          />
                          <div className="text-[11px] mt-1 flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                            {ev.startTime && (
                              <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                                {ev.startTime}
                                {ev.endTime ? ` – ${ev.endTime}` : ''}
                              </span>
                            )}
                            {ev.location && <span>• {ev.location}</span>}
                            <span>
                              •{' '}
                              {ev.source === 'google'
                                ? 'Google Agenda'
                                : ev.source === 'demo'
                                ? 'Exemplo Google Agenda'
                                : 'Planner'}
                            </span>
                          </div>
                        </div>
                        {ev.source === 'local' && (
                          <button
                            onClick={() => onDeleteEvent(ev.id)}
                            className="opacity-0 group-hover:opacity-75 p-1 cursor-pointer"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Extra Ruled Free Space for Stylus */}
                <div className="pt-2">
                  <div className="text-[11px] uppercase tracking-widest mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Espaço Livre • Manhã / Tarde / Noite
                  </div>
                  <textarea
                    value={entry.notes}
                    onChange={(e) =>
                      onUpdateDaily(selectedDate, (cur) => ({ ...cur, notes: e.target.value }))
                    }
                    placeholder="Anote pensamentos, lembretes ou escreva à mão aqui..."
                    rows={7}
                    className="w-full rounded-2xl p-3.5 paper-lined resize-none focus:outline-none text-sm"
                    style={{
                      background: 'var(--bg-card-soft)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            ) : (
              /* OPTIONAL HOURLY SCHEDULE (06:00 - 23:00) */
              <div className="divide-y max-h-[540px] overflow-y-auto pr-1" style={{ borderColor: 'var(--paper-line)' }}>
                {SCHEDULE_HOURS.map((hour) => {
                  const hourNum = hour.slice(0, 2);
                  const matching = dayEvents.filter((e) => e.startTime?.startsWith(hourNum));
                  return (
                    <div
                      key={hour}
                      className="flex items-start gap-3 py-2 min-h-[38px]"
                      style={{ borderColor: 'var(--paper-line)' }}
                    >
                      <span
                        className="text-[11px] font-medium w-11 shrink-0 pt-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {hour}
                      </span>
                      <div className="flex-1 space-y-1">
                        {matching.map((ev) => (
                          <div
                            key={ev.id}
                            className="px-3 py-1.5 rounded-xl border-l-[3px]"
                            style={{
                              background: 'var(--bg-card-soft)',
                              borderLeftColor: 'var(--accent)',
                            }}
                          >
                            <HandwrittenText
                              text={ev.title}
                              config={data.settings.handwriting}
                              theme={data.settings.theme}
                              enabled={data.settings.handwriting.enabledForCalendar}
                              sizePx={19}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
