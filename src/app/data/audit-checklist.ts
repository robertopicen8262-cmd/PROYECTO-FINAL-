import { AuditClassification, SectionDefinition } from '../models/audit.model';

export const AUDIT_5S_SECTIONS: SectionDefinition[] = [
  {
    key: 's1',
    code: '1S',
    title: '1S - SEIRI (CLASIFICAR)',
    japaneseName: 'SEIRI',
    spanishLabel: 'CLASIFICAR',
    questions: [
      { key: 'q1', text: '¿HAY OBJETOS INNECESARIOS?' },
      { key: 'q2', text: '¿HERRAMIENTAS EN BUEN ESTADO?' },
      { key: 'q3', text: '¿MATERIAL OBSOLETO RETIRADO?' },
    ],
  },
  {
    key: 's2',
    code: '2S',
    title: '2S - SEITON (ORDENAR)',
    japaneseName: 'SEITON',
    spanishLabel: 'ORDENAR',
    questions: [
      { key: 'q1', text: '¿LUGAR DEFINIDO PARA CADA COSA?' },
      { key: 'q2', text: '¿PASILLOS LIBRES?' },
      { key: 'q3', text: '¿ETIQUETAS VISIBLES?' },
    ],
  },
  {
    key: 's3',
    code: '3S',
    title: '3S - SEISO (LIMPIAR)',
    japaneseName: 'SEISO',
    spanishLabel: 'LIMPIAR',
    questions: [
      { key: 'q1', text: '¿PISO LIMPIO?' },
      { key: 'q2', text: '¿MÁQUINAS LIMPIAS?' },
      { key: 'q3', text: '¿BOTES DE BASURA VACÍOS?' },
    ],
  },
  {
    key: 's4',
    code: '4S',
    title: '4S - SEIKETSU (ESTANDARIZAR)',
    japaneseName: 'SEIKETSU',
    spanishLabel: 'ESTANDARIZAR',
    questions: [
      { key: 'q1', text: '¿HAY ESTÁNDARES VISIBLES?' },
      { key: 'q2', text: '¿SEÑALIZACIÓN CLARA?' },
      { key: 'q3', text: '¿CONTROLES VISUALES ACTUALIZADOS?' },
    ],
  },
  {
    key: 's5',
    code: '5S',
    title: '5S - SHITSUKE (DISCIPLINA)',
    japaneseName: 'SHITSUKE',
    spanishLabel: 'DISCIPLINA',
    questions: [
      { key: 'q1', text: '¿USAN EL EPP?' },
      { key: 'q2', text: '¿SIGUEN LOS PROCEDIMIENTOS?' },
      { key: 'q3', text: '¿SE REALIZAN AUDITORÍAS PERIÓDICAS?' },
    ],
  },
];

export const SHIFT_OPTIONS = ['Matutino', 'Vespertino', 'Nocturno'] as const;

export const DEFAULT_BAKERY_AREAS = [
  {
    code: 'EST-01',
    name: 'Hornos Industriales',
    zone: 'Horneado',
    responsible: 'Jefe de Hornos',
    active: true,
  },
  {
    code: 'EST-02',
    name: 'Amasado y Fermentación',
    zone: 'Producción',
    responsible: 'Maestro Panadero',
    active: true,
  },
  {
    code: 'EST-03',
    name: 'Línea de Moldeado y Corte',
    zone: 'Formado',
    responsible: 'Supervisor de Línea',
    active: true,
  },
  {
    code: 'EST-04',
    name: 'Enfriamiento y Rebanado',
    zone: 'Acabado',
    responsible: 'Coordinador de Calidad',
    active: true,
  },
  {
    code: 'EST-05',
    name: 'Empaque y Etiquetado',
    zone: 'Empaque',
    responsible: 'Líder de Empaque',
    active: true,
  },
  {
    code: 'EST-06',
    name: 'Almacén de Harinas y Levaduras',
    zone: 'Materias Primas',
    responsible: 'Encargado de Almacén',
    active: true,
  },
];

export function classify5SScore(score: number): AuditClassification {
  if (score >= 95) {
    return 'CONFORME';
  }
  if (score >= 85) {
    return 'OBSERVACIÓN';
  }
  return 'NO CONFORME';
}
