export type ThemeId = 'bordo-claro' | 'azul-editorial' | 'bordo-noite';

export type ViewId =
  | 'inicio'
  | 'diario'
  | 'semanal'
  | 'mensal'
  | 'anual'
  | 'colegio'
  | 'financas'
  | 'habitos'
  | 'leituras'
  | 'caderno';

export type WeekStart = 0 | 1; // 0 = Domingo, 1 = Segunda

export type HandwritingSource = 'preset' | 'uploaded' | 'drawn';

export type PresetHandwritingFont =
  | 'Caveat'
  | 'Kalam'
  | 'Shadows Into Light'
  | 'Homemade Apple';

export interface InkPoint {
  x: number;
  y: number;
  pressure: number;
}

export interface InkStroke {
  id: string;
  tool: 'pen' | 'highlighter';
  color: string;
  size: number;
  points: InkPoint[];
}

export interface DrawnGlyph {
  strokes: InkPoint[][];
  widthRatio: number;
}

export interface HandwritingConfig {
  enabledForCalendar: boolean;
  enabledForTasks: boolean;
  presetEnabled?: boolean;
  source: HandwritingSource;
  presetFont: PresetHandwritingFont;
  uploadedFontName?: string;
  inkColor: string;
  scale: number;
  drawnGlyphs: Record<string, DrawnGlyph>;
}

export interface PlannerEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  endTime?: string; // HH:MM
  allDay?: boolean;
  location?: string;
  description?: string;
  color?: string;
  source: 'local' | 'google' | 'demo';
  googleId?: string;
  htmlLink?: string;
}

export interface DailyTask {
  id: string;
  text: string;
  done: boolean;
  priority?: boolean;
}

export interface DailyEntry {
  focus: string[];
  tasks: DailyTask[];
  mood: number;
  rating: number;
  water: number;
  gratitude: string;
  notes: string;
}

export interface MonthlyEntry {
  intention: string;
  goals: { id: string; text: string; done: boolean }[];
  notes: string;
  highlights?: {
    whatHappened: string;
    bestThing: string;
    keepDoing: string;
    wins: string;
    challenges: string;
    distractions: string;
  };
}

export interface WeeklyEntry {
  focus: string;
  notes: string;
  chores?: { id: string; text: string; done: boolean }[];
}

export interface ImportantDate {
  id: string;
  date: string;
  title: string;
  category: 'aniversario' | 'feriado' | 'meta' | 'outro';
}

export interface FinanceEntry {
  id: string;
  date: string;
  monthKey: string;
  title: string;
  category: string;
  amount: number;
  type: 'receita' | 'despesa';
  paid: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  color: string;
  completedDates: Record<string, boolean>;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  status: 'quero_ler' | 'lendo' | 'lido';
  rating: number;
  notes: string;
  totalPages?: number;
  currentPage?: number;
}

export interface TripItem {
  id: string;
  destination: string;
  dates: string;
  budget: string;
  checklist: { id: string; text: string; done: boolean }[];
  notes: string;
}

export interface NotebookPage {
  id: string;
  title: string;
  paper: 'pontilhado' | 'pautado' | 'liso';
  text: string;
  updatedAt: string;
}

export interface ReflectionEntry {
  monthKey: string;
  wins: string;
  lessons: string;
  selfCare: string;
  scores: {
    saude: number;
    carreira: number;
    financas: number;
    relacionamentos: number;
    lazer: number;
    espiritualidade: number;
  };
}

export interface GoogleCalendarSettings {
  clientId: string;
  connectedEmail?: string;
  calendarId: string;
  showDemoEvents: boolean;
  lastSyncedAt?: string;
}

export interface PlannerSettings {
  theme: ThemeId;
  year: number;
  weekStart: WeekStart;
  showHourlySchedule: boolean;
  sidebarOpen: boolean;
  penOnlyMode: boolean;
  ownerName: string;
  lastLocalModifiedAt?: string;
  handwriting: HandwritingConfig;
  googleCalendar: GoogleCalendarSettings;
}

export type GradingMode = 'ponderada' | 'simples' | 'soma';

export interface SchoolAssessment {
  id: string;
  name: string;
  weight: number; // weight (ponderada) or max points (soma)
  score: string; // empty string = not graded yet
}

export interface SubjectDeadline {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD (optional)
  type: 'prova' | 'trabalho';
  done: boolean;
}

export interface SubjectTodo {
  id: string;
  text: string;
  done: boolean;
}

export interface SchoolSubject {
  id: string;
  semester: 1 | 2;
  name: string;
  gradingMode: GradingMode;
  passingGrade: number; // e.g., 6 or 7 (or 60)
  maxGrade: number; // e.g., 10 (or 100)
  assessments: SchoolAssessment[];
  absences: number;
  maxAbsences: number;
  notes: string;
  deadlines?: SubjectDeadline[];
  todos?: SubjectTodo[];
}

export interface PlannerData {
  settings: PlannerSettings;
  daily: Record<string, DailyEntry>;
  monthly: Record<string, MonthlyEntry>;
  weekly: Record<string, WeeklyEntry>;
  events: PlannerEvent[];
  annualGoals: { id: string; text: string; done: boolean; quarter: string }[];
  importantDates: ImportantDate[];
  finances: FinanceEntry[];
  habits: HabitItem[];
  books: BookItem[];
  trips: TripItem[];
  notebooks: NotebookPage[];
  reflections: Record<string, ReflectionEntry>;
  schoolSubjects: SchoolSubject[];
}
