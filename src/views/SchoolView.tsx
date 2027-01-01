import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  GraduationCap,
  ListTodo,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  GradingMode,
  PlannerData,
  SchoolAssessment,
  SchoolSubject,
  SubjectDeadline,
} from '../types';

interface SchoolViewProps {
  data: PlannerData;
  onUpdateSubjects: (updater: (cur: SchoolSubject[]) => SchoolSubject[]) => void;
}

type SubjectTab = 'notas' | 'estudos';

function parseScore(val: string): number | null {
  const cleaned = val.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function fmt(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

function formatDeadlineDate(iso: string): string {
  if (!iso) return 'Sem data';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  return `${d}/${m}/${y.slice(-2)}`;
}

function sortDeadlines(list: SubjectDeadline[]): SubjectDeadline[] {
  return [...list].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.date && b.date) return a.date.localeCompare(b.date);
    if (a.date && !b.date) return -1;
    if (!a.date && b.date) return 1;
    return a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base' });
  });
}

interface SubjectCalc {
  currentDisplay: string;
  currentLabel: string;
  neededText: string;
  status: 'ok' | 'pending' | 'danger';
  progressPct: number;
}

function computeSubjectCalc(sub: SchoolSubject): SubjectCalc {
  const filled: { a: SchoolAssessment; val: number }[] = [];
  const missing: SchoolAssessment[] = [];

  for (const a of sub.assessments) {
    const parsed = parseScore(a.score);
    if (parsed !== null) filled.push({ a, val: parsed });
    else missing.push(a);
  }

  if (sub.assessments.length === 0) {
    return {
      currentDisplay: '—',
      currentLabel: 'Sem avaliações',
      neededText: 'Adicione as avaliações e critérios do professor abaixo.',
      status: 'pending',
      progressPct: 0,
    };
  }

  if (sub.gradingMode === 'soma') {
    const earned = filled.reduce((acc, item) => acc + item.val, 0);
    const totalPossible = sub.assessments.reduce((acc, a) => acc + (a.weight > 0 ? a.weight : 0), 0);
    const remainingPossible = missing.reduce((acc, a) => acc + (a.weight > 0 ? a.weight : 0), 0);
    const needed = sub.passingGrade - earned;
    const progressPct = Math.min(100, Math.max(0, (earned / Math.max(0.01, sub.passingGrade)) * 100));

    if (missing.length === 0) {
      return {
        currentDisplay: fmt(earned),
        currentLabel: `Total (${totalPossible > 0 ? `de ${fmt(totalPossible)}` : 'soma'})`,
        neededText:
          earned >= sub.passingGrade
            ? `Aprovada! Você fechou com ${fmt(earned)} pontos (mínimo ${fmt(sub.passingGrade)}).`
            : `Fechou com ${fmt(earned)} pts — faltaram ${fmt(sub.passingGrade - earned)} pts para a média.`,
        status: earned >= sub.passingGrade ? 'ok' : 'danger',
        progressPct,
      };
    }

    if (needed <= 0) {
      return {
        currentDisplay: fmt(earned),
        currentLabel: 'Acumulado',
        neededText: `Meta já atingida! Você já tem ${fmt(earned)} pts (mínimo ${fmt(sub.passingGrade)}).`,
        status: 'ok',
        progressPct: 100,
      };
    }

    if (remainingPossible > 0 && needed > remainingPossible) {
      return {
        currentDisplay: fmt(earned),
        currentLabel: 'Acumulado',
        neededText: `Faltam ${fmt(needed)} pts, mas só restam ${fmt(remainingPossible)} pts nas avaliações pendentes (atenção à recuperação).`,
        status: 'danger',
        progressPct,
      };
    }

    return {
      currentDisplay: fmt(earned),
      currentLabel: 'Acumulado',
      neededText:
        missing.length === 1
          ? `Precisa tirar ${fmt(needed)}${missing[0].weight > 0 ? ` (de ${fmt(missing[0].weight)})` : ''} em "${missing[0].name}" para fechar com ${fmt(sub.passingGrade)}.`
          : `Faltam ${fmt(needed)} pontos somando as ${missing.length} avaliações restantes${remainingPossible > 0 ? ` (${fmt(remainingPossible)} pts em aberto)` : ''}.`,
      status: 'pending',
      progressPct,
    };
  }

  // Ponderada ou Simples
  const weightOf = (a: SchoolAssessment) =>
    sub.gradingMode === 'simples' ? 1 : a.weight > 0 ? a.weight : 1;

  const totalWeight = sub.assessments.reduce((acc, a) => acc + weightOf(a), 0);
  const filledWeight = filled.reduce((acc, item) => acc + weightOf(item.a), 0);
  const missingWeight = missing.reduce((acc, a) => acc + weightOf(a), 0);
  const earnedWeighted = filled.reduce((acc, item) => acc + item.val * weightOf(item.a), 0);

  const currentAvg = filledWeight > 0 ? earnedWeighted / filledWeight : null;
  const targetWeighted = sub.passingGrade * totalWeight;
  const neededWeighted = targetWeighted - earnedWeighted;
  const progressPct = Math.min(100, Math.max(0, (earnedWeighted / Math.max(0.01, targetWeighted)) * 100));

  if (missing.length === 0) {
    const finalAvg = currentAvg ?? 0;
    return {
      currentDisplay: fmt(finalAvg),
      currentLabel: 'Média final',
      neededText:
        finalAvg >= sub.passingGrade
          ? `Aprovada! Média final ${fmt(finalAvg)} (mínimo ${fmt(sub.passingGrade)}).`
          : `Média final ${fmt(finalAvg)} — faltou ${fmt(sub.passingGrade - finalAvg)} para atingir ${fmt(sub.passingGrade)}.`,
      status: finalAvg >= sub.passingGrade ? 'ok' : 'danger',
      progressPct,
    };
  }

  const neededAvg = missingWeight > 0 ? neededWeighted / missingWeight : 0;

  if (neededAvg <= 0) {
    return {
      currentDisplay: currentAvg !== null ? fmt(currentAvg) : '—',
      currentLabel: 'Média parcial',
      neededText: `Já garantido! Mesmo com 0,0 nas próximas provas você fecha acima de ${fmt(sub.passingGrade)}.`,
      status: 'ok',
      progressPct: 100,
    };
  }

  if (neededAvg > sub.maxGrade) {
    return {
      currentDisplay: currentAvg !== null ? fmt(currentAvg) : '—',
      currentLabel: 'Média parcial',
      neededText:
        missing.length === 1
          ? `Precisaria de ${fmt(neededAvg)} em "${missing[0].name}" (acima do máx. ${fmt(sub.maxGrade)} — atenção à recuperação).`
          : `Precisaria de média ${fmt(neededAvg)} nas ${missing.length} notas restantes (acima do máx. ${fmt(sub.maxGrade)}).`,
      status: 'danger',
      progressPct,
    };
  }

  return {
    currentDisplay: currentAvg !== null ? fmt(currentAvg) : '—',
    currentLabel: 'Média parcial',
    neededText:
      missing.length === 1
        ? `Precisa tirar ${fmt(neededAvg)} em "${missing[0].name}" para fechar com ${fmt(sub.passingGrade)}.`
        : `Precisa tirar média ${fmt(neededAvg)} nas ${missing.length} avaliações restantes para fechar com ${fmt(sub.passingGrade)}.`,
    status: 'pending',
    progressPct,
  };
}

