'use client';

import React from 'react';
import Link from 'next/link';
import {
  PautasDataset,
  SegmentoFilter,
  TurmaFilter,
  UnidadeFilter,
} from '@/types/pautas';
import { User } from '@/types/auth';
import { formatClassLabel, getAvailableClasses } from '@/lib/pautasUtils';
import {
  ArrowLeft,
  Building2,
  Filter,
  GraduationCap,
  Lock,
  LogOut,
  Printer,
  TrendingUp,
  Users,
} from 'lucide-react';

interface HeaderProps {
  data: PautasDataset;
  unidade: UnidadeFilter;
  allowedUnidades: UnidadeFilter[];
  onChangeUnidade: (u: UnidadeFilter) => void;
  segmento: SegmentoFilter;
  onChangeSegmento: (seg: SegmentoFilter) => void;
  turma: TurmaFilter;
  onChangeTurma: (t: TurmaFilter) => void;
  evaluatedCount: number;
  pendingCount: number;
  overallAvg: number;
  showPortalBack?: boolean;
  currentUser?: User | null;
  onLogout?: () => void;
}

const SEGMENTOS: SegmentoFilter[] = ['Todos', 'Kinder IV', 'Kinder V'];

export default function Header({
  data,
  unidade,
  allowedUnidades,
  onChangeUnidade,
  segmento,
  onChangeSegmento,
  turma,
  onChangeTurma,
  evaluatedCount,
  pendingCount,
  overallAvg,
  showPortalBack = false,
  currentUser,
  onLogout,
}: HeaderProps) {
  const availableClasses = getAvailableClasses(data, unidade, segmento);
  const showUnidadeSuffix = unidade === 'Todas';

  return (
    <header className="bg-everest-navy text-white shadow-xl border-b border-everest-dark/60 sticky top-0 z-50 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 py-4">
          {/* Top Row: Logo + Title + KPIs + Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            {/* Logo & Institutional Title */}
            <div className="flex items-center space-x-3.5">
              <div className="relative shrink-0">
                <img
                  src="/logo-everest.jpeg"
                  alt="Colégio Everest Logo"
                  className="w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-full object-cover border-2 border-white/30 shadow-md bg-white p-0.5 transition-transform hover:scale-105"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] tracking-widest font-semibold uppercase text-blue-200 bg-white/10 px-2 py-0.5 rounded">
                    Rede Semper Altius • Colégio Everest
                  </span>
                  <span className="text-[10px] tracking-widest font-bold uppercase text-amber-300 bg-amber-400/20 px-2 py-0.5 rounded border border-amber-300/30">
                    Educação Infantil • {unidade === 'Todas' ? 'Curitiba & Rio de Janeiro' : unidade}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5">
                  Pautas Maturativas
                </h1>
                <p className="text-xs text-slate-300">
                  Painel Executivo de Desenvolvimento Infantil — Kinder IV &amp; Kinder V
                </p>
              </div>
            </div>

            {/* KPIs + Print + Portal Back + Logout */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="hidden md:flex items-center bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 gap-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-300" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-300">
                      Avaliados
                    </div>
                    <div className="text-sm font-bold text-white leading-none">
                      {evaluatedCount}
                      {pendingCount > 0 && (
                        <span className="text-[10px] font-normal text-amber-300 ml-1">
                          (+{pendingCount} pend.)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="h-6 w-px bg-white/10" />
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-300">
                      Alcance Médio
                    </div>
                    <div className="text-sm font-bold text-emerald-400 leading-none">
                      {overallAvg.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => window.print()}
                title="Imprimir / Salvar PDF (A4 Retrato)"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 transition-colors border border-white/15 text-xs font-semibold"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">PDF</span>
              </button>

              {showPortalBack && (
                <Link
                  href="/"
                  title="Voltar ao Portal Unificado"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-blue-100 hover:text-white transition-colors border border-white/15 text-xs font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Voltar ao Portal</span>
                </Link>
              )}

              {currentUser && onLogout && (
                <div className="flex items-center gap-2 pl-2 border-l border-white/15">
                  <div className="hidden xl:block text-right">
                    <div className="text-xs font-semibold text-white leading-tight">
                      {currentUser.name}
                    </div>
                    <div className="text-[10px] text-blue-200">
                      {currentUser.unitLabel}
                    </div>
                  </div>
                  <button
                    onClick={onLogout}
                    title="Sair do sistema (Logout)"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 hover:text-white transition-colors border border-red-500/30 text-xs font-semibold shadow-sm"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sair</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Filter Bar: Unidade + Segmento + Turma */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
            {/* Unidade Filter */}
            <div className="flex items-center bg-white/10 rounded-lg p-1 border border-white/15">
              {allowedUnidades.length > 1 ? (
                <Building2 className="w-4 h-4 text-slate-300 ml-2 mr-1.5 shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-300 ml-2 mr-1.5 shrink-0" />
              )}
              {allowedUnidades.map((u) => (
                <button
                  key={u}
                  onClick={() => onChangeUnidade(u)}
                  disabled={allowedUnidades.length === 1}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                    unidade === u
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>

            {/* Segmento Filter */}
            <div className="flex items-center bg-white/10 rounded-lg p-1 border border-white/15">
              <GraduationCap className="w-4 h-4 text-slate-300 ml-2 mr-1.5 shrink-0" />
              {SEGMENTOS.map((seg) => (
                <button
                  key={seg}
                  onClick={() => onChangeSegmento(seg)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                    segmento === seg
                      ? 'bg-everest-blue text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {seg}
                </button>
              ))}
            </div>

            {/* Dynamic Turma Filter */}
            <div className="flex flex-wrap items-center bg-white/10 rounded-lg p-1 border border-white/15">
              <Filter className="w-3.5 h-3.5 text-slate-300 ml-2 mr-1.5 shrink-0" />
              <button
                onClick={() => onChangeTurma('Todas')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  turma === 'Todas'
                    ? 'bg-everest-red text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                Todas
              </button>
              {availableClasses.map((cls) => (
                <button
                  key={cls.key}
                  onClick={() => onChangeTurma(cls.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                    turma === cls.key
                      ? 'bg-everest-red text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {formatClassLabel(cls, showUnidadeSuffix)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
