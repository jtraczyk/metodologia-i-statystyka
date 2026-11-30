/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { APPS_DATA } from './data/defaultTabs';
import { TabBar } from './components/TabBar';
import App1 from './apps/app1/App';
import App2 from './apps/app2/App';
import App3 from './apps/app3/App';
import App4 from './apps/app4/App';
import App5 from './apps/app5/App';
import App6 from './apps/app6/App';
import App7 from './apps/app7/App';

export default function App() {
  const [activeTabNumber, setActiveTabNumber] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(1);

  return (
    <div className="min-h-screen bg-[#f7f7f7] flex flex-col font-sans text-[#344b57] selection:bg-[#ef9421] selection:text-white">
      {/* Top Header Bar with CRIDM Amber Accent Stripe */}
      <header className="bg-white border-t-2 border-t-[#ef9421] border-b border-[#dfe5e8] sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-13">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center shrink-0">
                <img
                  src="https://cridm.edu.pl/wp-content/uploads/2019/05/logo-02.png"
                  alt="CRIDM Logo"
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2.5 min-w-0">
                <h1 className="font-bold text-[#344b57] text-sm sm:text-base tracking-tight truncate">
                  Metodologia badań psychologicznych i statystyka
                </h1>
                <span className="text-xs text-[#6d7b83] font-medium hidden sm:inline whitespace-nowrap">
                  Autor: Jakub Traczyk · Uniwersytet SWPS
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 5 Tabs Bar */}
        <TabBar
          tabs={APPS_DATA}
          activeTabNumber={activeTabNumber}
          onSelectTab={(num) => setActiveTabNumber(num)}
        />
      </header>

      {/* Main Selected Content */}
      <main className="flex-1 w-full">
        {activeTabNumber === 1 && <App1 />}
        {activeTabNumber === 2 && <App2 />}
        {activeTabNumber === 3 && <App3 />}
        {activeTabNumber === 4 && <App4 />}
        {activeTabNumber === 5 && <App5 />}
        {activeTabNumber === 6 && <App6 />}
        {activeTabNumber === 7 && <App7 />}
      </main>

      {/* Clean CRIDM Academic Footer */}
      <footer className="bg-white border-t border-[#dfe5e8] py-3 text-xs text-[#6d7b83] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-center sm:text-left">
            <span>
              <strong className="font-semibold text-[#344b57]">Metodologia badań psychologicznych i statystyka</strong> · Uniwersytet SWPS · dr hab. Jakub Traczyk, prof. USWPS
            </span>
            <span className="hidden sm:inline text-[#cfd8dd]" aria-hidden="true">·</span>
            <span className="text-[#85868c]">
              Ostatnia aktualizacja: 30 listopada 2026 r.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://cridm.edu.pl"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-[#344b57] hover:text-[#e28b1f] transition-colors group"
              title="Centrum Badań nad Poprawą Podejmowania Decyzji (CRIDM)"
            >
              <img
                src="https://cridm.edu.pl/wp-content/uploads/2019/05/logo-02.png"
                alt="CRIDM Logo"
                referrerPolicy="no-referrer"
                className="h-6 w-auto object-contain opacity-95 group-hover:opacity-100 transition-opacity"
                loading="lazy"
              />
              <span className="font-semibold group-hover:underline">
                www.cridm.edu.pl
              </span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
