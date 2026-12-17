'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import rawData from '@/data/pautas_data.json';
import {
  PautasDataset,
  SegmentoFilter,
  TurmaFilter,
} from '@/types/pautas';
import { User } from '@/types/auth';
import { computeFilteredSummary, getAllowedTurmas } from '@/lib/pautasUtils';
import Header from '@/components/pautas/Header';
import TabsNav, { DashboardTab } from '@/components/pautas/TabsNav';
import CenarioGeralView from '@/components/pautas/CenarioGeralView';
import TurmasHabilidadesView from '@/components/pautas/TurmasHabilidadesView';
import VisaoIndividualView from '@/components/pautas/VisaoIndividualView';
import LoginScreen from '@/components/LoginScreen';

const STORAGE_KEY = 'everest_auth_user_2026';
const dataset = rawData as unknown as PautasDataset;

export default function PautasPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [segmento, setSegmento] = useState<SegmentoFilter>('Todos');
  const [turma, setTurma] = useState<TurmaFilter>('Todas');
  const [activeTab, setActiveTab] = useState<DashboardTab>('geral');

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as User;
        if (parsed.role === 'unit_curitiba') {
          router.replace('/');
          return;
        }
        setCurrentUser(parsed);
      }
    } catch (e) {
      console.error('Failed to load session', e);
    } finally {
      setIsInitializing(false);
    }
  }, [router]);

  const handleLoginSuccess = (user: User) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save session', e);
    }
    if (user.role === 'unit_curitiba') {
      router.replace('/');
      return;
    }
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error('Failed to remove session', e);
    }
    router.replace('/');
  };

  const handleChangeSegmento = (newSeg: SegmentoFilter) => {
    setSegmento(newSeg);
    if (turma !== 'Todas') {
      const allowed = getAllowedTurmas(newSeg);
      if (!allowed.includes(turma)) {
        setTurma('Todas');
      }
    }
  };

  const handleChangeTurma = (newTurma: TurmaFilter) => {
    setTurma(newTurma);
  };

  const filteredSummary = useMemo(
    () => computeFilteredSummary(dataset, segmento, turma),
    [segmento, turma]
  );

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-[#0F294A] flex items-center justify-center">
        <div className="text-center text-white space-y-3">
          <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
          <p className="text-xs text-blue-200 tracking-wider uppercase font-semibold">
            Carregando Pautas Maturativas...
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const hasHubAccess =
    currentUser.role === 'admin' || currentUser.role === 'unit_rio';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] print:bg-white">
      <Header
        segmento={segmento}
        onChangeSegmento={handleChangeSegmento}
        turma={turma}
        onChangeTurma={handleChangeTurma}
        evaluatedCount={filteredSummary.evaluatedCount}
        pendingCount={filteredSummary.pendingCount}
        overallAvg={filteredSummary.overallAvg}
        showPortalBack={hasHubAccess}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <TabsNav activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 print-full-width">
        {activeTab === 'geral' && (
          <CenarioGeralView
            data={dataset}
            segmento={segmento}
            turma={turma}
          />
        )}
        {activeTab === 'turmas' && (
          <TurmasHabilidadesView
            data={dataset}
            segmento={segmento}
            turma={turma}
          />
        )}
        {activeTab === 'individual' && (
          <VisaoIndividualView
            data={dataset}
            segmento={segmento}
            turma={turma}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 mt-8 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            <strong>Colégio Everest • Rio de Janeiro</strong> — Rede de Colégios Semper Altius
          </span>
          <span>
            Conectado como <strong className="text-slate-700">{currentUser.name}</strong> ({currentUser.unitLabel})
          </span>
        </div>
      </footer>
    </div>
  );
}
