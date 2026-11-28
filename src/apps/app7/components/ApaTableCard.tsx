/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { RegressionAnalysis, RegressionConfig } from '../types';
import { formatApaP, formatNum } from '../utils/statistics';
import { Check, Copy, Download, FileSpreadsheet } from 'lucide-react';

interface ApaTableCardProps {
  config: RegressionConfig;
  analysis: RegressionAnalysis;
}

export const ApaTableCard: React.FC<ApaTableCardProps> = ({ config, analysis }) => {
  const [copied, setCopied] = useState(false);
  const [tableView, setTableView] = useState<'active' | 'hierarchical'>(
    config.mode === 'multiple' ? 'hierarchical' : 'active'
  );

  const isMultiple = config.mode === 'multiple';
  const showHierarchical = isMultiple && tableView === 'hierarchical';
  const active = analysis.activeModel;
  const m1 = analysis.model1;
  const m2 = analysis.model2;

  const buildPlainTableText = () => {
    const lines: string[] = [];
    lines.push(
      showHierarchical
        ? `Tabela 1. Hierarchiczna analiza regresji przewidująca zmienną ${config.yLabel}`
        : `Tabela 1. Wyniki analizy regresji liniowej przewidującej zmienną ${config.yLabel}`
    );
    lines.push('Zmienna\tB\t95% CI [LL, UL]\tSE B\tβ\tsr\tsr²\tt\tp\tVIF');

    const pushModelRows = (modelName: string | null, model: typeof m1) => {
      if (modelName) lines.push(modelName);
      lines.push(
        `Stała (b0)\t${formatNum(model.interceptB0, 2)}\t[${formatNum(model.interceptCILow, 2)}, ${formatNum(model.interceptCIHigh, 2)}]\t${formatNum(model.interceptSE, 2)}\t–\t–\t–\t${formatNum(model.interceptT, 2)}\t${formatApaP(model.interceptP)}\t–`
      );
      model.predictors.forEach((p) => {
        lines.push(
          `${p.label}\t${formatNum(p.b, 2)}\t[${formatNum(p.ciLow, 2)}, ${formatNum(p.ciHigh, 2)}]\t${formatNum(p.seB, 2)}\t${formatNum(p.beta, 2)}\t${formatNum(p.sr, 3)}\t${formatNum(p.srSquared, 3)}\t${formatNum(p.tStat, 2)}\t${formatApaP(p.pValue)}\t${formatNum(p.vif, 2)}`
        );
      });
    };

    if (showHierarchical) {
      pushModelRows('Krok 1 (1 predyktor)', m1);
      lines.push(
        `Podsumowanie Kroku 1: R² = ${formatNum(m1.rSquared, 3)}, Skorygowane R² = ${formatNum(m1.adjRSquared, 3)}, F(${m1.df1}, ${m1.df2}) = ${formatNum(m1.fStat, 2)}, p ${formatApaP(m1.fPValue)}`
      );
      pushModelRows('Krok 2 (2 predyktory)', m2);
      lines.push(
        `Podsumowanie Kroku 2: R² = ${formatNum(m2.rSquared, 3)}, Skorygowane R² = ${formatNum(m2.adjRSquared, 3)}, ΔR² = ${formatNum(analysis.deltaR2, 3)}, ΔF(${analysis.deltaDf1}, ${analysis.deltaDf2}) = ${formatNum(analysis.deltaF, 2)}, p ${formatApaP(analysis.deltaP)}`
      );
    } else {
      pushModelRows(null, active);
      lines.push(
        `R² = ${formatNum(active.rSquared, 3)}, Skorygowane R² = ${formatNum(active.adjRSquared, 3)}, F(${active.df1}, ${active.df2}) = ${formatNum(active.fStat, 2)}, p ${formatApaP(active.fPValue)}`
      );
    }
    return lines.join('\n');
  };

  const handleCopyTable = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTableText());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleExportCsv = () => {
    const csvHeader = 'ID,Typ,X1,X2,Y,Y_hat,Reszta,Dzwignia_h,Cook_D\n';
    const csvRows = analysis.diagnostics
      .map(
        (d) =>
          `${d.index},${d.isCustom ? 'Wlasny' : 'Losowy'},${d.x1.toFixed(3)},${d.x2.toFixed(3)},${d.y.toFixed(3)},${d.yHat.toFixed(3)},${d.residual.toFixed(3)},${d.leverage.toFixed(4)},${d.cooksD.toFixed(4)}`
      )
      .join('\n');
    const encoded = encodeURI('data:text/csv;charset=utf-8,' + csvHeader + csvRows);
    const link = document.createElement('a');
    link.setAttribute('href', encoded);
    link.setAttribute('download', `Regresja_N${analysis.nTotal}_${config.mode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderRowsForModel = (model: typeof m1, stepLabel?: string) => (
    <>
      {stepLabel && (
        <tr>
          <td colSpan={9} className="pt-3 pb-1 px-2 font-bold text-[#1f2d35] text-left bg-[#fafbfc]">
            {stepLabel}
          </td>
        </tr>
      )}
      <tr className="hover:bg-[#fafbfc]">
        <td className="py-1.5 px-2 text-left text-[#344b57] pl-4">
          Stała (<em>b</em>₀)
        </td>
        <td className="py-1.5 px-2 text-right font-mono">{formatNum(model.interceptB0, 2)}</td>
        <td className="py-1.5 px-2 text-right font-mono text-[#5a6c77]">
          [{formatNum(model.interceptCILow, 2)}, {formatNum(model.interceptCIHigh, 2)}]
        </td>
        <td className="py-1.5 px-2 text-right font-mono">{formatNum(model.interceptSE, 2)}</td>
        <td className="py-1.5 px-2 text-right font-mono text-[#8d9da6]">–</td>
        <td className="py-1.5 px-2 text-right font-mono text-[#8d9da6]">–</td>
        <td className="py-1.5 px-2 text-right font-mono text-[#8d9da6]">–</td>
        <td className="py-1.5 px-2 text-right font-mono">{formatNum(model.interceptT, 2)}</td>
        <td className="py-1.5 px-2 text-right font-mono">{formatApaP(model.interceptP)}</td>
      </tr>
      {model.predictors.map((p) => {
        const sig = p.pValue < config.alpha;
        return (
          <tr key={`${stepLabel ?? 'active'}-${p.key}`} className="hover:bg-[#fafbfc]">
            <td className="py-1.5 px-2 text-left text-[#1f2d35] font-medium pl-4">
              {p.label}
              {model.kPredictors === 2 && p.vif >= 5 && (
                <span className="ml-1.5 text-[10px] font-bold text-[#b91c1c]">
                  (VIF={formatNum(p.vif, 1)})
                </span>
              )}
            </td>
            <td className="py-1.5 px-2 text-right font-mono font-semibold text-[#1f2d35]">
              {formatNum(p.b, 2)}
            </td>
            <td className="py-1.5 px-2 text-right font-mono text-[#5a6c77]">
              [{formatNum(p.ciLow, 2)}, {formatNum(p.ciHigh, 2)}]
            </td>
            <td className="py-1.5 px-2 text-right font-mono">{formatNum(p.seB, 2)}</td>
            <td className="py-1.5 px-2 text-right font-mono font-semibold text-[#2a7b6f]">
              {formatNum(p.beta, 2)}
            </td>
            <td className="py-1.5 px-2 text-right font-mono text-[#344b57]">
              {formatNum(p.sr, 2).replace(/^(-?)0\./, '$1.')}
            </td>
            <td className="py-1.5 px-2 text-right font-mono text-[#5a6c77]">
              {formatNum(p.srSquared, 3).replace(/^0/, '')}
            </td>
            <td className="py-1.5 px-2 text-right font-mono">{formatNum(p.tStat, 2)}</td>
            <td
              className={`py-1.5 px-2 text-right font-mono ${
                sig ? 'font-bold text-[#1f5e54]' : 'text-[#5a6c77]'
              }`}
            >
              {formatApaP(p.pValue)}
            </td>
          </tr>
        );
      })}
    </>
  );

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5 flex flex-col gap-3 text-[#344b57]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-[#344b57]" />
          <h3 className="text-sm sm:text-base font-bold text-[#1f2d35]">
            Raportowanie wyników w standardzie APA 7
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isMultiple && (
            <div className="flex items-center p-0.5 rounded-lg bg-[#f4f6f7] border border-[#dfe5e8] text-[11px]">
              <button
                type="button"
                onClick={() => setTableView('hierarchical')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  tableView === 'hierarchical'
                    ? 'bg-white text-[#1f2d35] shadow-2xs'
                    : 'text-[#5a6c77] hover:text-[#1f2d35]'
                }`}
              >
                Hierarchiczna (Krok 1 i 2)
              </button>
              <button
                type="button"
                onClick={() => setTableView('active')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  tableView === 'active'
                    ? 'bg-white text-[#1f2d35] shadow-2xs'
                    : 'text-[#5a6c77] hover:text-[#1f2d35]'
                }`}
              >
                Tylko Model 2
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopyTable}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#cfd8dd] bg-[#f4f6f7] hover:bg-[#e8edf0] text-xs font-semibold text-[#344b57] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2a7b6f]" />
                <span className="text-[#1f5e54]">Skopiowano</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#5a6c77]" />
                <span>Kopiuj tabelę</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#cfd8dd] bg-white hover:bg-[#f4f6f7] text-xs font-semibold text-[#344b57] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#5a6c77]" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Authentic APA 7 Borderless Booktabs Table */}
      <div className="pt-2">
        <div className="mb-2">
          <div className="text-xs font-bold text-[#1f2d35]">Tabela 1</div>
          <div className="text-xs italic text-[#344b57]">
            {showHierarchical
              ? `Hierarchiczna analiza regresji liniowej przewidująca zmienną ${config.yLabel} (N = ${analysis.nTotal})`
              : `Wyniki analizy regresji liniowej przewidującej zmienną ${config.yLabel} (N = ${analysis.nTotal})`}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs tabular-nums border-collapse">
            <thead>
              <tr className="border-t-2 border-b border-[#1f2d35] text-[#1f2d35]">
                <th className="py-2 px-2 text-left font-semibold">Zmienna</th>
                <th className="py-2 px-2 text-right font-semibold">
                  <em>B</em>
                </th>
                <th className="py-2 px-2 text-right font-semibold">
                  95% CI dla <em>B</em>
                </th>
                <th className="py-2 px-2 text-right font-semibold">
                  <em>SE B</em>
                </th>
                <th className="py-2 px-2 text-right font-semibold">
                  <em>β</em>
                </th>
                <th className="py-2 px-2 text-right font-semibold" title="Korelacja semicząstkowa (Part)">
                  <em>sr</em>
                </th>
                <th className="py-2 px-2 text-right font-semibold" title="Kwadrat korelacji semicząstkowej">
                  <em>sr</em>²
                </th>
                <th className="py-2 px-2 text-right font-semibold">
                  <em>t</em>
                </th>
                <th className="py-2 px-2 text-right font-semibold">
                  <em>p</em>
                </th>
              </tr>
            </thead>
            <tbody className="border-b-2 border-[#1f2d35]">
              {showHierarchical ? (
                <>
                  {renderRowsForModel(m1, 'Krok 1 (1 predyktor)')}
                  <tr className="border-b border-[#dfe5e8] text-[11px] text-[#455a66] bg-[#fafbfc]">
                    <td colSpan={9} className="py-1.5 px-2 pl-4">
                      <em>R</em>² = {formatNum(m1.rSquared, 3).replace(/^0/, '')}, skoryg. <em>R</em>² ={' '}
                      {formatNum(m1.adjRSquared, 3).replace(/^0/, '')}, <em>F</em>({m1.df1}, {m1.df2}) ={' '}
                      {formatNum(m1.fStat, 2)}, <em>p</em>{' '}
                      {m1.fPValue < 0.001 ? '< .001' : `= ${formatApaP(m1.fPValue)}`}
                    </td>
                  </tr>

                  {renderRowsForModel(m2, 'Krok 2 (2 predyktory)')}
                  <tr className="text-[11px] text-[#1f2d35] bg-[#ecf7f4]/50">
                    <td colSpan={9} className="py-2 px-2 pl-4 font-medium">
                      <em>R</em>² = {formatNum(m2.rSquared, 3).replace(/^0/, '')}, skoryg. <em>R</em>² ={' '}
                      {formatNum(m2.adjRSquared, 3).replace(/^0/, '')}, Δ<em>R</em>² ={' '}
                      {formatNum(analysis.deltaR2, 3).replace(/^0/, '')}, Δ<em>F</em>({analysis.deltaDf1},{' '}
                      {analysis.deltaDf2}) = {formatNum(analysis.deltaF, 2)}, <em>p</em>{' '}
                      {analysis.deltaP < 0.001 ? '< .001' : `= ${formatApaP(analysis.deltaP)}`}; cały model:{' '}
                      <em>F</em>({m2.df1}, {m2.df2}) = {formatNum(m2.fStat, 2)}, <em>p</em>{' '}
                      {m2.fPValue < 0.001 ? '< .001' : `= ${formatApaP(m2.fPValue)}`}
                    </td>
                  </tr>
                </>
              ) : (
                <>
                  {renderRowsForModel(active)}
                  <tr className="border-t border-[#dfe5e8] text-[11px] text-[#1f2d35] bg-[#fafbfc]">
                    <td colSpan={9} className="py-2 px-2 pl-4 font-medium">
                      <em>R</em>² = {formatNum(active.rSquared, 3).replace(/^0/, '')}, skoryg. <em>R</em>² ={' '}
                      {formatNum(active.adjRSquared, 3).replace(/^0/, '')}, <em>F</em>({active.df1},{' '}
                      {active.df2}) = {formatNum(active.fStat, 2)}, <em>p</em>{' '}
                      {active.fPValue < 0.001 ? '< .001' : `= ${formatApaP(active.fPValue)}`}, <em>SE</em> est. ={' '}
                      {formatNum(active.residualSE, 2)}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* APA 7 Table Note */}
        <p className="mt-2 text-[11px] text-[#5a6c77] leading-relaxed">
          <em>Uwaga.</em> <em>B</em> = niestandaryzowany współczynnik regresji; CI = przedział ufności;{' '}
          <em>SE B</em> = błąd standardowy współczynnika <em>B</em>; <em>β</em> = standaryzowany współczynnik
          regresji; <em>sr</em> = korelacja semicząstkowa (zależność między <em>Y</em> a unikalną częścią predyktora po kontroli pozostałych zmiennych, w SPSS: <em>Part</em>); <em>sr</em>² = kwadrat korelacji semicząstkowej (unikalny wkład predyktora w <em>R</em>²).
          Wartości <em>p</em> podano bez zera wiodącego zgodnie ze standardem APA 7.
        </p>
      </div>
    </div>
  );
};
