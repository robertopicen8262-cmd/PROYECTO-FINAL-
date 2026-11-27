import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AUDIT_5S_SECTIONS } from '../data/audit-checklist';
import { FirebaseStore } from '../core/firebase-store';
import { Audit5SRecord, AuditClassification } from '../models/audit.model';

type FilterStatus = 'ALL' | AuditClassification;

@Component({
  selector: 'app-audit-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="mx-auto max-w-[1280px] space-y-5">
      <!-- Header & Filters -->
      <div class="rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 class="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Historial de Auditorías 5S
            </h1>
            <p class="mt-0.5 text-sm text-slate-600">
              Consulta los registros almacenados, respuestas por sección, observaciones y firmas digitales
            </p>
          </div>

          <button
            type="button"
            (click)="newAuditRequested.emit()"
            class="inline-flex items-center gap-2 rounded-lg bg-[#064545] px-4 py-2 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#043333] whitespace-nowrap shrink-0"
          >
            <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">add_circle_outline</mat-icon>
            <span>NUEVA AUDITORÍA</span>
          </button>
        </div>

        <!-- Search + Segmented Status Filter -->
        <div class="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 md:flex-row md:items-center">
          <div class="relative w-full md:max-w-sm">
            <mat-icon
              class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400 !text-[18px] !w-[18px] !h-[18px]"
            >
              search
            </mat-icon>
            <input
              type="text"
              [value]="searchTerm()"
              (input)="searchTerm.set($any($event.target).value)"
              placeholder="Buscar por folio, área o auditor..."
              class="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#064545] focus:outline-none"
            />
          </div>

          <div class="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            @for (tab of filterTabs; track tab.value) {
              <button
                type="button"
                (click)="statusFilter.set(tab.value)"
                class="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                [class.bg-white]="statusFilter() === tab.value"
                [class.text-slate-900]="statusFilter() === tab.value"
                [class.shadow-sm]="statusFilter() === tab.value"
                [class.text-slate-600]="statusFilter() !== tab.value"
                [class.hover:text-slate-900]="statusFilter() !== tab.value"
              >
                {{ tab.label }}
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Table Card -->
      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div class="bg-[#609191] px-5 py-3 text-white flex items-center justify-between">
          <h2 class="text-sm font-bold tracking-wide uppercase">
            Registros Almacenados
          </h2>
          <span class="font-mono text-xs tabular-nums">
            {{ filteredAudits().length }} de {{ store.audits().length }}
          </span>
        </div>

        @if (store.loadingAudits()) {
          <div class="space-y-3 p-5">
            <div class="h-11 animate-pulse rounded-lg bg-slate-100"></div>
            <div class="h-11 animate-pulse rounded-lg bg-slate-100"></div>
            <div class="h-11 animate-pulse rounded-lg bg-slate-100"></div>
          </div>
        } @else if (filteredAudits().length === 0) {
          <div class="px-6 py-12 text-center">
            <p class="text-base font-bold text-slate-800">
              {{
                store.audits().length === 0
                  ? 'No hay auditorías guardadas todavía'
                  : 'No se encontraron auditorías con ese filtro'
              }}
            </p>
            <p class="mt-1 text-sm text-slate-500">
              {{
                store.audits().length === 0
                  ? 'Crea una nueva auditoría 5S para ver el historial aquí.'
                  : 'Prueba limpiando la búsqueda o seleccionando otro resultado.'
              }}
            </p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                  <th class="px-4 py-3">Número de Auditoría</th>
                  <th class="px-4 py-3">Área</th>
                  <th class="px-4 py-3">Auditor</th>
                  <th class="px-4 py-3">Fecha</th>
                  <th class="px-4 py-3 text-right">Puntuación</th>
                  <th class="px-4 py-3">Resultado</th>
                  <th class="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (audit of filteredAudits(); track audit.id) {
                  <tr class="hover:bg-slate-50/80">
                    <td class="px-4 py-3 font-mono text-xs font-bold tabular-nums text-slate-900 whitespace-nowrap">
                      {{ audit.auditNumber }}
                    </td>
                    <td class="px-4 py-3 font-medium text-slate-800">
                      {{ audit.areaName }}
                    </td>
                    <td class="px-4 py-3 text-slate-700">
                      {{ audit.auditorName }}
                    </td>
                    <td class="px-4 py-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {{ audit.auditDate }} · {{ audit.shift }}
                    </td>
                    <td class="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                      {{ audit.totalScore }}%
                    </td>
                    <td class="px-4 py-3 whitespace-nowrap">
                      <span
                        class="inline-flex items-center gap-1.5 text-xs font-bold"
                        [class.text-emerald-700]="audit.classification === 'CONFORME'"
                        [class.text-amber-700]="audit.classification === 'OBSERVACIÓN'"
                        [class.text-red-700]="audit.classification === 'NO CONFORME'"
                      >
                        <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">
                          {{
                            audit.classification === 'CONFORME'
                              ? 'verified'
                              : audit.classification === 'OBSERVACIÓN'
                                ? 'info'
                                : 'report_problem'
                          }}
                        </mat-icon>
                        <span>{{ audit.classification }}</span>
                      </span>
                    </td>
                    <td class="px-4 py-3 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-2">
                        <button
                          type="button"
                          (click)="selectedAudit.set(audit)"
                          class="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#064545] hover:text-[#064545]"
                        >
                          <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">visibility</mat-icon>
                          <span>Detalle</span>
                        </button>

                        @if (pendingDeleteId() === audit.id) {
                          <button
                            type="button"
                            (click)="confirmDelete(audit.id)"
                            class="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            <span>Confirmar</span>
                          </button>
                          <button
                            type="button"
                            (click)="pendingDeleteId.set(null)"
                            class="rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                          >
                            No
                          </button>
                        } @else {
                          <button
                            type="button"
                            (click)="pendingDeleteId.set(audit.id)"
                            class="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                            aria-label="Eliminar auditoría"
                          >
                            <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">delete_outline</mat-icon>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Detail Modal -->
      @if (selectedAudit(); as detail) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div class="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div
              class="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#609191] px-6 py-4 text-white"
            >
              <div>
                <p class="font-mono text-xs font-semibold text-white/90">
                  {{ detail.auditNumber }} · {{ detail.auditDate }} · {{ detail.shift }}
                </p>
                <h3 class="text-lg font-bold">
                  Detalle de Auditoría 5S — {{ detail.areaName }}
                </h3>
              </div>
              <button
                type="button"
                (click)="selectedAudit.set(null)"
                class="rounded-lg bg-white/15 p-2 text-white hover:bg-white/25"
                aria-label="Cerrar detalle"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-5 p-6">
              <!-- Summary strip -->
              <div class="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4">
                <div>
                  <span class="text-xs font-semibold text-slate-500 uppercase">Área / Estación</span>
                  <p class="mt-0.5 text-sm font-bold text-slate-900">{{ detail.areaName }}</p>
                </div>
                <div>
                  <span class="text-xs font-semibold text-slate-500 uppercase">Auditor</span>
                  <p class="mt-0.5 text-sm font-bold text-slate-900">{{ detail.auditorName }}</p>
                </div>
                <div>
                  <span class="text-xs font-semibold text-slate-500 uppercase">Puntaje Total</span>
                  <p class="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#064545]">
                    {{ detail.totalScore }}% ({{ detail.totalCumple }}/{{ detail.totalApplicable }})
                  </p>
                </div>
                <div>
                  <span class="text-xs font-semibold text-slate-500 uppercase">Resultado</span>
                  <p
                    class="mt-0.5 text-sm font-extrabold"
                    [class.text-emerald-700]="detail.classification === 'CONFORME'"
                    [class.text-amber-700]="detail.classification === 'OBSERVACIÓN'"
                    [class.text-red-700]="detail.classification === 'NO CONFORME'"
                  >
                    {{ detail.classification }}
                  </p>
                </div>
              </div>

              <!-- 5 Sections Breakdown -->
              <div class="space-y-3">
                @for (sec of sectionsDef; track sec.key) {
                  @let secData = detail.sections[sec.key];
                  <div class="overflow-hidden rounded-lg border border-slate-200">
                    <div class="flex items-center justify-between bg-slate-100 px-4 py-2">
                      <span class="text-xs font-bold text-slate-800 uppercase">{{ sec.title }}</span>
                      <span class="font-mono text-xs font-bold tabular-nums text-slate-700">
                        {{ secData.cumpleCount }}/{{ secData.applicableCount }} · {{ secData.score }}%
                      </span>
                    </div>
                    <div class="grid grid-cols-1 gap-4 p-4 md:grid-cols-[1.7fr_1fr]">
                      <div class="space-y-2">
                        @for (q of sec.questions; track q.key; let idx = $index) {
                          @let ans = secData[q.key];
                          <div class="flex items-center justify-between gap-3 text-xs">
                            <span class="text-slate-700">{{ idx + 1 }}. {{ q.text }}</span>
                            <span
                              class="font-mono font-bold whitespace-nowrap"
                              [class.text-emerald-700]="ans === 'CUMPLE'"
                              [class.text-red-700]="ans === 'NO_CUMPLE'"
                              [class.text-slate-500]="ans === 'NA'"
                            >
                              {{ ans === 'NO_CUMPLE' ? 'NO CUMPLE' : ans === 'NA' ? 'N/A' : 'CUMPLE' }}
                            </span>
                          </div>
                        }
                      </div>
                      <div class="border-t border-slate-100 pt-2 md:border-t-0 md:border-l md:pt-0 md:pl-4">
                        <span class="text-[11px] font-bold text-slate-500 uppercase">Observaciones</span>
                        <p class="mt-1 text-xs text-slate-700 whitespace-pre-wrap">
                          {{ secData.observations || 'Sin observaciones registradas.' }}
                        </p>
                      </div>
                    </div>
                  </div>
                }
              </div>

              <!-- Signatures -->
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="rounded-lg border border-slate-200 p-3">
                  <span class="mb-2 block text-xs font-bold text-slate-700 uppercase">
                    Firma del Auditor
                  </span>
                  <div class="flex h-28 items-center justify-center rounded bg-slate-50 p-2">
                    <img
                      [src]="detail.auditorSignature"
                      alt="Firma del auditor"
                      referrerpolicy="no-referrer"
                      class="max-h-full max-w-full object-contain"
                    />
                  </div>
                </div>

                <div class="rounded-lg border border-slate-200 p-3">
                  <span class="mb-2 block text-xs font-bold text-slate-700 uppercase">
                    Firma del Responsable
                  </span>
                  <div class="flex h-28 items-center justify-center rounded bg-slate-50 p-2">
                    <img
                      [src]="detail.responsibleSignature"
                      alt="Firma del responsable"
                      referrerpolicy="no-referrer"
                      class="max-h-full max-w-full object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AuditHistory {
  readonly store = inject(FirebaseStore);
  readonly newAuditRequested = output<void>();

  readonly sectionsDef = AUDIT_5S_SECTIONS;
  readonly searchTerm = signal('');
  readonly statusFilter = signal<FilterStatus>('ALL');
  readonly selectedAudit = signal<Audit5SRecord | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

  readonly filterTabs: { label: string; value: FilterStatus }[] = [
    { label: 'Todas', value: 'ALL' },
    { label: 'Conforme', value: 'CONFORME' },
    { label: 'Observación', value: 'OBSERVACIÓN' },
    { label: 'No Conforme', value: 'NO CONFORME' },
  ];

  readonly filteredAudits = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const filter = this.statusFilter();

    return this.store.audits().filter((item) => {
      if (filter !== 'ALL' && item.classification !== filter) {
        return false;
      }
      if (!term) return true;
      return (
        item.auditNumber.toLowerCase().includes(term) ||
        item.areaName.toLowerCase().includes(term) ||
        item.auditorName.toLowerCase().includes(term) ||
        item.auditDate.includes(term)
      );
    });
  });

  async confirmDelete(auditId: string): Promise<void> {
    this.pendingDeleteId.set(null);
    await this.store.deleteAudit(auditId);
  }
}
