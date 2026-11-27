import React, { useState } from 'react';
import { Table, Copy, Check, Download, Info } from 'lucide-react';
import { DatasetConfig, StatisticalSummary } from '../types';
import { formatStat } from '../utils/statistics';
import { MathFormula } from '../../../components/MathFormula';

interface SummaryTableProps {
  datasets: DatasetConfig[];
  summaries: Record<string, StatisticalSummary>;
}

export const SummaryTable: React.FC<SummaryTableProps> = ({
  datasets,
  summaries,
}) => {
  const [copied, setCopied] = useState(false);

  // Copy as TSV (Tab-Separated Values) for pasting straight into Excel or Sheets
  const handleCopyTSV = () => {
    const headers = [
      'Grupa',
      'N',
      'Średnia zadana (μ)',
      'Średnia z próby (M)',
      'SD zadane (σ)',
      'Odchylenie standardowe z próby (SD)',
      'Mediana',
      'Q1 (25%)',
      'Q3 (75%)',
      'IQR',
      'Min',
      'Max',
      'Dolny wąs',
      'Górny wąs',
      'Liczba wartości odstających',
    ];

    const rows = datasets.map((d) => {
      const s = summaries[d.id];
      if (!s) return [];
      return [
        d.name,
        s.n,
        formatStat(s.targetMean, 2),
        formatStat(s.sampleMean, 2),
        formatStat(s.targetSD, 2),
        formatStat(s.sampleSD, 2),
        formatStat(s.median, 2),
        formatStat(s.q1, 2),
        formatStat(s.q3, 2),
        formatStat(s.iqr, 2),
        formatStat(s.min, 2),
        formatStat(s.max, 2),
        formatStat(s.lowerWhisker, 2),
        formatStat(s.upperWhisker, 2),
        s.outliers.length,
      ];
    });

    const tsvContent = [
      headers.join('\t'),
      ...rows.map((r) => r.join('\t')),
    ].join('\n');

    navigator.clipboard.writeText(tsvContent).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Download as CSV
  const handleDownloadCSV = () => {
    const headers = [
      'Grupa',
      'N',
      'Srednia_zadana',
      'Srednia_z_proby',
      'SD_zadane',
      'SD_z_proby',
      'Mediana',
      'Q1',
      'Q3',
      'IQR',
      'Min',
      'Max',
      'Dolny_was',
      'Gorny_was',
      'Wartosci_odstajace_liczba',
    ];

    const rows = datasets.map((d) => {
      const s = summaries[d.id];
      if (!s) return [];
      return [
        `"${d.name}"`,
        s.n,
        s.targetMean,
        s.sampleMean.toFixed(3),
        s.targetSD,
        s.sampleSD.toFixed(3),
        s.median.toFixed(3),
        s.q1.toFixed(3),
        s.q3.toFixed(3),
        s.iqr.toFixed(3),
        s.min.toFixed(3),
        s.max.toFixed(3),
        s.lowerWhisker.toFixed(3),
        s.upperWhisker.toFixed(3),
        s.outliers.length,
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'statystyki-opisowe-tabela.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-xl border border-[#cfd8dd] shadow-2xs p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-[#344b57]" />
          <h2 className="text-sm font-bold text-[#1f2d35] tracking-tight">
            Tabela statystyk opisowych
          </h2>
          <span className="text-xs text-[#6d7b83] hidden sm:inline">
            (Średnia, mediana, odchylenie standardowe oraz kwartyle obliczone z wylosowanej próby)
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            id="copy-summary-tsv-button"
            type="button"
            onClick={handleCopyTSV}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#344b57] hover:text-[#1f2d35] bg-[#f4f6f7] hover:bg-[#e8edf0] border border-[#cfd8dd] rounded-md transition cursor-pointer shadow-2xs"
            title="Kopiuj tabelę do schowka (dla Excel / Arkusze Google)"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#2a7b6f]" />
                <span className="text-[#1f5e54]">Skopiowano!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Kopiuj do Excela</span>
              </>
            )}
          </button>

          <button
            id="download-summary-csv-button"
            type="button"
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#344b57] hover:text-[#1f2d35] bg-[#f4f6f7] hover:bg-[#e8edf0] border border-[#cfd8dd] rounded-md transition cursor-pointer shadow-2xs"
            title="Pobierz plik CSV dla programów R, SPSS lub Python"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Eksportuj CSV</span>
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto rounded-lg border border-[#cfd8dd] bg-white shadow-2xs">
        <table className="w-full text-left border-collapse text-xs tabular-nums">
          <thead>
            <tr className="bg-[#f4f6f7] text-[#344b57] font-bold border-b border-[#cfd8dd]">
              <th className="py-2.5 px-3">Grupa</th>
              <th className="py-2.5 px-3">
                <MathFormula math="N" />
              </th>
              <th className="py-2.5 px-3 bg-[#e8edf0]/60 text-[#1f2d35] border-x border-[#cfd8dd]">
                Średnia (<MathFormula math="M" />)
              </th>
              <th className="py-2.5 px-3">
                Zadana <MathFormula math="\mu" />
              </th>
              <th className="py-2.5 px-3 bg-[#ecf7f4] text-[#15453d] border-x border-[#84c5ba]/50">
                Mediana (<MathFormula math="Q_2" />)
              </th>
              <th className="py-2.5 px-3 bg-[#fef5e7] text-[#9a5508] border-x border-[#f4cc92]/60">
                Odchylenie z próby (<MathFormula math="\text{SD}" />)
              </th>
              <th className="py-2.5 px-3">
                Zadane <MathFormula math="\sigma" />
              </th>
              <th className="py-2.5 px-3">
                <MathFormula math="Q_1" /> (25%)
              </th>
              <th className="py-2.5 px-3">
                <MathFormula math="Q_3" /> (75%)
              </th>
              <th className="py-2.5 px-3">
                <MathFormula math="\text{IQR}" />
              </th>
              <th className="py-2.5 px-3 font-mono">Min / Max</th>
              <th className="py-2.5 px-3 font-mono">Wąsy</th>
              <th className="py-2.5 px-3 text-center">Odstające</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e7ea] font-mono text-[#344b57]">
            {datasets.map((d) => {
              const s = summaries[d.id];
              if (!s) return null;

              const meanDiff = s.sampleMean - s.targetMean;
              const distLabels: Record<string, string> = {
                normal: 'normalny',
                bimodal: 'bimodalny',
                skewed: 'prawoskośny',
                uniform: 'jednostajny',
              };

              return (
                <tr key={d.id} className="hover:bg-[#f7f9fa] transition-colors">
                  {/* Name badge */}
                  <td className="py-2.5 px-3 font-sans font-semibold text-[#1f2d35] whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                        style={{ backgroundColor: d.color.primary }}
                      />
                      <span>{d.name}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-xs font-normal text-[#5a6c77] bg-[#f4f6f7] border border-[#dfe5e8]">
                        {distLabels[d.distributionType] || d.distributionType}
                      </span>
                    </div>
                  </td>

                  {/* N */}
                  <td className="py-2.5 px-3 font-bold text-[#1f2d35]">
                    {s.n}
                  </td>

                  {/* Sample Mean */}
                  <td className="py-2.5 px-3 font-bold text-[#1f2d35] bg-[#f7f9fa] border-x border-[#dfe5e8]">
                    {formatStat(s.sampleMean, 2)}
                    <span className="block text-[10px] font-normal text-[#6d7b83]">
                      {meanDiff >= 0 ? `+${formatStat(meanDiff, 2)}` : formatStat(meanDiff, 2)} błąd
                    </span>
                  </td>

                  {/* Target Mean */}
                  <td className="py-2.5 px-3 text-[#5a6c77]">
                    {formatStat(s.targetMean, 1)}
                  </td>

                  {/* Median */}
                  <td className="py-2.5 px-3 font-bold text-[#1f5e54] bg-[#ecf7f4]/50 border-x border-[#84c5ba]/40">
                    {formatStat(s.median, 2)}
                  </td>

                  {/* Sample SD */}
                  <td className="py-2.5 px-3 font-bold text-[#9a5508] bg-[#fef5e7]/50 border-x border-[#f4cc92]/50">
                    {formatStat(s.sampleSD, 2)}
                  </td>

                  {/* Target SD */}
                  <td className="py-2.5 px-3 text-[#5a6c77]">
                    {formatStat(s.targetSD, 1)}
                  </td>

                  {/* Q1 */}
                  <td className="py-2.5 px-3 text-[#5a6c77]">
                    {formatStat(s.q1, 2)}
                  </td>

                  {/* Q3 */}
                  <td className="py-2.5 px-3 text-[#5a6c77]">
                    {formatStat(s.q3, 2)}
                  </td>

                  {/* IQR */}
                  <td className="py-2.5 px-3 font-medium text-[#1f2d35]">
                    {formatStat(s.iqr, 2)}
                  </td>

                  {/* Min / Max */}
                  <td className="py-2.5 px-3 text-[#6d7b83] text-[11px] whitespace-nowrap">
                    {formatStat(s.min, 1)} / {formatStat(s.max, 1)}
                  </td>

                  {/* Whiskers */}
                  <td className="py-2.5 px-3 text-[#6d7b83] text-[11px] whitespace-nowrap">
                    [{formatStat(s.lowerWhisker, 1)}, {formatStat(s.upperWhisker, 1)}]
                  </td>

                  {/* Outliers */}
                  <td className="py-2.5 px-3 text-center">
                    {s.outliers.length > 0 ? (
                      <span className="inline-block px-1.5 py-0.5 rounded text-[11px] font-bold bg-[#fef2f2] text-[#b91c1c] border border-[#fca5a5]">
                        {s.outliers.length}
                      </span>
                    ) : (
                      <span className="text-[#85868c]">0</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Classroom Discussion Prompt */}
      <div className="mt-3 flex items-center gap-2 text-xs text-[#5a6c77]">
        <Info className="w-3.5 h-3.5 text-[#ef9421] shrink-0" />
        <span>
          <strong className="text-[#344b57]">Wskazówka dydaktyczna:</strong> Zwróć uwagę, jak zwiększenie wielkości próby <MathFormula math="N" /> ze 100 w stronę 500 przybliża średnią z próby <MathFormula math="M" /> do wartości oczekiwanej <MathFormula math="\mu" /> (Prawo Wielkich Liczb) i stabilizuje granice wąsów <MathFormula math="[Q_1 - 1{,}5\cdot\text{IQR},\; Q_3 + 1{,}5\cdot\text{IQR}]" />.
        </span>
      </div>
    </div>
  );
};
