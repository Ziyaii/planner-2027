import type { InkStroke, PlannerData, ThemeId } from '../types';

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
        showDemoEvents: false,
      },
    },
    daily: {},
    monthly: {},
    weekly: {},
    events: [],
    annualGoals: [],
    importantDates: [
      { id: 'id1', date: '2027-01-01', title: 'Ano Novo', category: 'feriado' },
      { id: 'id2', date: '2027-02-09', title: 'Carnaval', category: 'feriado' },
      { id: 'id3', date: '2027-04-21', title: 'Tiradentes', category: 'feriado' },
      { id: 'id4', date: '2027-05-01', title: 'Dia do Trabalho', category: 'feriado' },
      { id: 'id5', date: '2027-09-07', title: 'Independência', category: 'feriado' },
      { id: 'id6', date: '2027-12-25', title: 'Natal', category: 'feriado' },
    ],
    finances: [],
    habits: [],
    books: [],
    trips: [],
    notebooks: [
      {
        id: 'nb1',
        title: 'Anotações Livres',
        paper: 'liso',
        text: '',
        updatedAt: '2027-01-01',
      },
    ],
    reflections: {},
    schoolSubjects: [],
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

  const rawTheme = saved.settings?.theme as string | undefined;
  const safeTheme: ThemeId =
    rawTheme === 'bordo-claro'
      ? 'rosa-noite'
      : rawTheme === 'rosa-noite' || rawTheme === 'azul-editorial' || rawTheme === 'bordo-noite'
      ? rawTheme
      : initial.settings.theme;

  return {
    ...initial,
    ...saved,
    schoolSubjects: subjects,
    settings: {
      ...initial.settings,
      ...saved.settings,
      theme: safeTheme,
      handwriting: hw,
      googleCalendar: {
        ...initial.settings.googleCalendar,
        ...(saved.settings?.googleCalendar || {}),
        showDemoEvents: false,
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