export const SchoolView: React.FC<SchoolViewProps> = ({ data, onUpdateSubjects }) => {
  const [semester, setSemester] = useState<1 | 2>(1);
  const [newName, setNewName] = useState('');
  const [newMode, setNewMode] = useState<GradingMode>('ponderada');
  const [newPassing, setNewPassing] = useState('7');
  const [newMaxAbs, setNewMaxAbs] = useState('10');

  const semSubjects = useMemo(
    () =>
      [...data.schoolSubjects]
        .filter((s) => s.semester === semester)
        .sort((a, b) =>
          a.name.trim().localeCompare(b.name.trim(), 'pt-BR', { sensitivity: 'base' })
        ),
    [data.schoolSubjects, semester]
  );

  const [expandedId, setExpandedId] = useState<string | null>(() => semSubjects[0]?.id || null);
  const [subjectTabs, setSubjectTabs] = useState<Record<string, SubjectTab>>({});
  const [nameDrafts, setNameDrafts] = useState<Record<string, string>>({});

  // Per-subject quick-add form drafts for Deadlines (Provas & Trabalhos) and To-Do List
  const [deadlineDrafts, setDeadlineDrafts] = useState<
    Record<string, { title: string; date: string; type: 'prova' | 'trabalho' }>
  >({});
  const [todoDrafts, setTodoDrafts] = useState<Record<string, string>>({});

  const getTab = (id: string): SubjectTab => subjectTabs[id] || 'notas';
  const setTab = (id: string, tab: SubjectTab) =>
    setSubjectTabs((prev) => ({ ...prev, [id]: tab }));

  const getDeadlineDraft = (id: string) =>
    deadlineDrafts[id] || { title: '', date: '', type: 'prova' as const };

  const setDeadlineDraft = (
    id: string,
    patch: Partial<{ title: string; date: string; type: 'prova' | 'trabalho' }>
  ) =>
    setDeadlineDrafts((prev) => ({
      ...prev,
      [id]: { ...getDeadlineDraft(id), ...patch },
    }));

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const passing = parseScore(newPassing) ?? 6;
    const maxAbs = Math.max(1, parseInt(newMaxAbs, 10) || 10);

    const defaultAssessments: SchoolAssessment[] =
      newMode === 'soma'
        ? [
            { id: `a-${Date.now()}-1`, name: 'Prova 1', weight: 4, score: '' },
            { id: `a-${Date.now()}-2`, name: 'Prova 2', weight: 4, score: '' },
            { id: `a-${Date.now()}-3`, name: 'Trabalho', weight: 2, score: '' },
          ]
        : newMode === 'ponderada'
        ? [
            { id: `a-${Date.now()}-1`, name: 'Prova 1', weight: 3, score: '' },
            { id: `a-${Date.now()}-2`, name: 'Trabalho', weight: 2, score: '' },
            { id: `a-${Date.now()}-3`, name: 'Prova 2', weight: 5, score: '' },
          ]
        : [
            { id: `a-${Date.now()}-1`, name: 'N1', weight: 1, score: '' },
            { id: `a-${Date.now()}-2`, name: 'N2', weight: 1, score: '' },
            { id: `a-${Date.now()}-3`, name: 'N3', weight: 1, score: '' },
          ];

    const created: SchoolSubject = {
      id: `sub-${Date.now()}`,
      semester,
      name: trimmed,
      gradingMode: newMode,
      passingGrade: passing,
      maxGrade: 10,
      assessments: defaultAssessments,
      absences: 0,
      maxAbsences: maxAbs,
      notes: '',
      deadlines: [],
      todos: [],
    };

    onUpdateSubjects((cur) => [...cur, created]);
    setExpandedId(created.id);
    setNewName('');
  };

  const updateOne = (id: string, updater: (s: SchoolSubject) => SchoolSubject) => {
    onUpdateSubjects((cur) => cur.map((s) => (s.id === id ? updater(s) : s)));
  };

  const deleteSubject = (id: string) => {
    onUpdateSubjects((cur) => cur.filter((s) => s.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const commitNameRename = (sub: SchoolSubject) => {
    const draft = nameDrafts[sub.id];
    if (draft === undefined) return;
    const cleaned = draft.trim();
    if (cleaned && cleaned !== sub.name) {
      updateOne(sub.id, (s) => ({ ...s, name: cleaned }));
    }
    setNameDrafts((prev) => {
      const next = { ...prev };
      delete next[sub.id];
      return next;
    });
  };

  const handleAddDeadline = (subId: string, e: React.FormEvent) => {
    e.preventDefault();
    const draft = getDeadlineDraft(subId);
    const title = draft.title.trim();
    if (!title) return;

    const item: SubjectDeadline = {
      id: `dl-${Date.now()}`,
      title,
      date: draft.date,
      type: draft.type,
      done: false,
    };
    updateOne(subId, (s) => ({
      ...s,
      deadlines: [...(s.deadlines || []), item],
    }));
    setDeadlineDraft(subId, { title: '', date: '' });
  };

  const handleAddTodo = (subId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (todoDrafts[subId] || '').trim();
    if (!text) return;

    updateOne(subId, (s) => ({
      ...s,
      todos: [...(s.todos || []), { id: `td-${Date.now()}`, text, done: false }],
    }));
    setTodoDrafts((prev) => ({ ...prev, [subId]: '' }));
  };

  const totalAbsences = semSubjects.reduce((sum, s) => sum + s.absences, 0);
  const approvedCount = semSubjects.filter((s) => computeSubjectCalc(s).status === 'ok').length;

  // Upcoming pending exams & assignments across all subjects in this semester
  const upcomingDeadlines = useMemo(() => {
    const all: { subjectId: string; subjectName: string; item: SubjectDeadline }[] = [];
    for (const sub of semSubjects) {
      for (const dl of sub.deadlines || []) {
        if (!dl.done) {
          all.push({ subjectId: sub.id, subjectName: sub.name, item: dl });
        }
      }
    }
    return all.sort((a, b) => {
      if (a.item.date && b.item.date) return a.item.date.localeCompare(b.item.date);
      if (a.item.date && !b.item.date) return -1;
      if (!a.item.date && b.item.date) return 1;
      return a.subjectName.localeCompare(b.subjectName, 'pt-BR', { sensitivity: 'base' });
    });
  }, [semSubjects]);

  return (
    <div className="space-y-5 pb-24">
      {/* Header + 1º / 2º Semestre Switcher */}
      <div className="planner-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
          >
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
              Estudos • Ordem Alfabética • Provas &amp; Notas
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--accent)' }}>
              Matérias &amp; Estudos • {semester}º Semestre
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {([1, 2] as const).map((sem) => (
            <button
              key={sem}
              onClick={() => setSemester(sem)}
              className="px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer"
              style={{
                background: semester === sem ? 'var(--accent)' : 'var(--bg-card-soft)',
                color: semester === sem ? 'var(--accent-text)' : 'var(--text-primary)',
              }}
            >
              {sem}º Semestre
            </button>
          ))}
        </div>
      </div>

      {/* Semester Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="planner-card p-4">
          <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            Matérias ({semester}º Sem)
          </div>
          <div className="text-2xl font-semibold mt-1" style={{ color: 'var(--accent)' }}>
            {semSubjects.length}
          </div>
        </div>
        <div className="planner-card p-4">
          <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            Já na Média
          </div>
          <div className="text-2xl font-semibold mt-1" style={{ color: 'var(--accent)' }}>
            {approvedCount}/{semSubjects.length}
          </div>
        </div>
        <div className="planner-card p-4">
          <div className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
            Total de Faltas
          </div>
          <div className="text-2xl font-semibold mt-1" style={{ color: 'var(--accent)' }}>
            {totalAbsences}
          </div>
        </div>
      </div>

      {/* Upcoming Exams & Assignments Overview (only shown when there are pending items) */}
      {upcomingDeadlines.length > 0 && (
        <div className="planner-card p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              <span className="text-[11px] uppercase tracking-widest font-semibold" style={{ color: 'var(--accent)' }}>
                Próximas Provas &amp; Entregas ({upcomingDeadlines.length})
              </span>
            </div>
            <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
              Toque para abrir a matéria
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {upcomingDeadlines.slice(0, 8).map(({ subjectId, subjectName, item }) => (
              <button
                key={item.id}
                onClick={() => {
                  setExpandedId(subjectId);
                  setTab(subjectId, 'estudos');
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border transition cursor-pointer text-left"
                style={{
                  background: 'var(--bg-card-soft)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <span
                  className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-md font-semibold shrink-0"
                  style={{
                    background: item.type === 'prova' ? 'var(--accent)' : 'var(--bg-card)',
                    color: item.type === 'prova' ? 'var(--accent-text)' : 'var(--accent)',
                  }}
                >
                  {item.type === 'prova' ? 'Prova' : 'Trabalho'}
                </span>
                <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                  {subjectName}:
                </span>
                <span className="truncate max-w-[160px]">{item.title}</span>
                {item.date && (
                  <span className="text-[11px] font-medium opacity-80 shrink-0">
                    • {formatDeadlineDate(item.date)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add New Subject Form */}
      <form onSubmit={handleAddSubject} className="planner-card p-4 grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-2.5 sm:gap-3">
        <div className="col-span-2 sm:flex-1 sm:min-w-[180px] space-y-1">
          <label className="text-[11px] font-medium block" style={{ color: 'var(--text-muted)' }}>
            Nova matéria ({semester}º Semestre • ordenação A–Z automática)
          </label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex: Química, História, Física..."
            className="w-full px-3.5 py-2 rounded-xl text-sm focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="col-span-2 sm:w-44 space-y-1">
          <label className="text-[11px] font-medium block" style={{ color: 'var(--text-muted)' }}>
            Critério do professor
          </label>
          <select
            value={newMode}
            onChange={(e) => setNewMode(e.target.value as GradingMode)}
            className="w-full px-3 py-2 rounded-xl text-xs font-medium focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          >
            <option value="ponderada">Média Ponderada (Pesos/%)</option>
            <option value="simples">Média Simples</option>
            <option value="soma">Soma de Pontos</option>
          </select>
        </div>

        <div className="col-span-1 sm:w-24 space-y-1">
          <label className="text-[11px] font-medium block" style={{ color: 'var(--text-muted)' }}>
            Média mín.
          </label>
          <input
            type="text"
            value={newPassing}
            onChange={(e) => setNewPassing(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="col-span-1 sm:w-24 space-y-1">
          <label className="text-[11px] font-medium block" style={{ color: 'var(--text-muted)' }}>
            Máx. faltas
          </label>
          <input
            type="number"
            min={1}
            value={newMaxAbs}
            onChange={(e) => setNewMaxAbs(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs focus:outline-none"
            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
          />
        </div>

        <button
          type="submit"
          className="col-span-2 sm:col-span-1 px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer h-[38px]"
          style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Adicionar matéria</span>
        </button>
      </form>

      {/* Subjects List (Strictly Alphabetical A -> Z) */}
      {semSubjects.length === 0 ? (
        <div className="planner-card p-10 text-center space-y-2">
          <Calculator className="w-8 h-8 mx-auto opacity-50" style={{ color: 'var(--accent)' }} />
          <div className="text-sm font-medium">Nenhuma matéria cadastrada no {semester}º Semestre ainda.</div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Adicione suas matérias acima — cada uma fica em ordem alfabética com área própria para provas, entregas, to-do list e notas!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {semSubjects.map((sub) => {
            const calc = computeSubjectCalc(sub);
            const isOpen = expandedId === sub.id;
            const activeTab = getTab(sub.id);
            const remainingAbs = Math.max(0, sub.maxAbsences - sub.absences);
            const absNearLimit = sub.absences >= Math.ceil(sub.maxAbsences * 0.75);

            const deadlines = sortDeadlines(sub.deadlines || []);
            const pendingDeadlines = deadlines.filter((d) => !d.done);
            const nextDeadline = pendingDeadlines.find((d) => !!d.date) || pendingDeadlines[0];

            const todos = sub.todos || [];
            const pendingTodosCount = todos.filter((t) => !t.done).length;
            const doneTodosCount = todos.length - pendingTodosCount;
            const estudosPendingTotal = pendingDeadlines.length + pendingTodosCount;

            const dlDraft = getDeadlineDraft(sub.id);

            return (
              <div key={sub.id} className="planner-card overflow-hidden">
                {/* Subject Summary Header */}
                <div
                  onClick={() => setExpandedId(isOpen ? null : sub.id)}
                  className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {sub.name}
                      </h3>
                      <span
                        className="text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full font-medium"
                        style={{ background: 'var(--bg-card-soft)', color: 'var(--text-secondary)' }}
                      >
                        {sub.gradingMode === 'ponderada'
                          ? 'Ponderada (Pesos/%)'
                          : sub.gradingMode === 'soma'
                          ? 'Soma de Pontos'
                          : 'Média Simples'}
                      </span>
                      <span
                        className="text-[10px] px-2.5 py-0.5 rounded-full font-medium"
                        style={{
                          background: absNearLimit ? 'var(--highlight-bg)' : 'var(--bg-card-soft)',
                          color: absNearLimit ? 'var(--highlight-text)' : 'var(--text-secondary)',
                        }}
                      >
                        Faltas: {sub.absences}/{sub.maxAbsences}
                      </span>

                      {/* Quick shortcut pill to subject's Provas, Trabalhos & To-Do */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(sub.id);
                          setTab(sub.id, 'estudos');
                        }}
                        className="text-[10px] px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1 border transition cursor-pointer"
                        style={{
                          background: estudosPendingTotal > 0 ? 'var(--accent-soft)' : 'var(--bg-card-soft)',
                          borderColor: estudosPendingTotal > 0 ? 'var(--border-strong)' : 'transparent',
                          color: 'var(--accent)',
                        }}
                        title="Abrir provas, trabalhos e to-do list desta matéria"
                      >
                        <CalendarClock className="w-3 h-3" />
                        <span>
                          {pendingDeadlines.length > 0
                            ? `${pendingDeadlines.length} ${pendingDeadlines.length === 1 ? 'data' : 'datas'}${nextDeadline?.date ? ` (${formatDeadlineDate(nextDeadline.date)})` : ''}`
                            : 'Provas & To-Do'}
                          {pendingTodosCount > 0 ? ` • ${pendingTodosCount} to-do` : ''}
                        </span>
                      </button>
                    </div>

                    {/* Automatic Needed Grade Banner */}
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--accent)' }}>
                      {calc.status === 'ok' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : calc.status === 'danger' ? (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Calculator className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{calc.neededText}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        {calc.currentLabel}
                      </div>
                      <div className="font-editorial text-3xl font-semibold leading-none" style={{ color: 'var(--accent)' }}>
                        {calc.currentDisplay}
                      </div>
                    </div>
                    <div style={{ color: 'var(--text-muted)' }}>
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Subject Area */}
                {isOpen && (
                  <div
                    className="px-4 sm:px-5 pb-5 pt-3.5 border-t space-y-5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {/* Per-Subject Inner Tab Switcher */}
                    <div
                      className="inline-flex p-1 rounded-2xl border gap-1"
                      style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
                    >
                      <button
                        type="button"
                        onClick={() => setTab(sub.id, 'notas')}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer"
                        style={{
                          background: activeTab === 'notas' ? 'var(--accent)' : 'transparent',
                          color: activeTab === 'notas' ? 'var(--accent-text)' : 'var(--text-secondary)',
                        }}
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Notas &amp; Faltas</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTab(sub.id, 'estudos')}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer"
                        style={{
                          background: activeTab === 'estudos' ? 'var(--accent)' : 'transparent',
                          color: activeTab === 'estudos' ? 'var(--accent-text)' : 'var(--text-secondary)',
                        }}
                      >
                        <BookMarked className="w-3.5 h-3.5" />
                        <span>Provas, Trabalhos &amp; To-Do</span>
                        {estudosPendingTotal > 0 && (
                          <span
                            className="text-[10px] px-1.5 py-0.2 rounded-full font-bold"
                            style={{
                              background:
                                activeTab === 'estudos' ? 'rgba(0,0,0,0.18)' : 'var(--accent-soft)',
                              color: activeTab === 'estudos' ? 'var(--accent-text)' : 'var(--accent)',
                            }}
                          >
                            {estudosPendingTotal}
                          </span>
                        )}
                      </button>
                    </div>

                    {activeTab === 'estudos' ? (
                      /* ===== TAB 2: PROVAS, ENTREGAS DE TRABALHO & TO-DO LIST DA MATÉRIA ===== */
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Block A: Provas & Entregas de Trabalho */}
                        <div
                          className="p-4 rounded-2xl border space-y-3.5"
                          style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                              <span
                                className="text-[11px] uppercase tracking-widest font-semibold"
                                style={{ color: 'var(--accent)' }}
                              >
                                Provas &amp; Entregas
                              </span>
                            </div>
                            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {pendingDeadlines.length} pendente{pendingDeadlines.length === 1 ? '' : 's'}
                            </span>
                          </div>

                          {/* Add Prova / Trabalho Form */}
                          <form
                            onSubmit={(e) => handleAddDeadline(sub.id, e)}
                            className="space-y-2"
                          >
                            <div className="flex items-center gap-1.5">
                              {(['prova', 'trabalho'] as const).map((kind) => (
                                <button
                                  key={kind}
                                  type="button"
                                  onClick={() => setDeadlineDraft(sub.id, { type: kind })}
                                  className="px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer"
                                  style={{
                                    background:
                                      dlDraft.type === kind ? 'var(--accent)' : 'var(--bg-card)',
                                    color:
                                      dlDraft.type === kind
                                        ? 'var(--accent-text)'
                                        : 'var(--text-secondary)',
                                  }}
                                >
                                  {kind === 'prova' ? 'Prova' : 'Trabalho'}
                                </button>
                              ))}
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={dlDraft.title}
                                onChange={(e) => setDeadlineDraft(sub.id, { title: e.target.value })}
                                placeholder={
                                  dlDraft.type === 'prova'
                                    ? 'Ex: Prova 1 (cap. 1 a 3)...'
                                    : 'Ex: Entrega do relatório/seminário...'
                                }
                                className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs focus:outline-none"
                                style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                              />
                              <div className="flex items-center gap-2">
                                <input
                                  type="date"
                                  value={dlDraft.date}
                                  onChange={(e) => setDeadlineDraft(sub.id, { date: e.target.value })}
                                  className="flex-1 sm:w-36 px-2.5 py-2 rounded-xl text-xs focus:outline-none"
                                  style={{
                                    background: 'var(--bg-card)',
                                    color: 'var(--text-primary)',
                                    colorScheme:
                                      data.settings.theme === 'bordo-noite' ||
                                      data.settings.theme === 'rosa-noite'
                                        ? 'dark'
                                        : 'light',
                                  }}
                                />
                                <button
                                  type="submit"
                                  className="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                                  style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add</span>
                                </button>
                              </div>
                            </div>
                          </form>

                          {/* Deadlines List */}
                          {deadlines.length === 0 ? (
                            <p className="text-xs py-3 text-center" style={{ color: 'var(--text-muted)' }}>
                              Nenhuma prova ou entrega cadastrada em {sub.name} ainda.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {deadlines.map((dl) => (
                                <div
                                  key={dl.id}
                                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border"
                                  style={{
                                    background: 'var(--bg-card)',
                                    borderColor: 'var(--border-subtle)',
                                    opacity: dl.done ? 0.6 : 1,
                                  }}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateOne(sub.id, (s) => ({
                                          ...s,
                                          deadlines: (s.deadlines || []).map((item) =>
                                            item.id === dl.id ? { ...item, done: !item.done } : item
                                          ),
                                        }))
                                      }
                                      className="w-5 h-5 rounded-full border-[1.6px] flex items-center justify-center shrink-0 cursor-pointer transition"
                                      style={{
                                        borderColor: 'var(--accent)',
                                        background: dl.done ? 'var(--accent)' : 'transparent',
                                        color: 'var(--accent-text)',
                                      }}
                                      aria-label="Marcar como concluído"
                                    >
                                      {dl.done && <Check className="w-3 h-3 stroke-[3]" />}
                                    </button>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span
                                          className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-md font-semibold"
                                          style={{
                                            background:
                                              dl.type === 'prova'
                                                ? 'var(--accent-soft)'
                                                : 'var(--bg-card-soft)',
                                            color: 'var(--accent)',
                                          }}
                                        >
                                          {dl.type === 'prova' ? 'Prova' : 'Trabalho'}
                                        </span>
                                        <span
                                          className={`text-xs font-medium truncate ${
                                            dl.done ? 'line-through' : ''
                                          }`}
                                          style={{ color: 'var(--text-primary)' }}
                                        >
                                          {dl.title}
                                        </span>
                                      </div>
                                      <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                        {formatDeadlineDate(dl.date)}
                                      </div>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOne(sub.id, (s) => ({
                                        ...s,
                                        deadlines: (s.deadlines || []).filter(
                                          (item) => item.id !== dl.id
                                        ),
                                      }))
                                    }
                                    className="p-1 opacity-55 hover:opacity-100 cursor-pointer shrink-0"
                                    title="Remover data"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Block B: To-Do List da Matéria */}
                        <div
                          className="p-4 rounded-2xl border space-y-3.5"
                          style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <ListTodo className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                              <span
                                className="text-[11px] uppercase tracking-widest font-semibold"
                                style={{ color: 'var(--accent)' }}
                              >
                                To-Do List • {sub.name}
                              </span>
                            </div>
                            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {doneTodosCount}/{todos.length} concluídas
                            </span>
                          </div>

                          {/* Add To-Do Form */}
                          <form
                            onSubmit={(e) => handleAddTodo(sub.id, e)}
                            className="flex items-center gap-2"
                          >
                            <input
                              type="text"
                              value={todoDrafts[sub.id] || ''}
                              onChange={(e) =>
                                setTodoDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                              }
                              placeholder="Ex: Fazer lista de exercícios, revisar resumo..."
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs focus:outline-none"
                              style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                            />
                            <button
                              type="submit"
                              className="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </button>
                          </form>

                          {/* To-Do Items */}
                          {todos.length === 0 ? (
                            <p className="text-xs py-3 text-center" style={{ color: 'var(--text-muted)' }}>
                              Nenhuma tarefa de estudo em {sub.name} ainda.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {todos.map((td) => (
                                <div
                                  key={td.id}
                                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border"
                                  style={{
                                    background: 'var(--bg-card)',
                                    borderColor: 'var(--border-subtle)',
                                    opacity: td.done ? 0.6 : 1,
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOne(sub.id, (s) => ({
                                        ...s,
                                        todos: (s.todos || []).map((item) =>
                                          item.id === td.id ? { ...item, done: !item.done } : item
                                        ),
                                      }))
                                    }
                                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                                  >
                                    <span
                                      className="w-5 h-5 rounded-full border-[1.6px] flex items-center justify-center shrink-0 transition"
                                      style={{
                                        borderColor: 'var(--accent)',
                                        background: td.done ? 'var(--accent)' : 'transparent',
                                        color: 'var(--accent-text)',
                                      }}
                                    >
                                      {td.done && <Check className="w-3 h-3 stroke-[3]" />}
                                    </span>
                                    <span
                                      className={`text-xs leading-snug break-words ${
                                        td.done ? 'line-through' : ''
                                      }`}
                                      style={{ color: 'var(--text-primary)' }}
                                    >
                                      {td.text}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOne(sub.id, (s) => ({
                                        ...s,
                                        todos: (s.todos || []).filter((item) => item.id !== td.id),
                                      }))
                                    }
                                    className="p-1 opacity-55 hover:opacity-100 cursor-pointer shrink-0"
                                    title="Remover tarefa"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* ===== TAB 1: NOTAS, CRITÉRIOS & FALTAS ===== */
                      <>
                        {/* Subject Settings Row (100% Editable Teacher Criteria!) */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                          <div className="col-span-2 sm:col-span-1 space-y-1">
                            <label className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                              Nome da matéria
                            </label>
                            <input
                              type="text"
                              value={nameDrafts[sub.id] !== undefined ? nameDrafts[sub.id] : sub.name}
                              onChange={(e) =>
                                setNameDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                              }
                              onBlur={() => commitNameRename(sub)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  (e.currentTarget as HTMLInputElement).blur();
                                }
                              }}
                              className="w-full px-3 py-1.5 rounded-xl text-xs font-medium focus:outline-none"
                              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                              Critério de cálculo
                            </label>
                            <select
                              value={sub.gradingMode}
                              onChange={(e) =>
                                updateOne(sub.id, (s) => ({
                                  ...s,
                                  gradingMode: e.target.value as GradingMode,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-xl text-xs focus:outline-none"
                              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                            >
                              <option value="ponderada">Ponderada (Pesos/%)</option>
                              <option value="simples">Média Simples</option>
                              <option value="soma">Soma de Pontos</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                              Média p/ passar
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              value={sub.passingGrade}
                              onChange={(e) =>
                                updateOne(sub.id, (s) => ({
                                  ...s,
                                  passingGrade: Math.max(0, Number(e.target.value) || 0),
                                }))
                              }
                              className="w-full px-3 py-1.5 rounded-xl text-xs focus:outline-none"
                              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                              Nota máxima
                            </label>
                            <input
                              type="number"
                              step="1"
                              value={sub.maxGrade}
                              onChange={(e) =>
                                updateOne(sub.id, (s) => ({
                                  ...s,
                                  maxGrade: Math.max(1, Number(e.target.value) || 10),
                                }))
                              }
                              className="w-full px-3 py-1.5 rounded-xl text-xs focus:outline-none"
                              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                              Limite de faltas
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={sub.maxAbsences}
                              onChange={(e) =>
                                updateOne(sub.id, (s) => ({
                                  ...s,
                                  maxAbsences: Math.max(1, parseInt(e.target.value, 10) || 1),
                                }))
                              }
                              className="w-full px-3 py-1.5 rounded-xl text-xs focus:outline-none"
                              style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                            />
                          </div>
                        </div>

                        {/* Assessments Table */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] uppercase tracking-widest font-semibold" style={{ color: 'var(--accent)' }}>
                              Avaliações (deixe a nota em branco para calcular quanto precisa)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateOne(sub.id, (s) => ({
                                  ...s,
                                  assessments: [
                                    ...s.assessments,
                                    {
                                      id: `a-${Date.now()}`,
                                      name: `Avaliação ${s.assessments.length + 1}`,
                                      weight: s.gradingMode === 'simples' ? 1 : 2,
                                      score: '',
                                    },
                                  ],
                                }))
                              }
                              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer shrink-0"
                              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                            >
                              <Plus className="w-3 h-3" /> Avaliação
                            </button>
                          </div>

                          <div className="space-y-2">
                            {sub.assessments.map((a) => (
                              <div
                                key={a.id}
                                className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl"
                                style={{ background: 'var(--bg-card-soft)' }}
                              >
                                <input
                                  type="text"
                                  value={a.name}
                                  onChange={(e) =>
                                    updateOne(sub.id, (s) => ({
                                      ...s,
                                      assessments: s.assessments.map((item) =>
                                        item.id === a.id ? { ...item, name: e.target.value } : item
                                      ),
                                    }))
                                  }
                                  className="col-span-10 sm:col-span-5 px-2.5 py-1.5 rounded-lg text-xs bg-transparent focus:outline-none font-medium"
                                  placeholder="Nome da prova/trabalho"
                                />

                                <div className="col-span-2 sm:hidden flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOne(sub.id, (s) => ({
                                        ...s,
                                        assessments: s.assessments.filter((item) => item.id !== a.id),
                                      }))
                                    }
                                    className="p-1 opacity-55 hover:opacity-100 cursor-pointer"
                                    title="Remover avaliação"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {sub.gradingMode !== 'simples' ? (
                                  <div className="col-span-6 sm:col-span-3 flex items-center gap-1.5">
                                    <span className="text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                                      {sub.gradingMode === 'soma' ? 'Vale:' : 'Peso:'}
                                    </span>
                                    <input
                                      type="number"
                                      step="0.5"
                                      min="0"
                                      value={a.weight}
                                      onChange={(e) =>
                                        updateOne(sub.id, (s) => ({
                                          ...s,
                                          assessments: s.assessments.map((item) =>
                                            item.id === a.id
                                              ? { ...item, weight: Math.max(0, Number(e.target.value) || 0) }
                                              : item
                                          ),
                                        }))
                                      }
                                      className="w-full px-2 py-1.5 rounded-lg text-xs focus:outline-none"
                                      style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                                    />
                                  </div>
                                ) : (
                                  <div className="col-span-6 sm:col-span-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                    Peso igual
                                  </div>
                                )}

                                <div className="col-span-6 sm:col-span-3 flex items-center gap-1.5">
                                  <span className="text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                                    Nota:
                                  </span>
                                  <input
                                    type="text"
                                    value={a.score}
                                    onChange={(e) =>
                                      updateOne(sub.id, (s) => ({
                                        ...s,
                                        assessments: s.assessments.map((item) =>
                                          item.id === a.id ? { ...item, score: e.target.value } : item
                                        ),
                                      }))
                                    }
                                    placeholder="—"
                                    className="w-full px-2 py-1.5 rounded-lg text-xs font-semibold text-center focus:outline-none"
                                    style={{ background: 'var(--bg-card)', color: 'var(--accent)' }}
                                  />
                                </div>

                                <div className="hidden sm:flex sm:col-span-1 justify-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOne(sub.id, (s) => ({
                                        ...s,
                                        assessments: s.assessments.filter((item) => item.id !== a.id),
                                      }))
                                    }
                                    className="p-1 opacity-55 hover:opacity-100 cursor-pointer"
                                    title="Remover avaliação"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Absences Tracker (Bolinhas + +/-) */}
                        <div
                          className="p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3"
                          style={{ background: 'var(--bg-card-soft)' }}
                        >
                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                              Faltas: {sub.absences} de {sub.maxAbsences}{' '}
                              <span className="font-normal opacity-80">
                                (ainda pode faltar {remainingAbs})
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {Array.from({ length: Math.min(20, sub.maxAbsences) }, (_, i) => {
                                const filled = i < sub.absences;
                                return (
                                  <button
                                    key={i}
                                    type="button"
                                    onClick={() =>
                                      updateOne(sub.id, (s) => ({
                                        ...s,
                                        absences: s.absences === i + 1 ? i : i + 1,
                                      }))
                                    }
                                    className="w-5 h-5 rounded-full border-[1.6px] transition cursor-pointer"
                                    style={{
                                      borderColor: 'var(--accent)',
                                      background: filled ? 'var(--accent)' : 'transparent',
                                    }}
                                    title={`Falta ${i + 1}`}
                                  />
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateOne(sub.id, (s) => ({
                                  ...s,
                                  absences: Math.max(0, s.absences - 1),
                                }))
                              }
                              className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                              style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateOne(sub.id, (s) => ({
                                  ...s,
                                  absences: s.absences + 1,
                                }))
                              }
                              className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Notes & Delete Subject */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <input
                            type="text"
                            value={sub.notes}
                            onChange={(e) => updateOne(sub.id, (s) => ({ ...s, notes: e.target.value }))}
                            placeholder="Observações do professor, data da recuperação, sala..."
                            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl text-xs focus:outline-none"
                            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                          />
                          <button
                            type="button"
                            onClick={() => deleteSubject(sub.id)}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs opacity-70 hover:opacity-100 cursor-pointer"
                            style={{ background: 'var(--bg-card-soft)', color: 'var(--text-secondary)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Excluir matéria</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
