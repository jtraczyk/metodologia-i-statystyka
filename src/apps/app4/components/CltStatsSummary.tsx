import React from 'react';
import { CiCoverageStats, CltStats, SampleItem } from '../types';
import { formatNum } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';
import {
  Calculator,
  Download,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

interface CltStatsSummaryProps {
  coverageStats: CiCoverageStats;
  cltStats: CltStats;
  currentSample: SampleItem | null;
  sampleSizeN: number;
  confidenceLevel: number;
  populationMean: number;
  populationSD: number;
  samples: SampleItem[];
}

export const CltStatsSummary: React.FC<CltStatsSummaryProps> = ({
  coverageStats,
  cltStats,
  currentSample,
  sampleSizeN,
  confidenceLevel,
  populationMean,
  populationSD,
  samples,
}) => {
  const {
    totalCount,
    coveredCount,
    missedCount,
    coverageRate,
    missedLeftCount,
    missedRightCount,
    significantCount,
    significantRate,
    meanPValue,
    meanCiWidth,
    theoreticalCiWidth,
  } = coverageStats;

  const confidencePercent = Math.round(confidenceLevel * 100);
  const alphaPercent = Math.round((1 - confidenceLevel) * 100);

  // Handle export sample means, CIs and p-values to CSV
  const handleExportCsv = () => {
    if (totalCount === 0) return;
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'ID_Proby,Liczebnosc_n,Srednia_xbar,Odchylenie_s,Blad_SE,Poziom_Ufnosci_CI,CI_Dolne,CI_Gorne,Zawiera_Prawdziwe_Mu,Statystyka_t,Wartosc_p,Istotny_Statystycznie\n' +
      samples
        .map(
          (s, idx) =>
            `${idx + 1},${s.n},${s.mean.toFixed(4)},${s.sd.toFixed(4)},${s.se.toFixed(4)},${(s.confidenceLevel * 100).toFixed(0)}%,${s.ciLower.toFixed(4)},${s.ciUpper.toFixed(4)},${s.containsMu ? 'TAK' : 'NIE'},${s.tStat.toFixed(4)},${s.pValue.toFixed(5)},${s.isSignificant ? 'TAK' : 'NIE'}`
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent || '');
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Taniec_CI_i_Wartosci_p_K${totalCount}_N${sampleSizeN}_CI${confidencePercent}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5 flex flex-col gap-5 text-[#344b57]">
      {/* Header with Title & CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#344b57] text-white flex items-center justify-center shrink-0 shadow-2xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1f2d35] tracking-tight">
              Statystyki pokrycia przedziałów ufności ({confidencePercent}% CI) i wartości p
            </h2>
            <p className="text-[11px] text-[#5a6c77]">
              Weryfikacja empirycznego odsetka przedziałów pokrywających prawdziwą średnią populacji μ = {formatNum(populationMean, 1)}
            </p>
          </div>
        </div>

        {totalCount > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#cfd8dd] text-xs font-semibold text-[#344b57] hover:bg-[#f4f6f7] hover:text-[#1f2d35] transition-colors cursor-pointer"
            title="Pobierz dane wszystkich wygenerowanych przedziałów i wartości p do pliku CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#5a6c77]" />
            <span>Pobierz dane (CSV)</span>
          </button>
        )}
      </div>

      {/* PRIMARY COVERAGE SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Przedziały zawierające μ (SUKCES) */}
        <div className="p-4 rounded-xl bg-[#ecf7f4] border border-[#84c5ba] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#15453d] mb-1 font-semibold">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2a7b6f]" />
                Zawierają prawdziwe μ:
              </span>
              <span className="text-[10px] font-mono text-[#1f5e54]">Trafienia</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-mono text-[#15453d] tabular-nums">
                {totalCount > 0 ? `${formatNum(coverageRate * 100, 1)}%` : '–'}
              </span>
              <span className="text-xs text-[#1f5e54] font-medium tabular-nums">
                ({coveredCount} z {totalCount})
              </span>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#15453d]">
            {totalCount > 0 ? (
              <span>Oczekiwano teoretycznie: <strong>{confidencePercent}%</strong></span>
            ) : (
              <span>Rozpocznij losowanie prób</span>
            )}
          </div>
        </div>

        {/* Card 2: Przedziały NIEzawierające μ (BŁĄD I RODZAJU) */}
        <div className="p-4 rounded-xl bg-[#fef2f2] border border-[#fca5a5] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#991b1b] mb-1 font-semibold">
              <span className="flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5 text-[#dc2626]" />
                NIE zawierają μ (błędy):
              </span>
              <span className="text-[10px] font-mono text-[#b91c1c]">Chybienia</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-mono text-[#b91c1c] tabular-nums">
                {totalCount > 0 ? `${formatNum((1 - coverageRate) * 100, 1)}%` : '–'}
              </span>
              <span className="text-xs text-[#b91c1c] font-medium tabular-nums">
                ({missedCount} z {totalCount})
              </span>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#991b1b] flex justify-between tabular-nums">
            <span>Poniżej: {missedLeftCount}</span>
            <span>Powyżej: {missedRightCount}</span>
            <span>Teoria: {alphaPercent}%</span>
          </div>
        </div>

        {/* Card 3: Wartości p < alpha (Istotność testu t) */}
        <div className="p-4 rounded-xl bg-[#fef5e7] border border-[#f4cc92] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#7c4306] mb-1 font-semibold">
              <span className="flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-[#e28b1f]" />
                <span>
                  Odsetek <MathFormula math={`p < ${formatNum(1 - confidenceLevel, 2)}`} />:
                </span>
              </span>
              <span className="text-[10px] font-mono text-[#9a5508]">Istotne H₀</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-mono text-[#9a5508] tabular-nums">
                {totalCount > 0 ? `${formatNum(significantRate * 100, 1)}%` : '–'}
              </span>
              <span className="text-xs text-[#9a5508] font-medium tabular-nums">
                ({significantCount} z {totalCount})
              </span>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#7c4306]">
            {totalCount > 0 ? (
              <span>Średnia wart. p: <strong className="font-mono tabular-nums">{formatNum(meanPValue, 2)}</strong></span>
            ) : (
              <span>Czeka na próby</span>
            )}
          </div>
        </div>

        {/* Card 4: Szerokość przedziału (Empiryczna vs Teoretyczna) */}
        <div className="p-4 rounded-xl bg-[#f4f6f7] border border-[#cfd8dd] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#344b57] mb-1 font-semibold">
              <span className="flex items-center gap-1">
                <Calculator className="w-3.5 h-3.5 text-[#5a6c77]" />
                Średnia szerokość CI:
              </span>
              <span className="text-[10px] font-mono text-[#6d7b83]">Precyzja</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-mono text-[#1f2d35] tabular-nums">
                {totalCount > 0 ? formatNum(meanCiWidth, 2) : '–'}
              </span>
              <span className="text-xs text-[#5a6c77] tabular-nums">
                (Teoria: {formatNum(theoreticalCiWidth, 2)})
              </span>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-[#5a6c77]">
            Im większe n, tym węższy przedział przy stałym {confidencePercent}%
          </div>
        </div>
      </div>

      {/* Visual Convergence Progress Bar toward Target Level */}
      {totalCount > 0 && (
        <div className="bg-[#f7f9fa] p-3 rounded-xl border border-[#dfe5e8]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[#344b57]">
              Zbieżność empirycznego pokrycia do nominalnego {confidencePercent}%:
            </span>
            <span className="font-mono font-bold text-[#1f2d35] tabular-nums">
              {formatNum(coverageRate * 100, 1)}% / {confidencePercent}% (różnica: {formatNum(Math.abs(coverageRate * 100 - confidencePercent), 1)} pp)
            </span>
          </div>
          <div className="w-full bg-[#dfe5e8] h-2.5 rounded-full overflow-hidden flex relative">
            <div
              className={`h-full transition-all duration-300 ${
                Math.abs(coverageRate * 100 - confidencePercent) <= 2
                  ? 'bg-[#2a7b6f]'
                  : 'bg-[#ef9421]'
              }`}
              style={{ width: `${Math.min(100, coverageRate * 100)}%` }}
            />
            {/* Target line mark */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[#1f2d35] z-10"
              style={{ left: `${confidencePercent}%` }}
              title={`Nominalny poziom ufności: ${confidencePercent}%`}
            />
          </div>
        </div>
      )}

      {/* Observation Inspector of the Latest Drawn Sample (WYMÓG 4: POLICZONĄ WARTOŚĆ P) */}
      {currentSample && (
        <div className="p-3.5 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8] text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="font-bold text-[#1f2d35]">
              Szczegółowa kalkulacja ostatnio pobranej próby (n = {currentSample.n}):
            </span>
            <div className="flex items-center gap-2 font-mono font-semibold">
              <span
                className={`px-2 py-0.5 rounded border text-[11px] ${
                  currentSample.containsMu
                    ? 'bg-[#ecf7f4] text-[#1f5e54] border-[#84c5ba]'
                    : 'bg-[#fef2f2] text-[#b91c1c] border-[#fca5a5]'
                }`}
              >
                {currentSample.containsMu ? '✓ Pokrywa μ' : '✗ Nie zawiera μ'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2 text-[11px] tabular-nums">
            <div className="bg-white p-2 rounded border border-[#dfe5e8]">
              <span className="text-[#6d7b83] block text-[9.5px]">
                Średnia (<MathFormula math="\bar{x}" />):
              </span>
              <strong className="font-mono text-[#1f2d35] font-bold">{formatNum(currentSample.mean, 3)}</strong>
            </div>
            <div className="bg-white p-2 rounded border border-[#dfe5e8]">
              <span className="text-[#6d7b83] block text-[9.5px]">
                Błąd (<MathFormula math="SE = \frac{s}{\sqrt{n}}" />):
              </span>
              <strong className="font-mono text-[#1f2d35]">{formatNum(currentSample.se, 3)}</strong>
            </div>
            <div className="bg-white p-2 rounded border border-[#dfe5e8]">
              <span className="text-[#6d7b83] block text-[9.5px]">
                Statystyka <MathFormula math={`t\\;(df=${currentSample.n - 1})`} />:
              </span>
              <strong className="font-mono text-[#1f2d35]">{formatNum(currentSample.tStat, 3)}</strong>
            </div>
            <div
              className={`p-2 rounded border ${
                currentSample.isSignificant
                  ? 'bg-[#fef2f2] text-[#b91c1c] border-[#fca5a5]'
                  : 'bg-[#ecf7f4] text-[#1f5e54] border-[#84c5ba]'
              }`}
            >
              <span className="opacity-80 block text-[9.5px]">Wartość p (2-stronna):</span>
              <strong className="font-bold text-sm">
                <MathFormula math={`p = ${formatNum(currentSample.pValue, 4)}`} />
              </strong>
            </div>
          </div>

          <div className="p-2.5 bg-white rounded border border-[#dfe5e8] text-[#1f2d35] tabular-nums overflow-x-auto">
            <MathFormula
              displayMode
              math={`${confidencePercent}\\%\\;\\text{CI} = \\bar{x} \\pm t_{\\text{crit}} \\cdot SE = ${formatNum(currentSample.mean, 2)} \\pm (${formatNum(currentSample.tCrit, 3)} \\cdot ${formatNum(currentSample.se, 2)}) = [${formatNum(currentSample.ciLower, 2)},\\; ${formatNum(currentSample.ciUpper, 2)}]`}
            />
          </div>
        </div>
      )}
    </div>
  );
};
