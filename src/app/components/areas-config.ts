import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { FirebaseStore } from '../core/firebase-store';
import { WorkArea } from '../models/audit.model';

@Component({
  selector: 'app-areas-config',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule],
  template: `
    <div class="mx-auto max-w-[1280px] space-y-6">
      <!-- Header -->
      <div
        class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4"
      >
        <div>
          <h1 class="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Configuración de Áreas y Estaciones de Trabajo
          </h1>
          <p class="mt-0.5 text-sm text-slate-600">
            Administra las estaciones de la planta panificadora disponibles en el checklist 5S
          </p>
        </div>

        @if (store.workAreas().length === 0 && !store.loadingAreas()) {
          <button
            type="button"
            (click)="loadBakeryPresets()"
            [disabled]="isSubmitting()"
            class="inline-flex items-center gap-2 rounded-lg border border-[#064545] bg-white px-4 py-2 text-xs font-bold text-[#064545] hover:bg-[#064545] hover:text-white whitespace-nowrap shrink-0"
          >
            <mat-icon class="!text-[17px] !w-[17px] !h-[17px]">bakery_dining</mat-icon>
            <span>Cargar estaciones de panificadora</span>
          </button>
        }
      </div>

      @if (feedbackMessage(); as msg) {
        <div
          class="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
          [class.border-emerald-200]="!isErrorFeedback()"
          [class.bg-emerald-50]="!isErrorFeedback()"
          [class.text-emerald-900]="!isErrorFeedback()"
          [class.border-red-200]="isErrorFeedback()"
          [class.bg-red-50]="isErrorFeedback()"
          [class.text-red-900]="isErrorFeedback()"
        >
          <span>{{ msg }}</span>
          <button
            type="button"
            (click)="feedbackMessage.set(null)"
            class="rounded p-1 hover:bg-black/5"
          >
            <mat-icon class="!text-[18px] !w-[18px] !h-[18px]">close</mat-icon>
          </button>
        </div>
      }

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        <!-- Add / Edit Form -->
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white self-start">
          <div class="bg-[#609191] px-5 py-3 text-white">
            <h2 class="text-sm font-bold tracking-wide uppercase">
              {{ editingAreaId() ? 'Editar Estación' : 'Nueva Estación de Trabajo' }}
            </h2>
          </div>

          <form [formGroup]="areaForm" (ngSubmit)="saveArea()" class="space-y-4 p-5">
            <div class="flex flex-col gap-1.5">
              <label for="area-code" class="text-xs font-bold text-slate-700 uppercase">
                Código *
              </label>
              <input
                id="area-code"
                type="text"
                formControlName="code"
                maxlength="20"
                placeholder="Ej. EST-07"
                class="h-10 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm uppercase text-slate-900 focus:border-[#064545] focus:outline-none"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="area-name" class="text-xs font-bold text-slate-700 uppercase">
                Nombre del Área / Estación *
              </label>
              <input
                id="area-name"
                type="text"
                formControlName="name"
                maxlength="80"
                placeholder="Ej. Cámara de Fermentación"
                class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#064545] focus:outline-none"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="area-zone" class="text-xs font-bold text-slate-700 uppercase">
                Zona / Línea *
              </label>
              <input
                id="area-zone"
                type="text"
                formControlName="zone"
                maxlength="60"
                placeholder="Ej. Panificación"
                class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#064545] focus:outline-none"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="area-resp" class="text-xs font-bold text-slate-700 uppercase">
                Responsable *
              </label>
              <input
                id="area-resp"
                type="text"
                formControlName="responsible"
                maxlength="80"
                placeholder="Ej. Supervisor de Turno"
                class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#064545] focus:outline-none"
              />
            </div>

            <label class="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700">
              <input
                type="checkbox"
                formControlName="active"
                class="h-4 w-4 rounded border-slate-300 accent-[#064545]"
              />
              <span>Estación activa para nuevas auditorías</span>
            </label>

            <div class="flex items-center gap-2 pt-2">
              <button
                type="submit"
                [disabled]="isSubmitting()"
                class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#064545] px-4 text-xs font-bold text-white transition-colors hover:bg-[#043333] disabled:opacity-60 whitespace-nowrap"
              >
                <mat-icon class="!text-[17px] !w-[17px] !h-[17px]">save</mat-icon>
                <span>{{ editingAreaId() ? 'Actualizar' : 'Agregar Estación' }}</span>
              </button>

              @if (editingAreaId()) {
                <button
                  type="button"
                  (click)="cancelEdit()"
                  class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
              }
            </div>
          </form>
        </div>

        <!-- Stations List -->
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div class="flex items-center justify-between bg-[#609191] px-5 py-3 text-white">
            <h2 class="text-sm font-bold tracking-wide uppercase">
              Estaciones Registradas
            </h2>
            <span class="font-mono text-xs tabular-nums">
              {{ store.workAreas().length }} estaciones
            </span>
          </div>

          @if (store.loadingAreas()) {
            <div class="space-y-3 p-5">
              <div class="h-12 animate-pulse rounded-lg bg-slate-100"></div>
              <div class="h-12 animate-pulse rounded-lg bg-slate-100"></div>
              <div class="h-12 animate-pulse rounded-lg bg-slate-100"></div>
            </div>
          } @else if (store.workAreas().length === 0) {
            <div class="px-6 py-12 text-center">
              <p class="text-sm font-bold text-slate-800">
                No hay áreas registradas todavía
              </p>
              <p class="mt-1 text-xs text-slate-500">
                Agrega una nueva estación en el panel izquierdo o carga las estaciones de panificadora.
              </p>
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead>
                  <tr class="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 uppercase">
                    <th class="px-4 py-3">Código</th>
                    <th class="px-4 py-3">Estación</th>
                    <th class="px-4 py-3">Zona</th>
                    <th class="px-4 py-3">Responsable</th>
                    <th class="px-4 py-3">Estado</th>
                    <th class="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (area of store.workAreas(); track area.id) {
                    <tr class="hover:bg-slate-50/80">
                      <td class="px-4 py-3 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                        {{ area.code }}
                      </td>
                      <td class="px-4 py-3 font-semibold text-slate-800">
                        {{ area.name }}
                      </td>
                      <td class="px-4 py-3 text-slate-600">
                        {{ area.zone }}
                      </td>
                      <td class="px-4 py-3 text-slate-600">
                        {{ area.responsible }}
                      </td>
                      <td class="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          (click)="toggleActive(area)"
                          class="inline-flex items-center gap-1 text-xs font-bold"
                          [class.text-emerald-700]="area.active"
                          [class.text-slate-400]="!area.active"
                        >
                          <mat-icon class="!text-[16px] !w-[16px] !h-[16px]">
                            {{ area.active ? 'toggle_on' : 'toggle_off' }}
                          </mat-icon>
                          <span>{{ area.active ? 'Activa' : 'Inactiva' }}</span>
                        </button>
                      </td>
                      <td class="px-4 py-3 text-right whitespace-nowrap">
                        <div class="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            (click)="startEdit(area)"
                            class="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#064545] hover:text-[#064545]"
                          >
                            <mat-icon class="!text-[15px] !w-[15px] !h-[15px]">edit</mat-icon>
                            <span>Editar</span>
                          </button>

                          @if (pendingDeleteId() === area.id) {
                            <button
                              type="button"
                              (click)="confirmDelete(area.id)"
                              class="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              Eliminar
                            </button>
                            <button
                              type="button"
                              (click)="pendingDeleteId.set(null)"
                              class="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-600"
                            >
                              No
                            </button>
                          } @else {
                            <button
                              type="button"
                              (click)="pendingDeleteId.set(area.id)"
                              class="rounded-lg border border-slate-200 p-1 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              aria-label="Eliminar estación"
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
      </div>
    </div>
  `,
})
export class AreasConfig {
  readonly store = inject(FirebaseStore);
  private readonly fb = inject(FormBuilder);

