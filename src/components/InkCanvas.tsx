import React, { useEffect, useRef, useState } from 'react';
import { getStroke } from 'perfect-freehand';
import type { InkPoint, InkStroke } from '../types';
import { getSvgPathFromStroke } from './HandwrittenText';

export type InkToolType = 'pen' | 'highlighter' | 'eraser';

interface InkCanvasProps {
  strokes: InkStroke[];
  onChangeStrokes: (next: InkStroke[]) => void;
  active: boolean;
  tool: InkToolType;
  color: string;
  size: number;
  penOnlyMode: boolean;
}

export const InkCanvas: React.FC<InkCanvasProps> = ({
  strokes,
  onChangeStrokes,
  active,
  tool,
  color,
  size,
  penOnlyMode,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [boxSize, setBoxSize] = useState({ width: 1000, height: 1000 });
  const [draftPoints, setDraftPoints] = useState<InkPoint[] | null>(null);
  const isDrawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const getRelativePoint = (e: React.PointerEvent<SVGSVGElement>): InkPoint => {
    const rect = svgRef.current!.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
    return { x, y, pressure };
  };

  const eraseNearPoint = (pt: InkPoint) => {
    const threshold = 0.022;
    const next = strokes.filter((stroke) => {
      return !stroke.points.some((p) => {
        const dx = p.x - pt.x;
        const dy = (p.y - pt.y) * (boxSize.height / Math.max(1, boxSize.width));
        return Math.hypot(dx, dy) < threshold;
      });
    });
    if (next.length !== strokes.length) {
      onChangeStrokes(next);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!active) return;
    if (penOnlyMode && e.pointerType === 'touch') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    isDrawingRef.current = true;

    const pt = getRelativePoint(e);
    if (tool === 'eraser') {
      eraseNearPoint(pt);
      return;
    }
    setDraftPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const pt = getRelativePoint(e);
    if (tool === 'eraser') {
      eraseNearPoint(pt);
      return;
    }
    setDraftPoints((prev) => (prev ? [...prev, pt] : [pt]));
  };

  const finishStroke = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingRef.current || activePointerIdRef.current !== e.pointerId) return;
    isDrawingRef.current = false;
    activePointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (tool !== 'eraser' && draftPoints && draftPoints.length > 0) {
      const newStroke: InkStroke = {
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tool,
        color,
        size: tool === 'highlighter' ? size * 4.5 : size,
        points: draftPoints,
      };
      onChangeStrokes([...strokes, newStroke]);
    }
    setDraftPoints(null);
  };

  const renderStrokePath = (stroke: InkStroke) => {
    const pts = stroke.points.map((p) => [
      p.x * boxSize.width,
      p.y * boxSize.height,
      p.pressure,
    ]);
    const outline = getStroke(pts, {
      size: stroke.size,
      thinning: stroke.tool === 'highlighter' ? 0.05 : 0.45,
      smoothing: 0.55,
      streamline: 0.5,
      simulatePressure: true,
    });
    return getSvgPathFromStroke(outline);
  };

  const draftStroke: InkStroke | null =
    draftPoints && tool !== 'eraser'
      ? {
          id: 'draft',
          tool,
          color,
          size: tool === 'highlighter' ? size * 4.5 : size,
          points: draftPoints,
        }
      : null;

  return (
    <svg
      ref={svgRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      className="absolute inset-0 w-full h-full z-20 select-none"
      style={{
        pointerEvents: active ? 'auto' : 'none',
        touchAction: active ? (penOnlyMode ? 'pan-y' : 'none') : 'auto',
        cursor: !active ? 'default' : tool === 'eraser' ? 'cell' : 'crosshair',
      }}
    >
      {strokes.map((stk) => (
        <path
          key={stk.id}
          d={renderStrokePath(stk)}
          fill={stk.color}
          fillOpacity={stk.tool === 'highlighter' ? 0.32 : 0.94}
          style={stk.tool === 'highlighter' ? { mixBlendMode: 'multiply' } : undefined}
        />
      ))}
      {draftStroke && (
        <path
          d={renderStrokePath(draftStroke)}
          fill={draftStroke.color}
          fillOpacity={draftStroke.tool === 'highlighter' ? 0.32 : 0.94}
          style={draftStroke.tool === 'highlighter' ? { mixBlendMode: 'multiply' } : undefined}
        />
      )}
    </svg>
  );
};
