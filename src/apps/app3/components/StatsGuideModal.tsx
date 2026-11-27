import React, { useState } from 'react';
import { MathFormula } from '../../../components/MathFormula';
import { X, BookOpen, GraduationCap, CheckCircle2, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';

interface StatsGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StatsGuideModal: React.FC<StatsGuideModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'concepts' | 'skewness' | 'kurtosis' | 'empirical' | 'zscore'>('concepts');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1f2d35]/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#cfd8dd] border-t-2 border-t-[#ef9421]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
      >
        {/* Header */}
        <div className="px-6 py-4.5 bg-[#344b57] text-white flex items-center justify-between border-b border-[#253640] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#253640] text-[#ef9421] flex items-center justify-center border border-[#ef9421]/30">
              <GraduationCap className="w-5 h-5 text-[#ef9421]" />
            </div>
            <div>
              <h2 id="guide-title" className="text-base sm:text-lg font-bold tracking-tight text-white">
                Przewodnik: Rozkład normalny, skośność i kurtoza
              </h2>
              <p className="text-xs text-[#cfd8dd]">
                Podstawy metodologii i statystyki • Uniwersytet SWPS • autor: Jakub Traczyk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#cfd8dd] hover:text-white hover:bg-[#253640] transition-colors cursor-pointer"
            aria-label="Zamknij"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#e2e7ea] bg-[#f4f6f7] px-6 gap-2 pt-2 text-xs font-semibold overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('concepts')}
            className={`pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'concepts'
                ? 'border-[#344b57] text-[#1f2d35] font-bold'
                : 'border-transparent text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            1. Rozkład Gaussa
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('skewness')}
            className={`pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'skewness'
                ? 'border-[#ef9421] text-[#9a5508] font-bold'
                : 'border-transparent text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            2. Skośność (M, Mdn, Mo)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kurtosis')}
            className={`pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'kurtosis'
                ? 'border-[#2a7b6f] text-[#1f5e54] font-bold'
                : 'border-transparent text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            3. Kurtoza
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('zscore')}
            className={`pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'zscore'
                ? 'border-[#2563eb] text-[#1e3a8a] font-bold'
                : 'border-transparent text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            4. Standaryzacja Z i P
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('empirical')}
            className={`pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'empirical'
                ? 'border-[#2a7b6f] text-[#15453d] font-bold'
                : 'border-transparent text-[#5a6c77] hover:text-[#1f2d35]'
            }`}
          >
            5. Próba empiryczna (N)
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-[#455a66] leading-relaxed">
          {activeTab === 'concepts' && (
            <div className="space-y-5">
              <div className="bg-[#f4f6f7] border border-[#cfd8dd] rounded-xl p-4 text-[#1f2d35] space-y-2">
                <h3 className="font-bold text-base text-[#1f2d35] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#ef9421]" />
                  Czym jest rozkład normalny?
                </h3>
                <p className="text-xs sm:text-sm text-[#455a66]">
                  Rozkład normalny (zwany również <strong>krzywą Gaussa</strong>) to najważniejszy rozkład prawdopodobieństwa w psychologii, biologii i naukach społecznych. Opisuje zjawiska, na które wpływa wiele drobnych, niezależnych czynników losowych (zgodnie z Centralnym Twierdzeniem Granicznym).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-[#cfd8dd] bg-[#f7f9fa] space-y-2">
                  <h4 className="font-bold text-[#1f2d35] text-sm flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#2a7b6f] inline-block"></span>
                    Średnia (<MathFormula math="\mu" />) — parametr położenia
                  </h4>
                  <p className="text-xs text-[#455a66]">
                    Określa środek symetrii rozkładu na osi poziomej. Zmiana średniej przesuwa cały dzwon w lewo lub w prawo, nie zmieniając jego kształtu ani rozpiętości.
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-[#cfd8dd] bg-[#f7f9fa] space-y-2">
                  <h4 className="font-bold text-[#1f2d35] text-sm flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#344b57] inline-block"></span>
                    Odchylenie standardowe (<MathFormula math="\sigma" />) — parametr rozproszenia
                  </h4>
                  <p className="text-xs text-[#455a66]">
                    Decyduje o szerokości i spłaszczeniu krzywej. Małe <MathFormula math="\sigma" /> daje dzwon wąski i wysoki (duża koncentracja), a duże <MathFormula math="\sigma" /> daje dzwon szeroki i spłaszczony (duża zmienność wyników).
                  </p>
                </div>
              </div>

              {/* 3-sigma rule */}
              <div className="border border-[#cfd8dd] rounded-xl p-4 bg-white space-y-2">
                <h4 className="font-bold text-[#1f2d35] text-sm">Reguła trzech sigm (68 – 95 – 99.7)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-center">
                  <div className="bg-[#f4f6f7] border border-[#cfd8dd] rounded-lg p-2.5">
                    <div className="font-mono font-bold text-[#344b57] text-base">68.27%</div>
                    <div className="text-xs text-[#455a66] font-medium">
                      przedział <MathFormula math="[\mu - 1\sigma,\; \mu + 1\sigma]" />
                    </div>
                  </div>
                  <div className="bg-[#fef5e7] border border-[#f4cc92] rounded-lg p-2.5">
                    <div className="font-mono font-bold text-[#9a5508] text-base">95.45%</div>
                    <div className="text-xs text-[#7c4306] font-medium">
                      przedział <MathFormula math="[\mu - 2\sigma,\; \mu + 2\sigma]" />
                    </div>
                  </div>
                  <div className="bg-[#ecf7f4] border border-[#84c5ba] rounded-lg p-2.5">
                    <div className="font-mono font-bold text-[#15453d] text-base">99.73%</div>
                    <div className="text-xs text-[#1f5e54] font-medium">
                      przedział <MathFormula math="[\mu - 3\sigma,\; \mu + 3\sigma]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'skewness' && (
            <div className="space-y-5">
              <div className="bg-[#fef5e7] border border-[#f4cc92] rounded-xl p-4 text-[#7c4306] space-y-2">
                <h3 className="font-bold text-base text-[#7c4306]">
                  Skośność (asymetria) i relacja: Średnia vs Mediana vs Dominanta
                </h3>
                <p className="text-xs sm:text-sm text-[#7c4306]">
                  Skośność (współczynnik asymetrii γ₁) mierzy brak symetrii rozkładu wokół średniej. Gdy rozkład staje się skośny, trzy klasyczne miary tendencji centralnej przestają być równe i rozsuwają się w ściśle określonym porządku!
                </p>
              </div>

              <div className="space-y-4">
                {/* Symmetric */}
                <div className="border border-[#84c5ba] rounded-xl p-3.5 bg-[#ecf7f4]">
                  <div className="flex items-center justify-between font-bold text-[#15453d] text-sm">
                    <span>1. Rozkład symetryczny (γ₁ = 0)</span>
                    <span className="font-mono text-xs bg-white text-[#1f5e54] border border-[#84c5ba] px-2 py-0.5 rounded">
                      Dominanta = Mediana = Średnia
                    </span>
                  </div>
                  <p className="text-xs text-[#15453d] mt-1">
                    W rozkładzie symetrycznym punkt najwyższej częstości (dominanta), wartość dzieląca próbę na pół (mediana) oraz środek ciężkości (średnia arytmetyczna) leżą dokładnie w tym samym punkcie.
                  </p>
                </div>

                {/* Positive skew */}
                <div className="border border-[#f4cc92] rounded-xl p-3.5 bg-[#fef5e7]">
                  <div className="flex items-center justify-between font-bold text-[#7c4306] text-sm">
                    <span>2. Asymetria prawostronna / dodatnia (γ₁ &gt; 0)</span>
                    <span className="font-mono text-xs bg-white text-[#9a5508] border border-[#f4cc92] px-2 py-0.5 rounded">
                      Dominanta &lt; Mediana &lt; Średnia
                    </span>
                  </div>
                  <p className="text-xs text-[#7c4306] mt-1">
                    Prawy ogon jest wydłużony (występują nieliczne, bardzo wysokie wartości skrajne, np. dochody w społeczeństwie czy czas reakcji). Te wysokie wartości „ciągną” średnią arytmetyczną mocno w prawo. Mediana przesuwa się mniej, a dominanta pozostaje na szczycie po lewej stronie.
                  </p>
                </div>

                {/* Negative skew */}
                <div className="border border-[#93c5fd] rounded-xl p-3.5 bg-[#eff6ff]">
                  <div className="flex items-center justify-between font-bold text-[#1e3a8a] text-sm">
                    <span>3. Asymetria lewostronna / ujemna (γ₁ &lt; 0)</span>
                    <span className="font-mono text-xs bg-white text-[#1e40af] border border-[#93c5fd] px-2 py-0.5 rounded">
                      Średnia &lt; Mediana &lt; Dominanta
                    </span>
                  </div>
                  <p className="text-xs text-[#1e3a8a] mt-1">
                    Lewy ogon jest wydłużony (nieliczne niskie wyniki, np. bardzo łatwy egzamin, w którym większość osób ma max punktów, a tylko nieliczni oblali). Średnia jest zaniżona przez ogon lewy. Mediana jest wyższa, a dominanta najwyższa.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-[#f4f6f7] border border-[#cfd8dd] rounded-lg text-xs text-[#344b57]">
                <strong>Zasada wyboru miary:</strong> W rozkładach silnie skośnych to <em>mediana</em> (nie średnia) jest najbardziej odporną miarą „przeciętnego” wyniku, ponieważ nie jest wrażliwa na obserwacje odstające w wydłużonym ogonie.
              </div>
            </div>
          )}

          {activeTab === 'kurtosis' && (
            <div className="space-y-5">
              <div className="bg-[#f4f6f7] border border-[#cfd8dd] rounded-xl p-4 text-[#1f2d35] space-y-2">
                <h3 className="font-bold text-base text-[#1f2d35]">
                  Kurtoza (γ₂) — koncentracja i grubość ogonów
                </h3>
                <p className="text-xs sm:text-sm text-[#455a66]">
                  Kurtoza określa stopień skupienia wartości wokół średniej w porównaniu ze standardowym rozkładem normalnym oraz grubość tzw. ogonów rozkładu (prawdopodobieństwo wystąpienia wartości skrajnych). Dla wzorcowego rozkładu normalnego kurtoza wynosi dokładnie <strong>γ₂ = 0</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="border border-[#cfd8dd] rounded-xl p-3 bg-[#f4f6f7] space-y-1.5">
                  <span className="font-bold text-[#1f2d35] text-sm block">Platykurtyczny (γ₂ &lt; 0)</span>
                  <span className="text-[#344b57] font-medium">Rozkład spłaszczony</span>
                  <p className="text-[#455a66]">
                    Wierzchołek krzywej jest bardziej płaski niż w rozkładzie Gaussa. Mniej wartości skupia się w centrum, a ogony są cienkie (mało wartości skrajnych).
                  </p>
                </div>

                <div className="border border-[#84c5ba] rounded-xl p-3 bg-[#ecf7f4] space-y-1.5">
                  <span className="font-bold text-[#15453d] text-sm block">Mezokurtyczny (γ₂ = 0)</span>
                  <span className="text-[#1f5e54] font-medium">Rozkład normalny</span>
                  <p className="text-[#15453d]">
                    Wzorcowa krzywa Gaussa (kurtoza γ₂ = 0). Optymalny balans między wierzchołkiem a ogonami.
                  </p>
                </div>

                <div className="border border-[#f4cc92] rounded-xl p-3 bg-[#fef5e7] space-y-1.5">
                  <span className="font-bold text-[#7c4306] text-sm block">Leptokurtyczny (γ₂ &gt; 0)</span>
                  <span className="text-[#9a5508] font-medium">Rozkład wysmukły</span>
                  <p className="text-[#7c4306]">
                    Ostro zakończony, wysoki szczyt (silna koncentracja w centrum) oraz grube ogony (<em>fat tails</em>) — wyższe prawdopodobieństwo skrajnych zjawisk niż przewiduje rozkład normalny.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'zscore' && (
            <div className="space-y-5">
              <div className="bg-[#eff6ff] border border-[#93c5fd] rounded-xl p-4 text-[#1e3a8a] space-y-2">
                <h3 className="font-bold text-base text-[#1e3a8a] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2563eb]" />
                  Standaryzacja <MathFormula math="Z" /> i pole prawdopodobieństwa <MathFormula math="P" />
                </h3>
                <p className="text-xs sm:text-sm text-[#1e40af]">
                  Standaryzacja przekształca dowolny rozkład normalny o średniej <MathFormula math="\mu" /> i odchyleniu standardowym <MathFormula math="\sigma" /> w <strong>standardowy rozkład normalny <MathFormula math="Z \sim \mathcal{N}(0, 1)" /></strong>. Dzięki temu wyniki z różnych skal (np. punkty z testu wiedzy i IQ) stają się bezpośrednio porównywalne!
                </p>
              </div>

              <div className="border border-[#cfd8dd] rounded-xl p-4 bg-[#f4f6f7] space-y-2">
                <h4 className="font-bold text-[#1f2d35] text-sm">
                  Wzór na wartość <MathFormula math="z" /> (Z-score):
                </h4>
                <div className="p-3 bg-white border border-[#93c5fd] rounded-lg text-center text-[#1e3a8a]">
                  <MathFormula displayMode math="z = \frac{X - \mu}{\sigma}" />
                </div>
                <p className="text-xs text-[#455a66]">
                  Wartość <MathFormula math="z" /> informuje, o ile odchyleń standardowych (<MathFormula math="\sigma" />) dany wynik <MathFormula math="X" /> leży powyżej średniej (<MathFormula math="z > 0" />) lub poniżej średniej (<MathFormula math="z < 0" />). Wartość <MathFormula math="z = 0" /> oznacza wynik dokładnie równy średniej.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-[#93c5fd] bg-[#eff6ff] space-y-1">
                  <strong className="text-[#1e3a8a] block">
                    Dystrybuanta <MathFormula math="\Phi(z)" /> — Lewy ogon <MathFormula math="P(X \le x)" />
                  </strong>
                  <p className="text-[#455a66]">
                    Odsetek osób w populacji uzyskujących wynik równy lub niższy niż dany punkt (jest to tzw. <strong>percentyl</strong>). Np. <MathFormula math="z = 0" /> odpowiada 50. percentylowi.
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[#93c5fd] bg-[#eff6ff] space-y-1">
                  <strong className="text-[#1e3a8a] block">
                    Prawy ogon <MathFormula math="P(X \ge x) = 1 - \Phi(z)" />
                  </strong>
                  <p className="text-[#455a66]">
                    Odsetek osób przewyższających dany wynik. Przydatne przy określaniu progów selekcji, np. dla 5% najlepszych kandydatów.
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[#93c5fd] bg-[#eff6ff] space-y-1">
                  <strong className="text-[#1e3a8a] block">Wartości krytyczne w testowaniu hipotez</strong>
                  <p className="text-[#455a66]">
                    <MathFormula math="|z| \ge 1{,}96" /> odpowiada polu w ogonach równemu dokładnie <strong>5% (<MathFormula math="\alpha = 0{,}05" />)</strong> dla testu dwustronnego. <MathFormula math="|z| \ge 2{,}58" /> odpowiada <strong>1% (<MathFormula math="\alpha = 0{,}01" />)</strong>.
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[#93c5fd] bg-[#eff6ff] space-y-1">
                  <strong className="text-[#1e3a8a] block">Zablokowane osie a standaryzacja</strong>
                  <p className="text-[#455a66]">
                    Przełącznik „Osie: Stałe” blokuje współrzędne wykresu, dzięki czemu widać, że zmiana średniej rzeczywiście przesuwa całą populację, a zmiana SD spłaszcza lub zawęża krzywą.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'empirical' && (
            <div className="space-y-5">
              <div className="bg-[#ecf7f4] border border-[#84c5ba] rounded-xl p-4 text-[#15453d] space-y-2">
                <h3 className="font-bold text-base text-[#15453d]">
                  Rozkład teoretyczny a próba empiryczna (histogram)
                </h3>
                <p className="text-xs sm:text-sm text-[#1f5e54]">
                  W badaniach naukowych rzadko badamy całą nieskończoną populację — pobieramy <strong>próbę losową o liczebności N</strong>. Zobacz, jak wielkość próby wpływa na dopasowanie histogramu empirycznego do gładkiej krzywej teoretycznej.
                </p>
              </div>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex items-start gap-2.5 p-3 rounded-lg border border-[#cfd8dd] bg-[#f4f6f7]">
                  <CheckCircle2 className="w-4 h-4 text-[#2a7b6f] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1f2d35]">Prawo Wielkich Liczb:</strong> W małej próbie (np. <em>N</em> = 50) histogram ma postrzępiony kształt, a średnia z próby <em>M</em> może różnić się od teoretycznej <em>μ</em>. Wraz ze wzrostem <em>N</em> (np. <em>N</em> = 1000) histogram idealnie wypełnia profil krzywej teoretycznej!
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-lg border border-[#cfd8dd] bg-[#f4f6f7]">
                  <CheckCircle2 className="w-4 h-4 text-[#2a7b6f] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1f2d35]">Normalizacja gęstości:</strong> Wysokość słupków histogramu w aplikacji nie oznacza zwykłej liczby osób, lecz <em>gęstość prawdopodobieństwa</em>. Dzięki temu pole powierzchni wszystkich słupków wynosi dokładnie 1.0 — tak samo jak pole pod krzywą teoretyczną.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#f4f6f7] border-t border-[#e2e7ea] flex items-center justify-between shrink-0">
          <span className="text-xs text-[#5a6c77]">
            Materiały dydaktyczne dla studentów psychologii i nauk społecznych
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#344b57] hover:bg-[#253640] text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Rozumiem, wróć do analizy
          </button>
        </div>
      </div>
    </div>
  );
};
