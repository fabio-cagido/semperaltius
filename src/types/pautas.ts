export type FieldKey = 'postura' | 'linguagem' | 'visomotora' | 'ludico_social';

export type UnidadeName = 'Curitiba' | 'Rio de Janeiro';
export type UnidadeFilter = 'Todas' | UnidadeName;
export type SegmentoFilter = 'Todos' | 'Kinder IV' | 'Kinder V';
export type TurmaCode = string;
export type TurmaFilter = 'Todas' | string;

export interface FieldMeta {
  key: FieldKey;
  label: string;
  prefix: string;
}

export interface StudentFieldStat {
  achieved: number;
  total: number;
  pct: number | null;
}

export interface StudentEvaluated {
  id: string;
  name: string;
  unidade: UnidadeName;
  turma: TurmaCode;
  turmaKey: string;
  segmento: 'Kinder IV' | 'Kinder V';
  age: number | null;
  status: 'evaluated';
  overallPct: number;
  totalAchieved: number;
  totalAnswered: number;
  fields: Record<FieldKey, StudentFieldStat>;
  responses: Record<string, 'S' | 'N' | null>;
}

export interface StudentPending {
  id: string;
  name: string;
  unidade: UnidadeName;
  turma: TurmaCode;
  turmaKey: string;
  segmento: 'Kinder IV' | 'Kinder V';
  age: number | null;
  status: 'pending';
}

export interface SkillStat {
  code: string;
  number: number;
  fieldKey: FieldKey;
  fieldLabel: string;
  description: string;
  headerCell: string;
  achievedCount: number;
  notAchievedCount: number;
  totalResponses: number;
  pct: number;
}

export interface ClassSummary {
  key: string;
  unidade: UnidadeName;
  turma: TurmaCode;
  segmento: 'Kinder IV' | 'Kinder V';
  evaluatedCount: number;
  pendingCount: number;
  overallAvg: number;
  fieldAvgs: Record<FieldKey, number>;
  ageDistribution: Record<string, number>;
  skills: SkillStat[];
}

export interface SegmentSummary {
  segmento: 'Kinder IV' | 'Kinder V';
  evaluatedCount: number;
  pendingCount: number;
  overallAvg: number;
  fieldAvgs: Record<FieldKey, number>;
}

export interface UnidadeSummary {
  unidade: UnidadeName;
  evaluatedCount: number;
  pendingCount: number;
  overallAvg: number;
  fieldAvgs: Record<FieldKey, number>;
}

export interface PautasDataset {
  metadata: {
    instrumento: string;
    unidades: UnidadeName[];
    rede: string;
    fields: FieldMeta[];
  };
  summary: {
    evaluatedCount: number;
    pendingCount: number;
    overallAvg: number;
    fieldAvgs: Record<FieldKey, number>;
  };
  byUnidade: Record<UnidadeName, UnidadeSummary>;
  segments: Record<'Kinder IV' | 'Kinder V', SegmentSummary>;
  classes: Record<string, ClassSummary>;
  students: StudentEvaluated[];
  pendingStudents: StudentPending[];
}
