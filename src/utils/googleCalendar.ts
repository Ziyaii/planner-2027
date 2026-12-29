import { Capacitor } from '@capacitor/core';
import type { PlannerEvent } from '../types';

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string; expires_in?: number }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
    PlannerAuth?: {
      openAuthUrl: (url: string) => void;
      consumePendingOAuthUrl: () => string;
    };
    __pendingPlannerOAuthUrl?: string;
    __handlePlannerOAuthCallback?: (url: string) => void;
  }
}

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const NATIVE_REDIRECT_URI = 'https://ziyaii.github.io/planner-2027/oauth-callback.html';
const TOKEN_STORAGE_KEY = 'planner_2027_google_token_v1';
const CALENDAR_SCOPE =
  'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email';

let gisLoaded = false;

export function saveGoogleToken(accessToken: string, expiresInSec = 3500): void {
  try {
    const expiresAt = Date.now() + Math.max(300, expiresInSec - 120) * 1000;
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify({ accessToken, expiresAt }));
  } catch {
    // ignore
  }
}

export function loadSavedGoogleToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string; expiresAt?: number };
    if (parsed.accessToken && parsed.expiresAt && parsed.expiresAt > Date.now()) {
      return parsed.accessToken;
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function clearSavedGoogleToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function parseOAuthCallbackUrl(url: string): { accessToken?: string; expiresIn?: number; error?: string } {
  const hashIdx = url.indexOf('#');
  const queryIdx = url.indexOf('?');
  const hashStr = hashIdx >= 0 ? url.slice(hashIdx + 1) : '';
  const queryStr =
    queryIdx >= 0 ? url.slice(queryIdx + 1, hashIdx >= 0 ? hashIdx : undefined) : '';
  const hashParams = new URLSearchParams(hashStr);
  const queryParams = new URLSearchParams(queryStr);

  const error = hashParams.get('error') || queryParams.get('error') || undefined;
  const accessToken = hashParams.get('access_token') || queryParams.get('access_token') || undefined;
  const expiresInRaw = hashParams.get('expires_in') || queryParams.get('expires_in');
  const expiresIn = expiresInRaw ? Number(expiresInRaw) : undefined;
  return { accessToken, expiresIn, error };
}

export function loadGoogleIdentityScript(): Promise<void> {
  if (gisLoaded && window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      if (window.google?.accounts?.oauth2) {
        gisLoaded = true;
        resolve();
        return;
      }
      existing.addEventListener('load', () => {
        gisLoaded = true;
        resolve();
      });
      existing.addEventListener('error', () =>
        reject(new Error('Não foi possível carregar o login do Google.'))
      );
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      gisLoaded = true;
      resolve();
    };
    script.onerror = () => reject(new Error('Não foi possível carregar o login do Google.'));
    document.head.appendChild(script);
  });
}

async function requestNativeAndroidGoogleToken(
  clientId: string
): Promise<{ accessToken: string; expiresIn: number }> {
  const params = new URLSearchParams({
    client_id: clientId.trim(),
    redirect_uri: NATIVE_REDIRECT_URI,
    response_type: 'token',
    scope: CALENDAR_SCOPE,
    include_granted_scopes: 'true',
    prompt: 'select_account',
  });
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  return new Promise<{ accessToken: string; expiresIn: number }>((resolve, reject) => {
    let settled = false;
    let returnCancelTimer: number | null = null;

    const cleanup = () => {
      window.__handlePlannerOAuthCallback = undefined;
      window.clearTimeout(overallTimer);
      if (returnCancelTimer) window.clearTimeout(returnCancelTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };

    const finishFromUrl = (url: string) => {
      if (settled || !url) return;
      const parsed = parseOAuthCallbackUrl(url);
      if (parsed.accessToken) {
        settled = true;
        cleanup();
        resolve({ accessToken: parsed.accessToken, expiresIn: parsed.expiresIn || 3500 });
      } else if (parsed.error) {
        settled = true;
        cleanup();
        reject(new Error(`Login cancelado ou recusado (${parsed.error}).`));
      }
    };

    const overallTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Tempo esgotado ao conectar com o Google. Tente novamente.'));
    }, 120_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !settled) {
        // Check if native Android queued an OAuth redirect URL while switching back
        const queued =
          window.__pendingPlannerOAuthUrl ||
          (window.PlannerAuth?.consumePendingOAuthUrl ? window.PlannerAuth.consumePendingOAuthUrl() : '');
        window.__pendingPlannerOAuthUrl = undefined;
        if (queued) {
          finishFromUrl(queued);
          return;
        }
        // If user came back to the app without completing login, stop the spinner cleanly after 2.5s
        if (returnCancelTimer) window.clearTimeout(returnCancelTimer);
        returnCancelTimer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            cleanup();
            reject(new Error('Login não concluído no navegador. Toque em Conectar para tentar novamente.'));
          }
        }, 2500);
      }
    };

    window.__pendingPlannerOAuthUrl = undefined;
    window.__handlePlannerOAuthCallback = (url: string) => {
      window.__pendingPlannerOAuthUrl = undefined;
      finishFromUrl(url);
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Launch real system Chrome / Samsung Internet browser (never embedded WebView!)
    if (window.PlannerAuth?.openAuthUrl) {
      window.PlannerAuth.openAuthUrl(authUrl);
    } else {
      window.open(authUrl, '_system');
    }
  });
}

