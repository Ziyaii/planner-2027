import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DailyEntry,
  InkStroke,
  MonthlyEntry,
  PlannerData,
  PlannerEvent,
  ThemeId,
  ViewId,
  WeeklyEntry,
} from './types';
import {
  LOCAL_MIRROR_KEY,
  createInitialData,
  exportAllBackup,
  getModifiedMs,
  importAllBackup,
  loadCustomFontFile,
  loadPageInk,
  loadPlannerData,
  normalizeLoadedData,
  registerUploadedFont,
  savePageInk,
  savePlannerData,
} from './utils/storage';
import {
  clearSavedGoogleToken,
  consumeWebHashPermanentAuth,
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  downloadPlannerFromGoogleDrive,
  fetchGoogleCalendarEvents,
  getDriveSyncMeta,
  loadPermanentDeviceToken,
  loadSavedGoogleToken,
  refreshPermanentGoogleToken,
  requestGoogleAccessToken,
  uploadPlannerToGoogleDrive,
} from './utils/googleCalendar';
import { fromDateKey, getTodayDateKey, getWeekKey } from './utils/dates';
import { Sidebar } from './components/Sidebar';
import { InkCanvas, type InkToolType } from './components/InkCanvas';
import { InkToolbar } from './components/InkToolbar';
import { DashboardView } from './views/DashboardView';
import { DailyView } from './views/DailyView';
import { WeeklyView } from './views/WeeklyView';
import { MonthlyView } from './views/MonthlyView';
import { AnnualView } from './views/AnnualView';
import { SchoolView } from './views/SchoolView';
import { ExtrasView } from './views/ExtrasView';
import { GoogleCalendarModal } from './components/GoogleCalendarModal';
import { PdfDownloadModal } from './components/PdfDownloadModal';
import { AppUpdateChecker } from './components/AppUpdateChecker';

