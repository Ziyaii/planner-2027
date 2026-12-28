import React from 'react';
import { Download, Moon, Smartphone, Sun, Tablet, X } from 'lucide-react';

interface PdfDownloadModalProps {
  open: boolean;
  onClose: () => void;
}

export const PdfDownloadModal: React.FC<PdfDownloadModalProps> = ({ open, onClose }) => {
  if (!open) return null;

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
          <div>
            <h2 className="text-base font-semibold">PDFs Interativos • Samsung Notes</h2>
            <p className="text-[11px] opacity-80">
              467 páginas clicáveis • Modo Escuro (Bordô + Azul) e Modo Claro
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* MODO ESCURO (Destaque — Fundo Bordô + Azul Gelo) */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--accent)' }}>
              <Moon className="w-3.5 h-3.5" />
              <span>Modo Escuro • Fundo Bordô &amp; Azul</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="./Planner_2027_SamsungNotes_Escuro_Vertical.pdf"
                download="Planner_2027_SamsungNotes_Escuro_Vertical.pdf"
                className="p-4 rounded-2xl flex flex-col items-center text-center gap-2 border transition hover:-translate-y-0.5"
                style={{ background: '#3e0c15', color: '#b9cad8', borderColor: 'rgba(185,202,216,0.45)' }}
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center bg-[#b9cad8] text-[#3e0c15]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Escuro • Vertical</div>
                  <div className="text-[11px] opacity-75">Tablet em pé</div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#b9cad8] text-[#3e0c15]">
                  <Download className="w-3.5 h-3.5" /> Baixar PDF
                </span>
              </a>

              <a
                href="./Planner_2027_SamsungNotes_Escuro_Horizontal.pdf"
                download="Planner_2027_SamsungNotes_Escuro_Horizontal.pdf"
                className="p-4 rounded-2xl flex flex-col items-center text-center gap-2 border transition hover:-translate-y-0.5"
                style={{ background: '#3e0c15', color: '#b9cad8', borderColor: 'rgba(185,202,216,0.45)' }}
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center bg-[#b9cad8] text-[#3e0c15]">
                  <Tablet className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold">Escuro • Horizontal</div>
                  <div className="text-[11px] opacity-75">Tablet deitado</div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#b9cad8] text-[#3e0c15]">
                  <Download className="w-3.5 h-3.5" /> Baixar PDF
                </span>
              </a>
            </div>
          </div>

          {/* MODO CLARO */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-semibold" style={{ color: 'var(--text-muted)' }}>
              <Sun className="w-3.5 h-3.5" />
              <span>Modo Claro • Papel Off-White, Bordô &amp; Azul</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="./Planner_2027_SamsungNotes_Vertical.pdf"
                download="Planner_2027_SamsungNotes_Vertical.pdf"
                className="p-3.5 rounded-2xl flex items-center justify-between gap-2 border transition hover:-translate-y-0.5"
                style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-2.5">
                  <Smartphone className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <div className="text-left">
                    <div className="text-xs font-semibold">Claro • Vertical</div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Tablet em pé</div>
                  </div>
                </div>
                <Download className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              </a>

              <a
                href="./Planner_2027_SamsungNotes_Horizontal.pdf"
                download="Planner_2027_SamsungNotes_Horizontal.pdf"
                className="p-3.5 rounded-2xl flex items-center justify-between gap-2 border transition hover:-translate-y-0.5"
                style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-2.5">
                  <Tablet className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <div className="text-left">
                    <div className="text-xs font-semibold">Claro • Horizontal</div>
                    <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Tablet deitado</div>
                  </div>
                </div>
                <Download className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              </a>
            </div>
          </div>

          <div
            className="rounded-2xl p-4 text-xs space-y-1.5 border"
            style={{
              background: 'var(--blue-surface)',
              color: 'var(--blue-surface-text)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="font-semibold">Dica pro Modo Escuro no Samsung Notes:</div>
            <p className="opacity-90 leading-relaxed">
              Depois de importar o PDF escuro, selecione uma cor de caneta <strong>azul gelo (`#C5D5E2`)</strong> ou <strong>off-white</strong> na sua S Pen — fica incrível sobre o fundo bordô profundo!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
