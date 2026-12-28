import React from 'react';
import type { HandwritingConfig, ThemeId } from '../types';

interface HandwrittenTextProps {
  text: string;
  config?: HandwritingConfig;
  theme?: ThemeId;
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

export const HandwrittenText: React.FC<HandwrittenTextProps> = ({
  text,
  className = '',
}) => {
  return (
    <span
      className={`text-sm font-normal leading-snug ${className}`}
      style={{ color: 'var(--text-primary)' }}
    >
      {text}
    </span>
  );
};
