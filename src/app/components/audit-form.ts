import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {
  AUDIT_5S_SECTIONS,
  SHIFT_OPTIONS,
  classify5SScore,
} from '../data/audit-checklist';
import { FirebaseStore } from '../core/firebase-store';
import {
  AnswerOption,
  AuditSectionData,
  QuestionKey,
  SectionKey,
  ShiftOption,
} from '../models/audit.model';
import { SignaturePad } from './signature-pad';

type SectionResponses = Record<
  SectionKey,
  {
    q1: AnswerOption | null;
    q2: AnswerOption | null;
    q3: AnswerOption | null;
    observations: string;
  }
>;

function createEmptyResponses(): SectionResponses {
  return {
    s1: { q1: null, q2: null, q3: null, observations: '' },
    s2: { q1: null, q2: null, q3: null, observations: '' },
    s3: { q1: null, q2: null, q3: null, observations: '' },
    s4: { q1: null, q2: null, q3: null, observations: '' },
    s5: { q1: null, q2: null, q3: null, observations: '' },
  };
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Component({
  selector: 'app-audit-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule, SignaturePad],
  template: `
    <div class="mx-auto max-w-[1280px] space-y-4">
      @if (savedNotice(); as notice) {
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-emerald-950"
          role="status"
        >
          <div class="flex items-center gap-3">
            <mat-icon class="text-emerald-700">check_circle</mat-icon>
            <div>
              <p class="text-sm font-semibold">
                Auditoría {{ notice.auditNumber }} guardada correctamente en Firestore
              </p>
              <p class="text-xs text-emerald-800 font-mono tabular-nums">
                {{ notice.areaName }} · Puntaje: {{ notice.score }}% · {{ notice.classification }}
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="viewHistoryRequested.emit()"
              class="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0"
            >
              <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">history</mat-icon>
              <span>Ver en Historial</span>
            </button>
            <button
              type="button"
              (click)="savedNotice.set(null)"
              class="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
              aria-label="Cerrar notificación"
            >
              <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">close</mat-icon>
            </button>
          </div>
        </div>
      }

      @if (validationError(); as errMsg) {
        <div
          class="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-red-900"
          role="alert"
        >
          <div class="flex items-start gap-2.5">
            <mat-icon class="mt-0.5 text-red-600 shrink-0">error_outline</mat-icon>
            <div>
              <p class="text-sm font-semibold">Faltan datos obligatorios para guardar</p>
              <p class="text-xs text-red-800 mt-0.5">{{ errMsg }}</p>
            </div>
          </div>
          <button
            type="button"
            (click)="validationError.set(null)"
            class="rounded-lg p-1 text-red-700 hover:bg-red-100"
            aria-label="Cerrar alerta"
          >
            <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">close</mat-icon>
          </button>
        </div>
      }

      @if (confirmResetOpen()) {
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-amber-950"
        >
          <div class="flex items-center gap-2.5 text-sm font-medium">
            <mat-icon class="text-amber-700">warning_amber</mat-icon>
            <span>
              {{
                confirmMode() === 'cancel'
                  ? '¿Seguro que deseas cancelar el registro actual sin guardar los cambios?'
                  : '¿Deseas limpiar el formulario actual para iniciar una nueva auditoría?'
              }}
            </span>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="executeReset()"
              class="inline-flex items-center gap-1.5 rounded-lg bg-[#064545] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#043333] whitespace-nowrap shrink-0"
            >
              <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">done</mat-icon>
              <span>Sí, limpiar formulario</span>
            </button>
            <button
              type="button"
              (click)="confirmResetOpen.set(false)"
              class="rounded-lg border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
            >
              Continuar editando
            </button>
          </div>
        </div>
      }

      <!-- Main 5S Form Sheet (Faithful to Sketch Layout) -->
      <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <!-- Top Form Header -->
        <div
          class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 items-center justify-center rounded-lg bg-[#609191]/15 text-[#064545] shrink-0"
              aria-hidden="true"
            >
              <!-- Subtle bread/wheat quality stamp SVG -->
              <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M5 14c0-4.2 3.2-7 7-7s7 2.8 7 7v2.5A2.5 2.5 0 0 1 16.5 19h-9A2.5 2.5 0 0 1 5 16.5V14Z" />
                <path d="M9 9.5l2 3M12 8.5l2 3.2M15 9.8l1.6 2.5" stroke-linecap="round" />
              </svg>
            </div>
            <div>
              <h1 class="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                CHECKLIST DE AUDITORÍA 5S
              </h1>
              <p class="text-xs text-slate-500">
                Control de calidad e higiene industrial · Planta de Panificación
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="requestReset('new')"
            class="inline-flex items-center gap-2 rounded-lg border border-[#064545] bg-white px-4 py-2 text-xs font-bold tracking-wide text-[#064545] transition-colors hover:bg-[#064545] hover:text-white whitespace-nowrap shrink-0"
          >
            <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">add_circle_outline</mat-icon>
            <span>NUEVA AUDITORÍA</span>
          </button>
        </div>

        <!-- 4 General Data Fields Row (Matching Sketch) -->
        <form [formGroup]="metaForm" class="border-b border-slate-200 bg-slate-50/70 px-5 py-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <!-- ÁREA / ESTACIÓN -->
            <div class="flex flex-col gap-1.5">
              <label for="audit-area" class="text-xs font-bold tracking-wide text-slate-700 uppercase">
                ÁREA / ESTACIÓN *
              </label>
              <select
                id="audit-area"
                formControlName="areaId"
                class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#064545] focus:outline-none focus:ring-2 focus:ring-[#609191]/30"
              >
                <option value="">Seleccionar estación...</option>
                @for (area of store.activeWorkAreas(); track area.id) {
                  <option [value]="area.id">{{ area.code }} · {{ area.name }}</option>
                }
              </select>
              @if (store.activeWorkAreas().length === 0 && !store.loadingAreas()) {
                <button
                  type="button"
                  (click)="goToConfigRequested.emit()"
                  class="text-left text-xs font-medium text-[#064545] underline"
                >
                  Configurar áreas de trabajo
                </button>
              }
            </div>

            <!-- AUDITOR -->
            <div class="flex flex-col gap-1.5">
              <label for="audit-auditor" class="text-xs font-bold tracking-wide text-slate-700 uppercase">
                AUDITOR *
              </label>
              <input
                id="audit-auditor"
                type="text"
                formControlName="auditorName"
                maxlength="80"
                placeholder="Nombre del auditor"
                class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#064545] focus:outline-none focus:ring-2 focus:ring-[#609191]/30"
              />
            </div>

            <!-- FECHA -->
            <div class="flex flex-col gap-1.5">
              <label for="audit-date" class="text-xs font-bold tracking-wide text-slate-700 uppercase">
                FECHA *
              </label>
              <div class="relative">
                <input
                  id="audit-date"
                  type="date"
                  formControlName="auditDate"
                  class="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 focus:border-[#064545] focus:outline-none focus:ring-2 focus:ring-[#609191]/30"
                />
              </div>
            </div>

            <!-- TURNO -->
            <div class="flex flex-col gap-1.5">
              <label for="audit-shift" class="text-xs font-bold tracking-wide text-slate-700 uppercase">
                TURNO *
              </label>
              <select
                id="audit-shift"
                formControlName="shift"
                class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#064545] focus:outline-none focus:ring-2 focus:ring-[#609191]/30"
              >
                @for (shift of shiftOptions; track shift) {
                  <option [value]="shift">{{ shift }}</option>
                }
              </select>
            </div>
          </div>
        </form>

        <!-- 5S Checklist Sections (1S - 5S) -->
        <div class="divide-y divide-slate-200 p-4 sm:p-5 space-y-4">
          @for (section of sectionsDef; track section.key) {
            @let secSummary = sectionSummaries()[section.key];
            <div class="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <!-- Section Header (#609191) -->
              <div
                class="flex flex-wrap items-center justify-between gap-2 bg-[#609191] px-4 py-2.5 text-white"
              >
                <h2 class="text-sm font-bold tracking-wide uppercase">
                  {{ section.title }}
                </h2>
                <span class="font-mono text-xs font-semibold tabular-nums text-white/95">
                  @if (secSummary.answeredCount > 0) {
                    {{ secSummary.cumpleCount }}/{{ secSummary.applicableCount }} aplicables ·
                    {{ secSummary.score }}%
                  } @else {
                    0/3 respondidas
                  }
                </span>
              </div>

              <!-- Section Body: Left Questions + Right Observaciones (Matching Sketch) -->
              <div class="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr]">
                <!-- Questions Rows -->
                <div class="divide-y divide-slate-100">
                  @for (q of section.questions; track q.key; let qIdx = $index) {
                    @let currentVal = responses()[section.key][q.key];
                    <div
                      class="flex flex-col justify-between gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <span class="text-xs font-semibold tracking-wide text-slate-800 sm:text-[13px]">
                        {{ qIdx + 1 }}. {{ q.text }}
                      </span>

                      <div
                        class="flex items-center gap-2 sm:gap-3 shrink-0"
                        role="radiogroup"
                        [attr.aria-label]="q.text"
                      >
                        <!-- CUMPLE -->
                        <label
                          class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors select-none whitespace-nowrap"
                          [class.border-[#064545]]="currentVal === 'CUMPLE'"
                          [class.bg-[#064545]/8]="currentVal === 'CUMPLE'"
                          [class.text-[#064545]]="currentVal === 'CUMPLE'"
                          [class.border-slate-200]="currentVal !== 'CUMPLE'"
                          [class.text-slate-700]="currentVal !== 'CUMPLE'"
                          [class.hover:bg-slate-50]="currentVal !== 'CUMPLE'"
                        >
                          <input
                            type="radio"
                            class="sr-only"
                            [name]="section.key + '_' + q.key"
                            [checked]="currentVal === 'CUMPLE'"
                            (change)="setAnswer(section.key, q.key, 'CUMPLE')"
                          />
                          <span
                            class="flex h-4 w-4 items-center justify-center rounded-full border"
                            [class.border-[#064545]]="currentVal === 'CUMPLE'"
                            [class.border-slate-400]="currentVal !== 'CUMPLE'"
                          >
                            @if (currentVal === 'CUMPLE') {
                              <span class="h-2 w-2 rounded-full bg-[#064545]"></span>
                            }
                          </span>
                          <span>CUMPLE</span>
                        </label>

                        <!-- NO CUMPLE -->
                        <label
                          class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors select-none whitespace-nowrap"
                          [class.border-red-600]="currentVal === 'NO_CUMPLE'"
                          [class.bg-red-50]="currentVal === 'NO_CUMPLE'"
                          [class.text-red-700]="currentVal === 'NO_CUMPLE'"
                          [class.border-slate-200]="currentVal !== 'NO_CUMPLE'"
                          [class.text-slate-700]="currentVal !== 'NO_CUMPLE'"
                          [class.hover:bg-slate-50]="currentVal !== 'NO_CUMPLE'"
                        >
                          <input
                            type="radio"
                            class="sr-only"
                            [name]="section.key + '_' + q.key"
                            [checked]="currentVal === 'NO_CUMPLE'"
                            (change)="setAnswer(section.key, q.key, 'NO_CUMPLE')"
                          />
                          <span
                            class="flex h-4 w-4 items-center justify-center rounded-full border"
                            [class.border-red-600]="currentVal === 'NO_CUMPLE'"
                            [class.border-slate-400]="currentVal !== 'NO_CUMPLE'"
                          >
                            @if (currentVal === 'NO_CUMPLE') {
                              <span class="h-2 w-2 rounded-full bg-red-600"></span>
                            }
                          </span>
                          <span>NO CUMPLE</span>
                        </label>

                        <!-- N/A -->
                        <label
                          class="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors select-none whitespace-nowrap"
                          [class.border-slate-600]="currentVal === 'NA'"
                          [class.bg-slate-100]="currentVal === 'NA'"
                          [class.text-slate-900]="currentVal === 'NA'"
                          [class.border-slate-200]="currentVal !== 'NA'"
                          [class.text-slate-600]="currentVal !== 'NA'"
                          [class.hover:bg-slate-50]="currentVal !== 'NA'"
                        >
                          <input
                            type="radio"
                            class="sr-only"
                            [name]="section.key + '_' + q.key"
                            [checked]="currentVal === 'NA'"
                            (change)="setAnswer(section.key, q.key, 'NA')"
                          />
                          <span
                            class="flex h-4 w-4 items-center justify-center rounded-full border"
                            [class.border-slate-700]="currentVal === 'NA'"
                            [class.border-slate-400]="currentVal !== 'NA'"
                          >
                            @if (currentVal === 'NA') {
                              <span class="h-2 w-2 rounded-full bg-slate-700"></span>
                            }
                          </span>
                          <span>N/A</span>
                        </label>
                      </div>
                    </div>
                  }
                </div>

                <!-- Right Column: OBSERVACIONES -->
                <div
                  class="flex flex-col border-t border-slate-200 bg-slate-50/40 p-3.5 lg:border-t-0 lg:border-l"
                >
                  <label
                    [for]="'obs-' + section.key"
                    class="mb-1.5 text-xs font-bold tracking-wide text-slate-700 uppercase"
                  >
                    OBSERVACIONES
                  </label>
                  <textarea
                    [id]="'obs-' + section.key"
                    rows="4"
                    maxlength="500"
                    [value]="responses()[section.key].observations"
                    (input)="setObservation(section.key, $any($event.target).value)"
                    placeholder="Hallazgos, acciones correctivas o notas..."
                    class="h-full min-h-[96px] w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#064545] focus:outline-none focus:ring-2 focus:ring-[#609191]/30"
                  ></textarea>
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Bottom Score, Signatures & Actions Footer (Matching Sketch) -->
        <div class="border-t border-slate-200 bg-slate-50/80 px-5 py-5">
          <div class="grid grid-cols-1 items-end gap-5 md:grid-cols-12">
            <!-- PUNTAJE TOTAL -->
            <div class="md:col-span-3">
              <span class="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase">
                PUNTAJE TOTAL
              </span>
              <div
                class="flex h-[106px] flex-col justify-between rounded-lg border border-slate-300 bg-white p-3.5"
              >
                <div class="flex items-baseline justify-between gap-2">
                  <span class="font-mono text-3xl font-bold tabular-nums text-slate-900">
                    {{ totalSummary().score }}%
                  </span>
                  <span class="font-mono text-xs text-slate-500 tabular-nums">
                    {{ totalSummary().answered }}/15
                  </span>
                </div>

                <div class="space-y-1">
                  <div class="flex items-center gap-1.5 text-xs font-bold">
                    @if (totalSummary().applicable === 0) {
                      <mat-icon class="!text-[16px] !w-[16px] !h-[16px] text-slate-400">
                        pending
                      </mat-icon>
                      <span class="text-slate-500">PENDIENTE DE RESPUESTA</span>
                    } @else if (totalSummary().classification === 'CONFORME') {
                      <mat-icon class="!text-[16px] !w-[16px] !h-[16px] text-emerald-700">
                        verified
                      </mat-icon>
                      <span class="text-emerald-800">CONFORME (95-100%)</span>
                    } @else if (totalSummary().classification === 'OBSERVACIÓN') {
                      <mat-icon class="!text-[16px] !w-[16px] !h-[16px] text-amber-600">
                        info
                      </mat-icon>
                      <span class="text-amber-800">OBSERVACIÓN (85-&lt;95%)</span>
                    } @else {
                      <mat-icon class="!text-[16px] !w-[16px] !h-[16px] text-red-600">
                        report_problem
                      </mat-icon>
                      <span class="text-red-700">NO CONFORME (&lt;85%)</span>
                    }
                  </div>
                  <p class="font-mono text-[11px] text-slate-500 tabular-nums">
                    Cumple: {{ totalSummary().cumple }} / Aplicables: {{ totalSummary().applicable }}
                  </p>
                </div>
              </div>
            </div>

            <!-- FIRMA DEL AUDITOR -->
            <div class="md:col-span-3">
              <app-signature-pad
                label="FIRMA DEL AUDITOR *"
                [resetToken]="signatureResetToken()"
                (signatureChange)="auditorSignature.set($event)"
              />
            </div>

            <!-- FIRMA DEL RESPONSABLE -->
            <div class="md:col-span-3">
              <app-signature-pad
                label="FIRMA DEL RESPONSABLE *"
                [resetToken]="signatureResetToken()"
                (signatureChange)="responsibleSignature.set($event)"
              />
            </div>

            <!-- GUARDAR & CANCELAR -->
            <div class="flex flex-col gap-2.5 md:col-span-3">
              <button
                type="button"
                (click)="saveAudit()"
                [disabled]="isSaving()"
                class="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#064545] px-4 text-sm font-bold tracking-wide text-white transition-colors hover:bg-[#043333] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <mat-icon class="!text-[19px] !w-[19px] !h-[19px]">
                  {{ isSaving() ? 'hourglass_top' : 'save' }}
                </mat-icon>
                <span>{{ isSaving() ? 'GUARDANDO...' : 'GUARDAR' }}</span>
              </button>

              <button
                type="button"
                (click)="requestReset('cancel')"
                [disabled]="isSaving()"
                class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap"
              >
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">close</mat-icon>
                <span>CANCELAR</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class AuditForm {
  readonly store = inject(FirebaseStore);
  private readonly fb = inject(FormBuilder);

  readonly viewHistoryRequested = output<void>();
  readonly goToConfigRequested = output<void>();

  readonly sectionsDef = AUDIT_5S_SECTIONS;
  readonly shiftOptions = SHIFT_OPTIONS;

  readonly metaForm = this.fb.nonNullable.group({
    areaId: ['', [Validators.required]],
    auditorName: ['', [Validators.required, Validators.minLength(2)]],
    auditDate: [getTodayIsoDate(), [Validators.required]],
    shift: ['Matutino' as ShiftOption, [Validators.required]],
  });

  readonly responses = signal<SectionResponses>(createEmptyResponses());
  readonly auditorSignature = signal('');
  readonly responsibleSignature = signal('');
  readonly signatureResetToken = signal(0);

  readonly isSaving = signal(false);
  readonly validationError = signal<string | null>(null);
  readonly confirmResetOpen = signal(false);
  readonly confirmMode = signal<'new' | 'cancel'>('new');
  readonly savedNotice = signal<{
    auditNumber: string;
    areaName: string;
    score: number;
    classification: string;
  } | null>(null);

  constructor() {
    effect(() => {
      const user = this.store.currentUser();
      const currentName = this.metaForm.controls.auditorName.value.trim();
      if (user?.displayName && !currentName) {
        this.metaForm.controls.auditorName.setValue(user.displayName.slice(0, 80));
      }
    });
  }

  readonly sectionSummaries = computed(() => {
    const res = this.responses();
    const out: Record<
      SectionKey,
      {
        answeredCount: number;
        cumpleCount: number;
        applicableCount: number;
        score: number;
      }
    > = {
      s1: { answeredCount: 0, cumpleCount: 0, applicableCount: 0, score: 0 },
      s2: { answeredCount: 0, cumpleCount: 0, applicableCount: 0, score: 0 },
      s3: { answeredCount: 0, cumpleCount: 0, applicableCount: 0, score: 0 },
      s4: { answeredCount: 0, cumpleCount: 0, applicableCount: 0, score: 0 },
      s5: { answeredCount: 0, cumpleCount: 0, applicableCount: 0, score: 0 },
    };

    for (const sec of AUDIT_5S_SECTIONS) {
      const s = res[sec.key];
      const answers = [s.q1, s.q2, s.q3];
      let answeredCount = 0;
      let cumpleCount = 0;
      let applicableCount = 0;

      for (const ans of answers) {
        if (ans !== null) {
          answeredCount += 1;
          if (ans !== 'NA') {
            applicableCount += 1;
            if (ans === 'CUMPLE') {
              cumpleCount += 1;
            }
          }
        }
      }

      const score =
        applicableCount > 0
          ? Math.round((cumpleCount / applicableCount) * 1000) / 10
          : 0;

      out[sec.key] = {
        answeredCount,
        cumpleCount,
        applicableCount,
        score,
      };
    }

    return out;
  });

  readonly totalSummary = computed(() => {
    const summaries = this.sectionSummaries();
    let answered = 0;
    let cumple = 0;
    let applicable = 0;

    for (const sec of AUDIT_5S_SECTIONS) {
      const item = summaries[sec.key];
      answered += item.answeredCount;
      cumple += item.cumpleCount;
      applicable += item.applicableCount;
    }

    const score =
      applicable > 0 ? Math.round((cumple / applicable) * 1000) / 10 : 0;

    return {
      answered,
      cumple,
      applicable,
      score,
      classification: classify5SScore(score),
    };
  });

  setAnswer(sectionKey: SectionKey, questionKey: QuestionKey, value: AnswerOption): void {
    this.validationError.set(null);
    this.responses.update((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        [questionKey]: value,
      },
    }));
  }

  setObservation(sectionKey: SectionKey, value: string): void {
    this.responses.update((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        observations: value.slice(0, 500),
      },
    }));
  }

  private hasUnsavedData(): boolean {
    const res = this.responses();
    const hasAnswers = Object.values(res).some(
      (s) =>
        s.q1 !== null ||
        s.q2 !== null ||
        s.q3 !== null ||
        s.observations.trim().length > 0,
    );
    return (
      hasAnswers ||
      this.auditorSignature().length > 0 ||
      this.responsibleSignature().length > 0
    );
  }

  requestReset(mode: 'new' | 'cancel'): void {
    if (this.hasUnsavedData()) {
      this.confirmMode.set(mode);
      this.confirmResetOpen.set(true);
    } else {
      this.executeReset();
    }
  }

  executeReset(): void {
    const user = this.store.currentUser();
    this.metaForm.reset({
      areaId: '',
      auditorName: user?.displayName ? user.displayName.slice(0, 80) : '',
      auditDate: getTodayIsoDate(),
      shift: 'Matutino',
    });
    this.responses.set(createEmptyResponses());
    this.auditorSignature.set('');
    this.responsibleSignature.set('');
    this.signatureResetToken.update((n) => n + 1);
    this.validationError.set(null);
    this.confirmResetOpen.set(false);
  }

  async saveAudit(): Promise<void> {
    this.validationError.set(null);
    this.savedNotice.set(null);

    const { areaId, auditorName, auditDate, shift } = this.metaForm.getRawValue();
    const missing: string[] = [];

    if (!areaId) {
      missing.push('ÁREA / ESTACIÓN');
    }
    if (!auditorName || auditorName.trim().length < 2) {
      missing.push('AUDITOR (mínimo 2 caracteres)');
    }
    if (!auditDate) {
      missing.push('FECHA');
    }
    if (!shift) {
      missing.push('TURNO');
    }

    const res = this.responses();
    let unansweredCount = 0;
    for (const sec of AUDIT_5S_SECTIONS) {
      const s = res[sec.key];
      if (s.q1 === null) unansweredCount += 1;
      if (s.q2 === null) unansweredCount += 1;
      if (s.q3 === null) unansweredCount += 1;
    }

    if (unansweredCount > 0) {
      missing.push(`${unansweredCount} pregunta(s) del checklist 5S sin responder`);
    }

    const totals = this.totalSummary();
    if (unansweredCount === 0 && totals.applicable === 0) {
      missing.push('al menos una pregunta aplicable (no pueden ser todas N/A)');
    }

    if (!this.auditorSignature()) {
      missing.push('FIRMA DEL AUDITOR');
    }
    if (!this.responsibleSignature()) {
      missing.push('FIRMA DEL RESPONSABLE');
    }

    if (missing.length > 0) {
      this.validationError.set(`Completa: ${missing.join(', ')}.`);
      return;
    }

    const selectedArea = this.store
      .workAreas()
      .find((area) => area.id === areaId);

    if (!selectedArea) {
      this.validationError.set('El área seleccionada ya no está disponible.');
      return;
    }

    const summaries = this.sectionSummaries();
    const builtSections: Record<SectionKey, AuditSectionData> = {
      s1: {
        q1: res.s1.q1!,
        q2: res.s1.q2!,
        q3: res.s1.q3!,
        observations: res.s1.observations,
        cumpleCount: summaries.s1.cumpleCount,
        applicableCount: summaries.s1.applicableCount,
        score: summaries.s1.score,
      },
      s2: {
        q1: res.s2.q1!,
        q2: res.s2.q2!,
        q3: res.s2.q3!,
        observations: res.s2.observations,
        cumpleCount: summaries.s2.cumpleCount,
        applicableCount: summaries.s2.applicableCount,
        score: summaries.s2.score,
      },
      s3: {
        q1: res.s3.q1!,
        q2: res.s3.q2!,
        q3: res.s3.q3!,
        observations: res.s3.observations,
        cumpleCount: summaries.s3.cumpleCount,
        applicableCount: summaries.s3.applicableCount,
        score: summaries.s3.score,
      },
      s4: {
        q1: res.s4.q1!,
        q2: res.s4.q2!,
        q3: res.s4.q3!,
        observations: res.s4.observations,
        cumpleCount: summaries.s4.cumpleCount,
        applicableCount: summaries.s4.applicableCount,
        score: summaries.s4.score,
      },
      s5: {
        q1: res.s5.q1!,
        q2: res.s5.q2!,
        q3: res.s5.q3!,
        observations: res.s5.observations,
        cumpleCount: summaries.s5.cumpleCount,
        applicableCount: summaries.s5.applicableCount,
        score: summaries.s5.score,
      },
    };

    this.isSaving.set(true);
    try {
      const auditNumber = await this.store.createAudit({
        areaId: selectedArea.id,
        areaName: selectedArea.name,
        auditorName: auditorName.trim(),
        auditDate,
        shift,
        sections: builtSections,
        totalCumple: totals.cumple,
        totalApplicable: totals.applicable,
        totalScore: totals.score,
        classification: totals.classification,
        auditorSignature: this.auditorSignature(),
        responsibleSignature: this.responsibleSignature(),
      });

      this.savedNotice.set({
        auditNumber,
        areaName: selectedArea.name,
        score: totals.score,
        classification: totals.classification,
      });
      this.executeReset();
    } catch (error) {
      this.validationError.set(
        error instanceof Error
          ? `Error al guardar en Firestore: ${error.message}`
          : 'No se pudo guardar la auditoría en Firestore.',
      );
    } finally {
      this.isSaving.set(false);
    }
  }
}
