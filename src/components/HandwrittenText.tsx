import React from 'react';
import { getStroke } from 'perfect-freehand';
import type { DrawnGlyph, HandwritingConfig, ThemeId } from '../types';

interface HandwrittenTextProps {
  text: string;
  config: HandwritingConfig;
  theme: ThemeId;
  enabled?: boolean;
  className?: string;
  sizePx?: number;
}

export function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return '';
  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...stroke[0], 'Q'] as (string | number)[]
  );
  d.push('Z');
  return d.join(' ');
}

function getEffectiveInkColor(inkColor: string, theme: ThemeId): string {
  if (theme !== 'bordo-noite') return inkColor;
  const hex = inkColor.replace('#', '');
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 120) return '#d4e2ee';
  }
  return inkColor;
}

function resolveFontFamily(config: HandwritingConfig): string {
  if (config.source === 'uploaded' && config.uploadedFontName) {
    return `'MinhaLetraCustom', '${config.presetFont}', cursive`;
  }
  return `'${config.presetFont}', cursive`;
}

const DrawnGlyphSpan: React.FC<{
  glyph: DrawnGlyph;
  height: number;
  color: string;
}> = ({ glyph, height, color }) => {
  const width = Math.max(height * 0.42, height * glyph.widthRatio);
  return (
    <svg
      viewBox="0 0 120 120"
      style={{
        height: `${height}px`,
        width: `${width}px`,
        display: 'inline-block',
        verticalAlign: '-0.22em',
        overflow: 'visible',
        marginRight: '-1px',
      }}
      aria-hidden="true"
    >
      {glyph.strokes.map((pts, idx) => {
        const stroke = getStroke(
          pts.map((p) => [p.x * 120, p.y * 120, p.pressure || 0.5]),
          {
            size: 7.5,
            thinning: 0.45,
            smoothing: 0.6,
            streamline: 0.55,
            simulatePressure: true,
          }
        );
        const pathData = getSvgPathFromStroke(stroke);
        return <path key={idx} d={pathData} fill={color} />;
      })}
    </svg>
  );
};

export const HandwrittenText: React.FC<HandwrittenTextProps> = ({
  text,
  config,
  theme,
  enabled = true,
  className = '',
  sizePx = 19,
}) => {
  const shouldUseStylized =
    enabled &&
    (config.source === 'drawn' ||
      config.source === 'uploaded' ||
      Boolean(config.presetEnabled));

  if (!shouldUseStylized) {
    return (
      <span
        className={`text-sm font-normal leading-snug ${className}`}
        style={{ color: 'var(--text-primary)' }}
      >
        {text}
      </span>
    );
  }

  const color = getEffectiveInkColor(config.inkColor, theme);
  const scaledSize = Math.round(sizePx * config.scale);
  const fontFamily = resolveFontFamily(config);

  if (config.source === 'drawn' && Object.keys(config.drawnGlyphs).length > 0) {
    const chars = Array.from(text);
    return (
      <span
        className={`inline-flex flex-wrap items-baseline leading-snug ${className}`}
        style={{ color }}
        aria-label={text}
      >
        {chars.map((ch, i) => {
          if (ch === ' ') {
            return (
              <span
                key={i}
                style={{ display: 'inline-block', width: `${Math.round(scaledSize * 0.34)}px` }}
              >
                &nbsp;
              </span>
            );
          }
          const glyph = config.drawnGlyphs[ch] || config.drawnGlyphs[ch.toLowerCase()];
          if (glyph && glyph.strokes.length > 0) {
            return (
              <DrawnGlyphSpan key={i} glyph={glyph} height={Math.round(scaledSize * 1.05)} color={color} />
            );
          }
          return (
            <span
              key={i}
              style={{
                fontFamily,
                fontSize: `${scaledSize}px`,
                lineHeight: 1.15,
              }}
            >
              {ch}
            </span>
          );
        })}
      </span>
    );
  }

  return (
    <span
      className={`leading-snug ${className}`}
      style={{
        fontFamily,
        fontSize: `${scaledSize}px`,
        color,
        letterSpacing: '0.01em',
      }}
    >
      {text}
    </span>
  );
};
