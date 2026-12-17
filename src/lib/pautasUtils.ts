import {
  ClassSummary,
  FieldKey,
  PautasDataset,
  SegmentoFilter,
  StudentEvaluated,
  StudentPending,
  TurmaFilter,
  UnidadeFilter,
} from '@/types/pautas';

export const FIELD_SHORT_LABELS: Record<FieldKey, string> = {
  postura: 'Postura e Motricidade',
  linguagem: 'Linguagem',
  visomotora: 'Coord. Visomotora',
  ludico_social: 'Lúdico Social',
};

export const FIELD_COLORS: Record<FieldKey, string> = {
  postura: '#0F294A',
  linguagem: '#1E56A0',
  visomotora: '#0284C7',
  ludico_social: '#B91C1C',
};

const COLOR_PALETTE = [
  '#0F294A',
  '#1E56A0',
  '#0284C7',
  '#B91C1C',
  '#0D9488',
  '#D97706',
  '#7C3AED',
  '#059669',
  '#DC2626',
  '#4F46E5',
];

const FIXED_CLASS_COLORS: Record<string, string> = {
  'Rio de Janeiro::K4A': '#0F294A',
  'Rio de Janeiro::K4B': '#1E56A0',
  'Rio de Janeiro::K5A': '#0284C7',
  'Rio de Janeiro::K5B': '#B91C1C',
  'Curitiba::K4AM': '#0F294A',
  'Curitiba::K4BM': '#1E56A0',
  'Curitiba::K4ATT': '#0D9488',
  'Curitiba::K5A': '#0284C7',
  'Curitiba::K5B': '#B91C1C',
  'Curitiba::K5C': '#D97706',
};

export function getClassColor(classKey: string, index = 0): string {
  return FIXED_CLASS_COLORS[classKey] || COLOR_PALETTE[index % COLOR_PALETTE.length];
}

export function formatClassLabel(cls: Pick<ClassSummary, 'turma' | 'unidade'>, includeUnidade: boolean): string {
  if (!includeUnidade) return cls.turma;
  const suffix = cls.unidade === 'Curitiba' ? 'CWB' : 'RJ';
  return `${cls.turma} (${suffix})`;
}

export function getAvailableClasses(
  data: PautasDataset,
  unidade: UnidadeFilter,
  segmento: SegmentoFilter
): ClassSummary[] {
  return Object.values(data.classes).filter((cls) => {
    if (unidade !== 'Todas' && cls.unidade !== unidade) return false;
    if (segmento !== 'Todos' && cls.segmento !== segmento) return false;
    return true;
  });
}

export function filterStudents(
  students: StudentEvaluated[],
  unidade: UnidadeFilter,
  segmento: SegmentoFilter,
  turmaKey: TurmaFilter
): StudentEvaluated[] {
  return students.filter((s) => {
    if (unidade !== 'Todas' && s.unidade !== unidade) return false;
    if (segmento !== 'Todos' && s.segmento !== segmento) return false;
    if (turmaKey !== 'Todas' && s.turmaKey !== turmaKey) return false;
    return true;
  });
}

export function filterPending(
  pending: StudentPending[],
  unidade: UnidadeFilter,
  segmento: SegmentoFilter,
  turmaKey: TurmaFilter
): StudentPending[] {
  return pending.filter((s) => {
    if (unidade !== 'Todas' && s.unidade !== unidade) return false;
    if (segmento !== 'Todos' && s.segmento !== segmento) return false;
    if (turmaKey !== 'Todas' && s.turmaKey !== turmaKey) return false;
    return true;
  });
}

export function computeFilteredSummary(
  data: PautasDataset,
  unidade: UnidadeFilter,
  segmento: SegmentoFilter,
  turmaKey: TurmaFilter
) {
  const students = filterStudents(data.students, unidade, segmento, turmaKey);
  const pending = filterPending(data.pendingStudents, unidade, segmento, turmaKey);

  const count = students.length;
  const overallAvg =
    count > 0
      ? Number((students.reduce((acc, s) => acc + s.overallPct, 0) / count).toFixed(1))
      : 0;

  const fieldAvgs = {} as Record<FieldKey, number>;
  for (const field of data.metadata.fields) {
    const validPcts = students
      .map((s) => s.fields[field.key].pct)
      .filter((p): p is number => p !== null);
    fieldAvgs[field.key] =
      validPcts.length > 0
        ? Number((validPcts.reduce((acc, p) => acc + p, 0) / validPcts.length).toFixed(1))
        : 0;
  }

  let bestField = data.metadata.fields[0];
  let worstField = data.metadata.fields[0];
  for (const field of data.metadata.fields) {
    if (fieldAvgs[field.key] > fieldAvgs[bestField.key]) bestField = field;
    if (fieldAvgs[field.key] < fieldAvgs[worstField.key]) worstField = field;
  }

  return {
    evaluatedCount: count,
    pendingCount: pending.length,
    overallAvg,
    fieldAvgs,
    bestField: { ...bestField, pct: fieldAvgs[bestField.key] },
    worstField: { ...worstField, pct: fieldAvgs[worstField.key] },
  };
}

export function getPctBadgeStyle(pct: number): string {
  if (pct >= 85) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (pct >= 70) return 'bg-blue-50 text-blue-700 border-blue-200';
  if (pct >= 55) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-red-50 text-red-700 border-red-200';
}

export function getHeatmapCellStyle(pct: number): string {
  if (pct >= 90) return 'bg-emerald-600 text-white';
  if (pct >= 75) return 'bg-emerald-100 text-emerald-900 border border-emerald-200';
  if (pct >= 60) return 'bg-amber-100 text-amber-900 border border-amber-200';
  if (pct >= 40) return 'bg-orange-200 text-orange-950 border border-orange-300';
  return 'bg-red-600 text-white';
}
