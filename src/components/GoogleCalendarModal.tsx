import React, { useState } from 'react';
import { Calendar, Cloud, CloudDownload, CloudUpload, Download, RefreshCw, Upload, X } from 'lucide-react';
import type { GoogleCalendarSettings, PlannerData } from '../types';
import { exportAllBackup, importAllBackup, listLocalSnapshots } from '../utils/storage';
import { loadPermanentDeviceToken } from '../utils/googleCalendar';

interface GoogleCalendarModalProps {
  open: boolean;
  onClose: () => void;
  settings: GoogleCalendarSettings;
  onUpdateSettings: (next: GoogleCalendarSettings) => void;
  onConnectGoogle: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onPushCloud: () => Promise<void>;
  onPullCloud: () => Promise<void>;
  isConnectedSession: boolean;
  isSyncing: boolean;
  statusMessage: string | null;
  data: PlannerData;
  onRestoreBackup: (restored: PlannerData) => void;
}

export const GoogleCalendarModal: React.FC<GoogleCalendarModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onConnectGoogle,
  onSyncNow,
  onPushCloud,
  onPullCloud,
  isConnectedSession,
  isSyncing,
  statusMessage,
  data,
  onRestoreBackup,
}) => {
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleExport = async () => {
    const json = await exportAllBackup(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planner-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Backup salvo com sucesso!');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const restored = await importAllBackup(txt);
      onRestoreBackup(restored);
      setBackupMsg('Backup restaurado com sucesso!');
    } catch {
      setBackupMsg('Arquivo de backup inválido.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="w-full max-w-xl max-h-[90vh] rounded-[26px] shadow-2xl overflow-hidden flex flex-col"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border-strong)' }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between border-b"
          style={{ background: '#27070d', color: '#b9cad8', borderColor: 'rgba(185,202,216,0.28)' }}
        >
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5" />
            <div>
              <h2 className="text-base font-semibold">Google Agenda &amp; Nuvem (Celular ↔ Tablet)</h2>
              <p className="text-[11px] opacity-80">
                Sincronize agenda, tarefas, notas do IFSC e rabiscos pelo seu Google Drive privado
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Google Account Connection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
                Conta Google (Agenda + Drive Nuvem)
              </h3>
              {loadPermanentDeviceToken() ? (
                <span
                  className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold"
                  style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  Conexão permanente ✓ {settings.connectedEmail ? `• ${settings.connectedEmail}` : ''}
                </span>
              ) : isConnectedSession ? (
                <span
                  className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold"
                  style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  Conectado ✓ {settings.connectedEmail ? `• ${settings.connectedEmail}` : ''}
                </span>
              ) : settings.connectedEmail ? (
                <span
                  className="text-[11px] px-2.5 py-0.5 rounded-full font-medium"
                  style={{ background: 'var(--bg-card-soft)', color: 'var(--text-muted)' }}
                >
                  Toque em Conectar para ativar sync permanente
                </span>
              ) : null}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium block">Google OAuth Client ID</label>
              <input
                type="text"
                value={settings.clientId}
                onChange={(e) => onUpdateSettings({ ...settings, clientId: e.target.value })}
                placeholder="Ex: 1234567890-xxxx.apps.googleusercontent.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-xs focus:outline-none"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={onConnectGoogle}
                disabled={isSyncing}
                className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                {isConnectedSession ? 'Reconectar conta Google' : 'Conectar minha conta Google'}
              </button>
              <button
                onClick={onSyncNow}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Sincronizar tudo agora</span>
              </button>
            </div>

            {/* Cloud Sync Controls (Phone <-> Tablet via Google Drive) */}
            <div
              className="rounded-2xl p-4 space-y-2.5 border"
              style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Sincronização Celular ↔ Tablet (Google Drive)</span>
                </span>
                {settings.lastSyncedAt && (
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    Último sync: {new Date(settings.lastSyncedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Enquanto estiver conectada, suas alterações salvam automaticamente na pasta privada do seu Google Drive. Você também pode forçar envio ou download abaixo:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={onPushCloud}
                  disabled={isSyncing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer border"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>Enviar deste aparelho → Nuvem</span>
                </button>
                <button
                  onClick={onPullCloud}
                  disabled={isSyncing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer border"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  <span>Baixar da Nuvem → Este aparelho</span>
                </button>
              </div>
            </div>

            {statusMessage && (
              <div className="text-xs px-3 py-2 rounded-xl" style={{ background: 'var(--blue-surface)', color: 'var(--blue-surface-text)' }}>
                {statusMessage}
              </div>
            )}

            <details className="rounded-2xl p-3.5 text-xs" style={{ background: 'var(--bg-card-soft)' }}>
              <summary className="font-semibold cursor-pointer" style={{ color: 'var(--accent)' }}>
                Como configurar seu Google Client ID grátis (leva 2 minutos)
              </summary>
              <ol className="list-decimal pl-5 mt-2 space-y-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <li>Acesse <strong>console.cloud.google.com</strong> e crie um projeto chamado <em>Planner 2027</em>.</li>
                <li>Em <strong>APIs e serviços → Biblioteca</strong>, ative duas APIs: <strong>Google Calendar API</strong> e <strong>Google Drive API</strong>.</li>
                <li>Em <strong>Credenciais → Criar credenciais → ID do cliente OAuth (Aplicativo da Web)</strong>, adicione o endereço do seu site (ex.: <code>https://seu-usuario.github.io</code>) em <em>Origens JavaScript autorizadas</em>.</li>
                <li>Copie o Client ID, cole acima e clique em <strong>Conectar minha conta Google</strong> no celular e no tablet!</li>
              </ol>
            </details>
          </div>

          {/* Backup Manual */}
          <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <h3 className="text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
              Backup manual (.json)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExport}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              >
                <Download className="w-3.5 h-3.5" /> Exportar Backup (.json)
              </button>
              <label
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
              >
                <Upload className="w-3.5 h-3.5" /> Restaurar Backup
                <input type="file" accept=".json" onChange={handleImport} className="hidden" />
              </label>
            </div>
            {backupMsg && <div className="text-xs font-medium" style={{ color: 'var(--accent)' }}>{backupMsg}</div>}

            {/* Automatic Local Recovery Snapshots */}
            {(() => {
              const snaps = listLocalSnapshots();
              if (snaps.length === 0) return null;
              return (
                <div className="pt-2 space-y-1.5">
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Pontos de recuperação automática neste aparelho:
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {snaps.map((snap) => (
                      <div
                        key={snap.savedAt}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs"
                        style={{ background: 'var(--bg-card-soft)' }}
                      >
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {new Date(snap.savedAt).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          • {snap.subjectCount} matérias • {snap.financeCount} finanças
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onRestoreBackup(snap.data);
                            setBackupMsg('Ponto de recuperação restaurado!');
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                          style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                        >
                          Restaurar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};
