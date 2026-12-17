import {
  FieldKey,
  PautasDataset,
  SegmentoFilter,
  StudentEvaluated,
  StudentPending,
  TurmaCode,
  TurmaFilter,
} from '@/types/pautas';

export const TURMA_LIST: TurmaCode[] = ['K4A', 'K4B', 'K5A', 'K5B'];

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

export const TURMA_COLORS: Record<TurmaCode, string> = {
  K4A: '#0F294A',
  K4B: '#1E56A0',
  K5A: '#0284C7',
  K5B: '#B91C1C',
};

export function getAllowedTurmas(segmento: SegmentoFilter): TurmaCode[] {
  if (segmento === 'Kinder IV') return ['K4A', 'K4B'];
  if (segmento === 'Kinder V') return ['K5A', 'K5B'];
  return TURMA_LIST;
}

export function filterStudents(
  students: StudentEvaluated[],
  segmento: SegmentoFilter,
  turma: TurmaFilter
): StudentEvaluated[] {
  return students.filter((s) => {
    if (segmento !== 'Todos' && s.segmento !== segmento) return false;
    if (turma !== 'Todas' && s.turma !== turma) return false;
    return true;
  });
}

export function filterPending(
  pending: StudentPending[],
  segmento: SegmentoFilter,
  turma: TurmaFilter
): StudentPending[] {
  return pending.filter((s) => {
    if (segmento !== 'Todos' && s.segmento !== segmento) return false;
    if (turma !== 'Todas' && s.turma !== turma) return false;
    return true;
  });
}

export function computeFilteredSummary(
  data: PautasDataset,
  segmento: SegmentoFilter,
  turma: TurmaFilter
) {
  const students = filterStudents(data.students, segmento, turma);
  const pending = filterPending(data.pendingStudents, segmento, turma);

  const count = students.length;
  const overallAvg =
    count > 0
      ? Number((students.reduce((acc, s) => acc + s.overallPct, 0) / count).toFixed(1))
      : 0;

  const fieldAvgs = {} as Record<FieldKey, number>;
  for (const field of data.metadata.fields) {
    fieldAvgs[field.key] =
      count > 0
        ? Number(
            (
              students.reduce((acc, s) => acc + s.fields[field.key].pct, 0) / count
            ).toFixed(1)
          )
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
