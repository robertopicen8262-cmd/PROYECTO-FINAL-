export type AnswerOption = 'CUMPLE' | 'NO_CUMPLE' | 'NA';

export type ShiftOption = 'Matutino' | 'Vespertino' | 'Nocturno';

export type AuditClassification = 'CONFORME' | 'OBSERVACIÓN' | 'NO CONFORME';

export type SectionKey = 's1' | 's2' | 's3' | 's4' | 's5';

export type QuestionKey = 'q1' | 'q2' | 'q3';

export interface SectionDefinition {
  key: SectionKey;
  code: string;
  title: string;
  japaneseName: string;
  spanishLabel: string;
  questions: {
    key: QuestionKey;
    text: string;
  }[];
}

export interface AuditSectionData {
  q1: AnswerOption;
  q2: AnswerOption;
  q3: AnswerOption;
  observations: string;
  cumpleCount: number;
  applicableCount: number;
  score: number;
}

export interface WorkArea {
  id: string;
  name: string;
  code: string;
  zone: string;
  responsible: string;
  active: boolean;
  ownerUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Audit5SRecord {
  id: string;
  auditNumber: string;
  areaId: string;
  areaName: string;
  auditorName: string;
  auditDate: string;
  shift: ShiftOption;
  sections: Record<SectionKey, AuditSectionData>;
  totalCumple: number;
  totalApplicable: number;
  totalScore: number;
  classification: AuditClassification;
  auditorSignature: string;
  responsibleSignature: string;
  ownerUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface NewAuditPayload {
  areaId: string;
  areaName: string;
  auditorName: string;
  auditDate: string;
  shift: ShiftOption;
  sections: Record<SectionKey, AuditSectionData>;
  totalCumple: number;
  totalApplicable: number;
  totalScore: number;
  classification: AuditClassification;
  auditorSignature: string;
  responsibleSignature: string;
}

export interface NewWorkAreaPayload {
  name: string;
  code: string;
  zone: string;
  responsible: string;
  active: boolean;
}
