'use client';

import React, { useMemo, useState } from 'react';
import { DashboardData, UnidadeScope } from '@/types/dashboard';
import {
  CheckCircle2,
  Clock,
  Users,
  TrendingUp,
  Building2,
  BarChart3,
  Search
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

interface ProgressoFeedbacksViewProps {
  data: DashboardData;
  unidade: UnidadeScope;
}

const FEEDBACKS_REALIZADOS_POR_LIDER: Record<string, number> = {
  'Adriane de Fatima Bueno Baggio': 17,
  'Adriana Jorge': 14,
  'Margareth R Paraguassu': 12,
  'Reinaldo Rodrigues dos Santos': 11,
  'Cintia de Moraes Voss': 9,
  'Mariana Rigo': 8,
  'Malena Areal Calvano Souza': 7,
  'Luiz Carlos de Souza Filho': 4,
  'Mônica Nicolau': 4,
  'Tatiana Salomão Eulalio de Souza': 1,
};

function normalizeLeaderName(str: string): string {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const NORMALIZED_REALIZADOS_MAP: Record<string, number> = Object.entries(
  FEEDBACKS_REALIZADOS_POR_LIDER
).reduce((acc, [name, count]) => {
  acc[normalizeLeaderName(name)] = count;
  return acc;
}, {} as Record<string, number>);

interface LeaderProgressRow {
  key: string;
  lider: string;
  unidade: 'Curitiba' | 'Rio de Janeiro';
  segmentos: string[];
  segmentCounts: Record<string, number>;
  realizados: number;
  totalLiderados: number;
  pendentes: number;
  percentual: number;
}

const SEGMENT_ORDER = ['EI', 'EFI', 'EFII', 'EM', 'Geral / Transversal', 'Gestão/Especialistas'];

export default function ProgressoFeedbacksView({ data, unidade }: ProgressoFeedbacksViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'CONCLUIDOS' | 'EM_ANDAMENTO' | 'NAO_INICIADOS'>('TODOS');

  // Build unified leader progress dataset from dashboard_data.json
  const allLeaders = useMemo<LeaderProgressRow[]>(() => {
    const map = new Map<
      string,
      {
        lider: string;
        unidade: 'Curitiba' | 'Rio de Janeiro';
        segmentCounts: Record<string, number>;
        totalLiderados: number;
      }
    >();

    const addSubordinate = (
      rawLeader: string | null | undefined,
      unit: 'Curitiba' | 'Rio de Janeiro',
      segmentCategory: string
    ) => {
      const liderName = rawLeader && rawLeader.trim() && rawLeader.trim() !== '-' ? rawLeader.trim() : 'Sem Líder Atribuído';
      const normKey = `${unit}::${normalizeLeaderName(liderName)}`;
      if (!map.has(normKey)) {
        map.set(normKey, {
          lider: liderName,
          unidade: unit,
          segmentCounts: {},
          totalLiderados: 0,
        });
      }
      const entry = map.get(normKey)!;
      entry.totalLiderados += 1;
      entry.segmentCounts[segmentCategory] = (entry.segmentCounts[segmentCategory] || 0) + 1;
    };

    // 1. Docentes
    (data.avaliados || []).forEach((av) => {
      const seg = av.segmento || 'Geral / Transversal';
      addSubordinate(av.lider_raw, av.unidade, seg);
    });

    // 2. Gestão & Especialistas
    if (data.gestao_especialistas) {
      const pools: Array<keyof NonNullable<DashboardData['gestao_especialistas']>> = [
        'coordenadores_ciclo',
        'psicologos',
        'gestao_ingles',
        'disciplinas_institucionais',
      ];
      pools.forEach((poolKey) => {
        const recs = data.gestao_especialistas?.[poolKey] || [];
        recs.forEach((rec) => {
          addSubordinate(rec.lider, rec.unidade, 'Gestão/Especialistas');
        });
      });
    }

    const rows: LeaderProgressRow[] = [];
    map.forEach((entry, key) => {
      const normName = normalizeLeaderName(entry.lider);
      const realizados = NORMALIZED_REALIZADOS_MAP[normName] ?? 0;
      const pendentes = Math.max(0, entry.totalLiderados - realizados);
      const percentual =
        entry.totalLiderados > 0
          ? Math.min(100, Number(((realizados / entry.totalLiderados) * 100).toFixed(1)))
          : 0;

      const segmentos = Object.keys(entry.segmentCounts).sort((a, b) => {
        const ia = SEGMENT_ORDER.indexOf(a);
        const ib = SEGMENT_ORDER.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });

      rows.push({
        key,
        lider: entry.lider,
        unidade: entry.unidade,
        segmentos,
        segmentCounts: entry.segmentCounts,
        realizados,
        totalLiderados: entry.totalLiderados,
        pendentes,
        percentual,
      });
    });

    // Sort by % de Conclusão descending, then Realizados descending, then Meta descending
    return rows.sort((a, b) => {
      if (b.percentual !== a.percentual) return b.percentual - a.percentual;
      if (b.realizados !== a.realizados) return b.realizados - a.realizados;
      if (b.totalLiderados !== a.totalLiderados) return b.totalLiderados - a.totalLiderados;
      return a.lider.localeCompare(b.lider, 'pt-BR');
    });
  }, [data]);

  // Apply global unit filter (respecting login isolation)
  const unitLeaders = useMemo(() => {
    if (unidade === 'Todas') return allLeaders;
    return allLeaders.filter((l) => l.unidade === unidade);
  }, [allLeaders, unidade]);

  // Apply table search & status filter
  const filteredTableLeaders = useMemo(() => {
    return unitLeaders.filter((l) => {
      if (statusFilter === 'CONCLUIDOS' && l.pendentes > 0) return false;
      if (statusFilter === 'EM_ANDAMENTO' && (l.realizados === 0 || l.pendentes === 0)) return false;
      if (statusFilter === 'NAO_INICIADOS' && l.realizados > 0) return false;

      if (searchQuery.trim()) {
        const q = normalizeLeaderName(searchQuery);
        const matchLider = normalizeLeaderName(l.lider).includes(q);
        const matchSeg = l.segmentos.some((s) => normalizeLeaderName(s).includes(q));
        if (!matchLider && !matchSeg) return false;
      }
      return true;
    });
  }, [unitLeaders, statusFilter, searchQuery]);

  // KPI Aggregates
  const kpis = useMemo(() => {
    const totalRealizados = unitLeaders.reduce((sum, l) => sum + l.realizados, 0);
    const totalMeta = unitLeaders.reduce((sum, l) => sum + l.totalLiderados, 0);
    const totalPendentes = unitLeaders.reduce((sum, l) => sum + l.pendentes, 0);
    const taxaConclusao = totalMeta > 0 ? Number(((totalRealizados / totalMeta) * 100).toFixed(1)) : 0;
    const lideresConcluidos = unitLeaders.filter((l) => l.pendentes === 0 && l.totalLiderados > 0).length;

    return {
      totalRealizados,
      totalMeta,
      totalPendentes,
      taxaConclusao,
      lideresConcluidos,
      totalLideres: unitLeaders.length,
    };
  }, [unitLeaders]);

  // Curitiba vs Rio comparison (only used when unidade === 'Todas')
  const unitComparison = useMemo(() => {
    const buildUnitStats = (unitName: 'Curitiba' | 'Rio de Janeiro') => {
      const subset = allLeaders.filter((l) => l.unidade === unitName);
      const realizados = subset.reduce((s, l) => s + l.realizados, 0);
      const meta = subset.reduce((s, l) => s + l.totalLiderados, 0);
      const pendentes = subset.reduce((s, l) => s + l.pendentes, 0);
      const pct = meta > 0 ? Number(((realizados / meta) * 100).toFixed(1)) : 0;
      return { unitName, realizados, meta, pendentes, pct, lideres: subset.length };
    };
    return [buildUnitStats('Curitiba'), buildUnitStats('Rio de Janeiro')];
  }, [allLeaders]);

  // Segmento/Ciclo horizontal bar chart data
  const segmentChartData = useMemo(() => {
    const segTotals: Record<string, { total: number; rawRealizados: number }> = {};

    unitLeaders.forEach((leader) => {
      const ratio = leader.totalLiderados > 0 ? leader.realizados / leader.totalLiderados : 0;
      Object.entries(leader.segmentCounts).forEach(([seg, count]) => {
        if (!segTotals[seg]) {
          segTotals[seg] = { total: 0, rawRealizados: 0 };
        }
        segTotals[seg].total += count;
        segTotals[seg].rawRealizados += count * ratio;
      });
    });

    return SEGMENT_ORDER.filter((seg) => segTotals[seg] && segTotals[seg].total > 0).map((seg) => {
      const total = segTotals[seg].total;
      const realizados = Math.min(total, Math.round(segTotals[seg].rawRealizados));
      const pendentes = Math.max(0, total - realizados);
      const pct = total > 0 ? Number(((realizados / total) * 100).toFixed(1)) : 0;
      return {
        segmento: seg,
        Realizados: realizados,
        Pendentes: pendentes,
        total,
        pct,
      };
    });
  }, [unitLeaders]);

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Executive Header Banner */}
      <div className="bg-gradient-to-r from-[#0F294A] via-[#133560] to-[#1E56A0] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-blue-100 mb-3 border border-white/15">
              <TrendingUp className="w-3.5 h-3.5 text-amber-300" />
              Acompanhamento de Devolutivas • Ciclo 2026
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Progresso de Feedbacks por Liderança
            </h2>
            <p className="text-sm text-blue-100/90 mt-1 max-w-2xl">
              Monitoramento das reuniões individuais de devolutiva realizadas frente ao total de liderados na base oficial ({unidade === 'Todas' ? 'Rede Geral' : unidade}).
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl px-5 py-3.5 shrink-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
              Líderes 100% Concluídos
            </div>
            <div className="text-2xl font-extrabold mt-0.5">
              {kpis.lideresConcluidos} <span className="text-sm font-medium text-blue-200">/ {kpis.totalLideres}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Realizados */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Reuniões Realizadas
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#1E56A0] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#0F294A]">{kpis.totalRealizados}</span>
            <span className="text-xs text-slate-400 font-medium">devolutivas feitas</span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            Consolidado até o momento
          </div>
        </div>

        {/* Meta / Total de Liderados */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total de Liderados (Meta)
            </span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-[#0F294A] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{kpis.totalMeta}</span>
            <span className="text-xs text-slate-400 font-medium">colaboradores</span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            Docentes + Gestão & Especialistas
          </div>
        </div>

        {/* Taxa Geral de Conclusão */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Taxa Geral de Conclusão
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#1E56A0]">
              {kpis.taxaConclusao.toFixed(1).replace('.', ',')}%
            </span>
            <span className="text-xs text-slate-400 font-medium">do ciclo</span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100">
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1E56A0] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, kpis.taxaConclusao)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Reuniões Pendentes */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Reuniões Pendentes
            </span>
            <div className="w-8 h-8 rounded-xl bg-red-50 text-[#B91C1C] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#B91C1C]">{kpis.totalPendentes}</span>
            <span className="text-xs text-slate-400 font-medium">a realizar</span>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            {kpis.totalMeta > 0
              ? `${(100 - kpis.taxaConclusao).toFixed(1).replace('.', ',')}% restante`
              : 'Sem pendências'}
          </div>
        </div>
      </div>

      {/* 3. Charts Section */}
      <div className={`grid grid-cols-1 ${unidade === 'Todas' ? 'lg:grid-cols-5' : ''} gap-6`}>
        {/* Curitiba vs Rio de Janeiro Progress Comparison (Rede Geral only) */}
        {unidade === 'Todas' && (
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#1E56A0]" />
                Comparativo por Unidade
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Progresso de devolutivas: Curitiba vs. Rio de Janeiro
              </p>
            </div>

            <div className="space-y-5 flex-1 flex flex-col justify-center">
              {unitComparison.map((u) => {
                const isCtb = u.unitName === 'Curitiba';
                return (
                  <div
                    key={u.unitName}
                    className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-[#0F294A]">{u.unitName}</div>
                        <div className="text-[11px] text-slate-500">
                          {u.lideres} líderes • {u.realizados} de {u.meta} realizadas ({u.pendentes} pendentes)
                        </div>
                      </div>
                      <div className="text-lg font-extrabold text-[#1E56A0]">
                        {u.pct.toFixed(1).replace('.', ',')}%
                      </div>
                    </div>
                    <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isCtb ? 'bg-[#0F294A]' : 'bg-[#1E56A0]'
                        }`}
                        style={{ width: `${Math.min(100, u.pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Horizontal Bar Chart: Realizados vs Pendentes por Segmento/Ciclo */}
        <div
          className={`${
            unidade === 'Todas' ? 'lg:col-span-3' : ''
          } bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4`}
        >
          <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#1E56A0]" />
                Realizados vs. Pendentes por Segmento / Ciclo
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribuição proporcional das devolutivas pelos segmentos dos liderados
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={segmentChartData}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                <XAxis type="number" stroke="#64748B" fontSize={11} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="segmento"
                  stroke="#0F294A"
                  fontSize={11}
                  fontWeight={600}
                  width={135}
                />
                <Tooltip
                  formatter={(value: any, name: any) => [`${value} reuniões`, name]}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="top" height={32} iconType="circle" />
                <Bar
                  dataKey="Realizados"
                  stackId="a"
                  fill="#1E56A0"
                  radius={[0, 0, 0, 0]}
                  barSize={22}
                />
                <Bar
                  dataKey="Pendentes"
                  stackId="a"
                  fill="#B91C1C"
                  fillOpacity={0.22}
                  radius={[0, 6, 6, 0]}
                  barSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. Detailed Table by Leader */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#0F294A]">
              Detalhamento por Líder ({filteredTableLeaders.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ordenado por percentual de conclusão (%). Inclui líderes com 0 reuniões registradas até o momento.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Status Filter Pills */}
            <div className="inline-flex bg-[#F8FAFC] p-1 rounded-xl border border-slate-200/80 text-[11px] font-semibold">
              {(
                [
                  { id: 'TODOS', label: 'Todos' },
                  { id: 'CONCLUIDOS', label: '100%' },
                  { id: 'EM_ANDAMENTO', label: 'Em andamento' },
                  { id: 'NAO_INICIADOS', label: 'Não iniciados' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    statusFilter === st.id
                      ? 'bg-[#0F294A] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar líder ou segmento..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E56A0]/20 focus:border-[#1E56A0] w-full sm:w-56"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-[#F8FAFC]">
              <tr>
                <th className="px-5 py-3.5 text-left font-bold text-slate-600 uppercase tracking-wider">
                  Líder
                </th>
                <th className="px-4 py-3.5 text-left font-bold text-slate-600 uppercase tracking-wider">
                  Unidade
                </th>
                <th className="px-4 py-3.5 text-left font-bold text-slate-600 uppercase tracking-wider">
                  Segmento(s)
                </th>
                <th className="px-4 py-3.5 text-center font-bold text-slate-600 uppercase tracking-wider">
                  Realizados
                </th>
                <th className="px-4 py-3.5 text-center font-bold text-slate-600 uppercase tracking-wider">
                  Meta (Liderados)
                </th>
                <th className="px-4 py-3.5 text-center font-bold text-slate-600 uppercase tracking-wider">
                  Pendentes
                </th>
                <th className="px-5 py-3.5 text-left font-bold text-slate-600 uppercase tracking-wider min-w-[180px]">
                  Progresso (%)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredTableLeaders.map((row) => {
                const isDone = row.pendentes === 0 && row.totalLiderados > 0;
                const isZero = row.realizados === 0;
                const barColor = isDone
                  ? 'bg-emerald-600'
                  : row.percentual >= 50
                  ? 'bg-[#1E56A0]'
                  : row.percentual > 0
                  ? 'bg-amber-500'
                  : 'bg-slate-300';

                return (
                  <tr key={row.key} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5 font-bold text-[#0F294A] whitespace-nowrap">
                      {row.lider}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          row.unidade === 'Curitiba'
                            ? 'bg-blue-50 text-[#0F294A] border border-blue-200/70'
                            : 'bg-indigo-50 text-indigo-900 border border-indigo-200/70'
                        }`}
                      >
                        {row.unidade}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {row.segmentos.map((seg) => (
                          <span
                            key={seg}
                            className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700"
                          >
                            {seg} ({row.segmentCounts[seg]})
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-center font-extrabold text-[#1E56A0]">
                      {row.realizados}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-slate-700">
                      {row.totalLiderados}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isDone
                            ? 'bg-emerald-50 text-emerald-700'
                            : isZero
                            ? 'bg-red-50 text-[#B91C1C]'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {row.pendentes}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${row.percentual}%` }}
                          />
                        </div>
                        <span
                          className={`text-xs font-extrabold w-12 text-right ${
                            isDone
                              ? 'text-emerald-700'
                              : isZero
                              ? 'text-[#B91C1C]'
                              : 'text-[#0F294A]'
                          }`}
                        >
                          {row.percentual.toFixed(1).replace('.', ',')}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredTableLeaders.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    Nenhum líder encontrado para o filtro selecionado.
                  </td>
                </tr>
              )}
            </tbody>
            {filteredTableLeaders.length > 0 && (
              <tfoot className="bg-[#F8FAFC] border-t-2 border-slate-200 font-bold text-[#0F294A]">
                <tr>
                  <td className="px-5 py-3.5" colSpan={3}>
                    TOTAL DO RECORTE ({filteredTableLeaders.length} líderes)
                  </td>
                  <td className="px-4 py-3.5 text-center text-[#1E56A0]">
                    {filteredTableLeaders.reduce((s, r) => s + r.realizados, 0)}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    {filteredTableLeaders.reduce((s, r) => s + r.totalLiderados, 0)}
                  </td>
                  <td className="px-4 py-3.5 text-center text-[#B91C1C]">
                    {filteredTableLeaders.reduce((s, r) => s + r.pendentes, 0)}
                  </td>
                  <td className="px-5 py-3.5">
                    {(() => {
                      const fReal = filteredTableLeaders.reduce((s, r) => s + r.realizados, 0);
                      const fMeta = filteredTableLeaders.reduce((s, r) => s + r.totalLiderados, 0);
                      const fPct = fMeta > 0 ? (fReal / fMeta) * 100 : 0;
                      return (
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0F294A] rounded-full"
                              style={{ width: `${Math.min(100, fPct)}%` }}
                            />
                          </div>
                          <span className="text-xs font-extrabold w-12 text-right">
                            {fPct.toFixed(1).replace('.', ',')}%
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
