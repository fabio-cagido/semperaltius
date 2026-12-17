'use client';

import React from 'react';
import { BarChart3, Layers, UserCheck } from 'lucide-react';

export type DashboardTab = 'geral' | 'turmas' | 'individual';

interface TabsNavProps {
  activeTab: DashboardTab;
  setActiveTab: (tab: DashboardTab) => void;
}

const TABS: { id: DashboardTab; label: string; subtitle: string; icon: React.ReactNode }[] = [
  {
    id: 'geral',
    label: 'Cenário Geral',
    subtitle: 'Visão Institucional',
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    id: 'turmas',
    label: 'Análise por Turma & Habilidades',
    subtitle: 'Radar, Top/Bottom 5 & Heatmap',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'individual',
    label: 'Visão Individual do Aluno',
    subtitle: 'Apoio à Devolutiva & PDF',
    icon: <UserCheck className="w-4 h-4" />,
  },
];

export default function TabsNav({ activeTab, setActiveTab }: TabsNavProps) {
  return (
    <div className="bg-white border-b border-slate-200 shadow-sm no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex space-x-2 sm:space-x-6 overflow-x-auto" aria-label="Abas do Painel">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`group flex items-center gap-2.5 py-3.5 px-2 border-b-2 text-left transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-everest-blue text-everest-navy'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <span
                  className={`p-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-everest-blue/10 text-everest-blue'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                  }`}
                >
                  {tab.icon}
                </span>
                <div>
                  <div className="text-sm font-bold leading-tight">{tab.label}</div>
                  <div className="text-[11px] text-slate-400 font-medium">{tab.subtitle}</div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
