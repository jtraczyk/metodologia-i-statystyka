/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { HypothesisConfig, HypothesisCalculations, ObservedSample } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import { Info, HelpCircle, CheckCircle2, AlertTriangle, Eye, Sparkles } from 'lucide-react';

interface HypothesisCanvasProps {
  config: HypothesisConfig;
  calculations: HypothesisCalculations;
  observedSample: ObservedSample | null;
}

type HoverAreaType = 'alpha' | 'beta' | 'power' | 'h0' | 'h1' | 'sample' | 'crit';

interface TooltipData {
  type: HoverAreaType;
  title: string;
  badge: string;
  badgeColor: string;
  value: string;
  description: string;
  consequence: string;
}

export const HypothesisCanvas: React.FC<HypothesisCanvasProps> = ({
  config,
  calculations,
  observedSample,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeHover, setActiveHover] = useState<HoverAreaType | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  const { criticalValues, nonCentralityParam, alphaActual, beta, power, h0Distribution, h1Distribution } = calculations;
  const { testType, direction, cohensD, nPerGroup, showObservedSample } = config;

  // ViewBox coordinates
  const svgWidth = 860;
  const svgHeight = 430;
  const margin = { top: 48, right: 35, bottom: 65, left: 45 };
  const plotWidth = svgWidth - margin.left - margin.right;
  const plotHeight = svgHeight - margin.top - margin.bottom;

  // Domain X
  const xMin = Math.min(-4.0, nonCentralityParam - 3.8);
  const xMax = Math.max(5.5, nonCentralityParam + 4.2);
  const xScale = (x: number) => margin.left + ((x - xMin) / (xMax - xMin)) * plotWidth;

  // Domain Y
  const yMax = 0.44;
  const yScale = (y: number) => margin.top + plotHeight - (y / yMax) * plotHeight;
  const yZero = yScale(0);

  // Generate SVG path string from points
  const generateLinePath = (points: { x: number; y: number }[]) => {
    return points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(p.x).toFixed(2)} ${yScale(p.y).toFixed(2)}`)
      .join(' ');
  };

  // Generate filled area under curve for a slice of X [xStart, xEnd]
  const generateAreaPath = (points: { x: number; y: number }[], filterFn: (x: number) => boolean) => {
    const filtered = points.filter((p) => filterFn(p.x));
    if (filtered.length < 2) return '';

    const first = filtered[0];
    const last = filtered[filtered.length - 1];

    let path = `M ${xScale(first.x).toFixed(2)} ${yZero}`;
    filtered.forEach((p) => {
      path += ` L ${xScale(p.x).toFixed(2)} ${yScale(p.y).toFixed(2)}`;
    });
    path += ` L ${xScale(last.x).toFixed(2)} ${yZero} Z`;
    return path;
  };

  // Alpha region under H0
  const alphaUpperPath = criticalValues.upper !== undefined
    ? generateAreaPath(h0Distribution.points, (x) => x >= (criticalValues.upper ?? 999))
    : '';
  const alphaLowerPath = criticalValues.lower !== undefined
    ? generateAreaPath(h0Distribution.points, (x) => x <= (criticalValues.lower ?? -999))
    : '';

  // Beta region under H1 (acceptance region of H0)
  const betaPath = generateAreaPath(h1Distribution.points, (x) => {
    if (direction === 'two-sided') {
      const lower = criticalValues.lower ?? -999;
      const upper = criticalValues.upper ?? 999;
      return x >= lower && x <= upper;
    } else if (direction === 'greater') {
      const upper = criticalValues.upper ?? 999;
      return x <= upper;
    } else {
      const lower = criticalValues.lower ?? -999;
      return x >= lower;
    }
  });

  // Power region (1 - beta) under H1 (rejection region of H0)
  const powerUpperPath = criticalValues.upper !== undefined
    ? generateAreaPath(h1Distribution.points, (x) => x >= (criticalValues.upper ?? 999))
    : '';
  const powerLowerPath = criticalValues.lower !== undefined
    ? generateAreaPath(h1Distribution.points, (x) => x <= (criticalValues.lower ?? -999))
    : '';

  // X-axis ticks
  const xTicks: number[] = [];
  const startTick = Math.ceil(xMin);
  const endTick = Math.floor(xMax);
  for (let t = startTick; t <= endTick; t += 1) {
    xTicks.push(t);
  }

  // Handle mouse moves for floating tooltip
  const handleContainerMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  // Detailed didactic tooltips for each interactive region
  const getTooltipData = (type: HoverAreaType): TooltipData => {
    switch (type) {
      case 'alpha':
        return {
          type: 'alpha',
          title: 'Obszar krytyczny α (Błąd I rodzaju)',
          badge: `α = ${(alphaActual * 100).toFixed(1)}%`,
          badgeColor: 'bg-[#fef2f2] text-[#b91c1c] border-[#fca5a5]',
          value: `P(Odrzucenie H₀ | H₀ jest prawdziwa) = ${alphaActual}`,
          description:
            'Czerwony obszar pod krzywą H₀. Oznacza ryzyko fałszywego alarmu – badacz uzna, że efekt istnieje, mimo że w populacji średnie są równe.',
          consequence:
            'Wartości krytyczne odcinające ten obszar: ' +
            (criticalValues.lower !== undefined ? `lewa = ${formatNum(criticalValues.lower, 2)}, ` : '') +
            (criticalValues.upper !== undefined ? `prawa = +${formatNum(criticalValues.upper, 2)}` : ''),
        };
      case 'beta':
        return {
          type: 'beta',
          title: 'Obszar błędu II rodzaju (β)',
          badge: `β = ${(beta * 100).toFixed(1)}%`,
          badgeColor: 'bg-[#fef5e7] text-[#9a5508] border-[#f4cc92]',
          value: `P(Brak odrzucenia H₀ | H₁ jest prawdziwa) = ${formatNum(beta, 3)}`,
          description:
            'Bursztynowo-pomarańczowy obszar pod krzywą H₁ leżący w strefie nieodrzucenia H₀. Oznacza przeoczenie rzeczywistego efektu d = ' +
            formatNum(cohensD, 2) +
            '.',
          consequence:
            'Zwiększenie liczebności próby N lub wielkości efektu natychmiast zmniejsza ten obszar, przesuwając masę rozkładu H₁ w prawo.',
        };
      case 'power':
        return {
          type: 'power',
          title: 'Moc testu (1 - β, Statistical Power)',
          badge: `Moc = ${(power * 100).toFixed(1)}%`,
          badgeColor: 'bg-[#ecf7f4] text-[#1f5e54] border-[#84c5ba]',
          value: `P(Trafne odrzucenie fałszywej H₀) = ${formatNum(power, 3)}`,
          description:
            'Turkusowo-szmaragdowy obszar pod krzywą H₁ w strefie odrzucenia H₀. To prawdopodobieństwo, że badanie zakończy się sukcesem i poprawnie wykryje efekt.',
          consequence:
            power >= 0.8
              ? 'Wysoka moc (≥ 80%) – badanie ma wystarczającą siłę statystyczną.'
              : 'Niska moc (< 80%) – badanie jest niedozbrojone (underpowered); warto zwiększyć N.',
        };
      case 'h0':
        return {
          type: 'h0',
          title: 'Rozkład teoretyczny przy hipotezie zerowej H₀',
          badge: 'μ = 0 (δ = 0)',
          badgeColor: 'bg-[#f4f4f5] text-[#52525b] border-[#d4d4d8]',
          value: testType === 'z-test' ? 'Rozkład normalny N(0, 1)' : `Rozkład t-Studenta (df = ${calculations.df})`,
          description:
            'Szara krzywa reprezentująca rozkład statystyki testowej przy założeniu, że w populacji nie ma żadnej różnicy między badanymi grupami.',
          consequence:
            'Obejmuje obszar prawidłowej akceptacji (1 - α) oraz ogony błędu I rodzaju (α).',
        };
      case 'h1':
        return {
          type: 'h1',
          title: 'Rozkład teoretyczny przy hipotezie alternatywnej H₁',
          badge: `δ = ${formatNum(nonCentralityParam, 2)}`,
          badgeColor: 'bg-[#f4f4f5] text-[#3f3f46] border-[#d4d4d8]',
          value: `Wielkość efektu d = ${formatNum(cohensD, 2)}, n = ${nPerGroup} na grupę`,
          description:
            'Ciemnoszara krzywa przesunięta o parametr niecentralności δ = d · √(n/2). Dzieli się na obszar błędu β oraz moc testu (1 - β).',
          consequence:
            'Im większy efekt d lub liczebność próby N, tym dalej rozkład H₁ przesuwa się w prawo od H₀.',
        };
      case 'sample':
        return {
          type: 'sample',
          title: 'Zaobserwowana próba empiryczna (Eksperyment)',
          badge: observedSample
            ? `${testType === 'z-test' ? 'z' : 't'}ₒᵦₛ = ${formatNum(observedSample.testStatistic, 2)}`
            : 'Próba',
          badgeColor: 'bg-[#eff6ff] text-[#1e40af] border-[#93c5fd]',
          value: observedSample ? `Wartość p = ${formatNum(observedSample.pValue, 4)}` : '–',
          description: observedSample?.isSignificant
            ? `Wynik istotny statystycznie (p < ${alphaActual}). Statystyka testowa wpadła w obszar krytyczny odrzucenia H₀!`
            : `Wynik nieistotny statystycznie (p ≥ ${alphaActual}). Statystyka testowa wpadła w strefę nieodrzucenia H₀.`,
          consequence:
            observedSample
              ? `Różnica średnich w próbie: Δx̄ = ${formatNum(observedSample.diffMean, 2)} (x̄₁=${formatNum(observedSample.group1Mean, 2)}, x̄₂=${formatNum(observedSample.group2Mean, 2)}).`
              : '',
        };
      case 'crit':
        return {
          type: 'crit',
          title: 'Wartość krytyczna odcięcia istotności',
          badge: criticalValues.upper ? `±${formatNum(criticalValues.upper, 2)}` : 'Kryterium',
          badgeColor: 'bg-[#fef2f2] text-[#b91c1c] border-[#fca5a5]',
          value: `Granica przy poziomie α = ${alphaActual}`,
          description:
            'Pionowa linia rozgraniczająca strefę decyzji: po lewej stronie brak podstaw do odrzucenia H₀, po prawej stronie odrzucenie H₀.',
          consequence: 'Jeśli zaobserwowane t_obs przekroczy tę linię, test jest statystycznie istotny (p < α).',
        };
    }
  };

  const activeTooltip = activeHover ? getTooltipData(activeHover) : null;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleContainerMouseMove}
      className="relative bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-3 sm:p-5 flex flex-col gap-4 select-none"
    >
      {/* 1. TOP CARDS (Interactive hover triggers aligned to CRIDM + ANOVA2x2 palette) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Metric 1: Poziom istotności (Błąd I rodzaju α) - Crimson #dc2626 */}
        <div
          onMouseEnter={() => setActiveHover('alpha')}
          onMouseLeave={() => setActiveHover(null)}
          className={`p-3 rounded-xl border transition-all cursor-pointer ${
            activeHover === 'alpha'
              ? 'bg-[#fee2e2] border-[#dc2626] shadow-xs ring-2 ring-[#dc2626]/20'
              : 'bg-[#fef2f2] border-[#fca5a5] hover:bg-[#fee2e2]/70'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold text-[#b91c1c] mb-0.5">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#dc2626] inline-block shrink-0" />
              <span>
                Błąd I rodzaju (<MathFormula math="\alpha" />)
              </span>
            </span>
            <span className="text-xs text-[#dc2626]">
              Poziom <MathFormula math="p" />
            </span>
          </div>
          <div className="text-xl font-extrabold font-mono text-[#991b1b] tabular-nums">
            {(alphaActual * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-[#b91c1c] font-medium truncate mt-0.5">
            Fałszywy alarm przy <MathFormula math="H_0" />
          </div>
        </div>

        {/* Metric 2: Błąd II rodzaju (β) - CRIDM Amber #ef9421 */}
        <div
          onMouseEnter={() => setActiveHover('beta')}
          onMouseLeave={() => setActiveHover(null)}
          className={`p-3 rounded-xl border transition-all cursor-pointer ${
            activeHover === 'beta'
              ? 'bg-[#fde9c9] border-[#e28b1f] shadow-xs ring-2 ring-[#ef9421]/25'
              : 'bg-[#fef5e7] border-[#f4cc92] hover:bg-[#fde9c9]/70'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold text-[#9a5508] mb-0.5">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#ef9421] inline-block shrink-0" />
              <span>
                Błąd II rodzaju (<MathFormula math="\beta" />)
              </span>
            </span>
            <span className="font-mono text-xs text-[#9a5508]">Ryzyko</span>
          </div>
          <div className="text-xl font-extrabold font-mono text-[#7c4306] tabular-nums">
            {(beta * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-[#9a5508] font-medium truncate mt-0.5">
            Przeoczenie efektu <MathFormula math="H_1" />
          </div>
        </div>

        {/* Metric 3: Moc testu (1 - β) - ANOVA2x2 Deep Teal #2a7b6f */}
        <div
          onMouseEnter={() => setActiveHover('power')}
          onMouseLeave={() => setActiveHover(null)}
          className={`p-3 rounded-xl border transition-all cursor-pointer ${
            activeHover === 'power'
              ? 'bg-[#d8efe9] border-[#2a7b6f] shadow-xs ring-2 ring-[#2a7b6f]/20'
              : 'bg-[#ecf7f4] border-[#84c5ba] hover:bg-[#d8efe9]/70'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold text-[#1f5e54] mb-0.5">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#2a7b6f] inline-block shrink-0" />
              <span>
                Moc testu (<MathFormula math="1 - \beta" />)
              </span>
            </span>
            <span className="font-mono text-xs text-[#2a7b6f]">Power</span>
          </div>
          <div className="text-xl font-extrabold font-mono text-[#15453d] tabular-nums">
            {(power * 100).toFixed(1)}%
          </div>
          <div className="text-[10px] text-[#1f5e54] font-semibold truncate mt-0.5">
            {power >= 0.8 ? 'Wysoka moc (≥80%)' : 'Niska moc (<80%)'}
          </div>
        </div>

        {/* Metric 4: Wielkość efektu (d Cohena) */}
        <div
          onMouseEnter={() => setActiveHover('h1')}
          onMouseLeave={() => setActiveHover(null)}
          className={`p-3 rounded-xl border transition-all cursor-pointer ${
            activeHover === 'h1'
              ? 'bg-[#e8edf0] border-[#344b57] shadow-xs ring-2 ring-[#344b57]/15'
              : 'bg-[#f4f6f7] border-[#cfd8dd] hover:bg-[#e8edf0]/70'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold text-[#344b57] mb-0.5">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#3f3f46] inline-block shrink-0" />
              <span>
                Efekt <MathFormula math="d" /> Cohena
              </span>
            </span>
            <span className="text-xs text-[#5a6c77] tabular-nums">
              <MathFormula math={`\\delta = ${formatNum(nonCentralityParam, 2)}`} />
            </span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold text-[#1f2d35] tabular-nums">
            <MathFormula math={`d = ${formatNum(cohensD, 2)}`} />
          </div>
          <div className="text-[10px] text-[#5a6c77] font-medium truncate mt-0.5">
            {cohensD < 0.2 ? 'Znikomy' : cohensD < 0.5 ? 'Mały (0.2)' : cohensD < 0.8 ? 'Średni (0.5)' : 'Duży (≥0.8)'}
          </div>
        </div>
      </div>

      {/* 2. MAIN SVG CANVAS WITH HARMONIZED CRIDM + ANOVA2x2 COLORS & HOVER DETECTIONS */}
      <div className="relative w-full overflow-hidden rounded-xl bg-[#fafbfc] border border-[#cfd8dd]">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto select-none"
          style={{ maxHeight: '430px' }}
        >
          {/* Grid lines */}
          {xTicks.map((tick) => (
            <line
              key={tick}
              x1={xScale(tick)}
              y1={margin.top}
              x2={xScale(tick)}
              y2={yZero}
              stroke="#e2e7ea"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          ))}

          {/* X Axis baseline */}
          <line
            x1={margin.left}
            y1={yZero}
            x2={margin.left + plotWidth}
            y2={yZero}
            stroke="#5a6c77"
            strokeWidth="1.5"
          />

          {/* ======================================================== */}
          {/* HARMONIZED SOLID TRANSLUCENT SHADED REGIONS              */}
          {/* ======================================================== */}

          {/* 1. POWER (1 - beta) Region under H1 curve - ANOVA2x2 Deep Teal #2a7b6f */}
          {powerUpperPath && (
            <path
              d={powerUpperPath}
              fill="#2a7b6f"
              stroke="#1f5e54"
              strokeWidth="1"
              onMouseEnter={() => setActiveHover('power')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer transition-all duration-200"
              style={{
                fillOpacity: activeHover === 'power' ? 0.72 : activeHover ? 0.18 : 0.42,
              }}
            />
          )}
          {powerLowerPath && (
            <path
              d={powerLowerPath}
              fill="#2a7b6f"
              stroke="#1f5e54"
              strokeWidth="1"
              onMouseEnter={() => setActiveHover('power')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer transition-all duration-200"
              style={{
                fillOpacity: activeHover === 'power' ? 0.72 : activeHover ? 0.18 : 0.42,
              }}
            />
          )}

          {/* 2. BETA (Type II error) Region under H1 curve - CRIDM Amber #ef9421 */}
          {betaPath && (
            <path
              d={betaPath}
              fill="#ef9421"
              stroke="#d97706"
              strokeWidth="1"
              onMouseEnter={() => setActiveHover('beta')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer transition-all duration-200"
              style={{
                fillOpacity: activeHover === 'beta' ? 0.72 : activeHover ? 0.16 : 0.36,
              }}
            />
          )}

          {/* 3. ALPHA (Type I error) Region under H0 curve - Crimson #dc2626 */}
          {alphaUpperPath && (
            <path
              d={alphaUpperPath}
              fill="#dc2626"
              stroke="#b91c1c"
              strokeWidth="1.2"
              onMouseEnter={() => setActiveHover('alpha')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer transition-all duration-200"
              style={{
                fillOpacity: activeHover === 'alpha' ? 0.82 : activeHover ? 0.22 : 0.50,
              }}
            />
          )}
          {alphaLowerPath && (
            <path
              d={alphaLowerPath}
              fill="#dc2626"
              stroke="#b91c1c"
              strokeWidth="1.2"
              onMouseEnter={() => setActiveHover('alpha')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer transition-all duration-200"
              style={{
                fillOpacity: activeHover === 'alpha' ? 0.82 : activeHover ? 0.22 : 0.50,
              }}
            />
          )}

          {/* ======================================================== */}
          {/* THEORETICAL CURVES                                       */}
          {/* ======================================================== */}

          {/* H0 Distribution Curve (centered at 0, neutral medium grey) */}
          <path
            d={generateLinePath(h0Distribution.points)}
            fill="none"
            stroke="#71717a"
            strokeWidth={activeHover === 'h0' ? '3.5' : '2.5'}
            onMouseEnter={() => setActiveHover('h0')}
            onMouseLeave={() => setActiveHover(null)}
            className="cursor-pointer transition-all duration-200"
          />

          {/* H1 Distribution Curve (centered at delta, neutral dark grey) */}
          <path
            d={generateLinePath(h1Distribution.points)}
            fill="none"
            stroke="#3f3f46"
            strokeWidth={activeHover === 'h1' ? '3.5' : '2.5'}
            onMouseEnter={() => setActiveHover('h1')}
            onMouseLeave={() => setActiveHover(null)}
            className="cursor-pointer transition-all duration-200"
          />

          {/* Center Line for H0 (μ = 0) */}
          <g
            onMouseEnter={() => setActiveHover('h0')}
            onMouseLeave={() => setActiveHover(null)}
            className="cursor-pointer"
          >
            <line
              x1={xScale(0)}
              y1={margin.top + 16}
              x2={xScale(0)}
              y2={yZero}
              stroke="#71717a"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <rect
              x={xScale(0) - 34}
              y={margin.top + 2}
              width="68"
              height="18"
              rx="4"
              fill="#71717a"
            />
            <text
              x={xScale(0)}
              y={margin.top + 14}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="700"
            >
              H₀ (μ=0)
            </text>
          </g>

          {/* Center Line for H1 (δ) */}
          <g
            onMouseEnter={() => setActiveHover('h1')}
            onMouseLeave={() => setActiveHover(null)}
            className="cursor-pointer"
          >
            <line
              x1={xScale(nonCentralityParam)}
              y1={margin.top + 16}
              x2={xScale(nonCentralityParam)}
              y2={yZero}
              stroke="#3f3f46"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <rect
              x={xScale(nonCentralityParam) - 40}
              y={margin.top + 2}
              width="80"
              height="18"
              rx="4"
              fill="#3f3f46"
            />
            <text
              x={xScale(nonCentralityParam)}
              y={margin.top + 14}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="700"
            >
              H₁ (δ={formatNum(nonCentralityParam, 2)})
            </text>
          </g>

          {/* ======================================================== */}
          {/* CRITICAL VALUE LINES                                      */}
          {/* ======================================================== */}
          {criticalValues.upper !== undefined && (
            <g
              onMouseEnter={() => setActiveHover('crit')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer"
            >
              <line
                x1={xScale(criticalValues.upper)}
                y1={margin.top + 22}
                x2={xScale(criticalValues.upper)}
                y2={yZero}
                stroke="#dc2626"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
              <rect
                x={xScale(criticalValues.upper) - 32}
                y={margin.top + 22}
                width="64"
                height="18"
                rx="4"
                fill="#dc2626"
              />
              <text
                x={xScale(criticalValues.upper)}
                y={margin.top + 34}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10"
                fontWeight="700"
                fontFamily="monospace"
              >
                +{formatNum(criticalValues.upper, 2)}
              </text>
            </g>
          )}

          {criticalValues.lower !== undefined && (
            <g
              onMouseEnter={() => setActiveHover('crit')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer"
            >
              <line
                x1={xScale(criticalValues.lower)}
                y1={margin.top + 22}
                x2={xScale(criticalValues.lower)}
                y2={yZero}
                stroke="#dc2626"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
              <rect
                x={xScale(criticalValues.lower) - 32}
                y={margin.top + 22}
                width="64"
                height="18"
                rx="4"
                fill="#dc2626"
              />
              <text
                x={xScale(criticalValues.lower)}
                y={margin.top + 34}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10"
                fontWeight="700"
                fontFamily="monospace"
              >
                {formatNum(criticalValues.lower, 2)}
              </text>
            </g>
          )}

          {/* ======================================================== */}
          {/* OBSERVED SAMPLE POINTER (t_obs or z_obs in ANOVA2x2 Cobalt) */}
          {/* ======================================================== */}
          {showObservedSample && observedSample && (
            <g
              onMouseEnter={() => setActiveHover('sample')}
              onMouseLeave={() => setActiveHover(null)}
              className="cursor-pointer transition-all duration-300"
            >
              <line
                x1={xScale(observedSample.testStatistic)}
                y1={margin.top}
                x2={xScale(observedSample.testStatistic)}
                y2={yZero}
                stroke="#2563eb"
                strokeWidth="2.5"
              />
              {/* Pointer Triangle */}
              <polygon
                points={`
                  ${xScale(observedSample.testStatistic) - 6},${margin.top - 2}
                  ${xScale(observedSample.testStatistic) + 6},${margin.top - 2}
                  ${xScale(observedSample.testStatistic)},${margin.top + 7}
                `}
                fill="#2563eb"
              />
              {/* Badge for observed statistic */}
              <rect
                x={xScale(observedSample.testStatistic) - 46}
                y={margin.top - 24}
                width="92"
                height="21"
                rx="5"
                fill="#1e3a8a"
                stroke="#2563eb"
                strokeWidth="1"
              />
              <text
                x={xScale(observedSample.testStatistic)}
                y={margin.top - 10}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10"
                fontWeight="800"
                fontFamily="monospace"
              >
                {testType === 'z-test' ? 'z' : 't'}ₒᵦₛ = {formatNum(observedSample.testStatistic, 2)}
              </text>
            </g>
          )}

          {/* X Axis ticks and labels */}
          {xTicks.map((tick) => (
            <g key={tick} transform={`translate(${xScale(tick)}, ${yZero})`}>
              <line y1="0" y2="6" stroke="#5a6c77" strokeWidth="1.5" />
              <text
                y="20"
                textAnchor="middle"
                fill="#455a66"
                fontSize="11"
                fontFamily="monospace"
                fontWeight="500"
              >
                {tick}
              </text>
            </g>
          ))}

          {/* X Axis Label */}
          <text
            x={margin.left + plotWidth / 2}
            y={svgHeight - 15}
            textAnchor="middle"
            fill="#344b57"
            fontSize="12"
            fontWeight="600"
          >
            Statystyka testowa ({testType === 'z-test' ? 'Wartość z' : `Wartość t (df=${calculations.df})`})
          </text>
        </svg>

        {/* 3. DYNAMIC FLOATING HOVER CARD OVER CANVAS */}
        {activeTooltip && mousePos && (
          <div
            className="pointer-events-none absolute z-20 rounded-xl bg-white/95 backdrop-blur-md border border-[#cfd8dd] shadow-xl p-3 max-w-xs transition-opacity duration-150 animate-in fade-in"
            style={{
              left: `${Math.min(Math.max(mousePos.x - 120, 15), (containerRef.current?.clientWidth || 700) - 270)}px`,
              top: `${Math.min(mousePos.y + 18, 260)}px`,
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-bold text-[#1f2d35] text-xs">
                {activeTooltip.title}
              </span>
              <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border tabular-nums ${activeTooltip.badgeColor}`}>
                {activeTooltip.badge}
              </span>
            </div>
            <div className="text-[11px] font-mono font-semibold text-[#344b57] mb-1 tabular-nums">
              {activeTooltip.value}
            </div>
            <p className="text-[11px] text-[#455a66] leading-snug mb-1.5">
              {activeTooltip.description}
            </p>
            <div className="text-[10px] text-[#6d7b83] font-medium border-t border-[#e2e7ea] pt-1">
              {activeTooltip.consequence}
            </div>
          </div>
        )}
      </div>

      {/* 4. PERSISTENT CONTEXT BAR: Updates on hover, or gives educational prompt when idle */}
      <div className={`p-3 rounded-xl border transition-all ${
        activeTooltip
          ? 'bg-[#f4f6f7] border-[#cfd8dd] shadow-2xs'
          : 'bg-[#f7f9fa] border-[#dfe5e8]'
      }`}>
        {activeTooltip ? (
          <div className="flex items-start gap-2.5">
            <div className="p-1 rounded bg-white border border-[#cfd8dd] shrink-0 mt-0.5">
              <Eye className="w-4 h-4 text-[#344b57]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#1f2d35] text-xs">
                  {activeTooltip.title}
                </span>
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border tabular-nums ${activeTooltip.badgeColor}`}>
                  {activeTooltip.badge}
                </span>
              </div>
              <p className="text-xs text-[#455a66] mt-0.5">
                {activeTooltip.description} {activeTooltip.consequence}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#5a6c77]">
            <Info className="w-4 h-4 text-[#ef9421] shrink-0" />
            <span>
              <strong className="text-[#344b57]">Wskazówka dydaktyczna:</strong> Najedź kursorem myszy na kolorowe obszary (czerwony α, pomarańczowy β, turkusowy Moc) lub linie krytyczne, aby zobaczyć szczegółowe wyjaśnienie.
            </span>
          </div>
        )}
      </div>

      {/* 5. HARMONIZED LEGEND ITEMS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        {/* Alpha Legend Item */}
        <div
          onMouseEnter={() => setActiveHover('alpha')}
          onMouseLeave={() => setActiveHover(null)}
          className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer ${
            activeHover === 'alpha'
              ? 'bg-[#fef2f2] border-[#dc2626] ring-2 ring-[#dc2626]/15 shadow-2xs'
              : 'bg-white border-[#cfd8dd] hover:bg-[#fef2f2]/60'
          }`}
        >
          <div className="w-4 h-4 rounded-sm border border-[#b91c1c] bg-[#dc2626]/55 shrink-0" />
          <div className="min-w-0">
            <span className="font-bold text-[#1f2d35]">Obszar krytyczny α</span>
            <div className="text-[10px] text-[#6d7b83] tabular-nums">Błąd I rodzaju: fałszywy alarm ({(alphaActual * 100).toFixed(1)}%)</div>
          </div>
        </div>

        {/* Beta Legend Item */}
        <div
          onMouseEnter={() => setActiveHover('beta')}
          onMouseLeave={() => setActiveHover(null)}
          className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer ${
            activeHover === 'beta'
              ? 'bg-[#fef5e7] border-[#e28b1f] ring-2 ring-[#ef9421]/20 shadow-2xs'
              : 'bg-white border-[#cfd8dd] hover:bg-[#fef5e7]/60'
          }`}
        >
          <div className="w-4 h-4 rounded-sm border border-[#d97706] bg-[#ef9421]/45 shrink-0" />
          <div className="min-w-0">
            <span className="font-bold text-[#1f2d35]">Błąd II rodzaju β</span>
            <div className="text-[10px] text-[#6d7b83] tabular-nums">Przeoczenie efektu H₁ ({(beta * 100).toFixed(1)}%)</div>
          </div>
        </div>

        {/* Power Legend Item */}
        <div
          onMouseEnter={() => setActiveHover('power')}
          onMouseLeave={() => setActiveHover(null)}
          className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer ${
            activeHover === 'power'
              ? 'bg-[#ecf7f4] border-[#2a7b6f] ring-2 ring-[#2a7b6f]/15 shadow-2xs'
              : 'bg-white border-[#cfd8dd] hover:bg-[#ecf7f4]/60'
          }`}
        >
          <div className="w-4 h-4 rounded-sm border border-[#1f5e54] bg-[#2a7b6f]/50 shrink-0" />
          <div className="min-w-0">
            <span className="font-bold text-[#1f2d35]">Moc testu (1 - β)</span>
            <div className="text-[10px] text-[#6d7b83] tabular-nums">Trafna detekcja istniejącego efektu ({(power * 100).toFixed(1)}%)</div>
          </div>
        </div>
      </div>
    </div>
  );
};
