import React, { useRef, useState } from 'react';
import { getStroke } from 'perfect-freehand';
import { Check, Feather, RotateCcw, Upload, X } from 'lucide-react';
import type { DrawnGlyph, HandwritingConfig, InkPoint, PresetHandwritingFont, ThemeId } from '../types';
import { HandwrittenText, getSvgPathFromStroke } from './HandwrittenText';
import { registerUploadedFont, saveCustomFontFile } from '../utils/storage';

interface HandwritingModalProps {
  open: boolean;
  onClose: () => void;
  config: HandwritingConfig;
  theme: ThemeId;
  onChange: (next: HandwritingConfig) => void;
}

const CHARS_LOWER = Array.from('abcdefghijklmnopqrstuvwxyz');
const CHARS_UPPER = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
const CHARS_EXTRA = Array.from('áéíóúãõç0123456789');

const PRESET_FONTS: { id: PresetHandwritingFont; label: string; sample: string }[] = [
  { id: 'Caveat', label: 'Caneta Natural', sample: 'Reunião & café da tarde' },
  { id: 'Kalam', label: 'Caderno Firme', sample: 'Treino e leitura às 18h' },
  { id: 'Shadows Into Light', label: 'Letra Leve', sample: 'Organizar semana' },
  { id: 'Homemade Apple', label: 'Cursiva Delicada', sample: 'Aniversário especial' },
];

const INK_SWATCHES = [
  { label: 'Azul Gelo', value: '#d3e2ee' },
  { label: 'Azul Acinzentado', value: '#9bb5ca' },
  { label: 'Bordô', value: '#47111a' },
  { label: 'Bordô Claro', value: '#7a2c3b' },
];