  readonly editingAreaId = signal<string | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly feedbackMessage = signal<string | null>(null);
  readonly isErrorFeedback = signal(false);

  readonly areaForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.minLength(2)]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    zone: ['', [Validators.required, Validators.minLength(2)]],
    responsible: ['', [Validators.required, Validators.minLength(2)]],
    active: [true],
  });

  startEdit(area: WorkArea): void {
    this.editingAreaId.set(area.id);
    this.areaForm.setValue({
      code: area.code,
      name: area.name,
      zone: area.zone,
      responsible: area.responsible,
      active: area.active,
    });
    this.feedbackMessage.set(null);
  }

  cancelEdit(): void {
    this.editingAreaId.set(null);
    this.areaForm.reset({
      code: '',
      name: '',
      zone: '',
      responsible: '',
      active: true,
    });
  }

  async saveArea(): Promise<void> {
    if (this.areaForm.invalid) {
      this.isErrorFeedback.set(true);
      this.feedbackMessage.set(
        'Completa todos los campos obligatorios (código, nombre, zona y responsable).',
      );
      return;
    }

    const val = this.areaForm.getRawValue();
    this.isSubmitting.set(true);
    this.feedbackMessage.set(null);

    try {
      const editId = this.editingAreaId();
      if (editId) {
        await this.store.updateWorkArea(editId, val);
        this.isErrorFeedback.set(false);
        this.feedbackMessage.set(`Estación "${val.name}" actualizada correctamente.`);
      } else {
        await this.store.createWorkArea(val);
        this.isErrorFeedback.set(false);
        this.feedbackMessage.set(`Estación "${val.name}" agregada correctamente.`);
      }
      this.cancelEdit();
    } catch (error) {
      this.isErrorFeedback.set(true);
      this.feedbackMessage.set(
        error instanceof Error ? error.message : 'No se pudo guardar la estación.',
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }

  async toggleActive(area: WorkArea): Promise<void> {
    await this.store.updateWorkArea(area.id, {
      code: area.code,
      name: area.name,
      zone: area.zone,
      responsible: area.responsible,
      active: !area.active,
    });
  }

  async confirmDelete(areaId: string): Promise<void> {
    this.pendingDeleteId.set(null);
    await this.store.deleteWorkArea(areaId);
    this.isErrorFeedback.set(false);
    this.feedbackMessage.set('Estación eliminada.');
  }

  async loadBakeryPresets(): Promise<void> {
    this.isSubmitting.set(true);
    try {
      await this.store.seedDefaultAreas();
      this.isErrorFeedback.set(false);
      this.feedbackMessage.set('Estaciones de panificadora cargadas.');
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
