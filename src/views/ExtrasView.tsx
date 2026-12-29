import React, { useState } from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import type {
  BookItem,
  FinanceEntry,
  NotebookPage,
  PlannerData,
  ViewId,
} from '../types';
import { MONTHS_PT, fromDateKey, toMonthKey } from '../utils/dates';

interface ExtrasViewProps {
  activeView: ViewId;
  data: PlannerData;
  selectedDate: string;
  onUpdateData: (updater: (prev: PlannerData) => PlannerData) => void;
}

export const ExtrasView: React.FC<ExtrasViewProps> = ({
  activeView,
  data,
  selectedDate,
  onUpdateData,
}) => {
  const cur = fromDateKey(selectedDate);
  const year = cur.getFullYear();
  const monthIndex = cur.getMonth();
  const monthKey = toMonthKey(year, monthIndex);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  // Finance form
  const [finTitle, setFinTitle] = useState('');
  const [finCat, setFinCat] = useState('Geral');
  const [finAmount, setFinAmount] = useState('');
  const [finType, setFinType] = useState<'receita' | 'despesa'>('despesa');

  // Habit form
  const [habitName, setHabitName] = useState('');

  // Book form & filter
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookTotalPages, setBookTotalPages] = useState('');
  const [bookFilter, setBookFilter] = useState<'todos' | BookItem['status']>('todos');

  // Notebook
  const [activeNoteId, setActiveNoteId] = useState(data.notebooks[0]?.id || 'nb1');

  if (activeView === 'financas') {
    const parseCurrencyBR = (raw: string): number => {
      const cleaned = raw.replace(/[R$\s]/g, '').trim();
      if (!cleaned) return Number.NaN;
      let normalized = cleaned;
      if (cleaned.includes(',') && cleaned.includes('.')) {
        // e.g. "1.250,81" -> "1250.81"
        normalized = cleaned.replace(/\./g, '').replace(',', '.');
      } else if (cleaned.includes(',')) {
        // e.g. "6,81" -> "6.81"
        normalized = cleaned.replace(',', '.');
      }
      const parsed = Number.parseFloat(normalized);
      if (!Number.isFinite(parsed)) return Number.NaN;
      return Math.round(Math.abs(parsed) * 100) / 100;
    };

    const formatCurrencyBR = (n: number): string =>
      n.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

    const monthFin = data.finances.filter((f) => f.monthKey === monthKey);
    const totalReceita =
      Math.round(
        monthFin
          .filter((f) => f.type === 'receita')
          .reduce((s, f) => s + f.amount, 0) * 100
      ) / 100;
    const totalDespesa =
      Math.round(
        monthFin
          .filter((f) => f.type === 'despesa')
          .reduce((s, f) => s + f.amount, 0) * 100
      ) / 100;
    const saldo = Math.round((totalReceita - totalDespesa) * 100) / 100;

    const addFinance = (e: React.FormEvent) => {
      e.preventDefault();
      const val = parseCurrencyBR(finAmount);
      if (!finTitle.trim() || Number.isNaN(val)) return;
      const entry: FinanceEntry = {
        id: `fin-${Date.now()}`,
        date: selectedDate,
        monthKey,
        title: finTitle.trim(),
        category: finCat.trim() || 'Geral',
        amount: val,
        type: finType,
        paid: false,
      };
      onUpdateData((prev) => ({ ...prev, finances: [...prev.finances, entry] }));
      setFinTitle('');
      setFinAmount('');
    };

    return (
      <div className="space-y-5 pb-24">
        <div className="planner-card p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
              Controle Financeiro
            </div>
            <h1 className="font-editorial text-4xl font-semibold" style={{ color: 'var(--accent)' }}>
              {MONTHS_PT[monthIndex]} {year}
            </h1>
          </div>
          <div className="w-full sm:w-auto grid grid-cols-3 gap-2 sm:gap-3 text-right">
            <div className="px-2.5 sm:px-4 py-2 rounded-2xl border" style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Entradas</div>
              <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--accent)' }}>R$ {formatCurrencyBR(totalReceita)}</div>
            </div>
            <div className="px-2.5 sm:px-4 py-2 rounded-2xl border" style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Saídas</div>
              <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--accent)' }}>R$ {formatCurrencyBR(totalDespesa)}</div>
            </div>
            <div className="px-2.5 sm:px-4 py-2 rounded-2xl" style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}>
              <div className="text-[9px] sm:text-[10px] uppercase tracking-wider opacity-75">Saldo</div>
              <div className="text-xs sm:text-sm font-bold truncate">R$ {formatCurrencyBR(saldo)}</div>
            </div>
          </div>
        </div>

        <form onSubmit={addFinance} className="planner-card p-4 flex flex-wrap gap-2.5 items-center">
          <select
            value={finType}
            onChange={(e) => setFinType(e.target.value as 'receita' | 'despesa')}
            className="px-3 py-2 rounded-xl text-xs font-semibold focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          >
            <option value="despesa">Despesa</option>
            <option value="receita">Receita</option>
          </select>
          <input
            type="text"
            value={finTitle}
            onChange={(e) => setFinTitle(e.target.value)}
            placeholder="Descrição (ex: Aluguel, Salário...)"
            className="flex-1 min-w-[160px] px-3 py-2 rounded-xl text-sm focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          />
          <input
            type="text"
            value={finCat}
            onChange={(e) => setFinCat(e.target.value)}
            placeholder="Categoria"
            className="w-32 px-3 py-2 rounded-xl text-sm focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          />
          <input
            type="text"
            inputMode="decimal"
            value={finAmount}
            onChange={(e) => setFinAmount(e.target.value)}
            placeholder="Ex: 6,81"
            className="w-28 px-3 py-2 rounded-xl text-sm focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            + Lançar
          </button>
        </form>

        <div className="planner-card p-5 space-y-2">
          {monthFin.length === 0 ? (
            <div className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>
              Nenhum lançamento em {MONTHS_PT[monthIndex]}.
            </div>
          ) : (
            monthFin.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl"
                style={{ background: 'var(--bg-card-soft)' }}
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() =>
                      onUpdateData((prev) => ({
                        ...prev,
                        finances: prev.finances.map((f) =>
                          f.id === item.id ? { ...f, paid: !f.paid } : f
                        ),
                      }))
                    }
                    className="w-5 h-5 rounded-full border-[1.7px] cursor-pointer"
                    style={{
                      borderColor: 'var(--accent)',
                      background: item.paid ? 'var(--accent)' : 'transparent',
                    }}
                    title="Marcar como pago/recebido"
                  />
                  <div>
                    <div className={`text-sm font-medium ${item.paid ? 'line-through opacity-60' : ''}`}>
                      {item.title}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {item.category} • {item.type === 'receita' ? 'Entrada' : 'Saída'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: item.type === 'receita' ? 'var(--blue-accent)' : 'var(--accent)' }}
                  >
                    {item.type === 'receita' ? '+' : '−'} R$ {formatCurrencyBR(item.amount)}
                  </span>
                  <button
                    onClick={() =>
                      onUpdateData((prev) => ({
                        ...prev,
                        finances: prev.finances.filter((f) => f.id !== item.id),
                      }))
                    }
                    className="opacity-55 hover:opacity-100 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeView === 'habitos') {
    const addHabit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!habitName.trim()) return;
      onUpdateData((prev) => ({
        ...prev,
        habits: [
          ...prev.habits,
          {
            id: `hab-${Date.now()}`,
            name: habitName.trim(),
            color: prev.habits.length % 2 === 0 ? '#4a141d' : '#7391ab',
            completedDates: {},
          },
        ],
      }));
      setHabitName('');
    };

    return (
      <div className="space-y-5 pb-24">
        <div className="planner-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
              Constância &amp; Rotina
            </div>
            <h1 className="font-editorial text-4xl font-semibold" style={{ color: 'var(--accent)' }}>
              Hábitos • {MONTHS_PT[monthIndex]}
            </h1>
          </div>
          <form onSubmit={addHabit} className="flex gap-2">
            <input
              type="text"
              value={habitName}
              onChange={(e) => setHabitName(e.target.value)}
              placeholder="Novo hábito..."
              className="px-3.5 py-2 rounded-xl text-sm focus:outline-none"
              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              + Criar
            </button>
          </form>
        </div>

        <div className="planner-card p-5 space-y-4 overflow-x-auto">
          {data.habits.map((h) => {
            const count = Array.from({ length: daysInMonth }, (_, i) => {
              const dk = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
              return h.completedDates[dk] ? 1 : 0;
            }).reduce((a: number, b: number) => a + b, 0);

            return (
              <div key={h.id} className="space-y-2 pb-3 border-b last:border-b-0" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--accent)' }} />
                    <span className="text-sm font-semibold">{h.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      {count}/{daysInMonth} dias ({Math.round((count / daysInMonth) * 100)}%)
                    </span>
                    <button
                      onClick={() =>
                        onUpdateData((prev) => ({
                          ...prev,
                          habits: prev.habits.filter((item) => item.id !== h.id),
                        }))
                      }
                      className="opacity-50 hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-11 sm:grid-cols-16 gap-1.5">
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const dk = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
                    const done = !!h.completedDates[dk];
                    return (
                      <button
                        key={dk}
                        onClick={() =>
                          onUpdateData((prev) => ({
                            ...prev,
                            habits: prev.habits.map((item) =>
                              item.id === h.id
                                ? {
                                    ...item,
                                    completedDates: {
                                      ...item.completedDates,
                                      [dk]: !item.completedDates[dk],
                                    },
                                  }
                                : item
                            ),
                          }))
                        }
                        className="h-7 rounded-full border text-[11px] font-medium flex items-center justify-center cursor-pointer transition"
                        style={{
                          borderColor: 'var(--accent)',
                          background: done ? 'var(--accent)' : 'transparent',
                          color: done ? 'var(--accent-text)' : 'var(--text-secondary)',
                        }}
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
    );
  }

  if (activeView === 'leituras') {
    const counts = {
      todos: data.books.length,
      lendo: data.books.filter((b) => b.status === 'lendo').length,
      quero_ler: data.books.filter((b) => b.status === 'quero_ler').length,
      lido: data.books.filter((b) => b.status === 'lido').length,
    };

    const filteredBooks =
      bookFilter === 'todos'
        ? data.books
        : data.books.filter((b) => b.status === bookFilter);

    const filterTabs: { id: 'todos' | BookItem['status']; label: string; count: number }[] = [
      { id: 'todos', label: 'Todos', count: counts.todos },
      { id: 'lendo', label: 'Lendo', count: counts.lendo },
      { id: 'quero_ler', label: 'Quero ler', count: counts.quero_ler },
      { id: 'lido', label: 'Lido', count: counts.lido },
    ];

    const addBook = (e: React.FormEvent) => {
      e.preventDefault();
      if (!bookTitle.trim()) return;
      const parsedTotal = Math.max(0, parseInt(bookTotalPages, 10) || 0);
      const initialStatus = bookFilter === 'todos' ? 'quero_ler' : bookFilter;
      const item: BookItem = {
        id: `bk-${Date.now()}`,
        title: bookTitle.trim(),
        author: bookAuthor.trim() || 'Autor(a)',
        status: initialStatus,
        rating: 0,
        notes: '',
        totalPages: parsedTotal > 0 ? parsedTotal : undefined,
        currentPage: initialStatus === 'lido' && parsedTotal > 0 ? parsedTotal : 0,
      };
      onUpdateData((prev) => ({ ...prev, books: [item, ...prev.books] }));
      setBookTitle('');
      setBookAuthor('');
      setBookTotalPages('');
    };

    const updateBookProgress = (
      bookId: string,
      nextCurrentRaw: number,
      nextTotalRaw: number
    ) => {
      onUpdateData((prev) => ({
        ...prev,
        books: prev.books.map((b) => {
          if (b.id !== bookId) return b;
          const total = Math.max(0, Math.floor(nextTotalRaw) || 0);
          const cur = Math.max(0, Math.floor(nextCurrentRaw) || 0);
          const clampedCur = total > 0 ? Math.min(cur, total) : cur;
          let nextStatus = b.status;
          if (total > 0 && clampedCur >= total) {
            nextStatus = 'lido';
          } else if (clampedCur > 0 && b.status === 'quero_ler') {
            nextStatus = 'lendo';
          } else if (total > 0 && clampedCur < total && b.status === 'lido') {
            nextStatus = 'lendo';
          }
          return {
            ...b,
            totalPages: total > 0 ? total : undefined,
            currentPage: clampedCur,
            status: nextStatus,
          };
        }),
      }));
    };

    return (
      <div className="space-y-5 pb-24">
        <div className="planner-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
                Estante 2027
              </div>
              <h1 className="font-editorial text-4xl font-semibold" style={{ color: 'var(--accent)' }}>
                Minhas Leituras
              </h1>
            </div>
            <form onSubmit={addBook} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Título do livro"
                className="px-3 py-2 rounded-xl text-sm focus:outline-none"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              />
              <input
                type="text"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                placeholder="Autor(a)"
                className="px-3 py-2 rounded-xl text-sm focus:outline-none"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              />
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={bookTotalPages}
                onChange={(e) => setBookTotalPages(e.target.value)}
                placeholder="Páginas"
                className="w-24 px-3 py-2 rounded-xl text-sm focus:outline-none"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                + Adicionar
              </button>
            </form>
          </div>

          {/* Filter Tabs: Todos / Lendo / Quero ler / Lido */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {filterTabs.map((tab) => {
              const active = bookFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBookFilter(tab.id)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 border"
                  style={{
                    background: active ? 'var(--accent)' : 'var(--bg-card-soft)',
                    color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                >
                  <span>{tab.label}</span>
                  <span
                    className="text-[10px] px-1.5 py-0.2 rounded-full font-bold"
                    style={{
                      background: active ? 'rgba(0,0,0,0.18)' : 'var(--bg-card)',
                      color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                    }}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="planner-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {bookFilter === 'todos'
              ? 'Nenhum livro adicionado na sua estante ainda.'
              : `Nenhum livro em "${filterTabs.find((t) => t.id === bookFilter)?.label}" ainda.`}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBooks.map((bk) => (
              <div key={bk.id} className="planner-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold break-words">{bk.title}</h3>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{bk.author}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={bk.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as BookItem['status'];
                        onUpdateData((prev) => ({
                          ...prev,
                          books: prev.books.map((b) => {
                            if (b.id !== bk.id) return b;
                            const total = b.totalPages || 0;
                            const nextCur =
                              nextStatus === 'lido' && total > 0
                                ? total
                                : nextStatus === 'quero_ler'
                                ? 0
                                : b.currentPage || 0;
                            return { ...b, status: nextStatus, currentPage: nextCur };
                          }),
                        }));
                      }}
                      className="text-xs px-2.5 py-1 rounded-full font-medium focus:outline-none cursor-pointer"
                      style={{ background: 'var(--blue-surface)', color: 'var(--blue-surface-text)' }}
                    >
                      <option value="quero_ler">Quero ler</option>
                      <option value="lendo">Lendo</option>
                      <option value="lido">Lido</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateData((prev) => ({
                          ...prev,
                          books: prev.books.filter((b) => b.id !== bk.id),
                        }))
                      }
                      className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer transition"
                      style={{ color: 'var(--text-muted)' }}
                      title="Excluir leitura"
                      aria-label="Excluir leitura"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {/* Reading Progress Tracker (Pages + Percentage + Progress Bar) */}
                {(() => {
                  const total = bk.totalPages || 0;
                  const current = Math.min(bk.currentPage || 0, total > 0 ? total : bk.currentPage || 0);
                  const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
                  const remaining = total > 0 ? Math.max(0, total - current) : 0;
                  return (
                    <div
                      className="p-3 rounded-2xl space-y-2 border"
                      style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                          {total > 0 ? `Progresso: ${pct}%` : 'Progresso de leitura'}
                        </span>
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {total > 0
                            ? remaining === 0
                              ? 'Concluído!'
                              : `Faltam ${remaining} ${remaining === 1 ? 'pág.' : 'págs.'}`
                            : 'Informe o total de páginas'}
                        </span>
                      </div>

                      {total > 0 && (
                        <div
                          className="w-full h-2 rounded-full overflow-hidden"
                          style={{ background: 'var(--bg-card)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              background: 'var(--accent)',
                            }}
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <label className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          <span>Pág. atual:</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={total > 0 ? total : undefined}
                            value={current === 0 && !bk.currentPage ? '' : current}
                            placeholder="0"
                            onChange={(e) =>
                              updateBookProgress(
                                bk.id,
                                e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0,
                                total
                              )
                            }
                            className="w-16 px-2 py-1 rounded-lg text-xs font-semibold text-center focus:outline-none"
                            style={{ background: 'var(--bg-card)', color: 'var(--accent)' }}
                          />
                        </label>
                        <span className="text-xs opacity-50">/</span>
                        <label className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          <span>Total:</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={total === 0 ? '' : total}
                            placeholder="Ex: 320"
                            onChange={(e) =>
                              updateBookProgress(
                                bk.id,
                                current,
                                e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0
                              )
                            }
                            className="w-20 px-2 py-1 rounded-lg text-xs font-semibold text-center focus:outline-none"
                            style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })()}

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      onClick={() =>
                        onUpdateData((prev) => ({
                          ...prev,
                          books: prev.books.map((b) => (b.id === bk.id ? { ...b, rating: s } : b)),
                        }))
                      }
                      className="cursor-pointer"
                    >
                      <Star
                        className="w-4 h-4"
                        style={{ color: 'var(--accent)' }}
                        fill={s <= bk.rating ? 'currentColor' : 'none'}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={bk.notes}
                  onChange={(e) =>
                    onUpdateData((prev) => ({
                      ...prev,
                      books: prev.books.map((b) => (b.id === bk.id ? { ...b, notes: e.target.value } : b)),
                    }))
                  }
                  rows={2}
                  placeholder="Citações e impressões..."
                  className="w-full rounded-xl p-2.5 text-xs resize-none focus:outline-none"
                  style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Caderno Livre
  const activePage = data.notebooks.find((n) => n.id === activeNoteId) || data.notebooks[0];
  const addPage = () => {
    const nb: NotebookPage = {
      id: `nb-${Date.now()}`,
      title: `Página ${data.notebooks.length + 1}`,
      paper: 'pontilhado',
      text: '',
      updatedAt: selectedDate,
    };
    onUpdateData((prev) => ({ ...prev, notebooks: [...prev.notebooks, nb] }));
    setActiveNoteId(nb.id);
  };

  const paperClass =
    activePage?.paper === 'pontilhado'
      ? 'paper-dotted'
      : activePage?.paper === 'pautado'
      ? 'paper-lined'
      : '';

  return (
    <div className="space-y-4 pb-24">
      <div className="planner-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {data.notebooks.map((nb) => (
            <button
              key={nb.id}
              onClick={() => setActiveNoteId(nb.id)}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer"
              style={{
                background: nb.id === activePage?.id ? 'var(--accent)' : 'var(--bg-card-soft)',
                color: nb.id === activePage?.id ? 'var(--accent-text)' : 'var(--text-primary)',
              }}
            >
              {nb.title}
            </button>
          ))}
          <button
            onClick={addPage}
            className="px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 cursor-pointer"
            style={{ background: 'var(--blue-surface)', color: 'var(--blue-surface-text)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Nova folha
          </button>
        </div>

        {activePage && (
          <div className="flex items-center gap-1.5">
            {(['pontilhado', 'pautado', 'liso'] as const).map((p) => (
              <button
                key={p}
                onClick={() =>
                  onUpdateData((prev) => ({
                    ...prev,
                    notebooks: prev.notebooks.map((n) =>
                      n.id === activePage.id ? { ...n, paper: p } : n
                    ),
                  }))
                }
                className="px-2.5 py-1 rounded-lg text-[11px] capitalize cursor-pointer"
                style={{
                  background: activePage.paper === p ? 'var(--accent-soft)' : 'transparent',
                  color: 'var(--text-primary)',
                }}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {activePage && (
        <div className={`planner-card p-6 min-h-[640px] ${paperClass}`}>
          <input
            type="text"
            value={activePage.title}
            onChange={(e) =>
              onUpdateData((prev) => ({
                ...prev,
                notebooks: prev.notebooks.map((n) =>
                  n.id === activePage.id ? { ...n, title: e.target.value } : n
                ),
              }))
            }
            className="font-editorial text-3xl font-semibold bg-transparent focus:outline-none w-full mb-4"
            style={{ color: 'var(--accent)' }}
          />
          <textarea
            value={activePage.text}
            onChange={(e) =>
              onUpdateData((prev) => ({
                ...prev,
                notebooks: prev.notebooks.map((n) =>
                  n.id === activePage.id ? { ...n, text: e.target.value } : n
                ),
              }))
            }
            rows={18}
            placeholder="Escreva livremente digitando ou ative 'Escrever à mão' no canto inferior direito para usar a S Pen..."
            className="w-full bg-transparent resize-none focus:outline-none text-sm leading-8"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>
      )}
    </div>
  );
};