export default function App() {
  const [data, setData] = useState<PlannerData>(createInitialData);
  const [loaded, setLoaded] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>('diario');
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateKey());

  // Modals & Mobile Drawer
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setSplashFading(true), 950);
    const t2 = window.setTimeout(() => setShowSplash(false), 1400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // Google Calendar session token (restored from redirect hash or active 1h cache)
  const [googleToken, setGoogleToken] = useState<string | null>(() => {
    const fromHash = consumeWebHashPermanentAuth();
    if (fromHash?.accessToken) return fromHash.accessToken;
    return loadSavedGoogleToken();
  });
  const [googleEvents, setGoogleEvents] = useState<PlannerEvent[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Ink / Stylus state per current page
  const [inkActive, setInkActive] = useState(false);
  const [inkTool, setInkTool] = useState<InkToolType>('pen');
  const [inkColor, setInkColor] = useState('#d3e2ee');
  const [inkSize, setInkSize] = useState(4.5);
  const [pageStrokes, setPageStrokes] = useState<InkStroke[]>([]);
  const [redoStack, setRedoStack] = useState<InkStroke[][]>([]);

  const saveTimerRef = useRef<number | null>(null);
  const cloudTimerRef = useRef<number | null>(null);
  const suppressCloudUploadRef = useRef(false);
  const skipNextSaveRef = useRef(true);
  const dirtyRef = useRef(false);
  const isCloudUploadingRef = useRef(false);
  const hasPendingCloudUploadRef = useRef(false);
  const lastKnownRemoteModRef = useRef<string | null>(null);
  const latestDataRef = useRef<PlannerData>(data);
  const lastLocalModifiedMsRef = useRef<number>(0);
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeView]);

  const activeYear = useMemo(() => fromDateKey(selectedDate).getFullYear(), [selectedDate]);

  const pageKey = useMemo(() => {
    if (activeView === 'diario') return `daily-${selectedDate}`;
    if (activeView === 'semanal') return `weekly-${getWeekKey(selectedDate, data.settings.weekStart)}`;
    if (activeView === 'mensal') return `monthly-${selectedDate.slice(0, 7)}`;
    return `view-${activeView}-${activeYear}`;
  }, [activeView, selectedDate, data.settings.weekStart, activeYear]);

  // Initial load from IndexedDB + uploaded custom font
  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await loadPlannerData();
      const customFont = await loadCustomFontFile();
      if (customFont) {
        try {
          await registerUploadedFont(customFont.buffer);
        } catch {
          // ignore
        }
      }
      if (mounted) {
        // On portrait tablets (< 1024px), default the expanded drawer to closed so the planner gets full width
        if (window.innerWidth < 1024) {
          saved.settings.sidebarOpen = false;
        }
        lastLocalModifiedMsRef.current = saved.settings.lastLocalModifiedAt
          ? Date.parse(saved.settings.lastLocalModifiedAt) || 0
          : 0;
        latestDataRef.current = saved;
        skipNextSaveRef.current = true;
        dirtyRef.current = false;
        setData(saved);
        setLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Live cross-tab sync: if another browser tab edits the planner, immediately sync this tab so old tabs NEVER overwrite newer work
  useEffect(() => {
    if (!loaded) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== LOCAL_MIRROR_KEY || !e.newValue) return;
      try {
        const incoming = JSON.parse(e.newValue) as PlannerData;
        const incomingMs = getModifiedMs(incoming);
        if (incomingMs > lastLocalModifiedMsRef.current) {
          const normalized = normalizeLoadedData(incoming, createInitialData());
          lastLocalModifiedMsRef.current = incomingMs;
          latestDataRef.current = normalized;
          skipNextSaveRef.current = true;
          dirtyRef.current = false;
          setData(normalized);
        }
      } catch {
        // ignore malformed storage events
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [loaded]);

  // Instant local save on every edit + debounced cloud backup to Google Drive when signed in
  useEffect(() => {
    if (!loaded) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      latestDataRef.current = data;
      return;
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    lastLocalModifiedMsRef.current = nowMs;
    const stamped: PlannerData = {
      ...data,
      settings: {
        ...data.settings,
        lastLocalModifiedAt: nowIso,
      },
    };
    latestDataRef.current = stamped;
    dirtyRef.current = true;

    // Save immediately (synchronously to localStorage + async to IndexedDB) so even instant reloads keep 100% of edits
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    savePlannerData(stamped);
    dirtyRef.current = false;

    if (googleToken && !suppressCloudUploadRef.current) {
      hasPendingCloudUploadRef.current = true;
      if (cloudTimerRef.current) window.clearTimeout(cloudTimerRef.current);
      cloudTimerRef.current = window.setTimeout(async () => {
        if (isCloudUploadingRef.current) return;
        isCloudUploadingRef.current = true;
        try {
          const uploadTimeIso = new Date().toISOString();
          const snapshotToUpload: PlannerData = {
            ...latestDataRef.current,
            settings: {
              ...latestDataRef.current.settings,
              googleCalendar: {
                ...latestDataRef.current.settings.googleCalendar,
                lastSyncedAt: uploadTimeIso,
              },
            },
          };
          const json = await exportAllBackup(snapshotToUpload);
          const res = await uploadPlannerToGoogleDrive(googleToken, json);
          if (res.modifiedTime) {
            lastKnownRemoteModRef.current = res.modifiedTime;
          }
          latestDataRef.current = snapshotToUpload;
          savePlannerData(snapshotToUpload, { force: true });
          hasPendingCloudUploadRef.current = false;
        } catch {
          // silent background sync retry next edit
        } finally {
          isCloudUploadingRef.current = false;
        }
      }, 1200);
    }
    suppressCloudUploadRef.current = false;
  }, [data, loaded, googleToken]);

  // Permanent auto-refresh: whenever this device has a permanent deviceToken (notebook, S23 FE, Tab S9 FE),
  // automatically mint a fresh Google access token on open and every 45 minutes — zero re-login ever!
  useEffect(() => {
    if (!loaded) return;
    if (!loadPermanentDeviceToken()) return;

    let cancelled = false;
    const ensureFreshToken = async () => {
      if (cancelled) return;
      const existing = loadSavedGoogleToken();
      if (existing) {
        if (!googleToken) setGoogleToken(existing);
        return;
      }
      const refreshed = await refreshPermanentGoogleToken();
      if (refreshed?.accessToken && !cancelled) {
        setGoogleToken(refreshed.accessToken);
        if (refreshed.email && !latestDataRef.current.settings.googleCalendar.connectedEmail) {
          setData((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              googleCalendar: { ...prev.settings.googleCalendar, connectedEmail: refreshed.email },
            },
          }));
        }
      }
    };

    ensureFreshToken();
    const refreshTimer = window.setInterval(ensureFreshToken, 45 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') ensureFreshToken();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [loaded, googleToken]);

  // Live automatic two-way sync: whenever connected, automatically fetch Google Calendar events + pull newer Drive updates on open, focus/resume, and every 25s
  useEffect(() => {
    if (!loaded || !googleToken) return;
    let cancelled = false;

    const runLivePull = async () => {
      if (cancelled || document.visibilityState === 'hidden') return;
      try {
        const cur = latestDataRef.current;
        const fetched = await fetchGoogleCalendarEvents(
          googleToken,
          cur.settings.year,
          cur.settings.googleCalendar.calendarId || 'primary'
        );
        if (!cancelled) setGoogleEvents(fetched);

        if (isCloudUploadingRef.current || hasPendingCloudUploadRef.current) return;

        const meta = await getDriveSyncMeta(googleToken);
        if (!meta?.modifiedTime || cancelled) return;
        if (meta.modifiedTime === lastKnownRemoteModRef.current) return;

        const remoteMs = Date.parse(meta.modifiedTime) || 0;
        const localSyncMs = cur.settings.googleCalendar.lastSyncedAt
          ? Date.parse(cur.settings.googleCalendar.lastSyncedAt) || 0
          : 0;
        const localModMs = Math.max(
          lastLocalModifiedMsRef.current,
          cur.settings.lastLocalModifiedAt ? Date.parse(cur.settings.lastLocalModifiedAt) || 0 : 0
        );

        // Only auto-pull if Drive is genuinely newer than our local edits
        if (remoteMs > Math.max(localSyncMs, localModMs) + 1500) {
          const remote = await downloadPlannerFromGoogleDrive(googleToken);
          if (!remote || cancelled || isCloudUploadingRef.current || hasPendingCloudUploadRef.current) return;
          const restored = await importAllBackup(remote.json);
          const nowIso = new Date().toISOString();
          restored.settings.googleCalendar.clientId = cur.settings.googleCalendar.clientId;
          restored.settings.googleCalendar.connectedEmail =
            cur.settings.googleCalendar.connectedEmail || restored.settings.googleCalendar.connectedEmail;
          restored.settings.googleCalendar.lastSyncedAt = nowIso;
          restored.settings.lastLocalModifiedAt = nowIso;
          lastKnownRemoteModRef.current = remote.modifiedTime || meta.modifiedTime;
          lastLocalModifiedMsRef.current = Date.now();
          latestDataRef.current = restored;
          skipNextSaveRef.current = true;
          suppressCloudUploadRef.current = true;
          await savePlannerData(restored, { force: true });
          setData(restored);
          const freshInk = await loadPageInk(pageKey);
          if (!cancelled) setPageStrokes(freshInk);
        } else {
          lastKnownRemoteModRef.current = meta.modifiedTime;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('401')) {
          clearSavedGoogleToken();
          const refreshed = await refreshPermanentGoogleToken();
          if (refreshed?.accessToken && !cancelled) {
            setGoogleToken(refreshed.accessToken);
          } else if (!cancelled) {
            setGoogleToken(null);
          }
        }
      }
    };

    runLivePull();
    const intervalId = window.setInterval(runLivePull, 25_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') runLivePull();
    };
    const onFocus = () => runLivePull();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [loaded, googleToken, pageKey]);

  // Only flush if THIS tab actually has an unsaved local edit pending (never let an idle old tab overwrite newer data!)
  useEffect(() => {
    if (!loaded) return;
    const flushNow = () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (dirtyRef.current) {
        savePlannerData(latestDataRef.current);
        dirtyRef.current = false;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
    };
  }, [loaded]);

  // Auto-hide the floating sync toast after 4s when the Settings modal is closed
  useEffect(() => {
    if (!syncMessage || calendarModalOpen) return;
    const t = window.setTimeout(() => setSyncMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [syncMessage, calendarModalOpen]);

  // Apply theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.settings.theme);
  }, [data.settings.theme]);

  // Load page ink strokes whenever page changes
  useEffect(() => {
    let active = true;
    setRedoStack([]);
    loadPageInk(pageKey).then((strokes) => {
      if (active) setPageStrokes(strokes);
    });
    return () => {
      active = false;
    };
  }, [pageKey]);

  const scheduleInkCloudUpload = useCallback(() => {
    if (!googleToken) return;
    hasPendingCloudUploadRef.current = true;
    if (cloudTimerRef.current) window.clearTimeout(cloudTimerRef.current);
    cloudTimerRef.current = window.setTimeout(async () => {
      if (isCloudUploadingRef.current) return;
      isCloudUploadingRef.current = true;
      try {
        const json = await exportAllBackup(latestDataRef.current);
        const res = await uploadPlannerToGoogleDrive(googleToken, json);
        if (res.modifiedTime) lastKnownRemoteModRef.current = res.modifiedTime;
        hasPendingCloudUploadRef.current = false;
      } catch {
        // silent retry
      } finally {
        isCloudUploadingRef.current = false;
      }
    }, 1500);
  }, [googleToken]);

  const handleChangeStrokes = useCallback(
    (next: InkStroke[]) => {
      setPageStrokes(next);
      setRedoStack([]);
      savePageInk(pageKey, next);
      scheduleInkCloudUpload();
    },
    [pageKey, scheduleInkCloudUpload]
  );

  const handleUndo = () => {
    if (!pageStrokes.length) return;
    const next = pageStrokes.slice(0, -1);
    setRedoStack((r) => [pageStrokes, ...r]);
    setPageStrokes(next);
    savePageInk(pageKey, next);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const [restored, ...rest] = redoStack;
    setRedoStack(rest);
    setPageStrokes(restored);
    savePageInk(pageKey, restored);
  };

  const handleClearInk = () => {
    if (!pageStrokes.length) return;
    setRedoStack((r) => [pageStrokes, ...r]);
    setPageStrokes([]);
    savePageInk(pageKey, []);
  };

  // Combine local + Google events (no demo/example clutter)
  const allEvents = useMemo(() => {
    return [...googleEvents, ...data.events];
  }, [googleEvents, data.events]);

  const dayEvents = useMemo(
    () =>
      allEvents
        .filter((e) => e.date === selectedDate)
        .sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99')),
    [allEvents, selectedDate]
  );

  const handleConnectGoogle = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const { accessToken, email } = await requestGoogleAccessToken(
        data.settings.googleCalendar.clientId
      );
      setGoogleToken(accessToken);

      const fetched = await fetchGoogleCalendarEvents(
        accessToken,
        data.settings.year,
        data.settings.googleCalendar.calendarId || 'primary'
      );
      setGoogleEvents(fetched);

      let cloudNote = '';
      try {
        const remote = await downloadPlannerFromGoogleDrive(accessToken);
        const localSyncMs = data.settings.googleCalendar.lastSyncedAt
          ? Date.parse(data.settings.googleCalendar.lastSyncedAt)
          : 0;
        const localModMs = Math.max(
          lastLocalModifiedMsRef.current,
          data.settings.lastLocalModifiedAt ? Date.parse(data.settings.lastLocalModifiedAt) || 0 : 0
        );
        const remoteMs = remote?.modifiedTime ? Date.parse(remote.modifiedTime) : 0;
        const hasUnsyncedLocalEdits = localModMs > localSyncMs + 2000;

        if (remote && remoteMs > Math.max(localSyncMs, localModMs) + 3000 && !hasUnsyncedLocalEdits) {
          suppressCloudUploadRef.current = true;
          const restored = await importAllBackup(remote.json);
          restored.settings.googleCalendar.clientId = data.settings.googleCalendar.clientId;
          restored.settings.googleCalendar.connectedEmail = email || 'Conectado';
          restored.settings.googleCalendar.lastSyncedAt = new Date().toISOString();
          restored.settings.googleCalendar.showDemoEvents = false;
          restored.settings.lastLocalModifiedAt = restored.settings.googleCalendar.lastSyncedAt;
          setData(restored);
          const freshInk = await loadPageInk(pageKey);
          setPageStrokes(freshInk);
          cloudNote = ' Dados mais recentes baixados do seu Google Drive!';
        } else if (remote && hasUnsyncedLocalEdits && remoteMs > localSyncMs + 3000) {
          // Both this device and Google Drive have newer changes — NEVER silently overwrite local data!
          const nextData: PlannerData = {
            ...data,
            settings: {
              ...data.settings,
              googleCalendar: {
                ...data.settings.googleCalendar,
                connectedEmail: email || 'Conectado',
                showDemoEvents: false,
              },
            },
          };
          suppressCloudUploadRef.current = true;
          setData(nextData);
          cloudNote =
            ' Conectado! Seus dados locais foram preservados — toque em "Enviar para a nuvem" para salvar este aparelho ou "Baixar da nuvem" para restaurar o Drive.';
        } else {
          const nowIso = new Date().toISOString();
          const nextData: PlannerData = {
            ...data,
            settings: {
              ...data.settings,
              lastLocalModifiedAt: nowIso,
              googleCalendar: {
                ...data.settings.googleCalendar,
                connectedEmail: email || 'Conectado',
                lastSyncedAt: nowIso,
                showDemoEvents: false,
              },
            },
          };
          suppressCloudUploadRef.current = true;
          setData(nextData);
          await savePlannerData(nextData);
          const json = await exportAllBackup(nextData);
          await uploadPlannerToGoogleDrive(accessToken, json);
          cloudNote = ' Progresso salvo na nuvem do seu Google Drive!';
        }
      } catch (driveErr) {
        setData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            googleCalendar: {
              ...prev.settings.googleCalendar,
              connectedEmail: email || 'Conectado',
              lastSyncedAt: new Date().toISOString(),
              showDemoEvents: false,
            },
          },
        }));
        cloudNote =
          driveErr instanceof Error
            ? ` (Nuvem Drive: ${driveErr.message})`
            : '';
      }

      setSyncMessage(`Agenda sincronizada (${fetched.length} eventos)!${cloudNote}`);
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Erro ao conectar com o Google.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePushCloud = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      let token = googleToken || (await refreshPermanentGoogleToken())?.accessToken || null;
      if (!token) {
        const res = await requestGoogleAccessToken(data.settings.googleCalendar.clientId);
        token = res.accessToken;
      }
      setGoogleToken(token);
      const nowIso = new Date().toISOString();
      const nextData: PlannerData = {
        ...data,
        settings: {
          ...data.settings,
          lastLocalModifiedAt: nowIso,
          googleCalendar: { ...data.settings.googleCalendar, lastSyncedAt: nowIso },
        },
      };
      await savePlannerData(nextData);
      const json = await exportAllBackup(nextData);
      await uploadPlannerToGoogleDrive(token, json);
      suppressCloudUploadRef.current = true;
      setData(nextData);
      setSyncMessage('Progresso enviado para o seu Google Drive! Agora abra no outro aparelho e sincronize.');
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Erro ao enviar para a nuvem.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullCloud = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      let token = googleToken || (await refreshPermanentGoogleToken())?.accessToken || null;
      if (!token) {
        const res = await requestGoogleAccessToken(data.settings.googleCalendar.clientId);
        token = res.accessToken;
      }
      setGoogleToken(token);
      const remote = await downloadPlannerFromGoogleDrive(token);
      if (!remote) {
        setSyncMessage('Ainda não existe um backup salvo no seu Google Drive. Envie primeiro do outro aparelho!');
      } else {
        suppressCloudUploadRef.current = true;
        const restored = await importAllBackup(remote.json);
        restored.settings.googleCalendar.clientId = data.settings.googleCalendar.clientId;
        restored.settings.googleCalendar.lastSyncedAt = new Date().toISOString();
        setData(restored);
        const freshInk = await loadPageInk(pageKey);
        setPageStrokes(freshInk);
        setSyncMessage('Tudo baixado da nuvem (tarefas, notas, IFSC e rabiscos atualizados)!');
      }
    } catch (err) {
      setSyncMessage(err instanceof Error ? err.message : 'Erro ao baixar da nuvem.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncNow = async () => {
    if (!googleToken) {
      if (data.settings.googleCalendar.clientId.trim()) {
        await handleConnectGoogle();
      } else {
        setCalendarModalOpen(true);
      }
      return;
    }
    setIsSyncing(true);
    try {
      const fetched = await fetchGoogleCalendarEvents(
        googleToken,
        data.settings.year,
        data.settings.googleCalendar.calendarId || 'primary'
      );
      setGoogleEvents(fetched);

      // Also sync planner data with Google Drive (pull if Drive is strictly newer and no unsynced local edits; else push)
      let cloudSuffix = '';
      try {
        const remote = await downloadPlannerFromGoogleDrive(googleToken);
        const localSyncMs = data.settings.googleCalendar.lastSyncedAt
          ? Date.parse(data.settings.googleCalendar.lastSyncedAt)
          : 0;
        const localModMs = Math.max(
          lastLocalModifiedMsRef.current,
          data.settings.lastLocalModifiedAt ? Date.parse(data.settings.lastLocalModifiedAt) || 0 : 0
        );
        const remoteMs = remote?.modifiedTime ? Date.parse(remote.modifiedTime) : 0;
        const hasUnsyncedLocalEdits = localModMs > localSyncMs + 2000;

        if (remote && remoteMs > Math.max(localSyncMs, localModMs) + 3000 && !hasUnsyncedLocalEdits) {
          suppressCloudUploadRef.current = true;
          const restored = await importAllBackup(remote.json);
          restored.settings.googleCalendar.clientId = data.settings.googleCalendar.clientId;
          restored.settings.googleCalendar.lastSyncedAt = new Date().toISOString();
          setData(restored);
          const freshInk = await loadPageInk(pageKey);
          setPageStrokes(freshInk);
          cloudSuffix = ' • Dados mais recentes baixados do Drive!';
        } else {
          const nowIso = new Date().toISOString();
          const nextData: PlannerData = {
            ...data,
            settings: {
              ...data.settings,
              lastLocalModifiedAt: nowIso,
              googleCalendar: { ...data.settings.googleCalendar, lastSyncedAt: nowIso },
            },
          };
          await savePlannerData(nextData, { force: true });
          const json = await exportAllBackup(nextData);
          await uploadPlannerToGoogleDrive(googleToken, json);
          suppressCloudUploadRef.current = true;
          setData(nextData);
          cloudSuffix = ' • Progresso salvo no Drive!';
        }
      } catch {
        // Calendar succeeded even if Drive check failed
      }

      setSyncMessage(`Sincronizado! ${fetched.length} eventos na agenda${cloudSuffix}`);
    } catch (err) {
      clearSavedGoogleToken();
      setGoogleToken(null);
      setSyncMessage(err instanceof Error ? err.message : 'Sessão expirada — toque em Conectar novamente.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddEvent = async (ev: Omit<PlannerEvent, 'id' | 'source'>) => {
    let token = googleToken || (await refreshPermanentGoogleToken())?.accessToken || null;
    if (token && token !== googleToken) setGoogleToken(token);

    if (token) {
      const calId = data.settings.googleCalendar.calendarId || 'primary';
      try {
        const created = await createGoogleCalendarEvent(token, ev, calId);
        setGoogleEvents((prev) => [...prev, created]);
        setSyncMessage(`Compromisso "${ev.title}" salvo no Google Agenda ✓`);
        return;
      } catch {
        // Retry once after refreshing permanent token in case the 1h token just expired
        const refreshed = await refreshPermanentGoogleToken();
        if (refreshed?.accessToken) {
          setGoogleToken(refreshed.accessToken);
          try {
            const created = await createGoogleCalendarEvent(refreshed.accessToken, ev, calId);
            setGoogleEvents((prev) => [...prev, created]);
            setSyncMessage(`Compromisso "${ev.title}" salvo no Google Agenda ✓`);
            return;
          } catch {
            // fall through to local event (which still syncs via Google Drive)
          }
        }
      }
    }
    const localEv: PlannerEvent = {
      ...ev,
      id: `loc-${Date.now()}`,
      source: 'local',
    };
    setData((prev) => ({ ...prev, events: [...prev.events, localEv] }));
  };

  const handleDeleteEvent = async (id: string) => {
    const gEv = googleEvents.find((e) => e.id === id);
    if (gEv?.googleId) {
      setGoogleEvents((prev) => prev.filter((e) => e.id !== id));
      const token = googleToken || (await refreshPermanentGoogleToken())?.accessToken || null;
      if (token) {
        try {
          await deleteGoogleCalendarEvent(
            token,
            gEv.googleId,
            data.settings.googleCalendar.calendarId || 'primary'
          );
        } catch {
          // ignore if already removed
        }
      }
      return;
    }
    setData((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.id !== id),
    }));
  };

  const handleSelectDate = (dateKey: string, jumpToDaily = false) => {
    setSelectedDate(dateKey);
    if (jumpToDaily) setActiveView('diario');
  };

  const updateDaily = (dateKey: string, updater: (cur: DailyEntry) => DailyEntry) => {
    setData((prev) => {
      const cur = prev.daily[dateKey] || {
        focus: ['', '', ''],
        tasks: [],
        mood: 0,
        rating: 0,
        water: 0,
        gratitude: '',
        notes: '',
      };
      return {
        ...prev,
        daily: { ...prev.daily, [dateKey]: updater(cur) },
      };
    });
  };

  const updateMonthly = (monthKey: string, updater: (cur: MonthlyEntry) => MonthlyEntry) => {
    setData((prev) => {
      const cur = prev.monthly[monthKey] || { intention: '', goals: [], notes: '' };
      return {
        ...prev,
        monthly: { ...prev.monthly, [monthKey]: updater(cur) },
      };
    });
  };

  const updateWeekly = (weekKey: string, updater: (cur: WeeklyEntry) => WeeklyEntry) => {
    setData((prev) => {
      const cur = prev.weekly[weekKey] || { focus: '', notes: '', chores: [] };
      return {
        ...prev,
        weekly: { ...prev.weekly, [weekKey]: updater(cur) },
      };
    });
  };

  return (
    <div
      className="planner-root"
      style={{ background: 'var(--bg-app)' }}
    >
      {/* Tablet / Mobile Shell Frame */}
      <div
        className="flex-1 flex h-full w-full overflow-hidden md:rounded-[28px] md:shadow-xl md:border"
        style={{
          background: 'var(--bg-shell)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          theme={data.settings.theme}
          onSelectTheme={(theme: ThemeId) =>
            setData((prev) => ({ ...prev, settings: { ...prev.settings, theme } }))
          }
          weekStart={data.settings.weekStart}
          year={activeYear}
          sidebarOpen={data.settings.sidebarOpen}
          onToggleSidebar={() =>
            setData((prev) => ({
              ...prev,
              settings: { ...prev.settings, sidebarOpen: !prev.settings.sidebarOpen },
            }))
          }
          mobileDrawerOpen={mobileDrawerOpen}
          onToggleMobileDrawer={() => setMobileDrawerOpen((v) => !v)}
          onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
          onOpenCalendarSettings={() => setCalendarModalOpen(true)}
          onOpenPdfExport={() => setPdfModalOpen(true)}
          googleConnected={!!googleToken || !!data.settings.googleCalendar.connectedEmail}
          events={allEvents}
        />

        {/* Scrollable Main Planner Sheet + Transparent Vector Ink Overlay */}
        <main
          ref={mainRef}
          className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden relative mobile-main-safe"
        >
          <div className="relative min-h-full max-w-6xl mx-auto px-3 sm:px-6 md:px-7 py-4 md:py-5">
            {activeView === 'inicio' && (
              <DashboardView
                data={data}
                selectedDate={selectedDate}
                allEvents={allEvents}
                onSelectView={setActiveView}
                onSelectDate={handleSelectDate}
                onOpenCalendarSettings={() => setCalendarModalOpen(true)}
                onOpenPdfExport={() => setPdfModalOpen(true)}
              />
            )}

            {activeView === 'diario' && (
              <DailyView
                data={data}
                selectedDate={selectedDate}
                onSelectDate={(dk) => setSelectedDate(dk)}
                dayEvents={dayEvents}
                onUpdateDaily={updateDaily}
                onAddEvent={handleAddEvent}
                onDeleteEvent={handleDeleteEvent}
                onToggleHourly={() =>
                  setData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      showHourlySchedule: !prev.settings.showHourlySchedule,
                    },
                  }))
                }
                onSyncGoogle={handleSyncNow}
                isSyncing={isSyncing}
              />
            )}

            {activeView === 'semanal' && (
              <WeeklyView
                data={data}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                allEvents={allEvents}
                onToggleWeekStart={() =>
                  setData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      weekStart: prev.settings.weekStart === 0 ? 1 : 0,
                    },
                  }))
                }
                onUpdateWeekly={updateWeekly}
              />
            )}

            {activeView === 'mensal' && (
              <MonthlyView
                data={data}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                allEvents={allEvents}
                onUpdateMonthly={updateMonthly}
                onToggleHabitDay={(habitId, dk) =>
                  setData((prev) => ({
                    ...prev,
                    habits: prev.habits.map((h) =>
                      h.id === habitId
                        ? {
                            ...h,
                            completedDates: {
                              ...h.completedDates,
                              [dk]: !h.completedDates[dk],
                            },
                          }
                        : h
                    ),
                  }))
                }
              />
            )}

            {activeView === 'anual' && (
              <AnnualView
                data={data}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                onToggleAnnualGoal={(id) =>
                  setData((prev) => ({
                    ...prev,
                    annualGoals: prev.annualGoals.map((g) =>
                      g.id === id ? { ...g, done: !g.done } : g
                    ),
                  }))
                }
                onAddAnnualGoal={(text, quarter) =>
                  setData((prev) => ({
                    ...prev,
                    annualGoals: [
                      ...prev.annualGoals,
                      { id: `ag-${Date.now()}`, text, done: false, quarter },
                    ],
                  }))
                }
                onAddImportantDate={(item) =>
                  setData((prev) => ({
                    ...prev,
                    importantDates: [
                      ...prev.importantDates,
                      { ...item, id: `id-${Date.now()}` },
                    ],
                  }))
                }
                onDeleteImportantDate={(id) =>
                  setData((prev) => ({
                    ...prev,
                    importantDates: prev.importantDates.filter((d) => d.id !== id),
                  }))
                }
              />
            )}

            {activeView === 'colegio' && (
              <SchoolView
                data={data}
                onUpdateSubjects={(updater) =>
                  setData((prev) => ({
                    ...prev,
                    schoolSubjects: updater(prev.schoolSubjects || []),
                  }))
                }
              />
            )}

            {(activeView === 'financas' ||
              activeView === 'habitos' ||
              activeView === 'leituras' ||
              activeView === 'caderno') && (
              <ExtrasView
                activeView={activeView}
                data={data}
                selectedDate={selectedDate}
                onUpdateData={setData}
              />
            )}

            {/* Vector Stylus Overlay covering the entire scrollable sheet */}
            <InkCanvas
              strokes={pageStrokes}
              onChangeStrokes={handleChangeStrokes}
              active={inkActive}
              tool={inkTool}
              color={inkColor}
              size={inkSize}
              penOnlyMode={data.settings.penOnlyMode}
            />
          </div>
        </main>
      </div>

      {/* Floating S Pen / Stylus Toolbar */}
      <InkToolbar
        active={inkActive}
        onToggleActive={() => setInkActive((v) => !v)}
        tool={inkTool}
        onSelectTool={setInkTool}
        color={inkColor}
        onSelectColor={setInkColor}
        size={inkSize}
        onSelectSize={setInkSize}
        penOnlyMode={data.settings.penOnlyMode}
        onTogglePenOnly={() =>
          setData((prev) => ({
            ...prev,
            settings: { ...prev.settings, penOnlyMode: !prev.settings.penOnlyMode },
          }))
        }
        canUndo={pageStrokes.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClear={handleClearInk}
        strokeCount={pageStrokes.length}
      />

      {/* Modals */}
      <GoogleCalendarModal
        open={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        settings={data.settings.googleCalendar}
        onUpdateSettings={(gc) =>
          setData((prev) => ({
            ...prev,
            settings: { ...prev.settings, googleCalendar: gc },
          }))
        }
        onConnectGoogle={handleConnectGoogle}
        onSyncNow={handleSyncNow}
        onPushCloud={handlePushCloud}
        onPullCloud={handlePullCloud}
        isConnectedSession={!!googleToken}
        isSyncing={isSyncing}
        statusMessage={syncMessage}
        data={data}
        onRestoreBackup={(restored) => {
          const stamped: PlannerData = {
            ...restored,
            settings: {
              ...restored.settings,
              lastLocalModifiedAt: new Date().toISOString(),
            },
          };
          savePlannerData(stamped, { force: true });
          lastLocalModifiedMsRef.current = Date.now();
          skipNextSaveRef.current = true;
          setData(stamped);
        }}
      />

      <PdfDownloadModal open={pdfModalOpen} onClose={() => setPdfModalOpen(false)} />
      <AppUpdateChecker />

      {/* Clear floating sync toast when Settings modal is closed */}
      {syncMessage && !calendarModalOpen && (
        <div
          className="fixed top-[calc(4rem+var(--safe-top))] md:top-5 right-4 z-[70] max-w-sm px-4 py-2.5 rounded-2xl shadow-2xl border flex items-center gap-3 text-xs font-medium"
          style={{
            background: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
            color: 'var(--accent)',
          }}
        >
          <span className="flex-1 leading-snug">{syncMessage}</span>
          <button
            type="button"
            onClick={() => setSyncMessage(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer font-bold px-1"
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Editorial Launch Splash Screen (Versão B — PLANner 2027) */}
      {showSplash && (
        <div
          className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-500 ${
            splashFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{ background: '#27070d' }}
        >
          <img
            src="./splash.png"
            alt="PLANner 2027"
            className="w-[82vmin] max-w-[460px] h-auto object-contain select-none"
          />
        </div>
      )}
    </div>
  );
}
