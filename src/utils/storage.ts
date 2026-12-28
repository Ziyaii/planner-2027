import type { InkStroke, PlannerData } from '../types';

const DB_NAME = 'planner_digital_2027_db';
const DB_VERSION = 2;
const STORE_KV = 'kv';
const STORE_INK = 'ink_pages';
const STORE_FONT = 'fonts';

const PLANNER_DATA_KEY = 'planner_data_v3_bordo_noite';
const CUSTOM_FONT_KEY = 'custom_handwriting_font';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) db.createObjectStore(STORE_KV);
      if (!db.objectStoreNames.contains(STORE_INK)) db.createObjectStore(STORE_INK);
      if (!db.objectStoreNames.contains(STORE_FONT)) db.createObjectStore(STORE_FONT);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function createInitialData(): PlannerData {
  return {
    settings: {
      theme: 'bordo-noite',
      year: 2027,
      weekStart: 0, // Domingo!
      showHourlySchedule: false, // Diário sem horários (livre + checklist com bolinhas)!
      sidebarOpen: true,
      penOnlyMode: false,
      ownerName: 'Meu Planner',
      handwriting: {
        enabledForCalendar: false,
        enabledForTasks: false,
        presetEnabled: false,
        source: 'preset',
        presetFont: 'Caveat',
        inkColor: '#c5d5e2',
        scale: 1.1,
        drawnGlyphs: {},
      },
      googleCalendar: {
        clientId: '842772022191-p6gqruthe9vdmafugt1k3er3t1hgcs3f.apps.googleusercontent.com',
        calendarId: 'primary',
        showDemoEvents: true,
      },
    },
    daily: {
      '2027-01-01': {
        focus: [
          'Definir intenções e metas de 2027',
          'Organizar rotina da primeira semana',
          'Testar a caneta S Pen nas anotações do planner',
        ],
        tasks: [
          { id: 't1', text: 'Conectar Google Agenda nas configurações', done: false, priority: true },
          { id: 't2', text: 'Organizar matérias e notas do IFSC na aba Colégio', done: false },
          { id: 't3', text: 'Importar o PDF interativo no Samsung Notes', done: false },
          { id: 't4', text: 'Escolher o primeiro livro de janeiro', done: true },
          { id: 't5', text: 'Montar rastreador de hábitos do mês', done: false },
        ],
        mood: 5,
        rating: 5,
        water: 5,
        gratitude: 'Começando 2027 com calma, clareza e estética impecável.',
        notes: 'Espaço livre sem horários — digite aqui ou toque em "Escrever à mão" para usar a S Pen.',
      },
    },
    monthly: {
      '2027-01': {
        intention: 'Começar o ano com presença, foco e escolhas leves.',
        goals: [
          { id: 'mg1', text: 'Estabelecer rotina matinal tranquila', done: false },
          { id: 'mg2', text: 'Organizar orçamento de janeiro', done: false },
          { id: 'mg3', text: 'Ler 2 livros este mês', done: false },
        ],
        notes: 'Mês de novos começos e planejamento intencional.',
      },
    },
    weekly: {
      '2027-W01': {
        focus: 'Estruturar a semana começando no domingo com leveza e foco.',
        notes: 'Revisar compromissos do Google Agenda e tarefas da semana.',
        chores: [
          { id: 'ch1', text: 'Organizar mesa e estudos', done: true },
          { id: 'ch2', text: 'Planejar compras da semana', done: false },
          { id: 'ch3', text: 'Separar roupas e rotina', done: false },
        ],
      },
    },
    events: [],
    annualGoals: [
      { id: 'ag1', text: 'Manter constância nos treinos 4x por semana', done: false, quarter: 'Q1' },
      { id: 'ag2', text: 'Ler 18 livros ao longo de 2027', done: false, quarter: 'Ano todo' },
      { id: 'ag3', text: 'Planejar uma viagem especial', done: false, quarter: 'Q3' },
      { id: 'ag4', text: 'Construir reserva financeira planejada', done: false, quarter: 'Q4' },
    ],
    importantDates: [
      { id: 'id1', date: '2027-01-01', title: 'Ano Novo', category: 'feriado' },
      { id: 'id2', date: '2027-02-09', title: 'Carnaval', category: 'feriado' },
      { id: 'id3', date: '2027-04-21', title: 'Tiradentes', category: 'feriado' },
      { id: 'id4', date: '2027-05-01', title: 'Dia do Trabalho', category: 'feriado' },
      { id: 'id5', date: '2027-09-07', title: 'Independência', category: 'feriado' },
      { id: 'id6', date: '2027-12-25', title: 'Natal', category: 'feriado' },
    ],
    finances: [
      {
        id: 'f1',
        date: '2027-01-05',
        monthKey: '2027-01',
        title: 'Salário / Renda Principal',
        category: 'Renda',
        amount: 5500,
        type: 'receita',
        paid: true,
      },
      {
        id: 'f2',
        date: '2027-01-07',
        monthKey: '2027-01',
        title: 'Moradia & Contas Fixas',
        category: 'Casa',
        amount: 1850,
        type: 'despesa',
        paid: true,
      },
      {
        id: 'f3',
        date: '2027-01-10',
        monthKey: '2027-01',
        title: 'Academia & Bem-estar',
        category: 'Saúde',
        amount: 190,
        type: 'despesa',
        paid: false,
      },
      {
        id: 'f4',
        date: '2027-01-12',
        monthKey: '2027-01',
        title: 'Reserva / Investimentos',
        category: 'Poupança',
        amount: 900,
        type: 'despesa',
        paid: false,
      },
    ],
    habits: [
      {
        id: 'h1',
        name: 'Beber 2L de água',
        color: '#4a141d',
        completedDates: { '2027-01-01': true, '2027-01-02': true },
      },
      {
        id: 'h2',
        name: 'Leitura 20 min',
        color: '#7391ab',
        completedDates: { '2027-01-01': true },
      },
      {
        id: 'h3',
        name: 'Exercício físico',
        color: '#6b2532',
        completedDates: { '2027-01-02': true },
      },
      {
        id: 'h4',
        name: 'Skincare & Autocuidado',
        color: '#93aec4',
        completedDates: { '2027-01-01': true, '2027-01-02': true },
      },
    ],
    books: [
      {
        id: 'b1',
        title: 'Hábitos Atômicos',
        author: 'James Clear',
        status: 'lendo',
        rating: 5,
        notes: 'Pequenas melhorias de 1% ao dia transformam a rotina.',
      },
      {
        id: 'b2',
        title: 'O Ano em que Disse Sim',
        author: 'Shonda Rhimes',
        status: 'quero_ler',
        rating: 0,
        notes: 'Leitura leve para os fins de semana.',
      },
    ],
    trips: [
      {
        id: 'tr1',
        destination: 'Serra Gaúcha — Inverno',
        dates: 'Julho 2027',
        budget: 'R$ 3.500',
        checklist: [
          { id: 'c1', text: 'Pesquisar pousada aconchegante', done: true },
          { id: 'c2', text: 'Reservar passagens com antecedência', done: false },
          { id: 'c3', text: 'Montar roteiro de cafés e vinícolas', done: false },
        ],
        notes: 'Levar casacos quentes e câmera.',
      },
    ],
    notebooks: [
      {
        id: 'nb1',
        title: 'Despejo de Ideias',
        paper: 'pontilhado',
        text: 'Use este caderno livre com a caneta do tablet ou digitando. Alterne entre folha pontilhada, pautada ou lisa.',
        updatedAt: '2027-01-01',
      },
    ],
    reflections: {
      '2027-01': {
        monthKey: '2027-01',
        wins: 'Comecei o ano com clareza sobre o que importa.',
        lessons: 'Menos pressa, mais presença nas pequenas rotinas.',
        selfCare: 'Dormir melhor e separar tempo offline à noite.',
        scores: {
          saude: 8,
          carreira: 7,
          financas: 7,
          relacionamentos: 9,
          lazer: 8,
          espiritualidade: 8,
        },
      },
    },
    schoolSubjects: [
      {
        id: 'sub-2',
        semester: 1,
        name: 'Biologia',
        gradingMode: 'simples',
        passingGrade: 6,
        maxGrade: 10,
        assessments: [
          { id: 'b1', name: 'N1', weight: 1, score: '6.5' },
          { id: 'b2', name: 'N2', weight: 1, score: '' },
          { id: 'b3', name: 'N3', weight: 1, score: '' },
        ],
        absences: 0,
        maxAbsences: 10,
        notes: 'Média aritmética das 3 notas.',
        deadlines: [],
        todos: [],
      },
      {
        id: 'sub-1',
        semester: 1,
        name: 'Matemática',
        gradingMode: 'ponderada',
        passingGrade: 7,
        maxGrade: 10,
        assessments: [
          { id: 'a1', name: 'Prova 1', weight: 3, score: '7.5' },
          { id: 'a2', name: 'Trabalho', weight: 2, score: '8.5' },
          { id: 'a3', name: 'Prova 2', weight: 5, score: '' },
        ],
        absences: 1,
        maxAbsences: 10,
        notes: 'Critério do professor: P1 (30%) + Trabalho (20%) + P2 (50%).',
        deadlines: [],
        todos: [],
      },
      {
        id: 'sub-3',
        semester: 1,
        name: 'Redação',
        gradingMode: 'soma',
        passingGrade: 6,
        maxGrade: 10,
        assessments: [
          { id: 'r1', name: 'Redação 1', weight: 3, score: '2.5' },
          { id: 'r2', name: 'Redação 2', weight: 3, score: '2.2' },
          { id: 'r3', name: 'Prova Final', weight: 4, score: '' },
        ],
        absences: 2,
        maxAbsences: 8,
        notes: 'Soma direta dos pontos até 10.',
        deadlines: [],
        todos: [],
      },
    ],
  };
}

