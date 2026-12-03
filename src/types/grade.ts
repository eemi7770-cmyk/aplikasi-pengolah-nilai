export type SemesterType = 'Ganjil' | 'Genap';

export type MathMethod =
  | 'pembobotan'
  | 'rata_rata'
  | 'min_max'
  | 'skala_proporsional'
  | 'konversi_skala';

export type AppMode = 'resmi' | 'simulasi';

export type FollowUpType =
  | ''
  | 'Remedial'
  | 'Pengayaan'
  | 'Asesmen Ulang'
  | 'Pendampingan Khusus';

export type PredicateLetter = 'A' | 'B' | 'C' | 'D';

export interface SchoolIdentity {
  schoolName: string;
  teacherName: string;
  teacherNip: string;
  principalName: string;
  principalNip: string;
  academicYear: string;
  semester: SemesterType;
  gradeClass: string;
  phase: string;
  activeSubject: string;
  city: string;
  reportDate: string;
}

export interface GradeWeights {
  tugas: number;
  uh: number;
  pts: number;
  pas: number;
}

export interface PredicateRule {
  grade: PredicateLetter;
  min: number;
  max: number;
  label: string;
}

export interface GradeSettings {
  kktp: number;
  minDisplay: number;
  maxDisplay: number;
  decimals: 0 | 1 | 2;
  weights: GradeWeights;
  predicates: PredicateRule[];
  mode: AppMode;
  mathMethod: MathMethod;
  inputScaleMin: number;
  inputScaleMax: number;
  officialApprovedBySubject: Record<string, string | null>;
  privacyMaskNames: boolean;
}

export interface ScoreComponents {
  tugas: number | null;
  uh: number | null;
  pts: number | null;
  pas: number | null;
}

export interface StudentSubjectRecord {
  scores: ScoreComponents;
  originalBaseline: ScoreComponents;
  conversionApproved: boolean;
  teacherNote: string;
  followUp: FollowUpType;
  updatedAt: string;
}

export interface Student {
  id: string;
  no: number;
  name: string;
  recordsBySubject: Record<string, StudentSubjectRecord>;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  subject: string;
  studentName?: string;
  detail: string;
  previousValue?: string;
  newValue?: string;
}

export interface AppState {
  version: number;
  identity: SchoolIdentity;
  subjects: string[];
  settings: GradeSettings;
  students: Student[];
  auditLog: AuditEntry[];
  lastSavedAt: string;
}

export interface ComputedStudentRow {
  student: Student;
  record: StudentSubjectRecord;
  scores: ScoreComponents;
  missingComponents: Array<'Tugas' | 'UH' | 'PTS' | 'PAS/PAT'>;
  hasMissingComponents: boolean;
  hasAnyScore: boolean;
  rawOriginalUnrounded: number | null;
  rawOriginalRounded: number | null;
  convertedUnrounded: number | null;
  convertedRounded: number | null;
  effectiveUnrounded: number | null;
  effectiveRounded: number | null;
  diffValue: number | null;
  predicate: PredicateLetter | '-';
  predicateLabel: string;
  isTuntas: boolean | null;
  rankOriginal: number | null;
  rankFinal: number | null;
  rankDelta: number | null;
  approvalStatus: 'Nilai Resmi' | 'Disetujui Guru' | 'Simulasi (Belum Disetujui)' | 'Belum Lengkap';
}

export interface DistributionBucket {
  label: string;
  min: number;
  max: number;
  originalCount: number;
  effectiveCount: number;
}

export interface ClassSummary {
  totalStudents: number;
  gradedStudents: number;
  completeStudents: number;
  incompleteStudents: number;
  averageOriginal: number | null;
  averageFinal: number | null;
  highestFinal: number | null;
  lowestFinal: number | null;
  highestOriginal: number | null;
  lowestOriginal: number | null;
  tuntasCount: number;
  belumTuntasCount: number;
  ketuntasanPercent: number;
  distribution: DistributionBucket[];
  predicateCounts: Record<PredicateLetter, number>;
  componentAverages: {
    tugas: number | null;
    uh: number | null;
    pts: number | null;
    pas: number | null;
  };
  edgeCaseNote: string | null;
}