export const HandwritingModal: React.FC<HandwritingModalProps> = ({
  open,
  onClose,
  config,
  theme,
  onChange,
}) => {
  const [tab, setTab] = useState<'draw' | 'upload' | 'preset'>('draw');
  const [selectedChar, setSelectedChar] = useState('a');
  const [previewText, setPreviewText] = useState('Café com amigas • Pilates 08:00');
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  // Glyph drawing box state
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draftPoints, setDraftPoints] = useState<InkPoint[] | null>(null);
  const drawingRef = useRef(false);

  if (!open) return null;

  const currentGlyph: DrawnGlyph = config.drawnGlyphs[selectedChar] || {
    strokes: [],
    widthRatio: 0.62,
  };

  const getPt = (e: React.PointerEvent<SVGSVGElement>): InkPoint => {
    const rect = svgRef.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
      pressure: e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const computeWidthRatio = (strokes: InkPoint[][]): number => {
    const xs = strokes.flat().map((p) => p.x);
    if (!xs.length) return 0.6;
    const span = Math.max(...xs) - Math.min(...xs);
    return Math.min(0.95, Math.max(0.38, span + 0.16));
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    setDraftPoints([getPt(e)]);
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    setDraftPoints((prev) => (prev ? [...prev, getPt(e)] : [getPt(e)]));
  };

  const onUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (draftPoints && draftPoints.length > 0) {
      const nextStrokes = [...currentGlyph.strokes, draftPoints];
      onChange({
        ...config,
        source: 'drawn',
        enabledForCalendar: true,
        drawnGlyphs: {
          ...config.drawnGlyphs,
          [selectedChar]: {
            strokes: nextStrokes,
            widthRatio: computeWidthRatio(nextStrokes),
          },
        },
      });
    }
    setDraftPoints(null);
  };

  const clearCurrentChar = () => {
    const nextMap = { ...config.drawnGlyphs };
    delete nextMap[selectedChar];
    onChange({ ...config, drawnGlyphs: nextMap });
  };

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      await registerUploadedFont(buffer);
      await saveCustomFontFile(file.name, buffer);
      onChange({
        ...config,
        source: 'uploaded',
        enabledForCalendar: true,
        uploadedFontName: file.name,
      });
      setUploadStatus(`Fonte "${file.name}" carregada e ativada!`);
    } catch {
      setUploadStatus('Não foi possível ler o arquivo. Envie um arquivo .ttf, .otf ou .woff2.');
    }
  };

  const drawnCount = Object.keys(config.drawnGlyphs).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="w-full max-w-2xl max-h-[90vh] rounded-[26px] shadow-2xl overflow-hidden flex flex-col"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border-strong)' }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 flex items-center justify-between border-b"
          style={{ background: '#27070d', color: '#b9cad8', borderColor: 'rgba(185,202,216,0.28)' }}
        >
          <div className="flex items-center gap-2.5">
            <Feather className="w-5 h-5" />
            <div>
              <h2 className="text-base font-semibold">Estúdio Minha Letra</h2>
              <p className="text-[11px] opacity-80">
                Os eventos do Google Agenda aparecerão automaticamente com a sua letra
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Preview Strip */}
        <div
          className="px-6 py-3.5 border-b space-y-1.5"
          style={{ background: 'var(--bg-card-soft)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>Prévia em tempo real (como aparece na agenda):</span>
            <span className="font-semibold" style={{ color: 'var(--accent)' }}>
              Modo ativo:{' '}
              {config.source === 'drawn'
                ? `Sua letra desenhada (${drawnCount} letras)`
                : config.source === 'uploaded'
                ? config.uploadedFontName || 'Fonte importada'
                : config.presetFont}
            </span>
          </div>
          <div className="p-2.5 rounded-xl" style={{ background: 'var(--bg-card)' }}>
            <HandwrittenText text={previewText} config={config} theme={theme} sizePx={24} />
          </div>
          <input
            type="text"
            value={previewText}
            onChange={(e) => setPreviewText(e.target.value)}
            className="w-full text-xs bg-transparent focus:outline-none opacity-70"
            placeholder="Digite uma frase para testar..."
          />
        </div>

        {/* Tabs */}
        <div className="flex border-b px-4 pt-2 gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
          {[
            { id: 'draw' as const, label: '1. Desenhar com a S Pen' },
            { id: 'upload' as const, label: '2. Importar fonte (.ttf)' },
            { id: 'preset' as const, label: '3. Estilo & Tinta' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="px-3.5 py-2 text-xs font-semibold border-b-2 transition cursor-pointer"
              style={{
                borderColor: tab === t.id ? 'var(--accent)' : 'transparent',
                color: tab === t.id ? 'var(--accent)' : 'var(--text-muted)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {tab === 'draw' && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
              {/* Drawing pad */}
              <div className="sm:col-span-5 flex flex-col items-center gap-3">
                <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Desenhe a letra <strong className="text-base" style={{ color: 'var(--accent)' }}>&ldquo;{selectedChar}&rdquo;</strong>
                </div>
                <div
                  className="relative w-44 h-44 rounded-2xl border-2 overflow-hidden select-none"
                  style={{
                    background: theme === 'bordo-noite' ? '#360b13' : '#faf8f4',
                    borderColor: 'var(--accent)',
                  }}
                >
                  {/* Baseline guides */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-[28%] border-t border-dashed"
                    style={{ borderColor: 'var(--border-strong)' }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-[74%] border-t"
                    style={{ borderColor: 'var(--border-strong)' }}
                  />
                  <span
                    className="pointer-events-none absolute inset-0 flex items-center justify-center text-7xl font-serif opacity-15"
                    style={{ color: 'var(--accent)' }}
                  >
                    {selectedChar}
                  </span>

                  <svg
                    ref={svgRef}
                    viewBox="0 0 120 120"
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    className="absolute inset-0 w-full h-full cursor-crosshair"
                    style={{ touchAction: 'none' }}
                  >
                    {currentGlyph.strokes.map((pts, i) => (
                      <path
                        key={i}
                        d={getSvgPathFromStroke(
                          getStroke(
                            pts.map((p) => [p.x * 120, p.y * 120, p.pressure]),
                            { size: 7.5, thinning: 0.45, smoothing: 0.6, streamline: 0.55 }
                          )
                        )}
                        fill={config.inkColor}
                      />
                    ))}
                    {draftPoints && (
                      <path
                        d={getSvgPathFromStroke(
                          getStroke(
                            draftPoints.map((p) => [p.x * 120, p.y * 120, p.pressure]),
                            { size: 7.5, thinning: 0.45, smoothing: 0.6, streamline: 0.55 }
                          )
                        )}
                        fill={config.inkColor}
                      />
                    )}
                  </svg>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={clearCurrentChar}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                    style={{ background: 'var(--bg-card-soft)', color: 'var(--text-primary)' }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Apagar &ldquo;{selectedChar}&rdquo;
                  </button>
                  <button
                    onClick={() => onChange({ ...config, source: 'drawn' })}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                    style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <Check className="w-3.5 h-3.5" /> Usar minha letra
                  </button>
                </div>
              </div>

              {/* Character selector */}
              <div className="sm:col-span-7 space-y-3">
                {[
                  { title: 'Minúsculas', list: CHARS_LOWER },
                  { title: 'Maiúsculas', list: CHARS_UPPER },
                  { title: 'Acentos & Números', list: CHARS_EXTRA },
                ].map((grp) => (
                  <div key={grp.title}>
                    <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>
                      {grp.title}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {grp.list.map((ch) => {
                        const isDone = !!config.drawnGlyphs[ch]?.strokes.length;
                        const isSel = selectedChar === ch;
                        return (
                          <button
                            key={ch}
                            onClick={() => setSelectedChar(ch)}
                            className="w-7 h-7 rounded-lg text-xs font-medium flex items-center justify-center cursor-pointer border transition"
                            style={{
                              background: isSel
                                ? 'var(--accent)'
                                : isDone
                                ? 'var(--blue-surface)'
                                : 'var(--bg-card-soft)',
                              color: isSel ? 'var(--accent-text)' : 'var(--text-primary)',
                              borderColor: isSel ? 'var(--accent)' : 'transparent',
                            }}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'upload' && (
            <div className="space-y-4">
              <div
                className="rounded-2xl p-5 border-2 border-dashed text-center space-y-3"
                style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-card-soft)' }}
              >
                <Upload className="w-8 h-8 mx-auto" style={{ color: 'var(--accent)' }} />
                <div>
                  <div className="text-sm font-semibold">Importar arquivo da sua letra (.ttf / .otf)</div>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Você pode gerar sua fonte grátis em 5 minutos no site <strong>calligraphr.com</strong> escrevendo com a S Pen do tablet e carregar o arquivo `.ttf` aqui!
                  </p>
                </div>
                <label
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Escolher arquivo .ttf / .otf</span>
                  <input
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    onChange={handleFontUpload}
                    className="hidden"
                  />
                </label>
                {uploadStatus && (
                  <div className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                    {uploadStatus}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'preset' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PRESET_FONTS.map((f) => {
                  const active = config.source === 'preset' && config.presetFont === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() =>
                        onChange({
                          ...config,
                          source: 'preset',
                          presetFont: f.id,
                          presetEnabled: true,
                          enabledForCalendar: true,
                        })
                      }
                      className="p-3.5 rounded-2xl text-left border cursor-pointer transition"
                      style={{
                        background: active ? 'var(--blue-surface)' : 'var(--bg-card-soft)',
                        borderColor: active ? 'var(--accent)' : 'transparent',
                      }}
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-wider opacity-70">
                        {f.label}
                      </div>
                      <div
                        className="mt-1 text-2xl"
                        style={{ fontFamily: `'${f.id}', cursive`, color: config.inkColor }}
                      >
                        {f.sample}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Ink color & toggles */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold">Cor da tinta</div>
                  <div className="flex items-center gap-2">
                    {INK_SWATCHES.map((s) => (
                      <button
                        key={s.value}
                        onClick={() => onChange({ ...config, inkColor: s.value })}
                        className="w-7 h-7 rounded-full cursor-pointer"
                        style={{
                          background: s.value,
                          outline: config.inkColor === s.value ? '2px solid var(--accent)' : 'none',
                          outlineOffset: '2px',
                        }}
                        title={s.label}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enabledForCalendar}
                      onChange={(e) => onChange({ ...config, enabledForCalendar: e.target.checked })}
                    />
                    <span>Usar minha letra nos eventos do Google Agenda</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enabledForTasks}
                      onChange={(e) => onChange({ ...config, enabledForTasks: e.target.checked })}
                    />
                    <span>Usar minha letra na checklist do dia</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
