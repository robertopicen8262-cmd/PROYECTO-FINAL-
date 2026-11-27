import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AreasConfig } from './components/areas-config';
import { AuditForm } from './components/audit-form';
import { AuditHistory } from './components/audit-history';
import { AuditReports } from './components/audit-reports';
import { DashboardHome } from './components/dashboard-home';
import { FirebaseStore } from './core/firebase-store';

export type NavModule = 'inicio' | 'nueva' | 'historial' | 'reportes' | 'configuracion';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [
    MatIconModule,
    DashboardHome,
    AuditForm,
    AuditHistory,
    AuditReports,
    AreasConfig,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly store = inject(FirebaseStore);

  readonly activeModule = signal<NavModule>('nueva');
  readonly mobileMenuOpen = signal(false);
  readonly logoFailed = signal(false);

  readonly navItems: { id: NavModule; label: string; icon: string }[] = [
    { id: 'inicio', label: 'Inicio', icon: 'home' },
    { id: 'nueva', label: 'Nueva Auditoría', icon: 'fact_check' },
    { id: 'historial', label: 'Historial', icon: 'history' },
    { id: 'reportes', label: 'Reportes', icon: 'bar_chart' },
    { id: 'configuracion', label: 'Configuración', icon: 'settings' },
  ];

  selectModule(moduleId: NavModule): void {
    this.activeModule.set(moduleId);
    this.mobileMenuOpen.set(false);
  }
}
