/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BarChart2, Activity, LineChart, GitCommit, Scale, GitCompare, LucideIcon } from 'lucide-react';
import { AppTab } from '../types/appTab';

interface TabBarProps {
  tabs: AppTab[];
  activeTabNumber: number;
  onSelectTab: (tabNumber: 1 | 2 | 3 | 4 | 5 | 6) => void;
}

const iconMap: Record<string, LucideIcon> = {
  BarChart2,
  Activity,
  LineChart,
  GitCommit,
  Scale,
  GitCompare,
};

export const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTabNumber,
  onSelectTab,
}) => {
  return (
    <div className="bg-white border-t border-[#e2e7ea]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 py-2">
          {tabs.map((tab) => {
            const isActive = tab.tabNumber === activeTabNumber;
            const Icon = iconMap[tab.iconName] || BarChart2;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.tabNumber as 1 | 2 | 3 | 4 | 5 | 6)}
                className={`relative flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3 py-2 rounded-xl text-left transition-colors border min-h-[44px] cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef9421] ${
                  isActive
                    ? 'bg-[#344b57] text-white border-[#253640] shadow-xs ring-1 ring-[#ef9421]/60'
                    : 'bg-[#f4f6f7] text-[#344b57] border-[#cfd8dd] hover:bg-[#e8edf0]'
                }`}
              >
                {/* Number Badge */}
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono font-bold tabular-nums shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#ef9421] text-white'
                      : 'bg-white text-[#5a6c77] border border-[#dfe5e8]'
                  }`}
                >
                  {tab.tabNumber}
                </div>

                {/* Tab Title */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#f4cc92]' : 'text-[#6d7b83]'
                      }`}
                    />
                    <span
                      className={`text-xs truncate ${
                        isActive ? 'font-bold text-white' : 'font-semibold text-[#344b57]'
                      }`}
                    >
                      {tab.shortName}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
