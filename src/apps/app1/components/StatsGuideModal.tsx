import React from 'react';
import { MathFormula } from '../../../components/MathFormula';
import { X, BookOpen, Layers, CheckCircle2 } from 'lucide-react';

interface StatsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StatsGuideModal: React.FC<StatsGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1f2d35]/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-[#cfd8dd] w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#dfe5e8] border-t-2 border-t-[#ef9421] flex items-center justify-between bg-[#f4f6f7]">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#344b57]" />
            <div>
              <h3 className="text-base font-bold text-[#1f2d35]">
                Przewodnik dydaktyczny: Statystyka opisowa
              </h3>
              <p className="text-xs text-[#6d7b83]">
                Wykresy skrzynkowe (box plot), wykresy wiolinowe i punkty z szumem losowym
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6d7b83] hover:text-[#1f2d35] hover:bg-[#e8edf0] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-[#455a66] leading-relaxed">
          {/* Section 1: Box Plot Anatomy */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#1f2d35] text-sm">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#344b57]" />
              <span>Wykres skrzynkowy (Tukey, 1977)</span>
            </div>
            <p>
              Wykres skrzynkowy podsumowuje rozkład ciągły za pomocą <strong>pięciu liczb Tukeya</strong>:
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
              <li className="p-2.5 rounded-md bg-[#f4f6f7] border border-[#dfe5e8]">
                <span className="font-bold text-[#1f2d35]">Mediana (<MathFormula math="Q_2" />):</span> Wartość środkowa (50. percentyl) dzieląca uporządkowany zbiór na dwie równe części.
              </li>
              <li className="p-2.5 rounded-md bg-[#f4f6f7] border border-[#dfe5e8]">
                <span className="font-bold text-[#1f2d35]">Skrzynka (<MathFormula math="\text{IQR} = Q_3 - Q_1" />):</span> Obejmuje zakres od <MathFormula math="Q_1" /> (25%) do <MathFormula math="Q_3" /> (75%), zawierając środkowe 50% obserwacji.
              </li>
              <li className="p-2.5 rounded-md bg-[#f4f6f7] border border-[#dfe5e8]">
                <span className="font-bold text-[#1f2d35]">Wąsy Tukeya:</span> Sięgają do najbardziej skrajnych obserwacji wewnątrz przedziału <MathFormula math="[Q_1 - 1{,}5 \cdot \text{IQR},\; Q_3 + 1{,}5 \cdot \text{IQR}]" />.
              </li>
              <li className="p-2.5 rounded-md bg-[#fef2f2] border border-[#fca5a5] text-[#7f1d1d]">
                <span className="font-bold text-[#b91c1c]">Wartości odstające:</span> Punkty poza granicami <MathFormula math="Q_1 - 1{,}5 \cdot \text{IQR}" /> lub <MathFormula math="Q_3 + 1{,}5 \cdot \text{IQR}" />, zaznaczane indywidualnie.
              </li>
            </ul>
          </div>

          {/* Section 2: Why add Individual Points? */}
          <div className="space-y-2 pt-2 border-t border-[#e2e7ea]">
            <div className="flex items-center gap-2 font-bold text-[#1f2d35] text-sm">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#ef9421]" />
              <span>Warstwa 1: Punkty z szumem losowym (jitter)</span>
            </div>
            <p>
              Wykres skrzynkowy kompresuje setki obserwacji do 5 wskaźników sumarycznych. Nałożenie surowych punktów ujawnia:
            </p>
            <div className="flex items-start gap-2 bg-[#fef5e7] p-3 rounded-lg border border-[#f4cc92] text-[#7c4306]">
              <CheckCircle2 className="w-4 h-4 text-[#e28b1f] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#9a5508]">Liczebność próby i rzeczywiste zagęszczenie:</strong> Wykres skrzynkowy może wyglądać niemal identycznie przy N=100 jak i N=500. Warstwa punktów z szumem losowym pozwala studentom natychmiast dostrzec rzeczywistą gęstość obserwacji i skupiska danych.
              </div>
            </div>
          </div>

          {/* Section 3: Why add Violin Plots? */}
          <div className="space-y-2 pt-2 border-t border-[#e2e7ea]">
            <div className="flex items-center gap-2 font-bold text-[#1f2d35] text-sm">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#2a7b6f]" />
              <span>Warstwa 2: Wykresy wiolinowe</span>
            </div>
            <p>
              Wykresy wiolinowe łączą metryki wykresu skrzynkowego z symetrycznym zarysem gęstości prawdopodobieństwa.
            </p>
            <div className="flex items-start gap-2 bg-[#ecf7f4] p-3 rounded-lg border border-[#84c5ba] text-[#15453d]">
              <CheckCircle2 className="w-4 h-4 text-[#2a7b6f] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#1f5e54]">Problem multimodalności:</strong> Rozkład bimodalny (np. mieszanina dwóch podpopulacji) oraz rozkład jednostajny mogą generować zbliżone skrzynki na tradycyjnym wykresie skrzynkowym! Wykres wiolinowy odsłania kształt rozkładu, demaskując wiele wierzchołków i asymetrię.
              </div>
            </div>
          </div>

          {/* Section 4: Sample Mean vs Median */}
          <div className="space-y-2 pt-2 border-t border-[#e2e7ea]">
            <div className="flex items-center gap-2 font-bold text-[#1f2d35] text-sm">
              <span className="w-2.5 h-2.5 rotate-45 bg-[#dc2626] border border-[#991b1b]" />
              <span>
                Średnia (<MathFormula math="\mu / M" />) i odchylenie standardowe (<MathFormula math="\text{SD}" />) a Mediana
              </span>
            </div>
            <p>
              W idealnie symetrycznym rozkładzie normalnym średnia arytmetyczna i mediana pokrywają się. Przy asymetrii lub obecności silnych wartości odstających średnia jest „ciągnięta” w stronę ogona rozkładu, podczas gdy mediana pozostaje odporna.
            </p>
            <div className="p-2.5 rounded-lg bg-[#f4f6f7] border border-[#dfe5e8] text-[#1f2d35]">
              <MathFormula
                displayMode
                math="M = \frac{1}{N}\sum_{i=1}^{N} x_i, \qquad \text{SD} = \sqrt{\frac{\sum_{i=1}^{N}(x_i - M)^2}{N - 1}}"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#dfe5e8] bg-[#f4f6f7] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#344b57] hover:bg-[#253640] rounded-lg transition cursor-pointer"
          >
            Zamknij przewodnik
          </button>
        </div>
      </div>
    </div>
  );
};
