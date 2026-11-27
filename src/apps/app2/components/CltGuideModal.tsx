import React from 'react';
import { MathFormula } from '../../../components/MathFormula';
import { X, BookOpen, CheckCircle2, TrendingUp, Lightbulb, HelpCircle, Layers } from 'lucide-react';

interface CltGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CltGuideModal: React.FC<CltGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1f2d35]/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white rounded-xl border border-[#cfd8dd] border-t-2 border-t-[#ef9421] max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col text-[#344b57]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-[#e2e7ea] flex items-center justify-between sticky top-0 bg-[#f4f6f7]/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#344b57] text-[#ef9421] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 id="guide-modal-title" className="text-base sm:text-lg font-bold text-[#1f2d35] tracking-tight">
                Przewodnik dydaktyczny: Centralne Twierdzenie Graniczne (CTG)
              </h2>
              <p className="text-xs text-[#5a6c77]">
                Podstawy metodologii i statystyki • Uniwersytet SWPS • Jakub Traczyk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6d7b83] hover:text-[#1f2d35] hover:bg-[#e8edf0] transition-colors cursor-pointer"
            aria-label="Zamknij okno przewodnika"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 sm:p-6 space-y-6 text-sm leading-relaxed">
          {/* Section 1: Czym jest CTG? */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-[#ef9421]" />
              1. Czym jest Centralne Twierdzenie Graniczne?
            </h3>
            <p className="text-[#455a66]">
              Centralne Twierdzenie Graniczne (ang. <em>Central Limit Theorem</em>, CTG) to jeden z najważniejszych filarów całej statystyki wnioskowania.
              Mówi ono, że jeśli pobieramy niezależne próby losowe o liczebności <MathFormula math="n" /> z <strong>dowolnej populacji</strong> o skończonej średniej <MathFormula math="\mu" /> i odchyleniu standardowym <MathFormula math="\sigma" />, to rozkład średnich z tych prób (<MathFormula math="\bar{x}" />) przy rosnącym <MathFormula math="n" /> dąży do <strong>rozkładu normalnego</strong>:
            </p>
            <div className="p-3 bg-[#fef5e7] border border-[#f4cc92] rounded-xl text-center text-[#9a5508]">
              <MathFormula
                displayMode
                math="\bar{x} \sim \mathcal{N}\!\left(\mu,\; \frac{\sigma^2}{n}\right) = \mathcal{N}\!\left(\mu,\; SE^2\right)"
              />
            </div>
          </div>

          {/* Section 2: Dwie kluczowe własności */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2a7b6f]" />
              2. Dwie kluczowe konsekwencje twierdzenia
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#f4f6f7] border border-[#cfd8dd] space-y-1.5">
                <h4 className="font-bold text-[#1f2d35] text-xs">A. Średnia ze średnich równa się średniej populacji</h4>
                <p className="text-xs text-[#455a66]">
                  Wartość oczekiwana średniej z próby jest dokładnie równa średniej populacyjnej (<em>estymator nieobciążony</em>):
                </p>
                <div className="p-1.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35]">
                  <MathFormula displayMode math="E(\bar{x}) = \mu" />
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#f4f6f7] border border-[#cfd8dd] space-y-1.5">
                <h4 className="font-bold text-[#1f2d35] text-xs">B. Zmienność średnich maleje z pierwiastkiem z <MathFormula math="n" /></h4>
                <p className="text-xs text-[#455a66]">
                  Rozrzut średnich jest <MathFormula math="\sqrt{n}" /> razy mniejszy niż rozrzut pojedynczych wyników w populacji:
                </p>
                <div className="p-1.5 rounded-lg bg-white border border-[#dfe5e8] text-[#1f2d35]">
                  <MathFormula displayMode math="SE = \frac{\sigma}{\sqrt{n}}" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Błąd standardowy średniej (SE) */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#344b57]" />
              3. Błąd standardowy średniej (Standard Error, <MathFormula math="SE" />)
            </h3>
            <p className="text-[#455a66]">
              Częstym błędem studentów jest mylenie odchylenia standardowego (<MathFormula math="\sigma" />) z błędem standardowym (<MathFormula math="SE" />):
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#455a66]">
              <li>
                <strong>Odchylenie standardowe (<MathFormula math="\sigma" /> lub <MathFormula math="s" />):</strong> mierzy zmienność <em>pojedynczych obserwacji</em> osób/obiektów wokół średniej.
              </li>
              <li>
                <strong>Błąd standardowy (<MathFormula math="SE" />):</strong> mierzy zmienność <em>samej średniej</em> między różnymi badaniami (próbami). Określa precyzję, z jaką średnia z próby estymuje prawdziwą średnią populacji.
              </li>
              <li>
                <strong>Zależność pierwiastkowa (Prawo malejących przychodów):</strong> Aby zmniejszyć błąd pomiaru o połowę (2x), musisz zwiększyć liczebność próby <strong>4-krotnie</strong> (bo <MathFormula math="\sqrt{4} = 2" />).
              </li>
            </ul>
          </div>

          {/* Section 4: Dlaczego rozkład wyjściowy nie musi być normalny? */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#2a7b6f]" />
              4. Dlaczego CTG działa dla dowolnej populacji?
            </h3>
            <p className="text-[#455a66]">
              W tej aplikacji możesz wybrać populację skośną, płaską (jednostajną) lub dwumodalną.
              Zauważ, co dzieje się, gdy n = 30:
            </p>
            <p className="text-[#344b57] text-xs bg-[#ecf7f4] p-3 rounded-xl border border-[#84c5ba]">
              Gdy losujesz 30 osób, niezwykle rzadko zdarza się, aby wszyscy mieli skrajnie wysokie lub skrajnie niskie wyniki. Wyniki wysokie i niskie w pojedynczej próbie <strong>wzajemnie się znoszą i uśredniają</strong> w okolicach centrum! W efekcie średnie zawsze tworzą symetryczny dzwon Gaussa.
            </p>
          </div>

          {/* Section 5: Dlaczego magiczna liczba to n ≥ 30? */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#1f2d35] flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#344b57]" />
              5. Dlaczego w podręcznikach powtarza się <MathFormula math="n \ge 30" />?
            </h3>
            <p className="text-[#455a66] text-xs">
              Dla większości rozkładów spotykanych w psychologii i naukach społecznych (nawet z umiarkowaną skośnością) próba o wielkości <MathFormula math="n \ge 30" /> wystarcza, aby rozkład średniej z próby był praktycznie nieodróżnialny od idealnego rozkładu normalnego. Umożliwia to bezpieczne stosowanie testów parametrycznych (np. testu t-Studenta, analizy wariancji ANOVA) oraz konstruowanie przedziałów ufności.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-[#e2e7ea] bg-[#f4f6f7] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#344b57] text-white font-semibold text-xs hover:bg-[#253640] transition-colors cursor-pointer"
          >
            Rozumiem, wróć do symulacji
          </button>
        </div>
      </div>
    </div>
  );
};