export async function requestGoogleAccessToken(
  clientId: string
): Promise<{ accessToken: string; email?: string }> {
  if (!clientId.trim()) {
    throw new Error('Informe o Client ID do Google nas configurações.');
  }

  let accessToken: string;
  let expiresIn = 3500;

  if (Capacitor.isNativePlatform()) {
    const res = await requestNativeAndroidGoogleToken(clientId);
    accessToken = res.accessToken;
    expiresIn = res.expiresIn;
  } else {
    await loadGoogleIdentityScript();
    if (!window.google?.accounts?.oauth2) {
      throw new Error('Serviço Google Identity indisponível no momento.');
    }

    const tokenRes = await new Promise<{ accessToken: string; expiresIn: number }>((resolve, reject) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('Tempo esgotado na janela do Google. Tente novamente.'));
        }
      }, 90_000);

      const tokenClient = window.google!.accounts.oauth2.initTokenClient({
        client_id: clientId.trim(),
        scope: CALENDAR_SCOPE,
        callback: (resp) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          if (resp.error || !resp.access_token) {
            reject(new Error(resp.error || 'Autorização cancelada.'));
          } else {
            resolve({ accessToken: resp.access_token, expiresIn: resp.expires_in || 3500 });
          }
        },
        error_callback: (err) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          if (err?.type === 'popup_closed') {
            reject(new Error('Janela de login fechada antes de concluir.'));
          } else if (err?.type === 'popup_failed_to_open') {
            reject(new Error('O navegador bloqueou a janela do Google. Permita pop-ups e tente novamente.'));
          } else {
            reject(new Error(err?.message || 'Não foi possível abrir o login do Google.'));
          }
        },
      });
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    });

    accessToken = tokenRes.accessToken;
    expiresIn = tokenRes.expiresIn;
  }

  saveGoogleToken(accessToken, expiresIn);

  let email: string | undefined;
  try {
    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (userRes.ok) {
      const u = (await userRes.json()) as { email?: string };
      email = u.email;
    }
  } catch {
    // optional
  }

  return { accessToken, email };
}

export async function trySilentWebGoogleToken(
  clientId: string
): Promise<string | null> {
  if (Capacitor.isNativePlatform() || !clientId.trim()) return null;
  try {
    await loadGoogleIdentityScript();
    if (!window.google?.accounts?.oauth2) return null;
    const tokenRes = await new Promise<{ accessToken: string; expiresIn: number } | null>(
      (resolve) => {
        let settled = false;
        const timer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve(null);
          }
        }, 5000);
        const tokenClient = window.google!.accounts.oauth2.initTokenClient({
          client_id: clientId.trim(),
          scope: CALENDAR_SCOPE,
          callback: (resp) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            if (resp.access_token && !resp.error) {
              resolve({ accessToken: resp.access_token, expiresIn: resp.expires_in || 3500 });
            } else {
              resolve(null);
            }
          },
          error_callback: () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            resolve(null);
          },
        });
        tokenClient.requestAccessToken({ prompt: '' });
      }
    );
    if (!tokenRes) return null;
    saveGoogleToken(tokenRes.accessToken, tokenRes.expiresIn);
    return tokenRes.accessToken;
  } catch {
    return null;
  }
}

