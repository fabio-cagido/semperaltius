'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ClassSummary,
  FieldKey,
  PautasDataset,
  SegmentoFilter,
  SkillStat,
  TurmaFilter,
  UnidadeFilter,
} from '@/types/pautas';
import {
  formatClassLabel,
  getAvailableClasses,
  getClassColor,
  getHeatmapCellStyle,
} from '@/lib/pautasUtils';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Grid,
  Sparkles,
} from 'lucide-react';
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface TurmasHabilidadesViewProps {
  data: PautasDataset;
  unidade: UnidadeFilter;
  segmento: SegmentoFilter;
  turma: TurmaFilter;
}

export default function TurmasHabilidadesView({
  data,
  unidade,
  segmento,
  turma,
}: TurmasHabilidadesViewProps) {
  const [activeInstrument, setActiveInstrument] = useState<'Kinder IV' | 'Kinder V'>('Kinder IV');
  const [fieldFilter, setFieldFilter] = useState<FieldKey | 'all'>('all');
  const [sortByLowest, setSortByLowest] = useState<boolean>(false);

  const showUnidadeSuffix = unidade === 'Todas';

  const k4Classes: ClassSummary[] = useMemo(
    () => getAvailableClasses(data, unidade, 'Kinder IV'),
    [data, unidade]
  );

  const k5Classes: ClassSummary[] = useMemo(
    () => getAvailableClasses(data, unidade, 'Kinder V'),
    [data, unidade]
  );

  // Sync instrument selector with global filter
  useEffect(() => {
    if (segmento === 'Kinder IV') {
      setActiveInstrument('Kinder IV');
    } else if (segmento === 'Kinder V') {
      setActiveInstrument('Kinder V');
    } else if (turma !== 'Todas') {
      const cls = data.classes[turma];
      if (cls) setActiveInstrument(cls.segmento);
    }
  }, [segmento, turma, data.classes]);

  const buildRadarData = (classesList: ClassSummary[]) =>
    data.metadata.fields.map((f) => {
      const row: Record<string, string | number> = {
        campo:
          f.key === 'postura'
            ? 'Postura'
            : f.key === 'linguagem'
            ? 'Linguagem'
            : f.key === 'visomotora'
            ? 'Visomotora'
            : 'Lúdico Social',
      };
      for (const cls of classesList) {
        row[cls.key] = cls.fieldAvgs[f.key];
      }
      return row;
    });

  const radarK4Data = useMemo(() => buildRadarData(k4Classes), [data, k4Classes]);
  const radarK5Data = useMemo(() => buildRadarData(k5Classes), [data, k5Classes]);

  const instrumentClasses: ClassSummary[] =
    activeInstrument === 'Kinder IV' ? k4Classes : k5Classes;

  const selectedClassesForRank: ClassSummary[] = useMemo(() => {
    if (turma !== 'Todas' && instrumentClasses.some((c) => c.key === turma)) {
      return instrumentClasses.filter((c) => c.key === turma);
    }
    return instrumentClasses;
  }, [turma, instrumentClasses]);

  // Aggregate skill stats across selectedClassesForRank
  const aggregatedSkills = useMemo(() => {
    if (instrumentClasses.length === 0) return [];
    const baseSkills = instrumentClasses[0].skills;
    return baseSkills.map((baseSkill, idx) => {
      let achieved = 0;
      let total = 0;
      const perTurma: Record<string, SkillStat> = {};

      for (const cls of instrumentClasses) {
        const s = cls.skills[idx];
        perTurma[cls.key] = s;
        if (selectedClassesForRank.some((c) => c.key === cls.key)) {
          achieved += s.achievedCount;
          total += s.totalResponses;
        }
      }

      const pct = total > 0 ? Number(((achieved / total) * 100).toFixed(1)) : 0;
      return {
        ...baseSkill,
        achievedCount: achieved,
        totalResponses: total,
        pct,
        perTurma,
      };
    });
  }, [instrumentClasses, selectedClassesForRank]);

  const top5Skills = useMemo(() => {
    return [...aggregatedSkills]
      .filter((s) => s.totalResponses > 0)
      .sort((a, b) => b.pct - a.pct || a.code.localeCompare(b.code))
      .slice(0, 5);
  }, [aggregatedSkills]);

  const bottom5Skills = useMemo(() => {
    return [...aggregatedSkills]
      .filter((s) => s.totalResponses > 0)
      .sort((a, b) => a.pct - b.pct || a.code.localeCompare(b.code))
      .slice(0, 5);
  }, [aggregatedSkills]);

  const heatmapSkills = useMemo(() => {
    const filtered =
      fieldFilter === 'all'
        ? aggregatedSkills
        : aggregatedSkills.filter((s) => s.fieldKey === fieldFilter);
    if (sortByLowest) {
      return [...filtered].sort((a, b) => a.pct - b.pct);
    }
    return filtered;
  }, [aggregatedSkills, fieldFilter, sortByLowest]);

  const showK4Radar = (segmento === 'Todos' || segmento === 'Kinder IV') && k4Classes.length > 0;
  const showK5Radar = (segmento === 'Todos' || segmento === 'Kinder V') && k5Classes.length > 0;

  return (
    <div className="space-y-6">
      {/* Radar Charts Section */}
      <div
        className={`grid grid-cols-1 ${
          showK4Radar && showK5Radar ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
        } gap-6`}
      >
        {showK4Radar && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-base font-bold text-everest-navy">
                  Comparativo Radar — Kinder IV (
                  {k4Classes.map((c) => formatClassLabel(c, showUnidadeSuffix)).join(' vs. ')})
                </h2>
                <p className="text-xs text-slate-500">
                  Equilíbrio entre os 4 campos de desenvolvimento (0% a 100%)
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-everest-navy/10 text-everest-navy">
                28 habilidades
              </span>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarK4Data}>
                  <PolarGrid stroke="#CBD5E1" />
                  <PolarAngleAxis
                    dataKey="campo"
                    tick={{ fill: '#1E293B', fontSize: 12, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: '#64748B', fontSize: 10 }}
                  />
                  {k4Classes.map((cls, idx) => {
                    const color = getClassColor(cls.key, idx);
                    return (
                      <Radar
                        key={cls.key}
                        name={`Turma ${formatClassLabel(cls, showUnidadeSuffix)}`}
                        dataKey={cls.key}
                        stroke={color}
                        fill={color}
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                    );
                  })}
                  <Tooltip
                    formatter={(val: number) => `${val.toFixed(1)}%`}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {showK5Radar && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-base font-bold text-everest-navy">
                  Comparativo Radar — Kinder V (
                  {k5Classes.map((c) => formatClassLabel(c, showUnidadeSuffix)).join(' vs. ')})
                </h2>
                <p className="text-xs text-slate-500">
                  Equilíbrio entre os 4 campos de desenvolvimento (0% a 100%)
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-everest-blue/10 text-everest-blue">
                34 habilidades
              </span>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarK5Data}>
                  <PolarGrid stroke="#CBD5E1" />
                  <PolarAngleAxis
                    dataKey="campo"
                    tick={{ fill: '#1E293B', fontSize: 12, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: '#64748B', fontSize: 10 }}
                  />
                  {k5Classes.map((cls, idx) => {
                    const color = getClassColor(cls.key, idx);
                    return (
                      <Radar
                        key={cls.key}
                        name={`Turma ${formatClassLabel(cls, showUnidadeSuffix)}`}
                        dataKey={cls.key}
                        stroke={color}
                        fill={color}
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                    );
                  })}
                  <Tooltip
                    formatter={(val: number) => `${val.toFixed(1)}%`}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Instrument Selector Bar for Skills Analysis */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-everest-navy">
            Detalhamento por Habilidade —{' '}
            {selectedClassesForRank.length === 1
              ? `Turma ${formatClassLabel(selectedClassesForRank[0], showUnidadeSuffix)} (${activeInstrument})`
              : `${activeInstrument} (${instrumentClasses
                  .map((c) => formatClassLabel(c, showUnidadeSuffix))
                  .join(' + ')})`}
          </h3>
          <p className="text-xs text-slate-500">
            Descrições oficiais extraídas dos comentários das células do cabeçalho da planilha
          </p>
        </div>
        {segmento === 'Todos' && turma === 'Todas' && (
          <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 self-start sm:self-auto">
            {(['Kinder IV', 'Kinder V'] as const).map((seg) => (
              <button
                key={seg}
                onClick={() => setActiveInstrument(seg)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  activeInstrument === seg
                    ? 'bg-everest-navy text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {seg} ({seg === 'Kinder IV' ? '28 itens' : '34 itens'})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Top 5 & Bottom 5 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Habilidades Consolidadas */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-everest-navy">
                Top 5 Habilidades Consolidadas
              </h3>
              <p className="text-xs text-slate-500">
                Maior percentual de marcações `S` (Alcançado)
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {top5Skills.map((skill, idx) => (
              <div
                key={skill.code}
                className="p-3 rounded-lg border border-emerald-100 bg-emerald-50/40 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                      {idx + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-800 text-xs font-bold">
                      {skill.code}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 truncate">
                      {skill.fieldLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 font-medium leading-relaxed">
                    {skill.description}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-emerald-700 flex items-center justify-end gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    {skill.pct.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {skill.achievedCount}/{skill.totalResponses} alunos
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom 5 Oportunidades de Desenvolvimento */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-red-50 text-everest-red">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-everest-navy">
                Bottom 5 Oportunidades de Desenvolvimento
              </h3>
              <p className="text-xs text-slate-500">
                Menor percentual de `S` — foco de intervenção pedagógica
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {bottom5Skills.map((skill, idx) => (
              <div
                key={skill.code}
                className="p-3 rounded-lg border border-red-100 bg-red-50/40 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-everest-red text-white text-[11px] font-bold">
                      {idx + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-red-200 text-everest-red text-xs font-bold">
                      {skill.code}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 truncate">
                      {skill.fieldLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 font-medium leading-relaxed">
                    {skill.description}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-everest-red">
                    {skill.pct.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {skill.achievedCount}/{skill.totalResponses} alunos
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Heatmap Matrix: Turma x Habilidades */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-everest-blue" />
            <div>
              <h3 className="text-base font-bold text-everest-navy">
                Matriz Turma × Habilidades (Heatmap — {activeInstrument})
              </h3>
              <p className="text-xs text-slate-500">
                Identifique rapidamente onde se concentram as marcações `N` (em desenvolvimento)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={fieldFilter}
              onChange={(e) => setFieldFilter(e.target.value as FieldKey | 'all')}
              className="text-xs font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-everest-blue"
            >
              <option value="all">Todos os Campos</option>
              {data.metadata.fields.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>

            <button
              onClick={() => setSortByLowest(!sortByLowest)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                sortByLowest
                  ? 'bg-everest-navy text-white border-everest-navy'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortByLowest ? 'Ordenado: Menor Alcance' : 'Ordenar por Menor Alcance'}
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          <span className="font-semibold">Legenda (% de Alcance):</span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> ≥ 90%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-200 inline-block" /> 75% – 89%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-amber-100 border border-amber-200 inline-block" /> 60% – 74%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-orange-200 border border-orange-300 inline-block" /> 40% – 59%
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-red-600 inline-block" /> &lt; 40%
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-bold w-20">Código</th>
                <th className="px-4 py-3 font-bold w-44">Campo</th>
                <th className="px-4 py-3 font-bold">Descrição da Habilidade (Comentário)</th>
                {instrumentClasses.map((cls) => (
                  <th key={cls.key} className="px-3 py-3 font-bold text-center w-24">
                    {formatClassLabel(cls, showUnidadeSuffix)}
                  </th>
                ))}
                <th className="px-3 py-3 font-bold text-center w-24">Recorte</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {heatmapSkills.map((skill) => (
                <tr key={skill.code} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-2.5 font-bold text-everest-navy whitespace-nowrap">
                    {skill.code}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 font-medium whitespace-nowrap">
                    {skill.fieldLabel}
                  </td>
                  <td className="px-4 py-2.5 text-slate-800">{skill.description}</td>
                  {instrumentClasses.map((cls) => {
                    const st = skill.perTurma[cls.key];
                    return (
                      <td key={cls.key} className="px-3 py-2 text-center">
                        {st.totalResponses > 0 ? (
                          <div
                            className={`rounded-md py-1 px-2 font-bold ${getHeatmapCellStyle(
                              st.pct
                            )}`}
                            title={`${st.achievedCount}/${st.totalResponses} alunos com 'S'`}
                          >
                            {st.pct.toFixed(0)}%
                            <span className="block text-[10px] font-normal opacity-85">
                              ({st.achievedCount}/{st.totalResponses})
                            </span>
                          </div>
                        ) : (
                          <div className="rounded-md py-1 px-2 text-slate-400 bg-slate-50 border border-slate-200">
                            —
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 text-center">
                    <div
                      className={`rounded-md py-1 px-2 font-bold ${getHeatmapCellStyle(
                        skill.pct
                      )}`}
                    >
                      {skill.pct.toFixed(0)}%
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
