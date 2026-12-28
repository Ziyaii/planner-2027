import React, { useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import type { GradingMode, PlannerData, SchoolAssessment, SchoolSubject } from '../types';

interface SchoolViewProps {
  data: PlannerData;
  onUpdateSubjects: (updater: (cur: SchoolSubject[]) => SchoolSubject[]) => void;
}

function parseScore(val: string): number | null {
  const cleaned = val.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function fmt(n: number): string {
  return n.toFixed(2).replace('.', ',');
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
  const [expandedId, setExpandedId] = useState<string | null>(data.schoolSubjects[0]?.id || null);

  const semSubjects = data.schoolSubjects.filter((s) => s.semester === semester);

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

  const totalAbsences = semSubjects.reduce((sum, s) => sum + s.absences, 0);
  const approvedCount = semSubjects.filter((s) => computeSubjectCalc(s).status === 'ok').length;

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
              Controle Escolar • Critérios Editáveis
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold" style={{ color: 'var(--accent)' }}>
              Notas &amp; Faltas • {semester}º Semestre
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

      {/* Add New Subject Form */}
      <form onSubmit={handleAddSubject} className="planner-card p-4 grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-2.5 sm:gap-3">
        <div className="col-span-2 sm:flex-1 sm:min-w-[180px] space-y-1">
          <label className="text-[11px] font-medium block" style={{ color: 'var(--text-muted)' }}>
            Nova matéria ({semester}º Semestre)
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

      {/* Subjects List */}
      {semSubjects.length === 0 ? (
        <div className="planner-card p-10 text-center space-y-2">
          <Calculator className="w-8 h-8 mx-auto opacity-50" style={{ color: 'var(--accent)' }} />
          <div className="text-sm font-medium">Nenhuma matéria cadastrada no {semester}º Semestre ainda.</div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Adicione suas matérias acima — cada uma pode ter o critério exato do professor!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {semSubjects.map((sub) => {
            const calc = computeSubjectCalc(sub);
            const isOpen = expandedId === sub.id;
            const remainingAbs = Math.max(0, sub.maxAbsences - sub.absences);
            const absNearLimit = sub.absences >= Math.ceil(sub.maxAbsences * 0.75);

            return (
              <div key={sub.id} className="planner-card overflow-hidden">
                {/* Subject Summary Header */}
                <div
                  onClick={() => setExpandedId(isOpen ? null : sub.id)}
                  className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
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

                {/* Expanded Editor: Criteria + Assessments + Absences */}
                {isOpen && (
                  <div
                    className="px-4 sm:px-5 pb-5 pt-4 border-t space-y-5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {/* Subject Settings Row (100% Editable Teacher Criteria!) */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div className="col-span-2 sm:col-span-1 space-y-1">
                        <label className="text-[10px] uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                          Nome da matéria
                        </label>
                        <input
                          type="text"
                          value={sub.name}
                          onChange={(e) => updateOne(sub.id, (s) => ({ ...s, name: e.target.value }))}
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
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-widest font-semibold" style={{ color: 'var(--accent)' }}>
                          Avaliações (deixe a nota em branco para calcular quanto precisa)
                        </span>
                        <button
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
                          className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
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
                        onClick={() => deleteSubject(sub.id)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs opacity-70 hover:opacity-100 cursor-pointer"
                        style={{ background: 'var(--bg-card-soft)', color: 'var(--text-secondary)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir matéria</span>
                      </button>
                    </div>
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
