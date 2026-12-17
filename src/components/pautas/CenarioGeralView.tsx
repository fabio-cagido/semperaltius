'use client';

import React, { useMemo } from 'react';
import {
  ClassSummary,
  PautasDataset,
  SegmentoFilter,
  TurmaFilter,
  UnidadeFilter,
} from '@/types/pautas';
import {
  computeFilteredSummary,
  filterPending,
  formatClassLabel,
  getAvailableClasses,
  getClassColor,
  getPctBadgeStyle,
} from '@/lib/pautasUtils';
import {
  AlertTriangle,
  Award,
  Clock,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface CenarioGeralViewProps {
  data: PautasDataset;
  unidade: UnidadeFilter;
  segmento: SegmentoFilter;
  turma: TurmaFilter;
}

export default function CenarioGeralView({
  data,
  unidade,
  segmento,
  turma,
}: CenarioGeralViewProps) {
  const summary = useMemo(
    () => computeFilteredSummary(data, unidade, segmento, turma),
    [data, unidade, segmento, turma]
  );

  const visibleClasses: ClassSummary[] = useMemo(() => {
    const allowed = getAvailableClasses(data, unidade, segmento);
    return turma === 'Todas' ? allowed : allowed.filter((c) => c.key === turma);
  }, [data, unidade, segmento, turma]);

  const showUnidadeSuffix = unidade === 'Todas';

  const pendingList = useMemo(
    () => filterPending(data.pendingStudents, unidade, segmento, turma),
    [data.pendingStudents, unidade, segmento, turma]
  );

  // Grouped bar chart data: 4 fields on X-axis, each visible class as a series
  const fieldsChartData = useMemo(() => {
    return data.metadata.fields.map((field) => {
      const row: Record<string, string | number> = {
        campo: field.label,
        shortLabel:
          field.key === 'postura'
            ? 'Postura e Motricidade'
            : field.key === 'linguagem'
            ? 'Linguagem'
            : field.key === 'visomotora'
            ? 'Coord. Visomotora'
            : 'Comp. Lúdico Social',
      };
      for (const cls of visibleClasses) {
        row[cls.key] = cls.fieldAvgs[field.key];
      }
      return row;
    });
  }, [data, visibleClasses]);

  // Age distribution chart data: ages 4, 5, 6, 7
  const ageChartData = useMemo(() => {
    const ages = ['4', '5', '6', '7'];
    return ages
      .map((age) => {
        const row: Record<string, string | number> = {
          idade: `${age} anos`,
        };
        let totalAge = 0;
        for (const cls of visibleClasses) {
          const val = cls.ageDistribution[age] || 0;
          row[cls.key] = val;
          totalAge += val;
        }
        return { row, totalAge };
      })
      .filter((item) => item.totalAge > 0)
      .map((item) => item.row);
  }, [visibleClasses]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Alunos Avaliados */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Alunos Avaliados
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-everest-navy">
                  {summary.evaluatedCount}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  válidos
                </span>
              </div>
              <p className="mt-2 text-xs text-amber-700 font-medium flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {summary.pendingCount > 0
                  ? `${summary.pendingCount} pendente(s) / sem avaliação`
                  : 'Nenhum aluno pendente no filtro'}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-everest-navy/10 text-everest-navy">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Card 2: Taxa Média de Alcance Geral */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Taxa Média de Alcance
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-everest-blue">
                  {summary.overallAvg.toFixed(1)}%
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Média institucional no recorte atual
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-everest-blue/10 text-everest-blue">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Card 3: Campo com Maior Alcance */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Maior Alcance
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-emerald-600">
                  {summary.bestField.pct.toFixed(1)}%
                </span>
              </div>
              <p
                className="mt-2 text-xs font-semibold text-slate-700 truncate"
                title={summary.bestField.label}
              >
                {summary.bestField.label}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Card 4: Campo de Maior Atenção */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Maior Atenção
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-everest-red">
                  {summary.worstField.pct.toFixed(1)}%
                </span>
              </div>
              <p
                className="mt-2 text-xs font-semibold text-slate-700 truncate"
                title={summary.worstField.label}
              >
                {summary.worstField.label}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-red-50 text-everest-red shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grouped Bar Chart: 4 Campos de Desenvolvimento */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
            <div>
              <h2 className="text-base font-bold text-everest-navy">
                Desempenho por Campo de Desenvolvimento
              </h2>
              <p className="text-xs text-slate-500">
                Comparativo percentual médio de alcance (`S`) por turma — Escala fixa 0% a 100%
              </p>
            </div>
          </div>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={fieldsChartData}
                margin={{ top: 10, right: 16, left: -10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, `Turma ${name}`]}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,41,74,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  formatter={(value) => `Turma ${value}`}
                />
                {visibleClasses.map((cls, idx) => (
                  <Bar
                    key={cls.key}
                    dataKey={cls.key}
                    name={formatClassLabel(cls, showUnidadeSuffix)}
                    fill={getClassColor(cls.key, idx)}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Age Distribution Chart */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold text-everest-navy">
              Distribuição por Idade e Turma
            </h2>
            <p className="text-xs text-slate-500">
              Quantidade de alunos avaliados por faixa etária
            </p>
          </div>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ageChartData}
                margin={{ top: 10, right: 10, left: -16, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="idade"
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [`${value} aluno(s)`, `Turma ${name}`]}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  formatter={(value) => `Turma ${value}`}
                />
                {visibleClasses.map((cls, idx) => (
                  <Bar
                    key={cls.key}
                    dataKey={cls.key}
                    name={formatClassLabel(cls, showUnidadeSuffix)}
                    stackId="age"
                    fill={getClassColor(cls.key, idx)}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={42}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Consolidated Class Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-everest-navy">
              Resumo Executivo por Turma
            </h2>
            <p className="text-xs text-slate-500">
              Percentual médio de alcance em cada campo de desenvolvimento
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-5 py-3 font-bold">Turma</th>
                {showUnidadeSuffix && <th className="px-4 py-3 font-bold">Unidade</th>}
                <th className="px-4 py-3 font-bold">Segmento</th>
                <th className="px-4 py-3 font-bold text-center">Avaliados</th>
                <th className="px-4 py-3 font-bold text-center">Pendentes</th>
                <th className="px-4 py-3 font-bold text-center">Média Geral</th>
                <th className="px-4 py-3 font-bold text-center">Postura e Motricidade</th>
                <th className="px-4 py-3 font-bold text-center">Linguagem</th>
                <th className="px-4 py-3 font-bold text-center">Coord. Visomotora</th>
                <th className="px-4 py-3 font-bold text-center">Lúdico Social</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleClasses.map((cls, idx) => {
                return (
                  <tr key={cls.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-everest-navy">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: getClassColor(cls.key, idx) }}
                        />
                        {cls.turma}
                      </span>
                    </td>
                    {showUnidadeSuffix && (
                      <td className="px-4 py-3.5 text-slate-600 font-medium">{cls.unidade}</td>
                    )}
                    <td className="px-4 py-3.5 text-slate-600 font-medium">{cls.segmento}</td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-800">
                      {cls.evaluatedCount}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {cls.pendingCount > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          {cls.pendingCount}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getPctBadgeStyle(
                          cls.overallAvg
                        )}`}
                      >
                        {cls.overallAvg.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                      {cls.fieldAvgs.postura.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                      {cls.fieldAvgs.linguagem.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                      {cls.fieldAvgs.visomotora.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                      {cls.fieldAvgs.ludico_social.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pending Students Callout */}
        {pendingList.length > 0 && (
          <div className="bg-amber-50/70 border-t border-amber-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-amber-900">
            <span className="font-bold flex items-center gap-1.5 shrink-0">
              <Clock className="w-4 h-4 text-amber-700" />
              Alunos Pendentes / Sem Avaliação ({pendingList.length}):
            </span>
            <span>
              {pendingList.map((p) => `${p.name} (${p.turma})`).join(' • ')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
