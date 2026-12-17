export type FieldKey = 'postura' | 'linguagem' | 'visomotora' | 'ludico_social';

export type SegmentoFilter = 'Todos' | 'Kinder IV' | 'Kinder V';
export type TurmaCode = 'K4A' | 'K4B' | 'K5A' | 'K5B';
export type TurmaFilter = 'Todas' | TurmaCode;

export interface FieldMeta {
  key: FieldKey;
  label: string;
  prefix: string;
}

export interface StudentFieldStat {
  achieved: number;
  total: number;
  pct: number;
}

export interface StudentEvaluated {
  id: string;
  name: string;
  turma: TurmaCode;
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
  turma: TurmaCode;
  segmento: 'Kinder IV' | 'Kinder V';
  age: null;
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

export interface PautasDataset {
  metadata: {
    instrumento: string;
    unidade: string;
    rede: string;
    fields: FieldMeta[];
  };
  summary: {
    evaluatedCount: number;
    pendingCount: number;
    overallAvg: number;
    fieldAvgs: Record<FieldKey, number>;
  };
  segments: Record<'Kinder IV' | 'Kinder V', SegmentSummary>;
  classes: Record<TurmaCode, ClassSummary>;
  students: StudentEvaluated[];
  pendingStudents: StudentPending[];
}
