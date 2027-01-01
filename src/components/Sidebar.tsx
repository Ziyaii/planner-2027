import React from 'react';
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  GraduationCap,
  Home,
  LayoutGrid,
  Menu,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import type { PlannerEvent, ThemeId, ViewId, WeekStart } from '../types';
import {
  MONTHS_PT,
  fromDateKey,
  getMonthGrid,
  getOrderedWeekdayLetters,
  getTodayDateKey,
} from '../utils/dates';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (v: ViewId) => void;
  selectedDate: string;
  onSelectDate: (dateKey: string, jumpToDaily?: boolean) => void;
  theme: ThemeId;
  onSelectTheme: (t: ThemeId) => void;
  weekStart: WeekStart;
  year: number;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  mobileDrawerOpen: boolean;
  onToggleMobileDrawer: () => void;
  onCloseMobileDrawer: () => void;
  onOpenCalendarSettings: () => void;
  onOpenPdfExport: () => void;
  googleConnected: boolean;
  events: PlannerEvent[];
}

const THEME_OPTIONS: { id: ThemeId; label: string; dot: string; ring: string }[] = [
  { id: 'rosa-noite', label: 'Rosa Noite', dot: '#f29bc0', ring: '#f8e8f0' },
  { id: 'azul-editorial', label: 'Azul & Bordô', dot: '#b9cad8', ring: '#27070d' },
  { id: 'bordo-noite', label: 'Bordô Noite', dot: '#27070d', ring: '#b9cad8' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  selectedDate,
  onSelectDate,
  theme,
  onSelectTheme,
  weekStart,
  year,
  sidebarOpen,
  onToggleSidebar,
  mobileDrawerOpen,
  onToggleMobileDrawer,
  onCloseMobileDrawer,
  onOpenCalendarSettings,
  onOpenPdfExport,
  googleConnected,
  events,
}) => {
  const curDate = fromDateKey(selectedDate);
  const activeYear = curDate.getFullYear();
  const activeMonth = curDate.getMonth();
  const todayKey = getTodayDateKey();
  const miniCells = getMonthGrid(activeYear, activeMonth, weekStart);
  const weekdayLetters = getOrderedWeekdayLetters(weekStart);

  const eventDatesSet = new Set(events.map((e) => e.date));

  const railItems: { id: ViewId; icon: React.ReactNode; label: string }[] = [
    { id: 'inicio', icon: <Home className="w-[18px] h-[18px]" />, label: 'Início' },
    { id: 'diario', icon: <Calendar className="w-[18px] h-[18px]" />, label: 'Diário' },
    { id: 'semanal', icon: <CalendarRange className="w-[18px] h-[18px]" />, label: 'Semanal' },
    { id: 'mensal', icon: <CalendarDays className="w-[18px] h-[18px]" />, label: 'Mensal' },
    { id: 'anual', icon: <LayoutGrid className="w-[18px] h-[18px]" />, label: 'Anual' },
    { id: 'colegio', icon: <GraduationCap className="w-[18px] h-[18px]" />, label: 'Colégio' },
    { id: 'financas', icon: <Wallet className="w-[18px] h-[18px]" />, label: 'Finanças' },
    { id: 'habitos', icon: <CheckCircle2 className="w-[18px] h-[18px]" />, label: 'Hábitos' },
    { id: 'caderno', icon: <NotebookPen className="w-[18px] h-[18px]" />, label: 'Caderno' },
  ];

  const primaryNavItems: { id: ViewId; label: string; icon: React.ReactNode }[] = [
    { id: 'inicio', label: 'Início', icon: <Home className="w-3.5 h-3.5" /> },
    { id: 'diario', label: 'Visão Diária', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'semanal', label: 'Visão Semanal', icon: <CalendarRange className="w-3.5 h-3.5" /> },
    { id: 'mensal', label: 'Visão Mensal', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'anual', label: 'Calendário Anual', icon: <Compass className="w-3.5 h-3.5" /> },
  ];

  const toolNavItems: { id: ViewId; icon: React.ReactNode; label: string }[] = [
    { id: 'colegio', icon: <GraduationCap className="w-3.5 h-3.5" />, label: 'Colégio • Notas' },
    { id: 'financas', icon: <Wallet className="w-3.5 h-3.5" />, label: 'Finanças' },
    { id: 'habitos', icon: <CheckCircle2 className="w-3.5 h-3.5" />, label: 'Hábitos' },
    { id: 'leituras', icon: <BookOpen className="w-3.5 h-3.5" />, label: 'Minhas Leituras' },
    { id: 'caderno', icon: <NotebookPen className="w-3.5 h-3.5" />, label: 'Caderno & Ideias' },
  ];

  const mobileBottomItems: { id: ViewId; label: string; icon: React.ReactNode }[] = [
    { id: 'inicio', label: 'Início', icon: <Home className="w-5 h-5" /> },
    { id: 'diario', label: 'Diário', icon: <Calendar className="w-5 h-5" /> },
    { id: 'semanal', label: 'Semanal', icon: <CalendarRange className="w-5 h-5" /> },
    { id: 'mensal', label: 'Mensal', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'colegio', label: 'Colégio', icon: <GraduationCap className="w-5 h-5" /> },
  ];

  const handleSelectView = (v: ViewId) => {
    onSelectView(v);
    onCloseMobileDrawer();
    if (window.innerWidth >= 768 && window.innerWidth < 1024 && sidebarOpen) {
      onToggleSidebar();
    }
  };

  const handleMonthClick = (monthIdx: number) => {
    const newDate = `${activeYear}-${String(monthIdx + 1).padStart(2, '0')}-01`;
    onSelectDate(newDate, false);
    if (activeView !== 'mensal' && activeView !== 'diario' && activeView !== 'semanal') {
      onSelectView('mensal');
    }
    onCloseMobileDrawer();
  };

  const shiftMiniMonth = (delta: number) => {
    const next = new Date(activeYear, activeMonth + delta, 1);
    const dk = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`;
    onSelectDate(dk, false);
  };

  const shiftSidebarYear = (delta: number) => {
    const targetYear = activeYear + delta;
    const maxDay = new Date(targetYear, activeMonth + 1, 0).getDate();
    const day = Math.min(curDate.getDate(), maxDay);
    const dk = `${targetYear}-${String(activeMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    onSelectDate(dk, false);
  };

  const renderPanelContent = (isMobile = false) => (
    <div
      className={`${isMobile ? 'w-[285px] max-w-[84vw]' : 'w-56'} flex flex-col justify-between h-full py-4 px-3.5 border-r overflow-hidden`}
      style={{
        background: 'var(--bg-sidebar)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="overflow-y-auto pr-0.5 flex-1 space-y-4">
        {/* Brand Header + Theme Dots */}
        <div className="flex items-center justify-between px-1">
          <div>
            <div
              className="text-[10px] uppercase tracking-[0.2em]"
              style={{ color: 'var(--text-muted)' }}
            >
              Planner
            </div>
            <div
              className="font-editorial text-2xl font-semibold leading-none tracking-wide"
              style={{ color: 'var(--text-primary)' }}
            >
              &apos;{String(year).slice(-2)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSelectTheme(t.id)}
                  className="w-4 h-4 rounded-full transition-transform cursor-pointer"
                  style={{
                    background: t.dot,
                    transform: theme === t.id ? 'scale(1.22)' : 'scale(1)',
                    outline:
                      theme === t.id
                        ? `2px solid ${t.ring}`
                        : '1px solid rgba(185, 202, 216, 0.35)',
                    outlineOffset: '1.5px',
                  }}
                  title={t.label}
                />
              ))}
            </div>
            {isMobile && (
              <button
                onClick={() => {
                  onCloseMobileDrawer();
                  if (window.innerWidth >= 768 && window.innerWidth < 1024 && sidebarOpen) {
                    onToggleSidebar();
                  }
                }}
                className="p-1.5 rounded-full ml-1 cursor-pointer"
                style={{ color: 'var(--accent)' }}
                title="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Samsung Notes PDF Quick Pill */}
        <button
          onClick={() => {
            onCloseMobileDrawer();
            onOpenPdfExport();
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
          style={{
            background: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          <span className="flex items-center gap-2">
            <Download className="w-3.5 h-3.5" />
            <span>PDF Samsung Notes</span>
          </span>
          <span className="text-[10px] opacity-80">V / H</span>
        </button>

        {/* Primary Views */}
        <div className="space-y-0.5">
          <div
            className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--text-muted)' }}
          >
            Navegação
          </div>
          {primaryNavItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectView(item.id)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] transition cursor-pointer text-left"
                style={{
                  background: isActive ? 'var(--accent-soft)' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                <span style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tools */}
        <div className="space-y-0.5">
          <div
            className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--text-muted)' }}
          >
            Ferramentas
          </div>
          {toolNavItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectView(item.id)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] transition cursor-pointer text-left"
                style={{
                  background: isActive ? 'var(--accent-soft)' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                <span style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* 12 Months */}
        <div className="space-y-0.5">
          <div className="flex items-center justify-between px-2 pb-1">
            <span
              className="text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--text-muted)' }}
            >
              Meses {activeYear}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => shiftSidebarYear(-1)}
                className="w-5 h-5 rounded-md flex items-center justify-center cursor-pointer opacity-75 hover:opacity-100"
                style={{ color: 'var(--text-secondary)' }}
                title="Ano anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => shiftSidebarYear(1)}
                className="w-5 h-5 rounded-md flex items-center justify-center cursor-pointer opacity-75 hover:opacity-100"
                style={{ color: 'var(--text-secondary)' }}
                title="Próximo ano"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-0.5">
            {MONTHS_PT.map((m, idx) => {
              const isCurrent = idx === activeMonth;
              return (
                <button
                  key={m}
                  onClick={() => handleMonthClick(idx)}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition cursor-pointer text-left"
                  style={{
                    background: isCurrent ? 'var(--accent-soft)' : 'transparent',
                    color: isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)',
                    fontWeight: isCurrent ? 600 : 400,
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      background: isCurrent ? 'var(--accent)' : 'var(--border-strong)',
                    }}
                  />
                  <span className="truncate">{m}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom-left Mini Calendar */}
      <div
        className="mt-3 pt-3 border-t shrink-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between mb-1.5 px-1 gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => shiftMiniMonth(-1)}
              className="w-5 h-5 rounded-md flex items-center justify-center cursor-pointer opacity-75 hover:opacity-100"
              style={{ color: 'var(--text-secondary)' }}
              title="Mês anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleSelectView('mensal')}
              className="text-xs font-semibold cursor-pointer hover:underline truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {MONTHS_PT[activeMonth].slice(0, 3)} {activeYear}
            </button>
            <button
              type="button"
              onClick={() => shiftMiniMonth(1)}
              className="w-5 h-5 rounded-md flex items-center justify-center cursor-pointer opacity-75 hover:opacity-100"
              style={{ color: 'var(--text-secondary)' }}
              title="Próximo mês"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectDate(todayKey, true);
              onCloseMobileDrawer();
            }}
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer shrink-0"
            style={{
              background: selectedDate === todayKey ? 'var(--accent)' : 'var(--bg-card-soft)',
              color: selectedDate === todayKey ? 'var(--accent-text)' : 'var(--accent)',
            }}
            title="Ir para o dia de hoje"
          >
            Hoje
          </button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
          {weekdayLetters.map((l, i) => (
            <div
              key={i}
              className="text-[10px] font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              {l}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {miniCells.map((cell) => {
            const isSelected = cell.dateKey === selectedDate;
            const isToday = cell.dateKey === todayKey;
            const hasEvent = eventDatesSet.has(cell.dateKey);
            return (
              <button
                key={cell.dateKey}
                onClick={() => {
                  onSelectDate(cell.dateKey, true);
                  onCloseMobileDrawer();
                }}
                className="relative h-6 rounded-md text-[11px] flex items-center justify-center transition cursor-pointer"
                style={{
                  background: isSelected ? 'var(--accent)' : 'transparent',
                  color: isSelected
                    ? 'var(--accent-text)'
                    : cell.inMonth
                    ? 'var(--text-primary)'
                    : 'var(--text-muted)',
                  opacity: cell.inMonth ? 1 : 0.38,
                  fontWeight: isSelected || isToday ? 700 : 400,
                  boxShadow: isToday && !isSelected ? 'inset 0 0 0 1.4px var(--accent)' : undefined,
                }}
              >
                {cell.day}
                {hasEvent && !isSelected && (
                  <span
                    className="absolute bottom-0.5 w-1 h-1 rounded-full"
                    style={{ background: 'var(--accent)' }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* ===== MOBILE TOP BAR (< 768px) ===== */}
      <header
        className="md:hidden fixed top-0 inset-x-0 z-30 border-b select-none"
        style={{
          background: 'var(--bg-shell)',
          borderColor: 'var(--border-subtle)',
          paddingTop: 'var(--safe-top)',
        }}
      >
        <div className="h-14 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleMobileDrawer}
              className="w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent)' }}
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleSelectView('inicio')}
              className="flex items-baseline gap-1.5 cursor-pointer"
            >
              <span className="font-editorial text-2xl font-semibold leading-none" style={{ color: 'var(--accent)' }}>
                Planner &apos;{String(year).slice(-2)}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onOpenPdfExport}
              className="w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent)' }}
              title="PDF Samsung Notes"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenCalendarSettings}
              className="relative w-9 h-9 rounded-xl flex items-center justify-center border cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent)' }}
              title="Google Agenda & Nuvem"
            >
              <Settings className="w-4 h-4" />
              {googleConnected && (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                  style={{ background: 'var(--accent)', boxShadow: '0 0 0 2px var(--bg-rail)' }}
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ===== MOBILE SLIDE-OVER DRAWER (< 768px) ===== */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onCloseMobileDrawer}
          />
          <div
            className="relative z-10 h-full shadow-2xl"
            style={{
              background: 'var(--bg-sidebar)',
              paddingTop: 'var(--safe-top)',
              paddingBottom: 'var(--safe-bottom)',
            }}
          >
            {renderPanelContent(true)}
          </div>
        </div>
      )}

      {/* ===== MOBILE BOTTOM TAB BAR (< 768px) ===== */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t px-1 pt-1.5 pb-2 grid grid-cols-5 select-none"
        style={{
          background: 'var(--bg-shell)',
          borderColor: 'var(--border-subtle)',
          paddingBottom: 'max(0.5rem, var(--safe-bottom))',
        }}
      >
        {mobileBottomItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectView(item.id)}
              className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition cursor-pointer"
              style={{
                background: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              {item.icon}
              <span className="text-[10px] font-medium leading-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ===== TABLET PORTRAIT OVERLAY DRAWER (768px - 1023px) ===== */}
      {sidebarOpen && (
        <div className="hidden md:flex lg:hidden fixed inset-0 z-50">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onToggleSidebar}
          />
          <div
            className="relative z-10 h-full ml-16 shadow-2xl"
            style={{
              background: 'var(--bg-sidebar)',
              paddingTop: 'var(--safe-top)',
              paddingBottom: 'var(--safe-bottom)',
            }}
          >
            {renderPanelContent(true)}
          </div>
        </div>
      )}

      {/* ===== TABLET & DESKTOP DUAL SIDEBAR (>= 768px) ===== */}
      <aside className="hidden md:flex shrink-0 h-full select-none z-30">
        <div className="flex flex-col items-center py-3 pl-2.5 pr-1.5 h-full">
          <div
            className="flex flex-col items-center justify-between w-12 h-full rounded-[26px] py-3.5 border"
            style={{ background: 'var(--bg-rail)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-col items-center gap-2">
              <button
                onClick={onToggleSidebar}
                className="w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer mb-1"
                style={{ color: 'var(--rail-icon)' }}
                title={sidebarOpen ? 'Recolher menu' : 'Expandir menu'}
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="w-[18px] h-[18px]" />
                ) : (
                  <PanelLeftOpen className="w-[18px] h-[18px]" />
                )}
              </button>

              {railItems.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectView(item.id)}
                    className="w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer"
                    style={{
                      background: isActive ? 'var(--bg-rail-pill)' : 'transparent',
                      color: isActive ? 'var(--rail-icon-active)' : 'var(--rail-icon)',
                    }}
                    title={item.label}
                  >
                    {item.icon}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                onClick={onOpenPdfExport}
                className="w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer"
                style={{ color: 'var(--rail-icon)', background: 'transparent' }}
                title="Baixar PDF Interativo para Samsung Notes"
              >
                <Download className="w-[17px] h-[17px]" />
              </button>

              <button
                onClick={onOpenCalendarSettings}
                className="relative w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer"
                style={{ color: 'var(--rail-icon)' }}
                title="Google Agenda & Nuvem"
              >
                <Settings className="w-[17px] h-[17px]" />
                {googleConnected && (
                  <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                  style={{ background: 'var(--accent)', boxShadow: '0 0 0 2px var(--bg-rail)' }}
                />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Persistent side panel on Landscape Tablet / Desktop (>= 1024px) */}
        <div className="hidden lg:flex h-full">
          {sidebarOpen && renderPanelContent(false)}
        </div>
      </aside>
    </>
  );
};
