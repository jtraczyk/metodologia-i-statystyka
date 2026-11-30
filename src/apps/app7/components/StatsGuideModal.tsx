/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MathFormula } from '../../../components/MathFormula';
import { BookOpen, X } from 'lucide-react';

interface StatsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StatsGuideModal: React.FC<StatsGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f2d35]/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-2xl rounded-2xl border border-[#cfd8dd] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-4 bg-[#344b57] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#ef9421]" />
            <h3 className="font-bold text-sm sm:text-base">
              Przewodnik po regresji liniowej (1D i 3D) dla studentów psychologii
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#cfd8dd] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-[#455a66] leading-relaxed">
          <div className="p-3.5 rounded-xl bg-[#f4f6f7] border border-[#dfe5e8]">
            <h4 className="font-bold text-[#1f2d35] mb-1">
              1. Od linii (1 predyktor) do płaszczyzny (2 predyktory w 3D)
            </h4>
            <p className="text-xs">
              W regresji prostej dopasowujemy prostą <MathFormula math="\hat{Y} = B_0 + B_1 X_1" />. Gdy dodajemy drugi predyktor <MathFormula math="X_2" />, dopasowujemy płaszczyznę w przestrzeni 3D:
            </p>
            <div className="mt-1.5 text-[#1f2d35]">
              <MathFormula displayMode math="\hat{Y} = B_0 + B_1 X_1 + B_2 X_2" />
            </div>
            <p className="text-xs">
              Nachylenie <MathFormula math="B_1" /> oznacza zmianę przewidywanego wyniku <MathFormula math="\hat{Y}" /> przy wzroście <MathFormula math="X_1" /> o 1 jednostkę, <strong>pod warunkiem utrzymania <MathFormula math="X_2" /> na stałym poziomie</strong> (kontrola statystyczna).
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#ecf7f4] border border-[#84c5ba] text-[#15453d]">
            <h4 className="font-bold mb-1">
              2. Współczynnik <MathFormula math="B" />, waga <MathFormula math="\beta" />, korelacja semicząstkowa (<MathFormula math="sr" />) i <MathFormula math="sr^2" />
            </h4>
            <p className="text-xs">
              Współczynnik <MathFormula math="B" /> zależy od jednostek skali, dlatego porównujemy predyktory za pomocą standaryzowanych wag <MathFormula math="\beta" />. <strong>Korelacja semicząstkowa (<MathFormula math="sr" />)</strong> mierzy kierunek i siłę korelacji między <MathFormula math="Y" /> a unikalną częścią predyktora po usunięciu z niego wpływu pozostałych zmiennych (w odróżnieniu od korelacji cząstkowej, nie oczyszcza samego <MathFormula math="Y" />). Jej kwadrat (<MathFormula math="sr^2" />) jest standardem w tabelach APA 7 i określa dokładnie, jaki procent całkowitej wariancji <MathFormula math="Y" /> wyjaśnia <strong>wyłącznie</strong> dany predyktor.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#fef5e7] border border-[#f4cc92] text-[#7c4306]">
            <h4 className="font-bold mb-1">
              3. Współliniowość predyktorów (<MathFormula math="\text{VIF}" /> i Tolerancja)
            </h4>
            <p className="text-xs">
              Gdy <MathFormula math="X_1" /> i <MathFormula math="X_2" /> są silnie skorelowane (np. <MathFormula math="r_{12} = 0{,}90" />), model nie potrafi precyzyjnie rozdzielić ich wpływu. Rośnie błąd standardowy (<MathFormula math="SE\,B" />), płaszczyzna w 3D staje się niestabilna, a <MathFormula math="\text{VIF} = \frac{1}{1 - r_{12}^2} \ge 5" /> ostrzega przed problemem współliniowości.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#f7f9fa] border border-[#dfe5e8]">
            <h4 className="font-bold text-[#1f2d35] mb-1">
              4. Założenia (liniowość, homoskedastyczność, normalność reszt), Cook (<MathFormula math="D_i" />) i APA 7
            </h4>
            <p className="text-xs">
              Poprawność testów <MathFormula math="t" /> i <MathFormula math="F" /> wymaga liniowości zależności (test <strong>RESET Ramseya</strong> i krzywa LOESS), stałej wariancji reszt (test <strong>Breuscha–Pagana</strong> i wykres Scale–Location) oraz normalności rozkładu reszt (test <strong>Shapiro–Wilka</strong>, histogram i wykres Q–Q). Odległość Cooka <MathFormula math="D_i > 0{,}5" /> (lub <MathFormula math="> 1{,}0" />) wskazuje obserwację realnie zniekształcającą płaszczyznę, podczas gdy czuły próg <MathFormula math="4/(N-k-1)" /> służy wyłącznie wstępnemu przeglądowi skrajnych punktów.
            </p>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#f7f9fa] border-t border-[#dfe5e8] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#344b57] hover:bg-[#253640] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Zamknij przewodnik
          </button>
        </div>
      </div>
    </div>
  );
};