interface GoogleEventRaw {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

export async function fetchGoogleCalendarEvents(
  accessToken: string,
  year: number,
  calendarId = 'primary'
): Promise<PlannerEvent[]> {
  const timeMin = new Date(year, 0, 1, 0, 0, 0).toISOString();
  const timeMax = new Date(year, 11, 31, 23, 59, 59).toISOString();
  const url = new URL(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`
  );
  url.searchParams.set('timeMin', timeMin);
  url.searchParams.set('timeMax', timeMax);
  url.searchParams.set('singleEvents', 'true');
  url.searchParams.set('orderBy', 'startTime');
  url.searchParams.set('maxResults', '2500');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Erro ao buscar agenda (${res.status}). Tente reconectar.`);
  }
  const json = (await res.json()) as { items?: GoogleEventRaw[] };
  return (json.items || []).map((item): PlannerEvent => {
    const startDt = item.start?.dateTime;
    const endDt = item.end?.dateTime;
    if (startDt) {
      const s = new Date(startDt);
      const e = endDt ? new Date(endDt) : null;
      const date = `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, '0')}-${String(
        s.getDate()
      ).padStart(2, '0')}`;
      const startTime = `${String(s.getHours()).padStart(2, '0')}:${String(
        s.getMinutes()
      ).padStart(2, '0')}`;
      const endTime = e
        ? `${String(e.getHours()).padStart(2, '0')}:${String(e.getMinutes()).padStart(2, '0')}`
        : undefined;
      return {
        id: `gcal-${item.id}`,
        googleId: item.id,
        title: item.summary || '(Sem título)',
        date,
        startTime,
        endTime,
        allDay: false,
        location: item.location,
        description: item.description,
        htmlLink: item.htmlLink,
        source: 'google',
      };
    }
    return {
      id: `gcal-${item.id}`,
      googleId: item.id,
      title: item.summary || '(Sem título)',
      date: item.start?.date || `${year}-01-01`,
      allDay: true,
      location: item.location,
      description: item.description,
      htmlLink: item.htmlLink,
      source: 'google',
    };
  });
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  event: Omit<PlannerEvent, 'id' | 'source'>,
  calendarId = 'primary'
): Promise<PlannerEvent> {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
  const body = event.allDay || !event.startTime
    ? {
        summary: event.title,
        description: event.description,
        location: event.location,
        start: { date: event.date },
        end: { date: event.date },
      }
    : {
        summary: event.title,
        description: event.description,
        location: event.location,
        start: { dateTime: `${event.date}T${event.startTime}:00`, timeZone: tz },
        end: {
          dateTime: `${event.date}T${event.endTime || incrementHour(event.startTime)}:00`,
          timeZone: tz,
        },
      };

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    throw new Error(`Não foi possível criar o evento no Google Agenda (${res.status}).`);
  }

  const created = (await res.json()) as GoogleEventRaw;
  return {
    ...event,
    id: `gcal-${created.id}`,
    googleId: created.id,
    htmlLink: created.htmlLink,
    source: 'google',
  };
}

function incrementHour(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const nextH = Math.min(23, (h || 9) + 1);
  return `${String(nextH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`;
}

export function buildGoogleCalendarQuickAddUrl(dateKey: string, title = ''): string {
  const cleanDate = dateKey.replace(/-/g, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title || 'Novo compromisso',
    dates: `${cleanDate}T090000/${cleanDate}T100000`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// ===== GOOGLE DRIVE PRIVATE CLOUD SYNC (appDataFolder) =====
const DRIVE_SYNC_FILENAME = 'planner_2027_cloud_sync.json';

async function findDriveSyncFile(
  accessToken: string
): Promise<{ id: string; modifiedTime?: string } | null> {
  const url = new URL('https://www.googleapis.com/drive/v3/files');
  url.searchParams.set('spaces', 'appDataFolder');
  url.searchParams.set('q', `name='${DRIVE_SYNC_FILENAME}' and trashed=false`);
  url.searchParams.set('fields', 'files(id,modifiedTime)');
  url.searchParams.set('pageSize', '1');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        'Ative a "Google Drive API" no seu projeto do Google Cloud para sincronizar entre celular e tablet.'
      );
    }
    throw new Error(`Erro ao acessar Google Drive (${res.status}).`);
  }
  const data = (await res.json()) as { files?: { id: string; modifiedTime?: string }[] };
  return data.files?.[0] || null;
}

