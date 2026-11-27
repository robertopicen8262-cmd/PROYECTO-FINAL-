import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { FirebaseStore } from '../core/firebase-store';

@Component({
  selector: 'app-dashboard-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="mx-auto max-w-[1280px] space-y-6">
      <!-- Top Header -->
      <div
        class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-5"
      >
        <div>
          <h1 class="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Resumen General de Auditorías 5S
          </h1>
          <p class="mt-0.5 text-sm text-slate-600">
            Indicadores reales calculados a partir de las inspecciones guardadas en planta
          </p>
        </div>

        <button
          type="button"
          (click)="newAuditRequested.emit()"
          class="inline-flex items-center gap-2 rounded-lg bg-[#064545] px-4 py-2.5 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#043333] whitespace-nowrap shrink-0"
        >
          <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">add_circle_outline</mat-icon>
          <span>NUEVA AUDITORÍA</span>
        </button>
      </div>

      <!-- 5 Required KPI Indicators -->
      @let stats = store.dashboardStats();
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Total de Auditorías
          </p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {{ stats.total }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ store.activeWorkAreas().length }} estaciones activas
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Cumplimiento Promedio
          </p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-[#064545]">
            {{ stats.averageScore }}%
          </p>
          <p class="mt-1 text-xs text-slate-500">
            Meta industrial: ≥ 95.0%
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Auditorías Conformes
          </p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-emerald-700">
            {{ stats.conformeCount }}
          </p>
          <p class="mt-1 text-xs text-emerald-700">95% a 100%</p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Con Observaciones
          </p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-amber-600">
            {{ stats.observacionCount }}
          </p>
          <p class="mt-1 text-xs text-amber-700">85% a &lt; 95%</p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5">
          <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            No Conformes
          </p>
          <p class="mt-2 font-mono text-3xl font-bold tabular-nums text-red-600">
            {{ stats.noConformeCount }}
          </p>
          <p class="mt-1 text-xs text-red-700">Menos de 85%</p>
        </div>
      </div>

      <!-- Recent Audits Table or Empty State -->
      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div
          class="flex flex-wrap items-center justify-between gap-3 bg-[#609191] px-5 py-3 text-white"
        >
          <h2 class="text-sm font-bold tracking-wide uppercase">
            Auditorías Recientes
          </h2>
          @if (recentAudits().length > 0) {
            <button
              type="button"
              (click)="viewHistoryRequested.emit()"
              class="inline-flex items-center gap-1 text-xs font-semibold text-white/95 underline-offset-4 hover:underline whitespace-nowrap"
            >
              <span>Ver historial completo</span>
              <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">arrow_forward</mat-icon>
            </button>
          }
        </div>

        @if (store.loadingAudits()) {
          <div class="space-y-3 p-6">
            <div class="h-10 animate-pulse rounded-lg bg-slate-100"></div>
            <div class="h-10 animate-pulse rounded-lg bg-slate-100"></div>
            <div class="h-10 animate-pulse rounded-lg bg-slate-100"></div>
          </div>
        } @else if (recentAudits().length === 0) {
          <div class="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div
              class="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F1E5] text-[#C88A32]"
            >
              <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M5 14c0-4.2 3.2-7 7-7s7 2.8 7 7v2.5A2.5 2.5 0 0 1 16.5 19h-9A2.5 2.5 0 0 1 5 16.5V14Z" />
                <path d="M9 9.5l2 3M12 8.5l2 3.2M15 9.8l1.6 2.5" stroke-linecap="round" />
              </svg>
            </div>
            <h3 class="text-base font-bold text-slate-900">
              Aún no hay auditorías 5S registradas
            </h3>
            <p class="mt-1 max-w-md text-sm text-slate-600">
              Registra tu primera inspección en una estación de trabajo para comenzar a generar
              indicadores reales de cumplimiento y reportes.
            </p>
            <button
              type="button"
              (click)="newAuditRequested.emit()"
              class="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#064545] px-4 py-2.5 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#043333] whitespace-nowrap"
            >
              <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">assignment_add</mat-icon>
              <span>Registrar primera auditoría</span>
            </button>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr class="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                  <th class="px-5 py-3">Folio</th>
                  <th class="px-5 py-3">Área / Estación</th>
                  <th class="px-5 py-3">Auditor</th>
                  <th class="px-5 py-3">Fecha</th>
                  <th class="px-5 py-3 text-right">Puntuación</th>
                  <th class="px-5 py-3">Resultado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (item of recentAudits(); track item.id) {
                  <tr class="hover:bg-slate-50/80">
                    <td class="px-5 py-3 font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {{ item.auditNumber }}
                    </td>
                    <td class="px-5 py-3 font-medium text-slate-800">
                      {{ item.areaName }}
                    </td>
                    <td class="px-5 py-3 text-slate-600">
                      {{ item.auditorName }}
                    </td>
                    <td class="px-5 py-3 font-mono text-xs tabular-nums text-slate-600">
                      {{ item.auditDate }} · {{ item.shift }}
                    </td>
                    <td class="px-5 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                      {{ item.totalScore }}%
                    </td>
                    <td class="px-5 py-3">
                      <span
                        class="inline-flex items-center gap-1.5 text-xs font-bold"
                        [class.text-emerald-700]="item.classification === 'CONFORME'"
                        [class.text-amber-700]="item.classification === 'OBSERVACIÓN'"
                        [class.text-red-700]="item.classification === 'NO CONFORME'"
                      >
                        <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">
                          {{
                            item.classification === 'CONFORME'
                              ? 'verified'
                              : item.classification === 'OBSERVACIÓN'
                                ? 'info'
                                : 'report_problem'
                          }}
                        </mat-icon>
                        <span>{{ item.classification }}</span>
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class DashboardHome {
  readonly store = inject(FirebaseStore);

  readonly newAuditRequested = output<void>();
  readonly viewHistoryRequested = output<void>();

  readonly recentAudits = computed(() => this.store.audits().slice(0, 5));
}
