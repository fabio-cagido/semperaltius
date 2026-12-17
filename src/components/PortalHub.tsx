'use client';

import React from 'react';
import Link from 'next/link';
import { User } from '@/types/auth';
import {
  ArrowRight,
  Award,
  Baby,
  BarChart3,
  CheckCircle2,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface PortalHubProps {
  currentUser: User;
  onSelectAvaliacaoDocente: () => void;
  onLogout: () => void;
}

export default function PortalHub({
  currentUser,
  onSelectAvaliacaoDocente,
  onLogout,
}: PortalHubProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Top Institutional Header */}
      <header className="bg-everest-navy text-white shadow-xl border-b border-everest-dark/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <img
              src="/logo-everest.jpeg"
              alt="Colégio Everest Logo"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-white/30 shadow-md bg-white p-0.5"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] tracking-widest font-semibold uppercase text-blue-200 bg-white/10 px-2 py-0.5 rounded">
                  Rede de Colégios Semper Altius
                </span>
                <span className="text-[10px] tracking-widest font-bold uppercase text-amber-300 bg-amber-400/20 px-2 py-0.5 rounded border border-amber-300/30">
                  Portal Unificado 2026
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5">
                Central Executiva de Avaliações
              </h1>
              <p className="text-xs text-slate-300">
                Colégio Everest • Selecione o painel estratégico que deseja acessar
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <div className="text-right">
              <div className="text-xs font-semibold text-white leading-tight">
                {currentUser.name}
              </div>
              <div className="text-[11px] text-blue-200 flex items-center justify-end gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                {currentUser.unitLabel}
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Sair do sistema (Logout)"
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 hover:text-white transition-colors border border-red-500/30 text-xs font-semibold shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Selection Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col justify-center">
        <div className="mb-8 text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1E56A0] bg-blue-50 border border-blue-200 px-3 py-1 rounded-full mb-3">
            Acesso Direção &amp; Gestão
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F294A] tracking-tight">
            Escolha o módulo de análise
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Alterne livremente entre os instrumentos institucionais através do botão{' '}
            <strong className="text-[#0F294A]">Voltar ao Portal</strong> no cabeçalho superior.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {/* Card 1: Avaliação Institucional 360º */}
          <button
            type="button"
            onClick={onSelectAvaliacaoDocente}
            className="group text-left bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-[#1E56A0]/50 transition-all duration-200 overflow-hidden flex flex-col justify-between p-6 sm:p-8"
          >
            <div>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="w-14 h-14 rounded-xl bg-[#0F294A] text-white flex items-center justify-center shadow-md group-hover:bg-[#1E56A0] transition-colors">
                  <BarChart3 className="w-7 h-7" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-[#1E56A0] border border-blue-200">
                  Docente &amp; Gestão
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#0F294A] group-hover:text-[#1E56A0] transition-colors">
                Avaliação Institucional 360º
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Resultados consolidados da Avaliação Docente e Pedagógica 2026: comparativo de ciclos, análise 360º, gestão de especialistas, quesitos e relatórios individuais.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Escopo: {currentUser.role === 'admin' ? 'Curitiba & Rio de Janeiro' : currentUser.role === 'unit_curitiba' ? 'Unidade Curitiba' : 'Unidade Rio de Janeiro'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>8 visões analíticas e relatórios individuais para impressão</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between text-sm font-bold text-[#1E56A0]">
              <span>Acessar Avaliação 360º</span>
              <span className="w-8 h-8 rounded-full bg-blue-50 group-hover:bg-[#1E56A0] group-hover:text-white flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </button>

          {/* Card 2: Pautas Maturativas */}
          <Link
            href="/pautas"
            className="group text-left bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-[#B91C1C]/50 transition-all duration-200 overflow-hidden flex flex-col justify-between p-6 sm:p-8"
          >
            <div>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="w-14 h-14 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center shadow-md group-hover:bg-[#991B1B] transition-colors">
                  <Baby className="w-7 h-7" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-red-50 text-[#B91C1C] border border-red-200">
                  {currentUser.role === 'admin'
                    ? 'Educação Infantil • CWB & RJ'
                    : currentUser.role === 'unit_curitiba'
                    ? 'Educação Infantil • Curitiba'
                    : 'Educação Infantil • Rio de Janeiro'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-[#0F294A] group-hover:text-[#B91C1C] transition-colors">
                Pautas Maturativas
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {currentUser.role === 'unit_curitiba'
                  ? 'Acompanhamento do desenvolvimento infantil nas turmas de Kinder IV (K4AM, K4BM, K4ATT) e Kinder V (K5A, K5B, K5C) nos 4 campos maturativos da Rede Semper Altius.'
                  : currentUser.role === 'unit_rio'
                  ? 'Acompanhamento do desenvolvimento infantil nas turmas de Kinder IV (K4A, K4B) e Kinder V (K5A, K5B) nos 4 campos maturativos da Rede Semper Altius.'
                  : 'Acompanhamento do desenvolvimento infantil nas turmas de Kinder IV e Kinder V (Curitiba e Rio de Janeiro) nos 4 campos maturativos da Rede Semper Altius.'}
              </p>

              <ul className="mt-5 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#B91C1C] shrink-0" />
                  <span>Cenário Geral, Radar &amp; Heatmap por Turma e Habilidades</span>
                </li>
                <li className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#B91C1C] shrink-0" />
                  <span>Devolutiva Individual do Aluno com impressão em PDF (A4)</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between text-sm font-bold text-[#B91C1C]">
              <span>Acessar Pautas Maturativas</span>
              <span className="w-8 h-8 rounded-full bg-red-50 group-hover:bg-[#B91C1C] group-hover:text-white flex items-center justify-center transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-5 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="font-semibold text-slate-700">
            Rede de Colégios Semper Altius • Portal Unificado de Avaliações 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
