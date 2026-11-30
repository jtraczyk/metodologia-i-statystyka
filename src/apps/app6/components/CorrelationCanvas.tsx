/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CorrelationConfig, CorrelationResults, DataPoint } from '../types';
import { AXIS_MAX, AXIS_MIN, formatNum, solveVennNormalizedDistance } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { CheckCircle2, MinusCircle, Info } from 'lucide-react';

interface CorrelationCanvasProps {
  config: CorrelationConfig;
  points: DataPoint[];
  results: CorrelationResults;
  onAddCustomPoint: (x: number, y: number) => void;
  onMoveCustomPoint: (id: string, x: number, y: number) => void;
  onRemoveCustomPoint: (id: string) => void;
}

export const CorrelationCanvas: React.FC<CorrelationCanvasProps> = ({
  config,
  points,
  results,
  onAddCustomPoint,
  onMoveCustomPoint,
  onRemoveCustomPoint,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragMovedRef = useRef<boolean>(false);
  const dragStartClientRef = useRef<{ x: number; y: number } | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<DataPoint | null>(null);

  // Scatter SVG geometry
  const width = 620;
  const height = 430;
  const margin = { top: 28, right: 24, bottom: 48, left: 52 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  // Fixed constant bounds [0, 100] for both X and Y axes
  const domainMin = AXIS_MIN;
  const domainMax = AXIS_MAX;

  const xScale = (val: number) =>
    margin.left + ((val - domainMin) / (domainMax - domainMin)) * plotWidth;
  const yScale = (val: number) =>
    margin.top + plotHeight - ((val - domainMin) / (domainMax - domainMin)) * plotHeight;

  const inverseScale = (svgX: number, svgY: number) => {
    const rawX =
      domainMin + ((svgX - margin.left) / plotWidth) * (domainMax - domainMin);
    const rawY =
      domainMin + ((margin.top + plotHeight - svgY) / plotHeight) * (domainMax - domainMin);
    return {
      x: Math.max(domainMin, Math.min(domainMax, rawX)),
      y: Math.max(domainMin, Math.min(domainMax, rawY)),
    };
  };

  // Convert pointer client coordinates to SVG viewBox coordinates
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

  // Animated display state for smooth OLS line & cloud transitions
  const [animState, setAnimState] = useState(() => ({
    intercept: results.intercept,
    slope: results.slope,
    meanX: results.meanX,
    meanY: results.meanY,
    coords: new Map<string, { x: number; y: number }>(
      points.map((p) => [p.id, { x: p.x, y: p.y }])
    ),
  }));
  const animRef = useRef(animState);
  animRef.current = animState;
  const prevRandomOrderRef = useRef<{ x: number; y: number }[]>(
    points.filter((p) => !p.isCustom).map((p) => ({ x: p.x, y: p.y }))
  );

  useEffect(() => {
    const targetIntercept = results.intercept;
    const targetSlope = results.slope;
    const targetMeanX = results.meanX;
    const targetMeanY = results.meanY;

    // Seed initial coords for any brand-new points without jumping from (0, 0)
    const prevCoords = animRef.current.coords;
    const prevRandom = prevRandomOrderRef.current;
    let rndIdx = 0;
    const workingCoords = new Map<string, { x: number; y: number }>();

    for (const p of points) {
      const existing = prevCoords.get(p.id);
      if (existing) {
        workingCoords.set(p.id, { ...existing });
      } else if (!p.isCustom && rndIdx < prevRandom.length) {
        workingCoords.set(p.id, { ...prevRandom[rndIdx] });
      } else {
        workingCoords.set(p.id, { x: p.x, y: p.y });
      }
      if (!p.isCustom) rndIdx++;
    }

    prevRandomOrderRef.current = points
      .filter((p) => !p.isCustom)
      .map((p) => ({ x: p.x, y: p.y }));

    // Keep pointer drag instantaneous (zero lag)
    if (draggingId) {
      const snapped = {
        intercept: targetIntercept,
        slope: targetSlope,
        meanX: targetMeanX,
        meanY: targetMeanY,
        coords: new Map(points.map((p) => [p.id, { x: p.x, y: p.y }])),
      };
      animRef.current = snapped;
      setAnimState(snapped);
      return;
    }

    let frameId = 0;
    let lastNow = performance.now();
    const LAMBDA = 7.5;

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const alpha = 1 - Math.exp(-LAMBDA * dt);

      const cur = animRef.current;
      const nextIntercept = cur.intercept + (targetIntercept - cur.intercept) * alpha;
      const nextSlope = cur.slope + (targetSlope - cur.slope) * alpha;
      const nextMeanX = cur.meanX + (targetMeanX - cur.meanX) * alpha;
      const nextMeanY = cur.meanY + (targetMeanY - cur.meanY) * alpha;

      const nextCoords = new Map<string, { x: number; y: number }>();
      let maxPointDiff = 0;
      for (const p of points) {
        const c = workingCoords.get(p.id) ?? { x: p.x, y: p.y };
        const nx = c.x + (p.x - c.x) * alpha;
        const ny = c.y + (p.y - c.y) * alpha;
        workingCoords.set(p.id, { x: nx, y: ny });
        nextCoords.set(p.id, { x: nx, y: ny });
        const diff = Math.abs(p.x - nx) + Math.abs(p.y - ny);
        if (diff > maxPointDiff) maxPointDiff = diff;
      }

      const lineDiff =
        Math.abs(targetIntercept - nextIntercept) +
        Math.abs(targetSlope - nextSlope) * 40 +
        Math.abs(targetMeanX - nextMeanX) +
        Math.abs(targetMeanY - nextMeanY);

      if (lineDiff < 0.01 && maxPointDiff < 0.03) {
        const settled = {
          intercept: targetIntercept,
          slope: targetSlope,
          meanX: targetMeanX,
          meanY: targetMeanY,
          coords: new Map(points.map((p) => [p.id, { x: p.x, y: p.y }])),
        };
        animRef.current = settled;
        setAnimState(settled);
        return;
      }

      const updated = {
        intercept: nextIntercept,
        slope: nextSlope,
        meanX: nextMeanX,
        meanY: nextMeanY,
        coords: nextCoords,
      };
      animRef.current = updated;
      setAnimState(updated);
      frameId = requestAnimationFrame(step);
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [points, results.intercept, results.slope, results.meanX, results.meanY, draggingId]);

  // Fixed grid ticks for [0, 100]
  const ticks = [0, 20, 40, 60, 80, 100];

  // Clipped OLS Best-Fit Line segment inside [domainMin, domainMax]^2 (using animated parameters)
  const regressionSegment = useMemo(() => {
    if (points.length < 2) return null;
    const { slope, intercept } = animState;
    const candidates: { x: number; y: number }[] = [];

    // Left & right edges
    const yAtMin = intercept + slope * domainMin;
    if (yAtMin >= domainMin && yAtMin <= domainMax) {
      candidates.push({ x: domainMin, y: yAtMin });
    }
    const yAtMax = intercept + slope * domainMax;
    if (yAtMax >= domainMin && yAtMax <= domainMax) {
      candidates.push({ x: domainMax, y: yAtMax });
    }

    // Bottom & top edges
    if (Math.abs(slope) > 1e-6) {
      const xAtMin = (domainMin - intercept) / slope;
      if (xAtMin > domainMin && xAtMin < domainMax) {
        candidates.push({ x: xAtMin, y: domainMin });
      }
      const xAtMax = (domainMax - intercept) / slope;
      if (xAtMax > domainMin && xAtMax < domainMax) {
        candidates.push({ x: xAtMax, y: domainMax });
      }
    }

    if (candidates.length < 2) return null;
    candidates.sort((a, b) => a.x - b.x);
    return {
      p1: candidates[0],
      p2: candidates[candidates.length - 1],
    };
  }, [points.length, animState.intercept, animState.slope, domainMin, domainMax]);

  // Plot click -> add custom point
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingId) return;
    const coords = clientToSvgCoords(e.clientX, e.clientY);
    if (!coords) return;
    const { svgX, svgY } = coords;

    // Ensure click is inside the scatter plot area
    if (
      svgX >= margin.left &&
      svgX <= margin.left + plotWidth &&
      svgY >= margin.top &&
      svgY <= margin.top + plotHeight
    ) {
      const dataCoords = inverseScale(svgX, svgY);
      onAddCustomPoint(
        Math.round(dataCoords.x * 10) / 10,
        Math.round(dataCoords.y * 10) / 10
      );
    }
  };

  // Drag handlers for custom points
  const handleCustomPointerDown = (
    e: React.PointerEvent<SVGCircleElement>,
    pointId: string
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(pointId);
    dragMovedRef.current = false;
    dragStartClientRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    if (dragStartClientRef.current) {
      const dist = Math.hypot(
        e.clientX - dragStartClientRef.current.x,
        e.clientY - dragStartClientRef.current.y
      );
      if (dist > 4) {
        dragMovedRef.current = true;
      }
    }
    const coords = clientToSvgCoords(e.clientX, e.clientY);
    if (!coords) return;
    const dataCoords = inverseScale(coords.svgX, coords.svgY);
    onMoveCustomPoint(
      draggingId,
      Math.round(dataCoords.x * 10) / 10,
      Math.round(dataCoords.y * 10) / 10
    );
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    const targetId = draggingId;
    const didMove = dragMovedRef.current;
    setDraggingId(null);
    dragStartClientRef.current = null;
    e.stopPropagation();
    if (!didMove) {
      onRemoveCustomPoint(targetId);
    }
  };

  // Exact R² Venn Diagram geometry
  const vennRadius = 52;
  const normalizedDist = solveVennNormalizedDistance(results.rSquared);
  const centerDist = normalizedDist * 2 * vennRadius;
  const vennCy = 74;
  const vennCx1 = 135 - centerDist / 2;
  const vennCx2 = 135 + centerDist / 2;

  const rPercent = (results.rSquared * 100).toFixed(1);
  const unexplainedPercent = ((1 - results.rSquared) * 100).toFixed(1);

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-3 sm:p-5 flex flex-col gap-4 select-none">
      {/* 1. TOP METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Card 1: Pearson r */}
        <div className="p-3 rounded-xl bg-[#f4f6f7] border border-[#cfd8dd]">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#344b57] mb-0.5">
            <span>
              Korelacja (<MathFormula math="r" />)
            </span>
            <span className="text-[10px] text-[#5a6c77] tabular-nums">
              <MathFormula math={`N = ${results.nTotal}`} />
            </span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#1f2d35] tabular-nums">
            <MathFormula math={`r = ${formatNum(results.r, 3)}`} />
          </div>
          <div className="text-[10px] text-[#5a6c77] font-medium truncate mt-0.5">
            {Math.abs(results.r) < 0.05
              ? 'Brak korelacji liniowej'
              : results.r > 0
              ? 'Zależność dodatnia'
              : 'Zależność ujemna'}
          </div>
        </div>

        {/* Card 2: R² Shared Variance */}
        <div className="p-3 rounded-xl bg-[#ecf7f4] border border-[#84c5ba]">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#1f5e54] mb-0.5">
            <span>
              Współczynnik <MathFormula math="R^2" />
            </span>
            <span className="font-mono text-[10px] text-[#2a7b6f]">Wariancja</span>
          </div>
          <div className="text-xl font-extrabold font-mono text-[#15453d] tabular-nums">
            {rPercent}%
          </div>
          <div className="text-[10px] text-[#1f5e54] font-medium truncate mt-0.5 tabular-nums">
            <MathFormula math={`R^2 = ${formatNum(results.rSquared, 3)}`} /> wspólnej zmienności
          </div>
        </div>

        {/* Card 3: p-value & t-test for declared N */}
        <div
          className={`p-3 rounded-xl border ${
            results.isSignificant
              ? 'bg-[#ecf7f4] border-[#84c5ba]'
              : 'bg-[#f4f6f7] border-[#cfd8dd]'
          }`}
        >
          <div
            className={`flex items-center justify-between text-[11px] font-bold mb-0.5 ${
              results.isSignificant ? 'text-[#1f5e54]' : 'text-[#455a66]'
            }`}
          >
            <span className="flex items-center gap-1">
              {results.isSignificant ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2a7b6f]" />
              ) : (
                <MinusCircle className="w-3.5 h-3.5 text-[#6d7b83]" />
              )}
              <span>
                Istotność (<MathFormula math="p" />)
              </span>
            </span>
            <span className="text-[10px] tabular-nums">
              <MathFormula math={`t = ${formatNum(results.tStat, 2)}`} />
            </span>
          </div>
          <div
            className={`text-lg sm:text-xl font-extrabold tabular-nums ${
              results.isSignificant ? 'text-[#15453d]' : 'text-[#1f2d35]'
            }`}
          >
            <MathFormula
              math={results.pValue < 0.001 ? 'p < 0.001' : `p = ${formatNum(results.pValue, 3)}`}
            />
          </div>
          <div
            className={`text-[10px] font-semibold truncate mt-0.5 ${
              results.isSignificant ? 'text-[#1f5e54]' : 'text-[#6d7b83]'
            }`}
          >
            {results.isSignificant ? (
              <>
                Istotna (<MathFormula math={`p < ${config.alpha}`} />)
              </>
            ) : (
              <>
                Nieistotna (<MathFormula math={`p \\ge ${config.alpha}`} />)
              </>
            )}
          </div>
        </div>

        {/* Card 4: Best-fit regression equation */}
        <div className="p-3 rounded-xl bg-[#fef5e7] border border-[#f4cc92]">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#9a5508] mb-0.5">
            <span>Linia regresji</span>
            <span className="font-mono text-[10px]">MNK</span>
          </div>
          <div className="text-sm sm:text-base font-extrabold text-[#7c4306] tabular-nums leading-7 truncate">
            <MathFormula
              math={`\\hat{y} = ${formatNum(results.intercept, 1)} ${results.slope >= 0 ? '+' : '-'} ${formatNum(Math.abs(results.slope), 2)}x`}
            />
          </div>
          <div className="text-[10px] text-[#9a5508] font-medium truncate mt-0.5 tabular-nums">
            Nachylenie <MathFormula math={`b_1 = ${formatNum(results.slope, 3)}`} />
          </div>
        </div>
      </div>

      {/* 2. SCATTER PLOT + EXACT R² VENN DIAGRAM */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Main Scatter Plot Canvas (8 cols on xl) */}
        <div className="xl:col-span-8 relative rounded-xl bg-[#fafbfc] border border-[#cfd8dd] overflow-hidden flex flex-col">
          <div className="px-3.5 py-2 border-b border-[#dfe5e8] bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#344b57]">
              Wykres rozrzutu i linia najlepszego dopasowania
            </span>
            <div className="flex items-center gap-3 text-[11px] text-[#5a6c77]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#344b57] inline-block" />
                Próba losowa ({results.nRandom})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#e28b1f] inline-block" />
                Własne ({results.nCustom})
              </span>
            </div>
          </div>

          <div className="relative p-2 flex-1 flex items-center justify-center">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${width} ${height}`}
              onClick={handleSvgClick}
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              className="w-full h-auto cursor-crosshair touch-none block"
              style={{ maxHeight: '430px' }}
            >
              {/* Plot frame background */}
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

              {/* Grid lines */}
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

              {/* Mean reference hairlines */}
              {points.length >= 2 && (
                <g opacity="0.45">
                  <line
                    x1={xScale(animState.meanX)}
                    y1={margin.top}
                    x2={xScale(animState.meanX)}
                    y2={margin.top + plotHeight}
                    stroke="#8d9da6"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <line
                    x1={margin.left}
                    y1={yScale(animState.meanY)}
                    x2={margin.left + plotWidth}
                    y2={yScale(animState.meanY)}
                    stroke="#8d9da6"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                </g>
              )}

              {/* Residuals (vertical lines from point to fitted value) */}
              {config.showResiduals &&
                points.map((p) => {
                  const pos = animState.coords.get(p.id) ?? p;
                  const yHat = animState.intercept + animState.slope * pos.x;
                  const clampedYHat = Math.max(domainMin, Math.min(domainMax, yHat));
                  return (
                    <line
                      key={`res-${p.id}`}
                      x1={xScale(pos.x)}
                      y1={yScale(pos.y)}
                      x2={xScale(pos.x)}
                      y2={yScale(clampedYHat)}
                      stroke={p.isCustom ? '#e28b1f' : '#94a3b8'}
                      strokeWidth={p.isCustom ? '1.6' : '1.1'}
                      strokeDasharray="3 2"
                      opacity="0.75"
                    />
                  );
                })}

              {/* Best-fit OLS regression line */}
              {config.showRegressionLine && regressionSegment && (
                <line
                  x1={xScale(regressionSegment.p1.x)}
                  y1={yScale(regressionSegment.p1.y)}
                  x2={xScale(regressionSegment.p2.x)}
                  y2={yScale(regressionSegment.p2.y)}
                  stroke="#2a7b6f"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              )}

              {/* Random Sample Points (move dynamically with r slider & resample) */}
              {points
                .filter((p) => !p.isCustom)
                .map((p) => {
                  const pos = animState.coords.get(p.id) ?? p;
                  return (
                    <circle
                      key={p.id}
                      cx={xScale(pos.x)}
                      cy={yScale(pos.y)}
                      r={hoveredPoint?.id === p.id ? 6 : 4.6}
                      fill="#344b57"
                      fillOpacity="0.86"
                      stroke="#ffffff"
                      strokeWidth="1.2"
                      onMouseEnter={() => setHoveredPoint(p)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      className="cursor-default"
                    />
                  );
                })}

              {/* User Custom Points (click-added, draggable, click-to-remove) */}
              {points
                .filter((p) => p.isCustom)
                .map((p) => {
                  const pos = animState.coords.get(p.id) ?? p;
                  return (
                    <g key={p.id}>
                      <circle
                        cx={xScale(pos.x)}
                        cy={yScale(pos.y)}
                        r={11}
                        fill="transparent"
                        onPointerDown={(e) => handleCustomPointerDown(e, p.id)}
                        onMouseEnter={() => setHoveredPoint(p)}
                        onMouseLeave={() => setHoveredPoint(null)}
                        className="cursor-grab active:cursor-grabbing"
                      />
                      <circle
                        cx={xScale(pos.x)}
                        cy={yScale(pos.y)}
                        r={draggingId === p.id || hoveredPoint?.id === p.id ? 7.8 : 6.5}
                        fill="#e28b1f"
                        stroke="#ffffff"
                        strokeWidth="2"
                        pointerEvents="none"
                      />
                      <circle
                        cx={xScale(pos.x)}
                        cy={yScale(pos.y)}
                        r={draggingId === p.id || hoveredPoint?.id === p.id ? 9.5 : 8}
                        fill="none"
                        stroke="#7c4306"
                        strokeWidth="1"
                        pointerEvents="none"
                      />
                    </g>
                  );
                })}

              {/* Axes ticks & labels */}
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

              {/* Axis titles */}
              <text
                x={margin.left + plotWidth / 2}
                y={height - 10}
                textAnchor="middle"
                fill="#344b57"
                fontSize="12"
                fontWeight="600"
              >
                {config.xLabel}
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
                {config.yLabel}
              </text>
            </svg>

            {/* Point Coordinate Hover Pill */}
            {hoveredPoint && (
              <div className="pointer-events-none absolute top-3 right-4 bg-white/95 border border-[#cfd8dd] rounded-lg px-2.5 py-1 text-[11px] font-mono text-[#1f2d35] shadow-xs tabular-nums">
                {hoveredPoint.isCustom ? 'Punkt własny: ' : 'Obserwacja: '}
                (x = {formatNum(hoveredPoint.x, 1)}, y = {formatNum(hoveredPoint.y, 1)})
              </div>
            )}
          </div>
        </div>

        {/* Exact R² Venn / Ballantine Diagram Panel (4 cols on xl) */}
        <div className="xl:col-span-4 rounded-xl bg-[#fafbfc] border border-[#cfd8dd] flex flex-col justify-between overflow-hidden">
          <div className="px-3.5 py-2 border-b border-[#dfe5e8] bg-white flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-[#344b57] block leading-tight">
                Diagram Venna wspólnej wariancji
              </span>
              <span className="text-[10px] text-[#6d7b83] block">
                (diagram Ballantine’a · <MathFormula math="R^2 = r^2" />)
              </span>
            </div>
            <span className="text-xs font-bold text-[#1f5e54] tabular-nums shrink-0">
              <MathFormula math={`R^2 = ${rPercent}\\%`} />
            </span>
          </div>

          <div className="p-3 flex flex-col items-center justify-center flex-1">
            <svg viewBox="0 0 270 155" className="w-full max-w-[280px] h-auto">
              <defs>
                <clipPath id="venn-circle-x-clip">
                  <circle cx={vennCx1} cy={vennCy} r={vennRadius} />
                </clipPath>
              </defs>

              {/* Circle X (Variance of X) */}
              <circle
                cx={vennCx1}
                cy={vennCy}
                r={vennRadius}
                fill="#344b57"
                fillOpacity="0.16"
                stroke="#344b57"
                strokeWidth="2"
              />

              {/* Circle Y (Variance of Y) */}
              <circle
                cx={vennCx2}
                cy={vennCy}
                r={vennRadius}
                fill="#2a7b6f"
                fillOpacity="0.18"
                stroke="#2a7b6f"
                strokeWidth="2"
              />

              {/* Exact Intersection Lens Highlight (R²) */}
              {results.rSquared > 0.002 && (
                <circle
                  cx={vennCx2}
                  cy={vennCy}
                  r={vennRadius}
                  fill="#ef9421"
                  fillOpacity="0.52"
                  clipPath="url(#venn-circle-x-clip)"
                />
              )}

              {/* Re-draw crisp outlines on top */}
              <circle
                cx={vennCx1}
                cy={vennCy}
                r={vennRadius}
                fill="none"
                stroke="#344b57"
                strokeWidth="2"
              />
              <circle
                cx={vennCx2}
                cy={vennCy}
                r={vennRadius}
                fill="none"
                stroke="#2a7b6f"
                strokeWidth="2"
              />

              {/* Variable Labels */}
              <text
                x={Math.max(26, vennCx1 - (results.rSquared > 0.65 ? 0 : 20))}
                y={vennCy - vennRadius - 8}
                textAnchor="middle"
                fill="#344b57"
                fontSize="11"
                fontWeight="700"
              >
                Var(X)
              </text>
              <text
                x={Math.min(244, vennCx2 + (results.rSquared > 0.65 ? 0 : 20))}
                y={vennCy - vennRadius - 8}
                textAnchor="middle"
                fill="#1f5e54"
                fontSize="11"
                fontWeight="700"
              >
                Var(Y)
              </text>

              {/* Center R² Readout inside overlap or centered below */}
              {results.rSquared >= 0.08 ? (
                <text
                  x={135}
                  y={vennCy + 4}
                  textAnchor="middle"
                  fill="#1f2d35"
                  fontSize="12"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  {rPercent}%
                </text>
              ) : (
                <text
                  x={135}
                  y={vennCy + vennRadius + 18}
                  textAnchor="middle"
                  fill="#5a6c77"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  Wspólna: {rPercent}%
                </text>
              )}
            </svg>

            {/* Breakdown bars */}
            <div className="w-full space-y-2 mt-2 text-[11px]">
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#fef5e7] border border-[#f4cc92] text-[#7c4306] tabular-nums">
                <span className="font-semibold">
                  Wspólna / wyjaśniona (<MathFormula math="R^2" />):
                </span>
                <strong className="font-mono">{rPercent}%</strong>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#dfe5e8] text-[#455a66] tabular-nums">
                <span className="font-semibold">
                  Niewyjaśniona (<MathFormula math="1 - R^2" />):
                </span>
                <strong className="font-mono">{unexplainedPercent}%</strong>
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2.5 border-t border-[#dfe5e8] bg-white text-[11px] text-[#5a6c77] leading-snug">
            Zmienna <MathFormula math="X" /> wyjaśnia <strong className="text-[#1f2d35] tabular-nums">{rPercent}%</strong> całkowitej wariancji zmiennej <MathFormula math="Y" />.
          </div>
        </div>
      </div>

      {/* 3. BOTTOM CONTEXT HINT */}
      <div className="p-2.5 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] flex items-center gap-2 text-xs text-[#5a6c77]">
        <Info className="w-4 h-4 text-[#ef9421] shrink-0" />
        <span>
          <strong className="text-[#344b57]">Interakcja z wykresem:</strong> kliknij puste pole wykresu, aby dodać własny punkt, albo przesuń suwak <MathFormula math="r" />, aby zobaczyć ruch indywidualnych obserwacji i zmianę nachylenia linii dopasowania.
        </span>
      </div>
    </div>
  );
};
