import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Firestore,
  Timestamp,
  Unsubscribe,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../../firebase-applet-config.json';
import { DEFAULT_BAKERY_AREAS } from '../data/audit-checklist';
import {
  Audit5SRecord,
  AuditClassification,
  NewAuditPayload,
  NewWorkAreaPayload,
  SectionKey,
  ShiftOption,
  WorkArea,
} from '../models/audit.model';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const ADMIN_EMAIL = 'robertopicen_8262@cieud.edu.mx';

@Injectable({ providedIn: 'root' })
export class FirebaseStore {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private db: Firestore | null = null;

  private unsubAreas: Unsubscribe | null = null;
  private unsubAudits: Unsubscribe | null = null;
  private seededForUid: string | null = null;

  readonly authReady = signal(false);
  readonly currentUser = signal<User | null>(null);
  readonly authError = signal<string | null>(null);
  readonly firestoreError = signal<string | null>(null);
  readonly isSigningIn = signal(false);

  readonly loadingAreas = signal(true);
  readonly loadingAudits = signal(true);

  readonly workAreas = signal<WorkArea[]>([]);
  readonly activeWorkAreas = computed(() =>
    this.workAreas().filter((area) => area.active),
  );
  readonly audits = signal<Audit5SRecord[]>([]);

  readonly isAdmin = computed(() => {
    const user = this.currentUser();
    return Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);
  });

  readonly dashboardStats = computed(() => {
    const list = this.audits();
    const total = list.length;
    if (total === 0) {
      return {
        total: 0,
        averageScore: 0,
        conformeCount: 0,
        observacionCount: 0,
        noConformeCount: 0,
      };
    }

    let scoreSum = 0;
    let conformeCount = 0;
    let observacionCount = 0;
    let noConformeCount = 0;

    for (const item of list) {
      scoreSum += item.totalScore;
      if (item.classification === 'CONFORME') {
        conformeCount += 1;
      } else if (item.classification === 'OBSERVACIÓN') {
        observacionCount += 1;
      } else {
        noConformeCount += 1;
      }
    }

    return {
      total,
      averageScore: Math.round((scoreSum / total) * 10) / 10,
      conformeCount,
      observacionCount,
      noConformeCount,
    };
  });

  constructor() {
    if (this.isBrowser) {
      this.initFirebase();
    }
  }

  private initFirebase(): void {
    try {
      const existingApps = getApps();
      this.app =
        existingApps.length > 0 ? existingApps[0] : initializeApp(firebaseConfig);
      this.db = getFirestore(this.app, firebaseConfig.firestoreDatabaseId);
      this.auth = getAuth(this.app);

      void this.testConnection();

      onAuthStateChanged(this.auth, (user) => {
        this.currentUser.set(user);
        this.authReady.set(true);
        this.detachListeners();

        if (user && user.emailVerified) {
          this.attachListeners(user);
        } else {
          this.workAreas.set([]);
          this.audits.set([]);
          this.loadingAreas.set(false);
          this.loadingAudits.set(false);
        }
      });
    } catch (err) {
      this.authReady.set(true);
      this.authError.set(
        err instanceof Error ? err.message : 'Error al inicializar Firebase.',
      );
    }
  }

  private async testConnection(): Promise<void> {
    if (!this.db) return;
    try {
      await getDocFromServer(doc(this.db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
        this.firestoreError.set(
          'No hay conexión con Firestore. Verifica tu configuración de red o Firebase.',
        );
      }
    }
  }

  private handleFirestoreError(
    error: unknown,
    operationType: OperationType,
    path: string | null,
  ): never {
    const user = this.auth?.currentUser;
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: user?.uid ?? null,
        email: user?.email ?? null,
        emailVerified: user?.emailVerified ?? null,
        isAnonymous: user?.isAnonymous ?? null,
        tenantId: user?.tenantId ?? null,
        providerInfo:
          user?.providerData?.map((provider) => ({
            providerId: provider.providerId,
            email: provider.email,
          })) || [],
      },
      operationType,
      path,
    };
    const serialized = JSON.stringify(errInfo);
    console.error('Firestore Error: ', serialized);
    this.firestoreError.set(errInfo.error);
    throw new Error(serialized);
  }

  private detachListeners(): void {
    if (this.unsubAreas) {
      this.unsubAreas();
      this.unsubAreas = null;
    }
    if (this.unsubAudits) {
      this.unsubAudits();
      this.unsubAudits = null;
    }
  }

  private attachListeners(user: User): void {
    if (!this.db) return;

    this.loadingAreas.set(true);
    this.loadingAudits.set(true);
    this.firestoreError.set(null);

    const isAdminUser = user.emailVerified && user.email === ADMIN_EMAIL;

    const areasRef = collection(this.db, 'workAreas');
    const areasQuery = isAdminUser
      ? query(areasRef)
      : query(areasRef, where('ownerUid', '==', user.uid));

    this.unsubAreas = onSnapshot(
      areasQuery,
      (snapshot) => {
        const list: WorkArea[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data['name'] ?? ''),
            code: String(data['code'] ?? ''),
            zone: String(data['zone'] ?? ''),
            responsible: String(data['responsible'] ?? ''),
            active: Boolean(data['active']),
            ownerUid: String(data['ownerUid'] ?? ''),
            createdAtMs: this.timestampToMs(data['createdAt']),
            updatedAtMs: this.timestampToMs(data['updatedAt']),
          };
        });
        list.sort((a, b) => a.code.localeCompare(b.code));
        this.workAreas.set(list);
        this.loadingAreas.set(false);

        if (list.length === 0 && this.seededForUid !== user.uid) {
          this.seededForUid = user.uid;
          void this.seedDefaultAreas();
        }
      },
      (error) => {
        this.loadingAreas.set(false);
        this.handleFirestoreError(error, OperationType.LIST, 'workAreas');
      },
    );

    const auditsRef = collection(this.db, 'audits');
    const auditsQuery = isAdminUser
      ? query(auditsRef)
      : query(auditsRef, where('ownerUid', '==', user.uid));

    this.unsubAudits = onSnapshot(
      auditsQuery,
      (snapshot) => {
        const list: Audit5SRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            auditNumber: String(data['auditNumber'] ?? ''),
            areaId: String(data['areaId'] ?? ''),
            areaName: String(data['areaName'] ?? ''),
            auditorName: String(data['auditorName'] ?? ''),
            auditDate: String(data['auditDate'] ?? ''),
            shift: (data['shift'] as ShiftOption) ?? 'Matutino',
            sections: data['sections'] as Record<SectionKey, Audit5SRecord['sections']['s1']>,
            totalCumple: Number(data['totalCumple'] ?? 0),
            totalApplicable: Number(data['totalApplicable'] ?? 0),
            totalScore: Number(data['totalScore'] ?? 0),
            classification:
              (data['classification'] as AuditClassification) ?? 'NO CONFORME',
            auditorSignature: String(data['auditorSignature'] ?? ''),
            responsibleSignature: String(data['responsibleSignature'] ?? ''),
            ownerUid: String(data['ownerUid'] ?? ''),
            createdAtMs: this.timestampToMs(data['createdAt']),
            updatedAtMs: this.timestampToMs(data['updatedAt']),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        this.audits.set(list);
        this.loadingAudits.set(false);
      },
      (error) => {
        this.loadingAudits.set(false);
        this.handleFirestoreError(error, OperationType.LIST, 'audits');
      },
    );
  }

  private timestampToMs(value: unknown): number {
    if (value instanceof Timestamp) {
      return value.toMillis();
    }
    if (
      value &&
      typeof value === 'object' &&
      'toMillis' in value &&
      typeof (value as { toMillis: () => number }).toMillis === 'function'
    ) {
      return (value as { toMillis: () => number }).toMillis();
    }
    return Date.now();
  }

  async signInWithGoogle(): Promise<void> {
    if (!this.auth || this.isSigningIn()) return;
    this.isSigningIn.set(true);
    this.authError.set(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(this.auth, provider);
    } catch (error) {
      this.authError.set(
        error instanceof Error
          ? error.message
          : 'No se pudo iniciar sesión con Google.',
      );
    } finally {
      this.isSigningIn.set(false);
    }
  }

  async logout(): Promise<void> {
    if (!this.auth) return;
    await signOut(this.auth);
  }

  private generateSafeId(prefix: string): string {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  }

  async seedDefaultAreas(): Promise<void> {
    const user = this.currentUser();
    if (!this.db || !user) return;

    for (const preset of DEFAULT_BAKERY_AREAS) {
      const areaId = this.generateSafeId(`area_${preset.code.toLowerCase()}`);
      const path = `workAreas/${areaId}`;
      try {
        await setDoc(doc(this.db, 'workAreas', areaId), {
          name: preset.name.slice(0, 80),
          code: preset.code.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20),
          zone: preset.zone.slice(0, 60),
          responsible: preset.responsible.slice(0, 80),
          active: preset.active,
          ownerUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        this.handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }

  async createWorkArea(payload: NewWorkAreaPayload): Promise<void> {
    const user = this.currentUser();
    if (!this.db || !user) {
      throw new Error('Debes iniciar sesión para registrar estaciones.');
    }

    const areaId = this.generateSafeId('area');
    const path = `workAreas/${areaId}`;
    const cleanCode = payload.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 20);

    try {
      await setDoc(doc(this.db, 'workAreas', areaId), {
        name: payload.name.trim().slice(0, 80),
        code: cleanCode.length >= 2 ? cleanCode : 'EST-00',
        zone: payload.zone.trim().slice(0, 60),
        responsible: payload.responsible.trim().slice(0, 80),
        active: Boolean(payload.active),
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      this.handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async updateWorkArea(
    areaId: string,
    payload: NewWorkAreaPayload,
  ): Promise<void> {
    const user = this.currentUser();
    if (!this.db || !user) {
      throw new Error('Debes iniciar sesión para actualizar estaciones.');
    }

    const path = `workAreas/${areaId}`;
    const cleanCode = payload.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 20);

    try {
      await updateDoc(doc(this.db, 'workAreas', areaId), {
        name: payload.name.trim().slice(0, 80),
        code: cleanCode.length >= 2 ? cleanCode : 'EST-00',
        zone: payload.zone.trim().slice(0, 60),
        responsible: payload.responsible.trim().slice(0, 80),
        active: Boolean(payload.active),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      this.handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async deleteWorkArea(areaId: string): Promise<void> {
    const user = this.currentUser();
    if (!this.db || !user) return;
    const path = `workAreas/${areaId}`;
    try {
      await deleteDoc(doc(this.db, 'workAreas', areaId));
    } catch (error) {
      this.handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  private generateAuditNumber(): string {
    const now = new Date();
    const y = now.getFullYear();
    const seq = String(this.audits().length + 1).padStart(4, '0');
    const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
    return `AUD-${y}-${seq}-${suffix}`;
  }

  async createAudit(payload: NewAuditPayload): Promise<string> {
    const user = this.currentUser();
    if (!this.db || !user) {
      throw new Error('Debes iniciar sesión para guardar la auditoría.');
    }

    const auditId = this.generateSafeId('aud');
    const auditNumber = this.generateAuditNumber();
    const path = `audits/${auditId}`;

    const sanitizedSections = {
      s1: {
        ...payload.sections.s1,
        observations: payload.sections.s1.observations.trim().slice(0, 500),
      },
      s2: {
        ...payload.sections.s2,
        observations: payload.sections.s2.observations.trim().slice(0, 500),
      },
      s3: {
        ...payload.sections.s3,
        observations: payload.sections.s3.observations.trim().slice(0, 500),
      },
      s4: {
        ...payload.sections.s4,
        observations: payload.sections.s4.observations.trim().slice(0, 500),
      },
      s5: {
        ...payload.sections.s5,
        observations: payload.sections.s5.observations.trim().slice(0, 500),
      },
    };

    try {
      await setDoc(doc(this.db, 'audits', auditId), {
        auditNumber,
        areaId: payload.areaId,
        areaName: payload.areaName.trim().slice(0, 80),
        auditorName: payload.auditorName.trim().slice(0, 80),
        auditDate: payload.auditDate,
        shift: payload.shift,
        sections: sanitizedSections,
        totalCumple: payload.totalCumple,
        totalApplicable: payload.totalApplicable,
        totalScore: payload.totalScore,
        classification: payload.classification,
        auditorSignature: payload.auditorSignature.slice(0, 180000),
        responsibleSignature: payload.responsibleSignature.slice(0, 180000),
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return auditNumber;
    } catch (error) {
      this.handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async deleteAudit(auditId: string): Promise<void> {
    const user = this.currentUser();
    if (!this.db || !user) return;
    const path = `audits/${auditId}`;
    try {
      await deleteDoc(doc(this.db, 'audits', auditId));
    } catch (error) {
      this.handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}
