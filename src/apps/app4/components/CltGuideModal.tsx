import React from 'react';
import { MathFormula } from '../../../components/MathFormula';
import { X, BookOpen, TrendingUp, Lightbulb, Layers, ShieldCheck, Activity } from 'lucide-react';

interface CltGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CltGuideModal: React.FC<CltGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1f2d35]/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white rounded-xl border border-[#cfd8dd] max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col text-[#344b57]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-[#eef2f4] flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#fef5e7] text-[#9a5508] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 id="guide-modal-title" className="text-base sm:text-lg font-bold text-[#1f2d35] tracking-tight">
                Przewodnik dydaktyczny: Taniec przedziałów ufności i wartości p
              </h2>
              <p className="text-xs text-[#5a6c77]">
                Podstawy metodologii i statystyki • Uniwersytet SWPS • Jakub Traczyk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6d7b83] hover:text-[#1f2d35] hover:bg-[#f4f6f7] transition-colors cursor-pointer"
            aria-label="Zamknij okno przewodnika"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 sm:p-6 space-y-6 text-sm leading-relaxed">
          {/* Section 1: Czym jest przedział ufności (95% CI)? */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#e28b1f]" />
              1. Czym tak naprawdę jest przedział ufności (95% CI)?
            </h3>
            <p className="text-[#455a66]">
              Pojedyncza średnia z próby (<MathFormula math="\bar{x}" />) niemal nigdy nie jest dokładnie równa prawdziwej średniej w populacji (<MathFormula math="\mu" />). Przedział ufności (ang. <em>Confidence Interval</em>, CI) podaje zakres wartości, w którym z określoną ufnością znajduje się nieznany parametr populacji:
            </p>
            <div className="p-3 bg-[#fef5e7] border border-[#f4cc92] rounded-xl text-center text-[#7c4306]">
              <MathFormula
                displayMode
                math="95\%\;\text{CI} = \bar{x} \pm t_{\text{crit}} \cdot SE = \left[\bar{x} - t_{\text{crit}}\frac{s}{\sqrt{n}},\;\; \bar{x} + t_{\text{crit}}\frac{s}{\sqrt{n}}\right]"
              />
            </div>
            <p className="text-xs text-[#5a6c77] italic">
              <strong>Prawidłowa interpretacja częstotliwościowa:</strong> Gdybyśmy powtórzyli to samo badanie nieskończenie wiele razy, to <strong>95% tak skonstruowanych przedziałów</strong> pokryłoby prawdziwą średnią populacji <MathFormula math="\mu" />, a <strong>5%</strong> z nich by ją chybiło.
            </p>
          </div>

          {/* Section 2: Taniec przedziałów ufności (Geoff Cumming) */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#2a7b6f]" />
              2. Taniec przedziałów ufności („Dance of the Confidence Intervals”)
            </h3>
            <p className="text-[#455a66]">
              Koncepcja spopularyzowana przez prof. Geoffa Cumminga (autora <em>The New Statistics</em>) polega na obserwowaniu kolejnych niezależnych prób z tej samej populacji.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#ecf7f4] border border-[#84c5ba]">
                <h4 className="font-bold text-[#15453d] text-xs mb-1">Turkusowe przedziały (Trafienia)</h4>
                <p className="text-xs text-[#1f5e54]">
                  Przedział przecina pionową linię prawdziwej średniej <em>μ = 50</em>. Stanowią one średnio <strong>95% wszystkich prób</strong>. W tych próbach test t-Studenta wykaże brak istotności (<em>p ≥ 0,05</em>).
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#fef2f2] border border-[#fca5a5]">
                <h4 className="font-bold text-[#991b1b] text-xs mb-1">Czerwone przedziały (Chybienia / Błędy)</h4>
                <p className="text-xs text-[#b91c1c]">
                  Przedział leży w całości po lewej lub prawej stronie <em>μ</em>. Zdarza się to w około <strong>5% przypadków</strong> (1 na 20 prób). To naturalny błąd I rodzaju w losowaniu próby!
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Taniec wartości p i jego zmienność */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#2563eb]" />
              3. Taniec wartości p („Dance of the p-values”)
            </h3>
            <p className="text-[#455a66]">
              Jedno z najbardziej szokujących odkryć dla studentów metodologii: <strong>wartość p jest skrajnie niestabilna</strong>! Nawet jeśli pobierasz próby z dokładnie tej samej populacji:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#455a66]">
              <li>
                W jednej próbie otrzymasz <strong>p = 0,64</strong>, w kolejnej <strong>p = 0,02</strong>, a w trzeciej <strong>p = 0,18</strong>!
              </li>
              <li>
                Gdy hipoteza zerowa jest prawdziwa (badamy brak różnic względem μ), rozkład wartości <em>p</em> jest <strong>idealnie jednostajny</strong> w przedziale od 0 do 1.
              </li>
              <li>
                Dlatego współczesna metodologia (APA, Nature, Psych Science) kładzie nacisk na <strong>przedziały ufności i wielkości efektu</strong> zamiast samego ślepego patrzenia na <em>p &lt; 0,05</em>.
              </li>
            </ul>
          </div>

          {/* Section 4: Związek CI z wartością p */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-[#e28b1f]" />
              4. Złota zasada wnioskowania: Związek CI i p
            </h3>
            <div className="p-3.5 bg-[#f7f9fa] border border-[#dfe5e8] rounded-xl space-y-1.5 text-xs text-[#344b57]">
              <p className="font-semibold text-[#1f2d35]">
                Dwustronny przedział <MathFormula math="(1 - \alpha)\;\text{CI}" /> zawiera wartość testowaną <MathFormula math="\mu_0" /> wtedy i tylko wtedy, gdy <MathFormula math="p \ge \alpha" />.
              </p>
              <p>
                Dla <MathFormula math="95\%\;\text{CI}" /> (gdzie <MathFormula math="\alpha = 0{,}05" />):
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Gdy przedział <strong>zawiera <MathFormula math="\mu_0" /></strong> → <MathFormula math="p \ge 0{,}05" /> (brak podstaw do odrzucenia <MathFormula math="H_0" />).
                </li>
                <li>
                  Gdy przedział <strong>nie zawiera <MathFormula math="\mu_0" /></strong> (czerwony) → <MathFormula math="p < 0{,}05" /> (odrzucamy <MathFormula math="H_0" />, wynik istotny statystycznie).
                </li>
              </ul>
            </div>
          </div>

          {/* Section 5: Liczebność próby n i szerokość CI */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#344b57]" />
              5. Wpływ liczebności próby <MathFormula math="n" /> na szerokość przedziału
            </h3>
            <p className="text-[#455a66] text-xs">
              Szerokość przedziału ufności jest wprost proporcjonalna do błędu standardowego: <MathFormula math="SE = \frac{s}{\sqrt{n}}" />.
              Zwiększenie liczebności próby np. z <MathFormula math="n = 10" /> do <MathFormula math="n = 100" /> zwęża przedział ponad 3-krotnie, dając znacznie większą precyzję oszacowania, podczas gdy odsetek trafień wciąż wynosi nominalne 95%.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-[#eef2f4] bg-[#f7f9fa] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#344b57] text-white font-semibold text-xs hover:bg-[#253640] transition-colors cursor-pointer"
          >
            Rozumiem, wróć do symulacji
          </button>
        </div>
      </div>
    </div>
  );
};
