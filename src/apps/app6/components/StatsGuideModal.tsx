/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MathFormula } from '../../../components/MathFormula';
import { X, BookOpen, GitCompare, MousePointerClick, CircleDot, TrendingUp } from 'lucide-react';

interface StatsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StatsGuideModal: React.FC<StatsGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f2d35]/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden border border-[#cfd8dd]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#dfe5e8] border-t-2 border-t-[#ef9421] flex items-center justify-between bg-[#f4f6f7]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#344b57] text-[#ef9421] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1f2d35]">
                Przewodnik: Korelacja <MathFormula math="r" /> Pearsona, regresja i wspólna wariancja <MathFormula math="R^2" />
              </h2>
              <p className="text-xs text-[#6d7b83]">
                Podstawy metodologii i statystyki · Uniwersytet SWPS · Jakub Traczyk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6d7b83] hover:text-[#1f2d35] hover:bg-[#e8edf0] transition-colors cursor-pointer"
            aria-label="Zamknij przewodnik"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm text-[#455a66] leading-relaxed">
          <div className="space-y-2">
            <h3 className="font-bold text-[#1f2d35] text-sm mb-1.5 flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-[#344b57]" />
              1. Współczynnik korelacji liniowej <MathFormula math="r" /> Pearsona
            </h3>
            <p>
              Współczynnik <strong><MathFormula math="r" /> Pearsona</strong> przyjmuje wartości od <MathFormula math="-1" /> (idealna zależność ujemna) przez <MathFormula math="0" /> (brak zależności liniowej) do <MathFormula math="+1" /> (idealna zależność dodatnia). Przesuwając suwak <MathFormula math="r" />, obserwujesz dokładnie ten sam zestaw punktów, który stopniowo układa się wzdłuż prostej lub rozprasza w chmurę.
            </p>
            <div className="p-2.5 rounded-lg bg-[#f4f6f7] border border-[#cfd8dd] text-[#1f2d35]">
              <MathFormula
                displayMode
                math="r = \frac{\sum_{i=1}^{N}(x_i - \bar{x})(y_i - \bar{y})}{\sqrt{\sum_{i=1}^{N}(x_i - \bar{x})^2 \cdot \sum_{i=1}^{N}(y_i - \bar{y})^2}}"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#ecf7f4] border border-[#84c5ba]">
              <h4 className="font-bold text-[#1f5e54] text-sm mb-1 flex items-center gap-1.5">
                <CircleDot className="w-4 h-4 text-[#2a7b6f]" />
                <span>
                  Diagram Venna wspólnej wariancji (<MathFormula math="R^2" />)
                </span>
              </h4>
              <p className="text-[#15453d] text-xs">
                Profesjonalnie nazywany <strong>diagramem Venna wspólnej wariancji</strong> (w literaturze regresyjnej także <em>diagramem Ballantine’a</em>). Kwadrat korelacji (<MathFormula math="R^2 = r^2" />) informuje, jaka część wariancji jednej zmiennej jest wyjaśniana przez drugą. Przy <MathFormula math="r = 0{,}50" /> wspólne pole nakładających się okręgów wynosi <strong>25%</strong>, a nie 50%!
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#fef5e7] border border-[#f4cc92]">
              <h4 className="font-bold text-[#9a5508] text-sm mb-1 flex items-center gap-1.5">
                <MousePointerClick className="w-4 h-4 text-[#e28b1f]" />
                Wrażliwość na wartości odstające
              </h4>
              <p className="text-[#7c4306] text-xs">
                Kliknij w róg pustego wykresu przy <MathFormula math="r = 0" />, aby dodać pojedynczy punkt własny. Zobaczysz, jak jedna obserwacja odstająca potrafi sztucznie podnieść <MathFormula math="r" /> oraz sprawić, że wynik stanie się istotny statystycznie (<MathFormula math="p < 0{,}05" />).
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-[#1f2d35] text-sm mb-1.5 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#2a7b6f]" />
              2. Linia najlepszego dopasowania i wartość <MathFormula math="p" /> dla zdeklarowanego <MathFormula math="n" />
            </h3>
            <p>
              Prosta <MathFormula math="\hat{y} = b_0 + b_1 x" /> wyznaczana jest metodą najmniejszych kwadratów (MNK) tak, aby zminimalizować sumę kwadratów pionowych odległości punktów od prostej (<MathFormula math="\sum (y_i - \hat{y}_i)^2" />). Istotność statystyczna <MathFormula math="p" /> zależy zarówno od siły związku <MathFormula math="r" />, jak i od liczebności próby <MathFormula math="N" />: przy dużym <MathFormula math="N" /> (np. 150 osób) nawet słaba korelacja rzędu <MathFormula math="r = 0{,}20" /> osiąga <MathFormula math="p < 0{,}05" />.
            </p>
            <div className="p-2.5 rounded-lg bg-[#f4f6f7] border border-[#cfd8dd] text-[#1f2d35]">
              <MathFormula displayMode math="t = r \sqrt{\frac{N - 2}{1 - r^2}}, \qquad df = N - 2" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#dfe5e8] bg-[#f4f6f7] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#344b57] hover:bg-[#253640] text-white font-bold text-xs shadow-xs transition cursor-pointer"
          >
            Zamknij przewodnik
          </button>
        </div>
      </div>
    </div>
  );
};
