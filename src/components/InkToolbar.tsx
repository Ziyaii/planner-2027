import React from 'react';
import {
  Eraser,
  Highlighter,
  PenTool,
  Redo2,
  Trash2,
  Undo2,
  Hand,
  X,
} from 'lucide-react';
import type { InkToolType } from './InkCanvas';

interface InkToolbarProps {
  active: boolean;
  onToggleActive: () => void;
  tool: InkToolType;
  onSelectTool: (t: InkToolType) => void;
  color: string;
  onSelectColor: (c: string) => void;
  size: number;
  onSelectSize: (s: number) => void;
  penOnlyMode: boolean;
  onTogglePenOnly: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  strokeCount: number;
}

const PEN_COLORS = [
  { label: 'Azul Gelo (Escuro)', value: '#d3e2ee' },
  { label: 'Azul Acinzentado', value: '#9cb5ca' },
  { label: 'Azul Ardósia', value: '#5c7f9e' },
  { label: 'Bordô Profundo', value: '#47111a' },
  { label: 'Bordô Suave', value: '#853242' },
];

const PEN_SIZES = [
  { label: 'Fina', value: 2.5 },
  { label: 'Média', value: 4.5 },
  { label: 'Grossa', value: 7.5 },
];

export const InkToolbar: React.FC<InkToolbarProps> = ({
  active,
  onToggleActive,
  tool,
  onSelectTool,
  color,
  onSelectColor,
  size,
  onSelectSize,
  penOnlyMode,
  onTogglePenOnly,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClear,
  strokeCount,
}) => {
  if (!active) {
    return (
      <div className="fixed bottom-20 right-3.5 md:bottom-5 md:right-5 z-40 flex items-center gap-2">
        <button
          onClick={onToggleActive}
          className="flex items-center justify-center gap-2 w-11 h-11 md:w-auto md:h-auto md:px-4 md:py-3 rounded-full shadow-lg transition-transform active:scale-95 cursor-pointer"
          style={{
            background: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
          title="Ativar escrita à mão"
        >
          <PenTool className="w-4 h-4" />
          <span className="hidden md:inline text-sm font-semibold">Escrever à mão</span>
          {strokeCount > 0 && (
            <span
              className="text-[11px] px-1.5 py-0.5 rounded-full font-semibold"
              style={{ background: 'rgba(255,255,255,0.22)' }}
            >
              {strokeCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl shadow-xl max-w-[94vw]"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-strong)',
      }}
    >
      {/* Tools */}
      <div className="flex items-center gap-1 pr-2 border-r" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          onClick={() => onSelectTool('pen')}
          className="p-2 rounded-xl transition cursor-pointer"
          style={{
            background: tool === 'pen' ? 'var(--accent)' : 'transparent',
            color: tool === 'pen' ? 'var(--accent-text)' : 'var(--text-secondary)',
          }}
          title="Caneta"
        >
          <PenTool className="w-4 h-4" />
        </button>
        <button
          onClick={() => onSelectTool('highlighter')}
          className="p-2 rounded-xl transition cursor-pointer"
          style={{
            background: tool === 'highlighter' ? 'var(--accent)' : 'transparent',
            color: tool === 'highlighter' ? 'var(--accent-text)' : 'var(--text-secondary)',
          }}
          title="Marca-texto"
        >
          <Highlighter className="w-4 h-4" />
        </button>
        <button
          onClick={() => onSelectTool('eraser')}
          className="p-2 rounded-xl transition cursor-pointer"
          style={{
            background: tool === 'eraser' ? 'var(--accent)' : 'transparent',
            color: tool === 'eraser' ? 'var(--accent-text)' : 'var(--text-secondary)',
          }}
          title="Borracha (toque no traço)"
        >
          <Eraser className="w-4 h-4" />
        </button>
      </div>

      {/* Colors */}
      <div className="flex items-center gap-1.5 px-2 border-r" style={{ borderColor: 'var(--border-subtle)' }}>
        {PEN_COLORS.map((c) => (
          <button
            key={c.value}
            onClick={() => {
              onSelectColor(c.value);
              if (tool === 'eraser') onSelectTool('pen');
            }}
            className="w-6 h-6 rounded-full transition-transform cursor-pointer"
            style={{
              background: c.value,
              transform: color === c.value ? 'scale(1.22)' : 'scale(1)',
              outline: color === c.value ? '2px solid var(--accent)' : '1px solid rgba(0,0,0,0.15)',
              outlineOffset: '2px',
            }}
            title={c.label}
          />
        ))}
      </div>

      {/* Sizes */}
      <div className="flex items-center gap-1 px-1.5 border-r" style={{ borderColor: 'var(--border-subtle)' }}>
        {PEN_SIZES.map((s) => (
          <button
            key={s.label}
            onClick={() => onSelectSize(s.value)}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer"
            style={{
              background: size === s.value ? 'var(--accent-soft)' : 'transparent',
            }}
            title={`Espessura ${s.label}`}
          >
            <span
              className="rounded-full block"
              style={{
                width: `${s.value + 3}px`,
                height: `${s.value + 3}px`,
                background: 'var(--text-primary)',
              }}
            />
          </button>
        ))}
      </div>

      {/* Palm rejection toggle */}
      <button
        onClick={onTogglePenOnly}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer"
        style={{
          background: penOnlyMode ? 'var(--accent)' : 'var(--bg-card-soft)',
          color: penOnlyMode ? 'var(--accent-text)' : 'var(--text-secondary)',
        }}
        title="Ative no tablet para apoiar a mão sem riscar e rolar com o dedo"
      >
        <Hand className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{penOnlyMode ? 'Só caneta' : 'Caneta + toque'}</span>
      </button>

      {/* Undo / Redo / Clear */}
      <div className="flex items-center gap-0.5 pl-1 border-l" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 rounded-xl disabled:opacity-35 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          title="Desfazer"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-2 rounded-xl disabled:opacity-35 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          title="Refazer"
        >
          <Redo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onClear}
          disabled={strokeCount === 0}
          className="p-2 rounded-xl disabled:opacity-35 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          title="Limpar rabiscos desta página"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Done writing */}
      <button
        onClick={onToggleActive}
        className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ml-1"
        style={{
          background: 'var(--accent)',
          color: 'var(--accent-text)',
        }}
        title="Sair do modo escrita para clicar e digitar"
      >
        <X className="w-3.5 h-3.5" />
        <span>Concluir</span>
      </button>
    </div>
  );
};
