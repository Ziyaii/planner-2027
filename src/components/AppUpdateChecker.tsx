import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, RefreshCw, X } from 'lucide-react';

const GITHUB_RELEASE_API =
  'https://api.github.com/repos/Ziyaii/planner-2027/releases/tags/latest-apk';
const FALLBACK_APK_URL =
  'https://github.com/Ziyaii/planner-2027/releases/download/latest-apk/Planner_Digital_2027.apk';

interface UpdateInfo {
  remoteBuild: number;
  localBuild: number;
  downloadUrl: string;
  publishedAt?: string;
}

export const AppUpdateChecker: React.FC = () => {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Only check for APK updates when running inside the installed Android app
    if (!Capacitor.isNativePlatform()) return;

    const localBuild = Number(import.meta.env.VITE_APP_BUILD_NUMBER || '0');

    const checkRelease = async () => {
      try {
        const res = await fetch(GITHUB_RELEASE_API, {
          cache: 'no-store',
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          body?: string;
          published_at?: string;
          assets?: { name: string; browser_download_url: string }[];
        };

        const match = (json.body || '').match(/\[build:(\d+)\]/);
        const remoteBuild = match ? Number(match[1]) : 0;
        const apkAsset = json.assets?.find((a) => a.name.endsWith('.apk'));
        const downloadUrl = apkAsset?.browser_download_url || FALLBACK_APK_URL;

        if (remoteBuild > 0 && remoteBuild > localBuild) {
          setUpdate({
            remoteBuild,
            localBuild,
            downloadUrl,
            publishedAt: json.published_at,
          });
          setDismissed(false);
        }
      } catch {
        // Offline or unreachable — skip silently
      }
    };

    checkRelease();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkRelease();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  if (!update || dismissed) return null;

  const handleDownloadUpdate = () => {
    window.open(update.downloadUrl, '_system');
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="w-full max-w-md rounded-[24px] shadow-2xl overflow-hidden border"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
      >
        <div
          className="px-5 py-4 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <RefreshCw className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
              Nova atualização disponível!
            </h2>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="p-1 rounded-full cursor-pointer opacity-75 hover:opacity-100"
            style={{ color: 'var(--accent)' }}
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Existe uma versão mais recente do <strong>Planner Digital 2027</strong> no GitHub
            {update.localBuild > 0
              ? ` (versão #${update.localBuild} → #${update.remoteBuild})`
              : ` (versão #${update.remoteBuild})`}
            .
          </p>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Toque no botão abaixo para baixar o novo APK e toque em <strong>Atualizar</strong> quando o download terminar — seus dados salvos não serão apagados.
          </p>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleDownloadUpdate}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              <Download className="w-4 h-4" />
              <span>Baixar e Atualizar agora</span>
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer border"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              Depois
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