export async function getDriveSyncMeta(
  accessToken: string
): Promise<{ id: string; modifiedTime?: string } | null> {
  return findDriveSyncFile(accessToken);
}

export async function uploadPlannerToGoogleDrive(
  accessToken: string,
  jsonContent: string
): Promise<{ updatedAt: string; modifiedTime?: string }> {
  const existing = await findDriveSyncFile(accessToken);
  if (existing) {
    const res = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${existing.id}?uploadType=media&fields=id,modifiedTime`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: jsonContent,
      }
    );
    if (!res.ok) throw new Error(`Falha ao salvar no Google Drive (${res.status}).`);
    const meta = (await res.json().catch(() => ({}))) as { modifiedTime?: string };
    return { updatedAt: new Date().toISOString(), modifiedTime: meta.modifiedTime };
  }

  const boundary = 'planner2027syncboundary';
  const metadata = JSON.stringify({
    name: DRIVE_SYNC_FILENAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  });
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${jsonContent}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  if (!res.ok) throw new Error(`Falha ao criar arquivo no Google Drive (${res.status}).`);
  const meta = (await res.json().catch(() => ({}))) as { modifiedTime?: string };
  return { updatedAt: new Date().toISOString(), modifiedTime: meta.modifiedTime };
}

export async function downloadPlannerFromGoogleDrive(
  accessToken: string
): Promise<{ json: string; modifiedTime?: string } | null> {
  const existing = await findDriveSyncFile(accessToken);
  if (!existing) return null;
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${existing.id}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) throw new Error(`Falha ao baixar dados do Google Drive (${res.status}).`);
  const json = await res.text();
  return { json, modifiedTime: existing.modifiedTime };
}

export function getDemoGoogleEvents(year: number): PlannerEvent[] {
  return [
    {
      id: 'demo-1',
      title: 'Café da manhã & planejamento 2027',
      date: `${year}-01-01`,
      startTime: '09:00',
      endTime: '10:00',
      source: 'demo',
      location: 'Casa',
    },
    {
      id: 'demo-2',
      title: 'Almoço em família',
      date: `${year}-01-01`,
      startTime: '13:00',
      endTime: '15:00',
      source: 'demo',
    },
    {
      id: 'demo-3',
      title: 'Caminhada no parque',
      date: `${year}-01-01`,
      startTime: '17:00',
      endTime: '18:00',
      source: 'demo',
    },
    {
      id: 'demo-4',
      title: 'Pilates / Treino funcional',
      date: `${year}-01-02`,
      startTime: '08:00',
      endTime: '09:00',
      source: 'demo',
    },
    {
      id: 'demo-5',
      title: 'Café com amigas',
      date: `${year}-01-02`,
      startTime: '16:00',
      endTime: '17:30',
      source: 'demo',
    },
    {
      id: 'demo-6',
      title: 'Organizar semana no planner',
      date: `${year}-01-03`,
      startTime: '19:00',
      endTime: '20:00',
      source: 'demo',
    },
    {
      id: 'demo-7',
      title: 'Reunião de alinhamento',
      date: `${year}-01-04`,
      startTime: '10:00',
      endTime: '11:00',
      source: 'demo',
    },
    {
      id: 'demo-8',
      title: 'Consulta dentista',
      date: `${year}-01-05`,
      startTime: '14:00',
      endTime: '15:00',
      source: 'demo',
    },
    {
      id: 'demo-9',
      title: 'Clube do livro online',
      date: `${year}-01-07`,
      startTime: '20:00',
      endTime: '21:00',
      source: 'demo',
    },
  ];
}
