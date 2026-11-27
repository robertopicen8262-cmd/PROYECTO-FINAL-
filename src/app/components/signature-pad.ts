import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-signature-pad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold tracking-wide text-slate-700 uppercase">
          {{ label() }}
        </span>
        <button
          type="button"
          (click)="clear()"
          [disabled]="!hasInk()"
          class="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <mat-icon class="!text-[15px] !w-[15px] !h-[15px] leading-none">ink_eraser</mat-icon>
          <span>Limpiar</span>
        </button>
      </div>

      <div
        class="relative h-[106px] w-full overflow-hidden rounded-lg border bg-white transition-colors"
        [class.border-[#064545]]="hasInk()"
        [class.border-slate-300]="!hasInk()"
      >
        <canvas
          #canvasEl
          class="block h-full w-full cursor-crosshair touch-none"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerUp($event)"
        ></canvas>

        <div
          class="pointer-events-none absolute inset-x-4 bottom-4 border-b border-dashed border-slate-300"
        ></div>

        @if (!hasInk()) {
          <div
            class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400"
          >
            Firme aquí con mouse o táctil
          </div>
        }
      </div>
    </div>
  `,
})
export class SignaturePad implements AfterViewInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly label = input.required<string>();
  readonly resetToken = input<number>(0);
  readonly signatureChange = output<string>();

  readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvasEl');
  readonly hasInk = signal(false);

  private ctx: CanvasRenderingContext2D | null = null;
  private isDrawing = false;
  private lastX = 0;
  private lastY = 0;
  private lastResetToken = 0;

  constructor() {
    effect(() => {
      const token = this.resetToken();
      if (token !== this.lastResetToken) {
        this.lastResetToken = token;
        this.clear();
      }
    });
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;
    this.setupCanvas();
  }

  private setupCanvas(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;

    const width = 340;
    const height = 106;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const context = canvas.getContext('2d');
    if (!context) return;

    context.scale(dpr, dpr);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 2.2;
    context.strokeStyle = '#064545';
    this.ctx = context;
  }

  private getPoint(event: PointerEvent): { x: number; y: number } {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = 340 / (rect.width || 340);
    const scaleY = 106 / (rect.height || 106);
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  onPointerDown(event: PointerEvent): void {
    if (!this.ctx) {
      this.setupCanvas();
    }
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas || !this.ctx) return;

    canvas.setPointerCapture(event.pointerId);
    const pt = this.getPoint(event);
    this.isDrawing = true;
    this.lastX = pt.x;
    this.lastY = pt.y;

    this.ctx.beginPath();
    this.ctx.arc(pt.x, pt.y, 1.1, 0, Math.PI * 2);
    this.ctx.fillStyle = '#064545';
    this.ctx.fill();

    if (!this.hasInk()) {
      this.hasInk.set(true);
    }
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.isDrawing || !this.ctx) return;
    const pt = this.getPoint(event);
    this.ctx.beginPath();
    this.ctx.moveTo(this.lastX, this.lastY);
    this.ctx.lineTo(pt.x, pt.y);
    this.ctx.stroke();

    this.lastX = pt.x;
    this.lastY = pt.y;
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    const canvas = this.canvasRef()?.nativeElement;
    if (canvas && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    this.emitDataUrl();
  }

  private emitDataUrl(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas || !this.hasInk()) {
      this.signatureChange.emit('');
      return;
    }
    const dataUrl = canvas.toDataURL('image/png');
    this.signatureChange.emit(dataUrl);
  }

  clear(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (canvas && this.ctx) {
      this.ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    this.isDrawing = false;
    this.hasInk.set(false);
    this.signatureChange.emit('');
  }
}
