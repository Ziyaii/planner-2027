import React from 'react';
import {
  Eraser,
  Hand,
  Highlighter,
  Palette,
  PenTool,
  Redo2,
  Trash2,
  Undo2,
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
  { label: 'Azul Gelo', value: '#b9cad8' },
  { label: 'Off-White', value: '#f7f5f0' },
  { label: 'Azul Claro', value: '#8cb8de' },
  { label: 'Dourado Suave', value: '#e8cb88' },
  { label: 'Rosé Suave', value: '#d99fb0' },
  { label: 'Verde Menta', value: '#9fd4bc' },
  { label: 'Bordô', value: '#47111a' },
  { label: 'Preto', value: '#1b1416' },
];

const PEN_PRESETS = [
  { label: 'Extra fina', value: 1.5 },
  { label: 'Fina', value: 3 },
  { label: 'Média', value: 5.5 },
  { label: 'Grossa', value: 9.5 },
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
      <div className="fixed bottom-[calc(5rem+var(--safe-bottom))] right-3.5 md:bottom-[calc(1.25rem+var(--safe-bottom))] md:right-5 z-40 flex items-center gap-2">
        <button
          onClick={onToggleActive}
          className="flex items-center justify-center gap-2 w-11 h-11 md:w-auto md:h-auto md:px-4 md:py-3 rounded-full shadow-lg transition-transform active:scale-95 cursor-pointer"
          style={{
            background: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
          title="Ativar escrita à mão com a S Pen"
        >
          <PenTool className="w-4 h-4" />
          <span className="hidden md:inline text-sm font-semibold">Escrever à mão</span>
          {strokeCount > 0 && (
            <span
              className="hidden md:inline text-[11px] px-1.5 py-0.5 rounded-full font-semibold"
              style={{ background: 'rgba(0,0,0,0.18)' }}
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
      className="fixed bottom-[calc(5rem+var(--safe-bottom))] md:bottom-[calc(1.25rem+var(--safe-bottom))] left-1/2 md:left-[calc(50%+32px)] -translate-x-1/2 z-40 flex flex-col gap-2 px-3.5 py-2.5 rounded-2xl shadow-2xl w-[94vw] md:w-[calc(100vw-96px)] max-w-[660px]"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-strong)',
      }}
    >
      {/* Row 1: Tools + Palm Rejection + Undo/Redo/Clear + Done */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectTool('pen')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer"
            style={{
              background: tool === 'pen' ? 'var(--accent)' : 'var(--bg-card-soft)',
              color: tool === 'pen' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
            title="Caneta"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Caneta</span>
          </button>

          <button
            onClick={() => onSelectTool('highlighter')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer"
            style={{
              background: tool === 'highlighter' ? 'var(--accent)' : 'var(--bg-card-soft)',
              color: tool === 'highlighter' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
            title="Marca-texto"
          >
            <Highlighter className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Marca-texto</span>
          </button>

          <button
            onClick={() => onSelectTool('eraser')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer"
            style={{
              background: tool === 'eraser' ? 'var(--accent)' : 'var(--bg-card-soft)',
              color: tool === 'eraser' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
            title="Borracha (toque no traço)"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Borracha</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onTogglePenOnly}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer"
            style={{
              background: penOnlyMode ? 'var(--accent)' : 'var(--bg-card-soft)',
              color: penOnlyMode ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
            title="Ative no tablet para apoiar a mão sem riscar e rolar com o dedo"
          >
            <Hand className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{penOnlyMode ? 'Só S Pen' : 'Caneta + toque'}</span>
          </button>

          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-2 rounded-xl disabled:opacity-35 cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
            title="Desfazer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-2 rounded-xl disabled:opacity-35 cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
            title="Refazer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClear}
            disabled={strokeCount === 0}
            className="p-2 rounded-xl disabled:opacity-35 cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
            title="Limpar rabiscos desta página"
          >
            <Trash2 className="w-4 h-4" />
          </button>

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
      </div>

      {/* Row 2: Full Color Palette + Custom Color Picker + Continuous Thickness Slider */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {/* Colors + Native Free Color Picker */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {PEN_COLORS.map((c) => {
            const isSel = color.toLowerCase() === c.value.toLowerCase();
            return (
              <button
                key={c.value}
                onClick={() => {
                  onSelectColor(c.value);
                  if (tool === 'eraser') onSelectTool('pen');
                }}
                className="w-6 h-6 rounded-full transition-transform cursor-pointer"
                style={{
                  background: c.value,
                  transform: isSel ? 'scale(1.2)' : 'scale(1)',
                  outline: isSel ? '2px solid var(--accent)' : '1px solid rgba(185,202,216,0.45)',
                  outlineOffset: '2px',
                }}
                title={c.label}
              />
            );
          })}

          {/* Custom ANY-COLOR picker */}
          <label
            className="relative w-7 h-7 rounded-full flex items-center justify-center cursor-pointer border ml-0.5"
            style={{
              background: 'var(--bg-card-soft)',
              borderColor: 'var(--border-strong)',
              color: 'var(--accent)',
            }}
            title="Escolher qualquer cor personalizada"
          >
            <Palette className="w-3.5 h-3.5" />
            <input
              type="color"
              value={color}
              onChange={(e) => {
                onSelectColor(e.target.value);
                if (tool === 'eraser') onSelectTool('pen');
              }}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              aria-label="Cor personalizada da caneta"
            />
          </label>
        </div>

        {/* Thickness Presets + Continuous Finura/Grossura Slider + Live Preview Dot */}
        <div className="flex items-center gap-2 flex-1 min-w-[210px] justify-end">
          <div className="hidden sm:flex items-center gap-1">
            {PEN_PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => onSelectSize(p.value)}
                className="w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer"
                style={{
                  background: Math.abs(size - p.value) < 0.6 ? 'var(--accent-soft)' : 'transparent',
                }}
                title={`${p.label} (${p.value}px)`}
              >
                <span
                  className="rounded-full block"
                  style={{
                    width: `${Math.min(14, p.value + 3)}px`,
                    height: `${Math.min(14, p.value + 3)}px`,
                    background: color,
                    border: '1px solid rgba(185,202,216,0.45)',
                  }}
                />
              </button>
            ))}
          </div>

          <span className="text-[10px] uppercase tracking-wider shrink-0" style={{ color: 'var(--text-muted)' }}>
            Espessura
          </span>
          <input
            type="range"
            min={1}
            max={18}
            step={0.5}
            value={size}
            onChange={(e) => onSelectSize(parseFloat(e.target.value))}
            className="w-24 sm:w-28 accent-[#b9cad8] cursor-pointer"
            title={`Grossura da caneta: ${size}px`}
          />
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border"
            style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
            title={`${size}px`}
          >
            <span
              className="rounded-full block"
              style={{
                width: `${Math.min(20, Math.max(3, size * 1.15))}px`,
                height: `${Math.min(20, Math.max(3, size * 1.15))}px`,
                background: tool === 'eraser' ? 'var(--text-muted)' : color,
                opacity: tool === 'highlighter' ? 0.45 : 1,
              }}
            />
          </div>
          <span className="text-[11px] font-medium w-8 text-right shrink-0" style={{ color: 'var(--text-secondary)' }}>
            {size.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
};
