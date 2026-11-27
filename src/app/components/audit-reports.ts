import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AUDIT_5S_SECTIONS } from '../data/audit-checklist';
import { FirebaseStore } from '../core/firebase-store';

@Component({
  selector: 'app-audit-reports',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="mx-auto max-w-[1280px] space-y-6">
      <!-- Header -->
      <div
        class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4"
      >
        <div>
          <h1 class="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Reportes y Estadísticas 5S
          </h1>
          <p class="mt-0.5 text-sm text-slate-600">
            Cumplimiento por estación, desempeño por cada S y evolución cronológica real
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          @if (store.audits().length > 0) {
            <button
              type="button"
              (click)="exportCsv()"
              class="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:border-[#064545] hover:text-[#064545] whitespace-nowrap shrink-0"
            >
              <mat-icon class="!text-[17px] !w-[17px] !h-[17px]">download</mat-icon>
              <span>Descargar CSV</span>
            </button>
          }
          <button
            type="button"
            (click)="newAuditRequested.emit()"
            class="inline-flex items-center gap-2 rounded-lg bg-[#064545] px-4 py-2 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#043333] whitespace-nowrap shrink-0"
          >
            <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">add_circle_outline</mat-icon>
            <span>NUEVA AUDITORÍA</span>
          </button>
        </div>
      </div>

      @if (store.loadingAudits()) {
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div class="h-64 animate-pulse rounded-xl bg-white border border-slate-200"></div>
          <div class="h-64 animate-pulse rounded-xl bg-white border border-slate-200"></div>
        </div>
      } @else if (store.audits().length === 0) {
        <div class="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 class="text-base font-bold text-slate-900">
            Sin datos suficientes para generar reportes
          </h2>
          <p class="mt-1 text-sm text-slate-600">
            Los gráficos por área, por cada S y la evolución de cumplimiento se calculan
            automáticamente a partir de tus auditorías guardadas.
          </p>
          <button
            type="button"
            (click)="newAuditRequested.emit()"
            class="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#064545] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#043333]"
          >
            <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">assignment_add</mat-icon>
            <span>Crear primera auditoría</span>
          </button>
        </div>
      } @else {
        <!-- Top Compliance Summary Strip -->
        @let stats = store.dashboardStats();
        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div class="rounded-xl border border-slate-200 bg-white p-5">
            <span class="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Porcentaje de Cumplimiento General
            </span>
            <p class="mt-2 font-mono text-4xl font-extrabold tabular-nums text-[#064545]">
              {{ stats.averageScore }}%
            </p>
            <p class="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Basado en {{ stats.total }} auditoría(s) · {{ totalItemsSummary().cumple }}/{{ totalItemsSummary().applicable }} puntos cumplidos
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-5 md:col-span-2">
            <span class="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Distribución de Resultados
            </span>
            <div class="mt-4 grid grid-cols-3 gap-4">
              <div>
                <p class="text-xs font-semibold text-emerald-800">Conformes (95-100%)</p>
                <p class="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                  {{ stats.conformeCount }}
                </p>
                <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full bg-emerald-600 transition-all"
                    [style.width.%]="(stats.conformeCount / stats.total) * 100"
                  ></div>
                </div>
              </div>
              <div>
                <p class="text-xs font-semibold text-amber-800">Observación (85-&lt;95%)</p>
                <p class="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-600">
                  {{ stats.observacionCount }}
                </p>
                <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full bg-amber-500 transition-all"
                    [style.width.%]="(stats.observacionCount / stats.total) * 100"
                  ></div>
                </div>
              </div>
              <div>
                <p class="text-xs font-semibold text-red-800">No Conformes (&lt;85%)</p>
                <p class="mt-1 font-mono text-2xl font-bold tabular-nums text-red-600">
                  {{ stats.noConformeCount }}
                </p>
                <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full bg-red-600 transition-all"
                    [style.width.%]="(stats.noConformeCount / stats.total) * 100"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Two-Column Breakdown: By Area & By 5S -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <!-- Resultados por Área -->
          <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="bg-[#609191] px-5 py-3 text-white">
              <h2 class="text-sm font-bold tracking-wide uppercase">
                Resultados por Área / Estación
              </h2>
            </div>
            <div class="divide-y divide-slate-100 p-5 space-y-4">
              @for (area of areaBreakdown(); track area.areaName) {
                <div class="pt-3 first:pt-0">
                  <div class="flex items-center justify-between gap-2 text-sm">
                    <span class="font-bold text-slate-800">{{ area.areaName }}</span>
                    <span class="font-mono text-xs font-bold tabular-nums text-slate-900">
                      {{ area.avgScore }}% · {{ area.count }} aud.
                    </span>
                  </div>
                  <div class="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      class="h-full rounded-full transition-all"
                      [class.bg-emerald-600]="area.avgScore >= 95"
                      [class.bg-amber-500]="area.avgScore >= 85 && area.avgScore < 95"
                      [class.bg-red-600]="area.avgScore < 85"
                      [style.width.%]="area.avgScore"
                    ></div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Resultados por cada una de las 5S -->
          <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div class="bg-[#609191] px-5 py-3 text-white">
              <h2 class="text-sm font-bold tracking-wide uppercase">
                Cumplimiento por cada una de las Cinco S
              </h2>
            </div>
            <div class="divide-y divide-slate-100 p-5 space-y-4">
              @for (sec of sectionBreakdown(); track sec.key) {
                <div class="pt-3 first:pt-0">
                  <div class="flex items-center justify-between gap-2 text-sm">
                    <span class="font-bold text-slate-800">{{ sec.title }}</span>
                    <span class="font-mono text-xs font-bold tabular-nums text-slate-900">
                      {{ sec.avgScore }}% ({{ sec.cumple }}/{{ sec.applicable }})
                    </span>
                  </div>
                  <div class="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      class="h-full rounded-full bg-[#064545] transition-all"
                      [style.width.%]="sec.avgScore"
                    ></div>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Evolución de Auditorías -->
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div class="flex items-center justify-between bg-[#609191] px-5 py-3 text-white">
            <h2 class="text-sm font-bold tracking-wide uppercase">
              Evolución de Auditorías (Cronológico)
            </h2>
            <span class="font-mono text-xs tabular-nums">
              Últimas {{ evolutionPoints().length }} inspecciones
            </span>
          </div>

          <div class="p-5">
            <div class="overflow-x-auto">
              <svg viewBox="0 0 760 210" class="h-52 w-full min-w-[540px]">
                <!-- Reference horizontal gridlines -->
                <line x1="44" y1="20" x2="736" y2="20" stroke="#e2e8f0" stroke-dasharray="4 4" />
                <text x="6" y="24" fill="#64748b" font-size="10" font-family="monospace">100%</text>

                <line x1="44" y1="30" x2="736" y2="30" stroke="#10b981" stroke-opacity="0.35" stroke-dasharray="3 3" />
                <line x1="44" y1="95" x2="736" y2="95" stroke="#e2e8f0" stroke-dasharray="4 4" />
                <text x="12" y="99" fill="#64748b" font-size="10" font-family="monospace">50%</text>

                <line x1="44" y1="170" x2="736" y2="170" stroke="#cbd5e1" />
                <text x="18" y="174" fill="#64748b" font-size="10" font-family="monospace">0%</text>

                @if (evolutionSvg().polyline) {
                  <polyline
                    fill="none"
                    stroke="#064545"
                    stroke-width="2.5"
                    stroke-linejoin="round"
                    stroke-linecap="round"
                    [attr.points]="evolutionSvg().polyline"
                  />
                }

                @for (pt of evolutionSvg().points; track pt.label + pt.x) {
                  <circle
                    [attr.cx]="pt.x"
                    [attr.cy]="pt.y"
                    r="5"
                    fill="#ffffff"
                    stroke="#064545"
                    stroke-width="2.5"
                  />
                  <text
                    [attr.x]="pt.x"
                    [attr.y]="pt.y - 10"
                    text-anchor="middle"
                    fill="#064545"
                    font-size="10"
                    font-weight="700"
                    font-family="monospace"
                  >
                    {{ pt.score }}%
                  </text>
                  <text
                    [attr.x]="pt.x"
                    y="192"
                    text-anchor="middle"
                    fill="#475569"
                    font-size="9.5"
                    font-family="monospace"
                  >
                    {{ pt.date }}
                  </text>
                }
              </svg>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class AuditReports {
  readonly store = inject(FirebaseStore);
  readonly newAuditRequested = output<void>();

  readonly totalItemsSummary = computed(() => {
    let cumple = 0;
    let applicable = 0;
    for (const a of this.store.audits()) {
      cumple += a.totalCumple;
      applicable += a.totalApplicable;
    }
    return { cumple, applicable };
  });

  readonly areaBreakdown = computed(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const audit of this.store.audits()) {
      const current = map.get(audit.areaName) ?? { sum: 0, count: 0 };
      current.sum += audit.totalScore;
      current.count += 1;
      map.set(audit.areaName, current);
    }
    return Array.from(map.entries())
      .map(([areaName, stats]) => ({
        areaName,
        count: stats.count,
        avgScore: Math.round((stats.sum / stats.count) * 10) / 10,
      }))
      .sort((a, b) => b.avgScore - a.avgScore);
  });

  readonly sectionBreakdown = computed(() => {
    const list = this.store.audits();
    return AUDIT_5S_SECTIONS.map((sec) => {
      let cumple = 0;
      let applicable = 0;
      for (const audit of list) {
        const s = audit.sections?.[sec.key];
        if (s) {
          cumple += s.cumpleCount;
          applicable += s.applicableCount;
        }
      }
      const avgScore =
        applicable > 0 ? Math.round((cumple / applicable) * 1000) / 10 : 0;
      return {
        key: sec.key,
        title: sec.title,
        cumple,
        applicable,
        avgScore,
      };
    });
  });

  readonly evolutionPoints = computed(() => {
    const sorted = [...this.store.audits()]
      .sort((a, b) => a.auditDate.localeCompare(b.auditDate) || a.createdAtMs - b.createdAtMs)
      .slice(-10);
    return sorted.map((a) => ({
      label: a.auditNumber,
      date: a.auditDate.slice(5),
      score: a.totalScore,
    }));
  });

  readonly evolutionSvg = computed(() => {
    const pts = this.evolutionPoints();
    if (pts.length === 0) {
      return { polyline: '', points: [] as { x: number; y: number; score: number; date: string; label: string }[] };
    }
    const left = 68;
    const right = 712;
    const top = 26;
    const bottom = 170;
    const width = right - left;
    const height = bottom - top;

    const coords = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? (left + right) / 2
          : left + (idx / (pts.length - 1)) * width;
      const y = bottom - (Math.max(0, Math.min(100, p.score)) / 100) * height;
      return {
        x: Math.round(x),
        y: Math.round(y),
        score: p.score,
        date: p.date,
        label: p.label,
      };
    });

    const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
    return { polyline, points: coords };
  });

  exportCsv(): void {
    const audits = this.store.audits();
    if (audits.length === 0) return;

    const headers = [
      'Folio',
      'Fecha',
      'Turno',
      'Area',
      'Auditor',
      'Cumple',
      'Aplicables',
      'Puntaje (%)',
      'Resultado',
    ];
    const rows = audits.map((a) =>
      [
        a.auditNumber,
        a.auditDate,
        a.shift,
        `"${a.areaName.replace(/"/g, '""')}"`,
        `"${a.auditorName.replace(/"/g, '""')}"`,
        a.totalCumple,
        a.totalApplicable,
        a.totalScore,
        a.classification,
      ].join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-auditorias-5s.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
