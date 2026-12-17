'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  PautasDataset,
  SegmentoFilter,
  StudentEvaluated,
  TurmaFilter,
  UnidadeFilter,
} from '@/types/pautas';
import {
  filterPending,
  filterStudents,
  getPctBadgeStyle,
} from '@/lib/pautasUtils';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  User,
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

interface VisaoIndividualViewProps {
  data: PautasDataset;
  unidade: UnidadeFilter;
  segmento: SegmentoFilter;
  turma: TurmaFilter;
}

export default function VisaoIndividualView({
  data,
  unidade,
  segmento,
  turma,
}: VisaoIndividualViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');

  const filteredEvaluated = useMemo(() => {
    return filterStudents(data.students, unidade, segmento, turma).filter((s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase().trim())
    );
  }, [data.students, unidade, segmento, turma, searchTerm]);

  const filteredPending = useMemo(() => {
    return filterPending(data.pendingStudents, unidade, segmento, turma).filter((s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase().trim())
    );
  }, [data.pendingStudents, unidade, segmento, turma, searchTerm]);

  // Auto-select first student when filter changes or initial load
  useEffect(() => {
    if (
      filteredEvaluated.length > 0 &&
      !filteredEvaluated.some((s) => s.id === selectedId)
    ) {
      setSelectedId(filteredEvaluated[0].id);
    }
  }, [filteredEvaluated, selectedId]);

  const selectedStudent: StudentEvaluated | undefined = useMemo(
    () => data.students.find((s) => s.id === selectedId) || filteredEvaluated[0],
    [data.students, selectedId, filteredEvaluated]
  );

  const classInfo = selectedStudent ? data.classes[selectedStudent.turmaKey] : null;

  // Comparison chart data: Student vs Class Average across 4 fields
  const comparisonChartData = useMemo(() => {
    if (!selectedStudent || !classInfo) return [];
    return data.metadata.fields.map((f) => ({
      campo:
        f.key === 'postura'
          ? 'Postura'
          : f.key === 'linguagem'
          ? 'Linguagem'
          : f.key === 'visomotora'
          ? 'Visomotora'
          : 'Lúdico Social',
      aluno: selectedStudent.fields[f.key].pct ?? 0,
      turma: classInfo.fieldAvgs[f.key],
    }));
  }, [data.metadata.fields, selectedStudent, classInfo]);

  // Skills split into Alcançadas (S) vs Em Desenvolvimento (N)
  const { achievedSkills, developingSkills } = useMemo(() => {
    if (!selectedStudent || !classInfo) {
      return { achievedSkills: [], developingSkills: [] };
    }
    const achieved = [];
    const developing = [];
    for (const skill of classInfo.skills) {
      const resp = selectedStudent.responses[skill.code];
      if (resp === 'S') {
        achieved.push(skill);
      } else if (resp === 'N') {
        developing.push(skill);
      }
    }
    return { achievedSkills: achieved, developingSkills: developing };
  }, [selectedStudent, classInfo]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Sidebar: Student Search & List (hidden on print) */}
      <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70">
          <h2 className="text-sm font-bold text-everest-navy mb-2.5 flex items-center gap-2">
            <User className="w-4 h-4 text-everest-blue" />
            Selecionar Aluno ({filteredEvaluated.length})
          </h2>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome do aluno..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-everest-blue bg-white"
            />
          </div>
        </div>

        <div className="max-h-[580px] overflow-y-auto divide-y divide-slate-100">
          {filteredEvaluated.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Nenhum aluno avaliado encontrado para o filtro atual.
            </div>
          ) : (
            filteredEvaluated.map((st) => {
              const isSelected = selectedStudent?.id === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => setSelectedId(st.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-everest-navy text-white'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{st.name}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        isSelected ? 'text-blue-200' : 'text-slate-500'
                      }`}
                    >
                      {st.turma} ({st.unidade === 'Curitiba' ? 'CWB' : 'RJ'}) • {st.segmento} • {st.age ?? '—'} anos
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : `border ${getPctBadgeStyle(st.overallPct)}`
                    }`}
                  >
                    {st.overallPct.toFixed(0)}%
                  </span>
                </button>
              );
            })
          )}

          {filteredPending.length > 0 && (
            <div className="bg-amber-50/60 p-3 border-t border-amber-200">
              <div className="text-[11px] font-bold text-amber-800 mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Pendentes / Sem Avaliação ({filteredPending.length})
              </div>
              <div className="space-y-1">
                {filteredPending.map((p) => (
                  <div
                    key={p.id}
                    className="text-[11px] text-amber-900/80 flex items-center justify-between"
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="text-[10px] font-semibold bg-amber-200/70 px-1.5 py-0.5 rounded">
                      {p.turma}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Individual Report (Printable A4 Portrait) */}
      <div className="lg:col-span-8 print-full-width">
        {selectedStudent && classInfo ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-6 print:border-0 print:shadow-none print:p-0">
            {/* Report Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="flex items-center gap-3.5">
                <img
                  src="/logo-everest.jpeg"
                  alt="Colégio Everest"
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 bg-white p-0.5 shrink-0"
                />
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-everest-blue">
                    Relatório Individual • Pautas Maturativas
                  </div>
                  <h2 className="text-xl font-extrabold text-everest-navy leading-tight">
                    {selectedStudent.name}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Turma <strong>{selectedStudent.turma}</strong> ({selectedStudent.segmento}) •
                    Idade: <strong>{selectedStudent.age ?? '—'} anos</strong> • Colégio Everest {selectedStudent.unidade}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-center">
                <div className="text-right bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                    Alcance Global
                  </div>
                  <div className="text-xl font-extrabold text-everest-navy leading-none mt-0.5">
                    {selectedStudent.overallPct.toFixed(1)}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {selectedStudent.totalAchieved}/{selectedStudent.totalAnswered} itens (`S`)
                  </div>
                </div>

                <button
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-everest-navy hover:bg-everest-blue text-white text-xs font-bold shadow-sm transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Gerar PDF (A4)
                </button>
              </div>
            </div>

            {/* 4 Fields Summary Cards + Comparison Chart */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 break-inside-avoid">
              {/* Field Cards */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Desempenho por Campo vs. Média da Turma ({selectedStudent.turma})
                </h3>
                {data.metadata.fields.map((f) => {
                  const stField = selectedStudent.fields[f.key];
                  const clsAvg = classInfo.fieldAvgs[f.key];
                  const pctVal = stField.pct;
                  const diff = pctVal !== null ? pctVal - clsAvg : null;
                  return (
                    <div
                      key={f.key}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/50"
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-everest-navy">{f.label}</span>
                        <span className="font-bold text-slate-800">
                          {pctVal !== null ? `${pctVal.toFixed(1)}%` : 'N/A'}{' '}
                          <span className="text-[11px] font-normal text-slate-500">
                            ({stField.achieved}/{stField.total})
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-everest-blue rounded-full"
                          style={{ width: `${pctVal ?? 0}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                        <span>Média da turma: {clsAvg.toFixed(1)}%</span>
                        {diff !== null ? (
                          <span
                            className={`font-semibold ${
                              diff >= 0 ? 'text-emerald-700' : 'text-everest-red'
                            }`}
                          >
                            {diff >= 0 ? `+${diff.toFixed(1)} p.p.` : `${diff.toFixed(1)} p.p.`}
                          </span>
                        ) : (
                          <span className="text-slate-400">Sem itens respondidos</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Comparison Bar Chart */}
              <div className="bg-slate-50/50 rounded-xl border border-slate-200 p-4 flex flex-col">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Comparativo Visual (Aluno × Turma)
                </h3>
                <div className="h-[240px] w-full flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={comparisonChartData}
                      margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="campo"
                        tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                        axisLine={{ stroke: '#CBD5E1' }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fill: '#64748B', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val: number) => `${val.toFixed(1)}%`}
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar
                        dataKey="aluno"
                        name="Aluno(a)"
                        fill="#0F294A"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                      />
                      <Bar
                        dataKey="turma"
                        name={`Média ${selectedStudent.turma}`}
                        fill="#94A3B8"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Skills Lists: Em Desenvolvimento (N) & Alcançadas (S) */}
            <div className="space-y-5">
              {/* Em Desenvolvimento (N) */}
              <div className="break-inside-avoid">
                <h3 className="text-sm font-bold text-everest-red flex items-center gap-2 mb-2.5">
                  <AlertCircle className="w-4 h-4" />
                  Habilidades Em Desenvolvimento — Marcação `N` ({developingSkills.length})
                </h3>
                {developingSkills.length === 0 ? (
                  <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                    Todas as habilidades avaliadas foram alcançadas (`S`).
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {developingSkills.map((sk) => (
                      <div
                        key={sk.code}
                        className="p-2.5 rounded-lg border border-red-200 bg-red-50/40 text-xs"
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="px-1.5 py-0.5 rounded bg-everest-red text-white font-bold text-[10px]">
                            {sk.code}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-600">
                            {sk.fieldLabel}
                          </span>
                        </div>
                        <p className="text-slate-800 leading-snug">{sk.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Alcançadas (S) */}
              <div>
                <h3 className="text-sm font-bold text-emerald-700 flex items-center gap-2 mb-2.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Habilidades Alcançadas — Marcação `S` ({achievedSkills.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {achievedSkills.map((sk) => (
                    <div
                      key={sk.code}
                      className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/30 text-xs break-inside-avoid"
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold text-[10px]">
                          {sk.code}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600">
                          {sk.fieldLabel}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-snug">{sk.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Selecione um aluno na lista ao lado para visualizar o relatório individual.
          </div>
        )}
      </div>
    </div>
  );
}
