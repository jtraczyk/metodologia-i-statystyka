/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MathFormula } from '../../../components/MathFormula';
import { X, BookOpen, CheckCircle, AlertTriangle, HelpCircle, Zap } from 'lucide-react';

interface StatsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StatsGuideModal: React.FC<StatsGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f2d35]/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] shadow-2xl flex flex-col overflow-hidden border border-[#cfd8dd]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#dfe5e8] border-t-2 border-t-[#ef9421] flex items-center justify-between bg-[#f4f6f7]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#344b57] text-[#ef9421] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1f2d35]">
                Przewodnik: Testowanie dwóch średnich, błędy I i II rodzaju oraz moc testu
              </h2>
              <p className="text-xs text-[#6d7b83]">
                Fundamenty wnioskowania statystycznego w badaniach psychologicznych
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6d7b83] hover:text-[#1f2d35] hover:bg-[#e8edf0] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs sm:text-sm text-[#455a66] leading-relaxed">
          {/* Section 1: Dwa rozkłady teoretyczne */}
          <div>
            <h3 className="font-bold text-[#1f2d35] text-sm mb-1.5 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#344b57] text-white flex items-center justify-center text-xs font-mono">1</span>
              Dwa rozkłady teoretyczne: <MathFormula math="H_0" /> vs <MathFormula math="H_1" />
            </h3>
            <p>
              Wnioskowanie statystyczne polega na porównaniu dwóch konkurencyjnych modeli:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-2">
              <li>
                <strong className="text-[#52525b]">Rozkład przy <MathFormula math="H_0" /> (jasnoszary):</strong> zakłada, że w populacji
                nie ma różnicy między grupami (<MathFormula math="\mu_1 = \mu_2" />). Rozkład statystyki testowej jest wycentrowany w zerze (<MathFormula math="\delta = 0" />).
              </li>
              <li>
                <strong className="text-[#27272a]">Rozkład przy <MathFormula math="H_1" /> (ciemnoszary):</strong> zakłada, że rzeczywista różnica
                istnieje (<MathFormula math="d = \frac{\mu_2 - \mu_1}{\sigma}" />). Rozkład jest przesunięty o parametr niecentralności <MathFormula math="\delta = d\sqrt{\frac{n}{2}}" />, gdzie <MathFormula math="d" /> to wielkość efektu Cohena, a <MathFormula math="n" /> to liczebność grupy.
              </li>
            </ul>
            <div className="mt-2.5 p-2.5 rounded-lg bg-[#f4f6f7] border border-[#cfd8dd] text-[#1f2d35]">
              <MathFormula
                displayMode
                math="d = \frac{\mu_2 - \mu_1}{\sigma}, \qquad \delta = d\sqrt{\frac{n}{2}}, \qquad df = 2n - 2"
              />
            </div>
          </div>

          {/* Section 2: Błąd I rodzaju (α) */}
          <div className="p-3.5 rounded-xl bg-[#fef2f2] border border-[#fca5a5]">
            <h3 className="font-bold text-[#b91c1c] text-sm mb-1 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-[#dc2626]" />
              Błąd I rodzaju (α) – Fałszywy alarm
            </h3>
            <p className="text-[#7f1d1d] text-xs sm:text-sm">
              Popełniamy go, gdy <strong className="font-bold">odrzucamy hipotezę zerową, która w rzeczywistości jest prawdziwa</strong>.
              Uznajemy, że terapia lub manipulacja eksperymentalna działa, chociaż efekt był jedynie dziełem przypadku.
              Prawdopodobieństwo tego błędu jest ściśle kontrolowane przez badacza (najczęściej przyjmuje się <strong>α = 0.05</strong>, czyli 5% ryzyka).
            </p>
          </div>

          {/* Section 3: Błąd II rodzaju (β) i Moc testu (1 - β) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#fef5e7] border border-[#f4cc92]">
              <h4 className="font-bold text-[#9a5508] text-sm mb-1">
                Błąd II rodzaju (β) – Przeoczenie
              </h4>
              <p className="text-[#7c4306] text-xs">
                Polega na <strong>braku odrzucenia H₀, mimo że efekt w populacji rzeczywiście istnieje</strong> (H₁ jest prawdziwa).
                Badacz nie wykrywa istniejącego zjawiska z powodu zbyt małej próby lub małej wielkości efektu.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#ecf7f4] border border-[#84c5ba]">
              <h4 className="font-bold text-[#1f5e54] text-sm mb-1 flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-[#2a7b6f]" />
                Moc testu (1 - β) – Trafna detekcja
              </h4>
              <p className="text-[#15453d] text-xs">
                To prawdopodobieństwo, że badanie <strong>poprawnie wykryje rzeczywisty efekt</strong>. W psychologii standardem
                jest dążenie do mocy na poziomie co najmniej <strong className="font-bold">80% (0.80)</strong> lub wyższej.
              </p>
            </div>
          </div>

          {/* Section 4: Wielkość efektu d Cohena */}
          <div>
            <h3 className="font-bold text-[#1f2d35] text-sm mb-1.5 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#344b57] text-white flex items-center justify-center text-xs font-mono">2</span>
              Wielkość efektu (d Cohena) vs Liczebność próby (N)
            </h3>
            <p>
              Moc testu zależy od trzech wzajemnie powiązanych czynników:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
              <div className="p-2.5 rounded-lg bg-[#f4f6f7] border border-[#dfe5e8]">
                <div className="font-bold text-[#1f2d35]">1. Liczebność próby (N)</div>
                <div className="text-[11px] text-[#6d7b83]">Im większe N, tym mniejszy błąd standardowy (SE) i wyższa moc testu.</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#f4f6f7] border border-[#dfe5e8]">
                <div className="font-bold text-[#1f2d35]">2. Wielkość efektu (d)</div>
                <div className="text-[11px] text-[#6d7b83]">Im silniejszy efekt w populacji, tym dalej rozkład H₁ odsuwa się od H₀.</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#f4f6f7] border border-[#dfe5e8]">
                <div className="font-bold text-[#1f2d35]">3. Poziom istotności (α)</div>
                <div className="text-[11px] text-[#6d7b83]">Bardziej rygorystyczne α (np. 0.01) obniża moc testu i zwiększa ryzyko błędu β.</div>
              </div>
            </div>
          </div>

          {/* Section 5: Test t vs Test z */}
          <div>
            <h3 className="font-bold text-[#1f2d35] text-sm mb-1.5 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#344b57] text-white flex items-center justify-center text-xs font-mono">3</span>
              Różnica między testem <MathFormula math="t" /> a testem <MathFormula math="z" />
            </h3>
            <p>
              <strong className="text-[#1f2d35]">Test <MathFormula math="z" />:</strong> stosujemy przy znanym odchyleniu standardowym populacji (<MathFormula math="\sigma" />) lub w bardzo dużych próbach. Rozkład statystyki jest idealnie normalny <MathFormula math="\mathcal{N}(0, 1)" />.<br />
              <strong className="text-[#1f2d35]">Test <MathFormula math="t" />-Studenta:</strong> stosujemy, gdy odchylenie standardowe populacji jest nieznane i musimy je oszacować z próby empirycznej (<MathFormula math="s" />).
              Przy małych liczebnościach (małe stopnie swobody <MathFormula math="df" />) rozkład <MathFormula math="t" /> ma „grubsze ogony”, co oznacza, że wartości krytyczne są bardziej oddalone od zera, a moc jest nieco niższa niż w teście <MathFormula math="z" />.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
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
