import React from 'react';
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Feather,
  GraduationCap,
  NotebookPen,
  Wallet,
} from 'lucide-react';
import type { PlannerData, PlannerEvent, ViewId } from '../types';
import { MONTHS_PT, formatDayHeader } from '../utils/dates';
import { HandwrittenText } from '../components/HandwrittenText';
import { buildGoogleCalendarQuickAddUrl } from '../utils/googleCalendar';

interface DashboardViewProps {
  data: PlannerData;
  selectedDate: string;
  allEvents: PlannerEvent[];
  onSelectView: (v: ViewId) => void;
  onSelectDate: (dateKey: string, jumpToDaily?: boolean) => void;
  onOpenHandwriting: () => void;
  onOpenCalendarSettings: () => void;
  onOpenPdfExport: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  selectedDate,
  allEvents,
  onSelectView,
  onSelectDate,
  onOpenHandwriting,
  onOpenCalendarSettings,
  onOpenPdfExport,
}) => {
  const header = formatDayHeader(selectedDate);
  const dailyEntry = data.daily[selectedDate];
  const dayEvents = allEvents
    .filter((e) => e.date >= selectedDate)
    .sort((a, b) => `${a.date}${a.startTime || ''}`.localeCompare(`${b.date}${b.startTime || ''}`))
    .slice(0, 6);

  const shortcuts: { id: ViewId; label: string; subtitle: string; icon: React.ReactNode }[] = [
    { id: 'diario', label: 'Visão Diária', subtitle: 'Checklist & rotina', icon: <Calendar className="w-5 h-5" /> },
    { id: 'semanal', label: 'Visão Semanal', subtitle: 'Dom a Sáb', icon: <CalendarRange className="w-5 h-5" /> },
    { id: 'mensal', label: 'Visão Mensal', subtitle: 'Mês & hábitos', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'anual', label: 'Calendário 2027', subtitle: '12 meses & metas', icon: <Compass className="w-5 h-5" /> },
    { id: 'colegio', label: 'Colégio • Notas', subtitle: 'Médias & faltas', icon: <GraduationCap className="w-5 h-5" /> },
    { id: 'financas', label: 'Finanças', subtitle: 'Controle mensal', icon: <Wallet className="w-5 h-5" /> },
    { id: 'habitos', label: 'Hábitos', subtitle: 'Constância diária', icon: <CheckCircle2 className="w-5 h-5" /> },
    { id: 'leituras', label: 'Minhas Leituras', subtitle: 'Livros & notas', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'caderno', label: 'Caderno Livre', subtitle: 'Ideias & S Pen', icon: <NotebookPen className="w-5 h-5" /> },
  ];

  const completedTasks = dailyEntry?.tasks.filter((t) => t.done).length || 0;
  const totalTasks = dailyEntry?.tasks.length || 0;

  return (
    <div className="space-y-6 pb-20">
      {/* Editorial Cover Hero Banner (100% Monochromatic) */}
      <div className="planner-card p-6 sm:p-8 relative overflow-hidden flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="relative z-10">
          <div className="text-[11px] uppercase tracking-[0.26em] mb-2" style={{ color: 'var(--text-muted)' }}>
            Índice Interativo • {MONTHS_PT[header.monthIndex]} .{String(header.monthIndex + 1).padStart(2, '0')}
          </div>
          <h1
            className="font-editorial text-5xl sm:text-6xl font-medium tracking-[0.06em] leading-[0.95]"
            style={{ color: 'var(--accent)' }}
          >
            PLANNER &apos;{String(data.settings.year).slice(-2)}
          </h1>
          <p className="text-sm mt-3 max-w-md" style={{ color: 'var(--text-secondary)' }}>
            Seu planner em bordô &amp; azul — sincronizado com o Google Agenda e pronto para o Samsung Notes.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-2.5">
          <button
            onClick={onOpenPdfExport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar PDF Samsung Notes</span>
          </button>
          <button
            onClick={onOpenHandwriting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium transition cursor-pointer border"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
          >
            <Feather className="w-3.5 h-3.5" />
            <span>Minha Letra</span>
          </button>
          <button
            onClick={onOpenCalendarSettings}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium transition cursor-pointer border"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {data.settings.googleCalendar.connectedEmail ? 'Google Conectado' : 'Conectar Google'}
            </span>
          </button>
        </div>
      </div>

      {/* Shortcuts Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {shortcuts.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelectView(item.id)}
            className="planner-card p-4 flex flex-col items-center text-center gap-2.5 transition hover:-translate-y-0.5 cursor-pointer group"
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center transition"
              style={{
                background: 'var(--bg-card-soft)',
                color: 'var(--accent)',
              }}
            >
              {item.icon}
            </div>
            <div>
              <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {item.label}
              </div>
              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {item.subtitle}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Upcoming Google Calendar Events */}
      <div className="planner-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Google Agenda • {completedTasks}/{totalTasks} tarefas concluídas hoje
            </div>
            <h2 className="text-base font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              Próximos Compromissos
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSelectView('diario')}
              className="px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
            >
              Abrir Visão Diária →
            </button>
            <a
              href={buildGoogleCalendarQuickAddUrl(selectedDate)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <span>Google Agenda</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {dayEvents.length === 0 ? (
          <div
            className="rounded-2xl p-6 text-center text-sm"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-muted)' }}
          >
            Nenhum compromisso próximo. Conecte seu Google Agenda ou adicione eventos na Visão Diária!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {dayEvents.map((ev) => {
              const evHead = formatDayHeader(ev.date);
              return (
                <button
                  key={ev.id}
                  onClick={() => onSelectDate(ev.date, true)}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl text-left transition cursor-pointer"
                  style={{ background: 'var(--bg-card-soft)' }}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0"
                    style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <span className="text-sm font-bold leading-none">{evHead.dayNumber}</span>
                    <span className="text-[9px] uppercase tracking-wider mt-0.5 opacity-85">
                      {evHead.monthName.slice(0, 3)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <HandwrittenText
                      text={ev.title}
                      config={data.settings.handwriting}
                      theme={data.settings.theme}
                      enabled={data.settings.handwriting.enabledForCalendar}
                      sizePx={20}
                    />
                    <div className="text-[11px] flex items-center gap-2 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      <span>{ev.startTime ? `${ev.startTime}${ev.endTime ? ` – ${ev.endTime}` : ''}` : 'Dia inteiro'}</span>
                      <span>•</span>
                      <span>{ev.source === 'google' ? 'Google Agenda' : ev.source === 'demo' ? 'Exemplo Agenda' : 'Local'}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