export const LOCAL_MIRROR_KEY = 'planner_2027_data_mirror_v1';
const LOCAL_SNAPSHOTS_KEY = 'planner_2027_snapshots_v1';
const MAX_LOCAL_SNAPSHOTS = 8;

export interface LocalSnapshot {
  savedAt: string;
  subjectCount: number;
  financeCount: number;
  data: PlannerData;
}

function readLocalMirror(): PlannerData | undefined {
  try {
    const raw =
      localStorage.getItem(LOCAL_MIRROR_KEY) || localStorage.getItem(PLANNER_DATA_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as PlannerData;
    return parsed && typeof parsed === 'object' ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function getModifiedMs(d?: PlannerData): number {
  const ts = d?.settings?.lastLocalModifiedAt;
  if (!ts) return 0;
  const ms = Date.parse(ts);
  return Number.isFinite(ms) ? ms : 0;
}

export function listLocalSnapshots(): LocalSnapshot[] {
  try {
    const raw = localStorage.getItem(LOCAL_SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalSnapshot[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function maybeRecordSnapshot(payload: PlannerData): void {
  try {
    const now = Date.now();
    const existing = listLocalSnapshots();
    const latest = existing[0];
    const latestMs = latest ? Date.parse(latest.savedAt) || 0 : 0;
    const subjectCount = Array.isArray(payload.schoolSubjects) ? payload.schoolSubjects.length : 0;
    const financeCount = Array.isArray(payload.finances) ? payload.finances.length : 0;

    // Record a new snapshot if > 2 minutes passed OR subject/finance count changed
    const countsChanged =
      !latest ||
      latest.subjectCount !== subjectCount ||
      latest.financeCount !== financeCount;
    if (!countsChanged && now - latestMs < 120_000) return;

    const snap: LocalSnapshot = {
      savedAt: payload.settings.lastLocalModifiedAt || new Date(now).toISOString(),
      subjectCount,
      financeCount,
      data: payload,
    };
    const next = [snap, ...existing].slice(0, MAX_LOCAL_SNAPSHOTS);
    localStorage.setItem(LOCAL_SNAPSHOTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors for rolling snapshots
  }
}

export function normalizeLoadedData(saved: PlannerData, initial: PlannerData): PlannerData {
  const hw = {
    ...initial.settings.handwriting,
    ...(saved.settings?.handwriting || {}),
  };
  if (!localStorage.getItem('hw_normal_default_v5')) {
    hw.enabledForCalendar = false;
    hw.enabledForTasks = false;
    localStorage.setItem('hw_normal_default_v5', '1');
  }
  const jan1 = saved.daily?.['2027-01-01'];
  if (jan1) {
    if (Array.isArray(jan1.tasks)) {
      jan1.tasks = jan1.tasks.map((t) =>
        t.id === 't2' && t.text === 'Personalizar minha fonte no Estúdio Minha Letra'
          ? { ...t, text: 'Organizar matérias e notas do IFSC na aba Colégio' }
          : t
      );
    }
    if (Array.isArray(jan1.focus)) {
      jan1.focus = jan1.focus.map((f) =>
        f === 'Testar minha caneta e minha letra no planner'
          ? 'Testar a caneta S Pen nas anotações do planner'
          : f
      );
    }
  }
  const subjects = Array.isArray(saved.schoolSubjects)
    ? saved.schoolSubjects.map((s) => ({
        ...s,
        deadlines: Array.isArray(s.deadlines) ? s.deadlines : [],
        todos: Array.isArray(s.todos) ? s.todos : [],
      }))
    : initial.schoolSubjects;

  return {
    ...initial,
    ...saved,
    schoolSubjects: subjects,
    settings: {
      ...initial.settings,
      ...saved.settings,
      handwriting: hw,
      googleCalendar: {
        ...initial.settings.googleCalendar,
        ...(saved.settings?.googleCalendar || {}),
        clientId:
          saved.settings?.googleCalendar?.clientId?.trim() ||
          initial.settings.googleCalendar.clientId,
      },
    },
  };
}

export async function loadPlannerData(): Promise<PlannerData> {
  const initial = createInitialData();
  let idbSaved: PlannerData | undefined;
  try {
    const db = await openDB();
    idbSaved = await new Promise<PlannerData | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(PLANNER_DATA_KEY);
      req.onsuccess = () => resolve(req.result as PlannerData | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    idbSaved = undefined;
  }

  const mirrorSaved = readLocalMirror();

  let chosen: PlannerData | undefined;
  if (idbSaved && mirrorSaved) {
    // Pick whichever copy was saved more recently
    chosen = getModifiedMs(mirrorSaved) > getModifiedMs(idbSaved) ? mirrorSaved : idbSaved;
  } else {
    chosen = idbSaved || mirrorSaved;
  }

  if (!chosen) return initial;
  return normalizeLoadedData(chosen, initial);
}

export async function savePlannerData(
  data: PlannerData,
  options?: { force?: boolean }
): Promise<void> {
  const payload: PlannerData = {
    ...data,
    settings: {
      ...data.settings,
      lastLocalModifiedAt: data.settings.lastLocalModifiedAt || new Date().toISOString(),
    },
  };

  // Guard against a stale/old browser tab overwriting newer edits saved by another tab
  if (!options?.force) {
    const existingMirror = readLocalMirror();
    const existingMs = getModifiedMs(existingMirror);
    const incomingMs = getModifiedMs(payload);
    if (existingMs > 0 && incomingMs > 0 && existingMs > incomingMs + 50) {
      return;
    }
  }

  // Always write synchronous localStorage mirror immediately so instant reloads/closes never lose edits
  try {
    const serialized = JSON.stringify(payload);
    localStorage.setItem(LOCAL_MIRROR_KEY, serialized);
    localStorage.setItem(PLANNER_DATA_KEY, serialized);
    maybeRecordSnapshot(payload);
  } catch {
    // ignore quota errors; IndexedDB below handles large payloads
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(payload, PLANNER_DATA_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // localStorage mirror already saved above
  }
}

export async function loadPageInk(pageKey: string): Promise<InkStroke[]> {
  try {
    const db = await openDB();
    const strokes = await new Promise<InkStroke[] | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_INK, 'readonly');
      const req = tx.objectStore(STORE_INK).get(pageKey);
      req.onsuccess = () => resolve(req.result as InkStroke[] | undefined);
      req.onerror = () => reject(req.error);
    });
    return strokes || [];
  } catch {
    return [];
  }
}

export async function savePageInk(pageKey: string, strokes: InkStroke[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_INK, 'readwrite');
      tx.objectStore(STORE_INK).put(strokes, pageKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function saveCustomFontFile(name: string, buffer: ArrayBuffer): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FONT, 'readwrite');
    tx.objectStore(STORE_FONT).put({ name, buffer }, CUSTOM_FONT_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadCustomFontFile(): Promise<{ name: string; buffer: ArrayBuffer } | null> {
  try {
    const db = await openDB();
    const record = await new Promise<{ name: string; buffer: ArrayBuffer } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_FONT, 'readonly');
        const req = tx.objectStore(STORE_FONT).get(CUSTOM_FONT_KEY);
        req.onsuccess = () => resolve(req.result as { name: string; buffer: ArrayBuffer } | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    return record || null;
  } catch {
    return null;
  }
}

export async function registerUploadedFont(buffer: ArrayBuffer): Promise<void> {
  const fontFace = new FontFace('MinhaLetraCustom', buffer);
  const loaded = await fontFace.load();
  document.fonts.add(loaded);
}

export async function exportAllBackup(data: PlannerData): Promise<string> {
  const inkMap: Record<string, InkStroke[]> = {};
  try {
    const db = await openDB();
    const keys = await new Promise<IDBValidKey[]>((resolve, reject) => {
      const tx = db.transaction(STORE_INK, 'readonly');
      const req = tx.objectStore(STORE_INK).getAllKeys();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    for (const k of keys) {
      inkMap[String(k)] = await loadPageInk(String(k));
    }
  } catch {
    // ignore
  }
  return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), data, inkMap }, null, 2);
}

export async function importAllBackup(jsonText: string): Promise<PlannerData> {
  const parsed = JSON.parse(jsonText) as {
    data: PlannerData;
    inkMap?: Record<string, InkStroke[]>;
  };
  if (!parsed?.data?.settings) {
    throw new Error('Arquivo de backup inválido.');
  }
  const normalized = normalizeLoadedData(parsed.data, createInitialData());
  const stamped: PlannerData = {
    ...normalized,
    settings: {
      ...normalized.settings,
      lastLocalModifiedAt: new Date().toISOString(),
    },
  };
  await savePlannerData(stamped, { force: true });
  if (parsed.inkMap) {
    for (const [k, strokes] of Object.entries(parsed.inkMap)) {
      await savePageInk(k, strokes);
    }
  }
  return stamped;
}
