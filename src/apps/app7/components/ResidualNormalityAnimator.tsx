/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AssumptionDiagnostics, PointDiagnostic } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { BarChart3, LineChart, Pause, Play, RotateCcw } from 'lucide-react';

interface ResidualNormalityAnimatorProps {
  diagnostics: PointDiagnostic[];
  assumptions: AssumptionDiagnostics;
  residualSE: number;
}

type TargetPlotMode = 'histogram' | 'qq';

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export const ResidualNormalityAnimator: React.FC<ResidualNormalityAnimatorProps> = ({
  diagnostics,
  assumptions,
  residualSE,
}) => {
  const [targetMode, setTargetMode] = useState<TargetPlotMode>('histogram');
  const [progress, setProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  const DURATION_MS = 3800;

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimeRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = now - lastTimeRef.current;
      lastTimeRef.current = now;

      setProgress((prev) => {
        const next = prev + dt / DURATION_MS;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimeRef.current = null;
    };
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (progress >= 0.999) {
      setProgress(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const handleReplay = () => {
    setProgress(0);
    setIsPlaying(true);
  };

  const handleSwitchTarget = (nextMode: TargetPlotMode) => {
    if (nextMode === targetMode) return;
    setTargetMode(nextMode);
    if (progress >= 0.99) {
      setProgress(0.35);
      setIsPlaying(true);
    }
  };

  // SVG Layout
  const width = 760;
  const height = 298;
  const margin = { top: 24, right: 24, bottom: 50, left: 58 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const qqById = useMemo(() => {
    const map = new Map<string, (typeof assumptions.qqPoints)[number]>();
    assumptions.qqPoints.forEach((pt) => map.set(pt.id, pt));
    return map;
  }, [assumptions.qqPoints]);

  // Precompute all coordinate systems & histogram bins
  const layout = useMemo(() => {
    const n = diagnostics.length;
    const yHats = diagnostics.map((d) => d.yHat);
    const ys = diagnostics.map((d) => d.y);
    const resVals = diagnostics.map((d) => d.residual);

    const minPred = Math.min(...yHats, 15);
    const maxPred = Math.max(...yHats, 85);
    const yObsMin = Math.min(...yHats, ...ys, 10) - 4;
    const yObsMax = Math.max(...yHats, ...ys, 90) + 4;

    const maxAbsRes = Math.max(12, ...resVals.map((r) => Math.abs(r))) * 1.15;

    const xFitScale = (v: number) =>
      margin.left + ((v - minPred) / Math.max(1, maxPred - minPred)) * plotW;
    const yObsScale = (v: number) =>
      margin.top + plotH - ((v - yObsMin) / Math.max(1, yObsMax - yObsMin)) * plotH;
    const yResScale = (v: number) =>
      margin.top + plotH / 2 - (v / maxAbsRes) * (plotH / 2);

    // Histogram bins (11 symmetric bins centered on e = 0)
    const binCount = 11;
    const histBound = maxAbsRes;
    const binWidth = (2 * histBound) / binCount;
    const bins = Array.from({ length: binCount }, (_, idx) => {
      const x0 = -histBound + idx * binWidth;
      const x1 = x0 + binWidth;
      return {
        idx,
        x0,
        x1,
        center: (x0 + x1) / 2,
        items: [] as PointDiagnostic[],
      };
    });

    diagnostics.forEach((d) => {
      const rawIdx = Math.floor((d.residual + histBound) / binWidth);
      const bIdx = Math.max(0, Math.min(binCount - 1, rawIdx));
      bins[bIdx].items.push(d);
    });

    bins.forEach((b) => {
      b.items.sort((a, c) => a.residual - c.residual);
    });

    const sdRes = Math.max(
      1e-4,
      Math.sqrt(
        resVals.reduce((s, r) => s + r * r, 0) / Math.max(1, n - 1)
      )
    );
    const safeSE = Math.max(residualSE, sdRes, 1e-4);

    // Theoretical normal curve height in count units: N * binWidth * pdf(e)
    const maxBellCount = n * binWidth * (1 / (safeSE * Math.sqrt(2 * Math.PI)));
    const maxBinCount = Math.max(2, ...bins.map((b) => b.items.length));
    const yMaxCount = Math.max(maxBinCount, maxBellCount) * 1.18;

    const hxScale = (eVal: number) =>
      margin.left + ((eVal + histBound) / (2 * histBound)) * plotW;
    const hyScaleCount = (cnt: number) =>
      margin.top + plotH - (cnt / yMaxCount) * plotH;

    const dotTargetMap = new Map<
      string,
      { histX: number; histY: number; qqX: number; qqY: number }
    >();

    // Q-Q domain
    const maxZAbs = Math.max(
      2.8,
      ...assumptions.qqPoints.map((q) => Math.max(Math.abs(q.theoreticalZ), Math.abs(q.sampleZ)))
    ) * 1.08;
    const qxScale = (z: number) =>
      margin.left + ((z + maxZAbs) / (2 * maxZAbs)) * plotW;
    const qyScale = (z: number) =>
      margin.top + plotH - ((z + maxZAbs) / (2 * maxZAbs)) * plotH;

    bins.forEach((b) => {
      const cx = hxScale(b.center);
      b.items.forEach((pt, stackIdx) => {
        const qq = qqById.get(pt.id);
        dotTargetMap.set(pt.id, {
          histX: cx,
          histY: hyScaleCount(stackIdx + 0.5),
          qqX: qxScale(qq?.theoreticalZ ?? 0),
          qqY: qyScale(qq?.sampleZ ?? 0),
        });
      });
    });

    // Normal curve SVG path over [-histBound, +histBound]
    const bellPts: string[] = [];
    const bellSteps = 100;
    for (let i = 0; i <= bellSteps; i++) {
      const eVal = -histBound + (i / bellSteps) * (2 * histBound);
      const cntY =
        n *
        binWidth *
        (1 / (safeSE * Math.sqrt(2 * Math.PI))) *
        Math.exp(-(eVal * eVal) / (2 * safeSE * safeSE));
      bellPts.push(
        `${i === 0 ? 'M' : 'L'} ${hxScale(eVal).toFixed(1)} ${hyScaleCount(cntY).toFixed(1)}`
      );
    }

    const histDotRadius = Math.min(4.6, Math.max(2.2, (plotH / yMaxCount) * 0.4));

    return {
      minPred,
      maxPred,
      histBound,
      binWidth,
      bins,
      yMaxCount,
      maxZAbs,
      xFitScale,
      yObsScale,
      yResScale,
      hxScale,
      hyScaleCount,
      qxScale,
      qyScale,
      dotTargetMap,
      bellPath: bellPts.join(' '),
      histDotRadius,
    };
  }, [diagnostics, assumptions.qqPoints, qqById, residualSE, plotW, plotH, margin.left, margin.top]);

  // Phase interpolation parameters
  const u1 = easeInOutCubic(progress / 0.34);
  const u2 = easeInOutCubic((progress - 0.34) / 0.44);
  const u3 = easeInOutCubic((progress - 0.78) / 0.22);

  const stickOpacity = progress < 0.34 ? 0.72 : Math.max(0, 0.72 * (1 - u2 * 1.9));
  const regLineOpacity = Math.max(0, 1 - u2 * 2.2);
  const overlayOpacity = u3;

  const phaseTitle =
    progress < 0.34
      ? 'Krok 1/3: Odczytanie reszt jako pionowych odchyleń od linii regresji'
      : progress < 0.78
      ? targetMode === 'histogram'
        ? 'Krok 2/3: Układanie reszt według ich wielkości w koszyki histogramu'
        : 'Krok 2/3: Sortowanie reszt i zestawienie z kwantylami normalnymi (Q–Q)'
      : targetMode === 'histogram'
      ? 'Krok 3/3: Porównanie histogramu reszt z krzywą rozkładu normalnego'
      : 'Krok 3/3: Ocena przylegania reszt do linii 45° rozkładu normalnego';

  const {
    minPred,
    maxPred,
    histBound,
    bins,
    maxZAbs,
    xFitScale,
    yObsScale,
    yResScale,
    hxScale,
    hyScaleCount,
    qxScale,
    qyScale,
    dotTargetMap,
    bellPath,
    histDotRadius,
  } = layout;

  const yZeroLineLeft = lerp(yObsScale(minPred), yResScale(0), u1);
  const yZeroLineRight = lerp(yObsScale(maxPred), yResScale(0), u1);

  const curveStroke = assumptions.normalityViolated ? '#dc2626' : '#2a7b6f';

  // Axis ticks at current stage
  const xTicks = useMemo(() => {
    if (progress < 0.55) {
      return [20, 35, 50, 65, 80].filter((v) => v >= minPred - 5 && v <= maxPred + 5);
    }
    if (targetMode === 'histogram') {
      const step = histBound > 35 ? 15 : histBound > 20 ? 10 : 5;
      const out: number[] = [];
      for (let v = -Math.floor(histBound / step) * step; v <= histBound; v += step) {
        out.push(v);
      }
      return out;
    }
    return [-2, -1, 0, 1, 2].filter((z) => Math.abs(z) <= maxZAbs);
  }, [progress, targetMode, minPred, maxPred, histBound, maxZAbs]);

  return (
    <div className="p-3 sm:p-4 rounded-xl bg-[#fafbfc] border border-[#dfe5e8] space-y-3">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <div className="text-xs font-bold text-[#1f2d35] flex items-center gap-2">
            <span>Animacja: Jak reszty z wykresu regresji tworzą rozkład normalny</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#e8edf0] text-[#344b57] tabular-nums">
              {Math.round(progress * 100)}%
            </span>
          </div>
          <p className="text-[11px] text-[#5a6c77] mt-0.5">{phaseTitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Target Plot Switch */}
          <div className="inline-flex p-0.5 rounded-lg bg-[#e8edf0] border border-[#cfd8dd] text-[11px]">
            <button
              type="button"
              onClick={() => handleSwitchTarget('histogram')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                targetMode === 'histogram'
                  ? 'bg-white text-[#1f2d35] shadow-2xs'
                  : 'text-[#5a6c77] hover:text-[#1f2d35]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Histogram</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTarget('qq')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                targetMode === 'qq'
                  ? 'bg-white text-[#1f2d35] shadow-2xs'
                  : 'text-[#5a6c77] hover:text-[#1f2d35]'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              <span>Wykres Q–Q</span>
            </button>
          </div>

          {/* Play / Pause & Replay */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#344b57] hover:bg-[#253640] text-white text-[11px] font-bold transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3 h-3" />
                  <span>Pauza</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  <span>{progress >= 0.999 ? 'Odtwórz' : 'Wznów'}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              title="Odtwórz animację od początku"
              className="p-1.5 rounded-lg bg-white border border-[#cfd8dd] text-[#344b57] hover:bg-[#eef2f4] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Animated SVG */}
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block select-none">
        <defs>
          <clipPath id="normAnimPlotClip">
            <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        <rect
          x={margin.left}
          y={margin.top}
          width={plotW}
          height={plotH}
          fill="#ffffff"
          stroke="#dfe5e8"
        />

        {/* Phase 1/2 flattening regression baseline */}
        {regLineOpacity > 0.01 && (
          <line
            x1={xFitScale(minPred)}
            y1={yZeroLineLeft}
            x2={xFitScale(maxPred)}
            y2={yZeroLineRight}
            stroke="#344b57"
            strokeWidth="1.8"
            strokeDasharray="5 3"
            strokeOpacity={regLineOpacity}
            clipPath="url(#normAnimPlotClip)"
          />
        )}

        {/* Phase 3 Target Overlays: Histogram Bars + Normal Bell OR Q-Q 45° Line */}
        {targetMode === 'histogram' && overlayOpacity > 0.01 && (
          <g clipPath="url(#normAnimPlotClip)" style={{ opacity: overlayOpacity }}>
            {bins.map((b) => {
              const x0 = hxScale(b.x0);
              const x1 = hxScale(b.x1);
              const yTop = hyScaleCount(b.items.length);
              const yBot = hyScaleCount(0);
              const barH = Math.max(0, yBot - yTop);
              return (
                <rect
                  key={`hbar-${b.idx}`}
                  x={x0 + 1.5}
                  y={yTop}
                  width={Math.max(2, x1 - x0 - 3)}
                  height={barH}
                  rx="2"
                  fill={assumptions.normalityViolated ? '#fca5a5' : '#84c5ba'}
                  fillOpacity="0.28"
                  stroke={assumptions.normalityViolated ? '#dc2626' : '#2a7b6f'}
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
              );
            })}
            <line
              x1={hxScale(0)}
              y1={margin.top}
              x2={hxScale(0)}
              y2={margin.top + plotH}
              stroke="#94a3b8"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <path
              d={bellPath}
              fill="none"
              stroke={curveStroke}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        )}

        {targetMode === 'qq' && overlayOpacity > 0.01 && (
          <g clipPath="url(#normAnimPlotClip)" style={{ opacity: overlayOpacity }}>
            <line
              x1={qxScale(0)}
              y1={margin.top}
              x2={qxScale(0)}
              y2={margin.top + plotH}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
            <line
              x1={margin.left}
              y1={qyScale(0)}
              x2={margin.left + plotW}
              y2={qyScale(0)}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
            <line
              x1={qxScale(-maxZAbs)}
              y1={qyScale(-maxZAbs)}
              x2={qxScale(maxZAbs)}
              y2={qyScale(maxZAbs)}
              stroke={curveStroke}
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
          </g>
        )}

        {/* Residual sticks during Stage 1 -> early Stage 2 */}
        {stickOpacity > 0.02 && (
          <g clipPath="url(#normAnimPlotClip)" style={{ opacity: stickOpacity }}>
            {diagnostics.map((d) => {
              const xPx = xFitScale(d.yHat);
              const yStart = lerp(yObsScale(d.yHat), yResScale(0), u1);
              const yEnd = lerp(yObsScale(d.y), yResScale(d.residual), u1);
              return (
                <line
                  key={`rstick-${d.id}`}
                  x1={xPx}
                  y1={yStart}
                  x2={xPx}
                  y2={yEnd}
                  stroke={d.residual >= 0 ? '#2a7b6f' : '#e28b1f'}
                  strokeWidth="1.3"
                />
              );
            })}
          </g>
        )}

        {/* Animated Observation Dots */}
        <g clipPath="url(#normAnimPlotClip)">
          {diagnostics.map((d) => {
            const xFit = xFitScale(d.yHat);
            const yPhase1 = lerp(yObsScale(d.y), yResScale(d.residual), u1);
            const target = dotTargetMap.get(d.id);
            const tX = target ? (targetMode === 'histogram' ? target.histX : target.qqX) : xFit;
            const tY = target ? (targetMode === 'histogram' ? target.histY : target.qqY) : yPhase1;

            const arcLift =
              progress >= 0.34 && progress < 0.78 ? -10 * Math.sin(Math.PI * u2) : 0;
            const cx = lerp(xFit, tX, u2);
            const cy = lerp(yPhase1, tY, u2) + arcLift;

            const baseR = d.isInfluential ? 4.4 : d.isCustom ? 4.2 : 3.5;
            const r =
              targetMode === 'histogram'
                ? lerp(baseR, Math.min(baseR, histDotRadius), u2)
                : baseR;

            const fill = d.isInfluential
              ? '#dc2626'
              : d.isCustom
              ? '#e28b1f'
              : assumptions.normalityViolated && u3 > 0.5
              ? '#b91c1c'
              : '#344b57';

            return (
              <circle
                key={`anim-pt-${d.id}`}
                cx={cx}
                cy={cy}
                r={r}
                fill={fill}
                fillOpacity="0.88"
                stroke="#ffffff"
                strokeWidth="0.9"
              />
            );
          })}
        </g>

        {/* X Axis Ticks */}
        {xTicks.map((tick) => {
          const xPos =
            progress < 0.55
              ? xFitScale(tick)
              : targetMode === 'histogram'
              ? hxScale(tick)
              : qxScale(tick);
          if (xPos < margin.left || xPos > margin.left + plotW) return null;
          return (
            <g key={`xtick-${tick}`} transform={`translate(${xPos}, ${margin.top + plotH})`}>
              <line y1="0" y2="5" stroke="#64748b" strokeWidth="1" />
              <text
                y="18"
                textAnchor="middle"
                fontSize="12"
                fontFamily="monospace"
                fill="#5a6c77"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Axis Titles */}
        <text
          x={margin.left + plotW / 2}
          y={height - 10}
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="600"
          fill="#344b57"
        >
          {progress < 0.55
            ? 'Wartość przewidywana (ŷ)'
            : targetMode === 'histogram'
            ? 'Reszta modelu (e = y − ŷ)'
            : 'Kwantyle teoretyczne rozkładu normalnego (Z)'}
        </text>
        <text
          x={18}
          y={margin.top + plotH / 2}
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="600"
          fill="#344b57"
          transform={`rotate(-90 18 ${margin.top + plotH / 2})`}
        >
          {progress < 0.2
            ? 'Zmienna Y i linia ŷ'
            : progress < 0.55
            ? 'Reszta (y − ŷ)'
            : targetMode === 'histogram'
            ? 'Liczebność reszt'
            : 'Reszty standaryzowane (Z)'}
        </text>
      </svg>

      {/* Interactive Scrubber Bar */}
      <div className="flex flex-wrap items-center gap-3 pt-0.5">
        <div className="flex items-center gap-2 flex-1 min-w-[210px]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5a6c77] shrink-0">
            Postęp:
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.005"
            value={progress}
            onChange={(e) => {
              setIsPlaying(false);
              setProgress(parseFloat(e.target.value));
            }}
            className="w-full h-1.5 bg-[#dfe5e8] rounded-lg appearance-none cursor-pointer accent-[#2a7b6f]"
          />
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[#5a6c77] tabular-nums">
          <span>
            Skośność: <strong className="font-mono text-[#1f2d35]">{formatNum(assumptions.residualSkewness, 2)}</strong>
          </span>
          <span>·</span>
          <span>
            Kurtoza: <strong className="font-mono text-[#1f2d35]">{formatNum(assumptions.residualExcessKurtosis, 2)}</strong>
          </span>
          <span>·</span>
          <span className={assumptions.normalityViolated ? 'text-[#b91c1c] font-bold' : 'text-[#1f5e54] font-bold'}>
            <MathFormula math={`W = ${formatNum(assumptions.shapiroW, 3)}`} />
          </span>
        </div>
      </div>
    </div>
  );
};
