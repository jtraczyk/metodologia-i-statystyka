/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import { PointDiagnostic, RegressionAnalysis, RegressionConfig } from '../types';
import { AXIS_MAX, AXIS_MIN, formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';

interface RegressionScatter2DProps {
  config: RegressionConfig;
  analysis: RegressionAnalysis;
  onAddCustomPoint: (x1: number, x2: number, y: number) => void;
  onMoveCustomPoint2D: (id: string, x1: number, y: number) => void;
  onRemoveCustomPoint: (id: string) => void;
}

export const RegressionScatter2D: React.FC<RegressionScatter2DProps> = ({
  config,
  analysis,
  onAddCustomPoint,
  onMoveCustomPoint2D,
  onRemoveCustomPoint,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragMovedRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [hoveredDiag, setHoveredDiag] = useState<PointDiagnostic | null>(null);

  const width = 660;
  const height = 430;
  const margin = { top: 28, right: 26, bottom: 50, left: 56 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const domainMin = AXIS_MIN;
  const domainMax = AXIS_MAX;
  const ticks = [0, 20, 40, 60, 80, 100];

  const xScale = (val: number) =>
    margin.left + ((val - domainMin) / (domainMax - domainMin)) * plotWidth;
  const yScale = (val: number) =>
    margin.top + plotHeight - ((val - domainMin) / (domainMax - domainMin)) * plotHeight;

  const inverseScale = (svgX: number, svgY: number) => {
    const rawX = domainMin + ((svgX - margin.left) / plotWidth) * (domainMax - domainMin);
    const rawY =
      domainMin + ((margin.top + plotHeight - svgY) / plotHeight) * (domainMax - domainMin);
    return {
      x1: Math.max(domainMin, Math.min(domainMax, rawX)),
      y: Math.max(domainMin, Math.min(domainMax, rawY)),
    };
  };

  const clientToSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { svgX: transformed.x, svgY: transformed.y };
  };

  const model1 = analysis.model1;
  const intercept = model1.interceptB0;
  const slope = model1.predictors[0]?.b ?? 0;

  const regressionSegment = useMemo(() => {
    const candidates: { x: number; y: number }[] = [];
    const yAtMin = intercept + slope * domainMin;
    if (yAtMin >= domainMin && yAtMin <= domainMax) candidates.push({ x: domainMin, y: yAtMin });
    const yAtMax = intercept + slope * domainMax;
    if (yAtMax >= domainMin && yAtMax <= domainMax) candidates.push({ x: domainMax, y: yAtMax });

    if (Math.abs(slope) > 1e-6) {
      const xAtMin = (domainMin - intercept) / slope;
      if (xAtMin > domainMin && xAtMin < domainMax) candidates.push({ x: xAtMin, y: domainMin });
      const xAtMax = (domainMax - intercept) / slope;
      if (xAtMax > domainMin && xAtMax < domainMax) candidates.push({ x: xAtMax, y: domainMax });
    }
    if (candidates.length < 2) return null;
    candidates.sort((a, b) => a.x - b.x);
    return { p1: candidates[0], p2: candidates[candidates.length - 1] };
  }, [intercept, slope, domainMin, domainMax]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingId) return;
    const coords = clientToSvgCoords(e.clientX, e.clientY);
    if (!coords) return;
    const { svgX, svgY } = coords;
    if (
      svgX >= margin.left &&
      svgX <= margin.left + plotWidth &&
      svgY >= margin.top &&
      svgY <= margin.top + plotHeight
    ) {
      const dataCoords = inverseScale(svgX, svgY);
      onAddCustomPoint(
        Math.round(dataCoords.x1 * 10) / 10,
        Math.round(analysis.meanX2 * 10) / 10,
        Math.round(dataCoords.y * 10) / 10
      );
    }
  };

  const handleCustomPointerDown = (e: React.PointerEvent<SVGCircleElement>, pointId: string) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(pointId);
    dragMovedRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    if (dragStartRef.current) {
      if (Math.hypot(e.clientX - dragStartRef.current.x, e.clientY - dragStartRef.current.y) > 4) {
        dragMovedRef.current = true;
      }
    }
    const coords = clientToSvgCoords(e.clientX, e.clientY);
    if (!coords) return;
    const dataCoords = inverseScale(coords.svgX, coords.svgY);
    onMoveCustomPoint2D(
      draggingId,
      Math.round(dataCoords.x1 * 10) / 10,
      Math.round(dataCoords.y * 10) / 10
    );
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    const targetId = draggingId;
    const didMove = dragMovedRef.current;
    setDraggingId(null);
    dragStartRef.current = null;
    e.stopPropagation();
    if (!didMove) {
      onRemoveCustomPoint(targetId);
    }
  };

  return (
    <div className="relative rounded-xl bg-[#fafbfc] border border-[#cfd8dd] overflow-hidden flex flex-col">
      <div className="px-3.5 py-2 border-b border-[#dfe5e8] bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#344b57]">
          Wykres regresji prostej (2D): <MathFormula math="Y \sim X_1" />
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5a6c77]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#344b57] inline-block" />
            Próba ({analysis.nRandom})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#e28b1f] inline-block" />
            Własne ({analysis.nCustom})
          </span>
          {config.highlightInfluential && (
            <span className="flex items-center gap-1.5 text-[#b91c1c]">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-[#dc2626] inline-block" />
              Cook’s D &gt; {formatNum(analysis.cooksThreshold, 2)}
            </span>
          )}
        </div>
      </div>

      <div className="relative p-2 flex items-center justify-center">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          onClick={handleSvgClick}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          className="w-full h-auto cursor-crosshair touch-none block"
          style={{ maxHeight: '440px' }}
        >
          <rect
            x={margin.left}
            y={margin.top}
            width={plotWidth}
            height={plotHeight}
            fill="#ffffff"
            stroke="#dfe5e8"
            strokeWidth="1"
            rx="4"
          />

          {ticks.map((t) => (
            <g key={`grid-${t}`}>
              <line
                x1={xScale(t)}
                y1={margin.top}
                x2={xScale(t)}
                y2={margin.top + plotHeight}
                stroke="#eef2f4"
                strokeWidth="1"
              />
              <line
                x1={margin.left}
                y1={yScale(t)}
                x2={margin.left + plotWidth}
                y2={yScale(t)}
                stroke="#eef2f4"
                strokeWidth="1"
              />
            </g>
          ))}

          {/* Mean hairlines */}
          <g opacity="0.45">
            <line
              x1={xScale(analysis.meanX1)}
              y1={margin.top}
              x2={xScale(analysis.meanX1)}
              y2={margin.top + plotHeight}
              stroke="#8d9da6"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <line
              x1={margin.left}
              y1={yScale(analysis.meanY)}
              x2={margin.left + plotWidth}
              y2={yScale(analysis.meanY)}
              stroke="#8d9da6"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          </g>

          {/* Residuals */}
          {config.showResiduals &&
            analysis.diagnostics.map((d) => {
              const clampedYHat = Math.max(domainMin, Math.min(domainMax, d.yHat));
              return (
                <line
                  key={`res-${d.id}`}
                  x1={xScale(d.x1)}
                  y1={yScale(d.y)}
                  x2={xScale(d.x1)}
                  y2={yScale(clampedYHat)}
                  stroke={d.isInfluential && config.highlightInfluential ? '#dc2626' : d.isCustom ? '#e28b1f' : '#94a3b8'}
                  strokeWidth={d.isCustom || (d.isInfluential && config.highlightInfluential) ? '1.8' : '1.1'}
                  strokeDasharray="3 2"
                  opacity="0.8"
                />
              );
            })}

          {/* Regression line */}
          {regressionSegment && (
            <line
              x1={xScale(regressionSegment.p1.x)}
              y1={yScale(regressionSegment.p1.y)}
              x2={xScale(regressionSegment.p2.x)}
              y2={yScale(regressionSegment.p2.y)}
              stroke="#2a7b6f"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {/* Random points */}
          {analysis.diagnostics
            .filter((d) => !d.isCustom)
            .map((d) => {
              const isHigh = config.highlightInfluential && d.isInfluential;
              return (
                <g key={d.id}>
                  {isHigh && (
                    <circle
                      cx={xScale(d.x1)}
                      cy={yScale(d.y)}
                      r={9}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="1.8"
                    />
                  )}
                  <circle
                    cx={xScale(d.x1)}
                    cy={yScale(d.y)}
                    r={hoveredDiag?.id === d.id ? 6.2 : 4.8}
                    fill={isHigh ? '#dc2626' : '#344b57'}
                    fillOpacity="0.88"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    onMouseEnter={() => setHoveredDiag(d)}
                    onMouseLeave={() => setHoveredDiag(null)}
                    className="cursor-default"
                  />
                </g>
              );
            })}

          {/* Custom points */}
          {analysis.diagnostics
            .filter((d) => d.isCustom)
            .map((d) => {
              const isHigh = config.highlightInfluential && d.isInfluential;
              return (
                <g key={d.id}>
                  <circle
                    cx={xScale(d.x1)}
                    cy={yScale(d.y)}
                    r={12}
                    fill="transparent"
                    onPointerDown={(e) => handleCustomPointerDown(e, d.id)}
                    onMouseEnter={() => setHoveredDiag(d)}
                    onMouseLeave={() => setHoveredDiag(null)}
                    className="cursor-grab active:cursor-grabbing"
                  />
                  {isHigh && (
                    <circle
                      cx={xScale(d.x1)}
                      cy={yScale(d.y)}
                      r={10.5}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="2"
                      pointerEvents="none"
                    />
                  )}
                  <circle
                    cx={xScale(d.x1)}
                    cy={yScale(d.y)}
                    r={draggingId === d.id || hoveredDiag?.id === d.id ? 8 : 6.5}
                    fill="#e28b1f"
                    stroke="#ffffff"
                    strokeWidth="2"
                    pointerEvents="none"
                  />
                </g>
              );
            })}

          {/* Axes ticks */}
          {ticks.map((t) => (
            <g key={`ax-${t}`}>
              <line
                x1={xScale(t)}
                y1={margin.top + plotHeight}
                x2={xScale(t)}
                y2={margin.top + plotHeight + 5}
                stroke="#5a6c77"
                strokeWidth="1"
              />
              <text
                x={xScale(t)}
                y={margin.top + plotHeight + 18}
                textAnchor="middle"
                fill="#5a6c77"
                fontSize="10.5"
                fontFamily="monospace"
              >
                {t}
              </text>
              <line
                x1={margin.left - 5}
                y1={yScale(t)}
                x2={margin.left}
                y2={yScale(t)}
                stroke="#5a6c77"
                strokeWidth="1"
              />
              <text
                x={margin.left - 9}
                y={yScale(t) + 3.5}
                textAnchor="end"
                fill="#5a6c77"
                fontSize="10.5"
                fontFamily="monospace"
              >
                {t}
              </text>
            </g>
          ))}

          {/* Axis labels */}
          <text
            x={margin.left + plotWidth / 2}
            y={height - 10}
            textAnchor="middle"
            fill="#344b57"
            fontSize="12"
            fontWeight="600"
          >
            {config.x1Label || 'Predyktor X1'}
          </text>
          <text
            x={16}
            y={margin.top + plotHeight / 2}
            textAnchor="middle"
            fill="#344b57"
            fontSize="12"
            fontWeight="600"
            transform={`rotate(-90 16 ${margin.top + plotHeight / 2})`}
          >
            {config.yLabel || 'Zmienna Y'}
          </text>
        </svg>

        {hoveredDiag && (
          <div className="pointer-events-none absolute top-3 right-4 bg-white border border-[#cfd8dd] rounded-lg px-3 py-1.5 text-[11px] font-mono text-[#1f2d35] shadow-xs tabular-nums">
            <div>
              <strong>#{hoveredDiag.index}</strong> ({hoveredDiag.isCustom ? 'własny' : 'losowy'}):{' '}
              X₁={formatNum(hoveredDiag.x1, 1)}, Y={formatNum(hoveredDiag.y, 1)}
            </div>
            <div className="text-[#5a6c77]">
              ŷ={formatNum(hoveredDiag.yHat, 1)} · e={hoveredDiag.residual >= 0 ? '+' : ''}
              {formatNum(hoveredDiag.residual, 2)} · D={formatNum(hoveredDiag.cooksD, 3)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
