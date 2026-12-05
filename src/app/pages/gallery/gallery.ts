import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { PinCard } from '../../components/pin-card';
import { Pin } from '../../models/pin';
import { PicsumService } from '../../services/picsum.service';

const LIMIT = 30;

@Component({
  selector: 'app-gallery',
  imports: [PinCard],
  template: `
    <div class="toolbar">
      <h1>Explora ideas</h1>
      <div class="pager">
        <button class="btn" (click)="go(page() - 1)" [disabled]="page() <= 1 || loading()">← Anterior</button>
        <span>Página {{ page() }}</span>
        <button class="btn" (click)="go(page() + 1)" [disabled]="loading()">Siguiente →</button>
      </div>
    </div>

    <div class="filters">
      <input
        type="search"
        placeholder="🔍 Buscar por autor o ID…"
        aria-label="Buscar pines por autor o ID"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
      />
      <select aria-label="Filtrar por orientación" [value]="orientation()" (change)="orientation.set($any($event.target).value)">
        <option value="all">Todas las orientaciones</option>
        <option value="landscape">Horizontales</option>
        <option value="portrait">Verticales</option>
        <option value="square">Cuadradas</option>
      </select>
      @if (query() || orientation() !== 'all') {
        <button class="btn" (click)="clearFilters()">Limpiar filtros</button>
      }
      <span class="count">{{ filtered().length }} de {{ pins().length }} pines</span>
    </div>

    @if (error()) {
      <div class="error" role="alert">
        <p>{{ error() }}</p>
        <button class="btn primary" (click)="load()">Reintentar</button>
      </div>
    }

    @if (loading()) {
      <div class="masonry" aria-busy="true">
        @for (h of skeletons; track $index) {
          <div class="skeleton" [style.height.px]="h"></div>
        }
      </div>
    } @else {
      <div class="masonry">
        @for (pin of filtered(); track pin.id) {
          <app-pin-card [pin]="pin" />
        }
      </div>
      @if (!error() && filtered().length === 0) {
        <p class="empty">No hay pines que coincidan con tu búsqueda en esta página.</p>
      }
    }
  `,
  styles: `
    .toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 24px; }
    .pager { display: flex; align-items: center; gap: 12px; }
    .masonry { column-gap: 16px; columns: 2; }
    @media (min-width: 700px) { .masonry { columns: 3; } }
    @media (min-width: 1000px) { .masonry { columns: 4; } }
    @media (min-width: 1300px) { .masonry { columns: 5; } }
    .skeleton { break-inside: avoid; margin-bottom: 16px; border-radius: 16px; background: linear-gradient(90deg,#eee,#f7f7f7,#eee); background-size: 200% 100%; animation: shine 1.2s infinite; }
    @keyframes shine { to { background-position: -200% 0; } }
    .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 16px; }
    .filters input, .filters select { padding: 10px 14px; border: 1px solid #ccc; border-radius: 24px; font: inherit; background: #fff; }
    .filters input { flex: 1; min-width: 200px; }
    .count, .empty { color: var(--muted); font-size: 14px; }
    .error { background: #fdecea; color: #7a1b13; padding: 16px; border-radius: 12px; margin-bottom: 16px; display: flex; gap: 16px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
    .error p { margin: 0; }
  `,
})
export class GalleryPage {
  private readonly picsum = inject(PicsumService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly pins = signal<Pin[]>([]);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly query = signal('');
  readonly orientation = signal<'all' | 'landscape' | 'portrait' | 'square'>('all');
  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const o = this.orientation();
    return this.pins().filter((p) => {
      const matchesText = !q || p.author.toLowerCase().includes(q) || p.id === q;
      const kind = p.width === p.height ? 'square' : p.width > p.height ? 'landscape' : 'portrait';
      return matchesText && (o === 'all' || o === kind);
    });
  });
  readonly skeletons = [260, 340, 220, 300, 380, 240, 320, 280, 360, 230];

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const p = Number(params.get('page'));
      this.page.set(Number.isInteger(p) && p > 0 ? p : 1);
      this.load();
    });
  }

  clearFilters(): void {
    this.query.set('');
    this.orientation.set('all');
  }

  go(page: number): void {
    void this.router.navigate([], { queryParams: { page: Math.max(1, page) } });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.picsum.list(this.page(), LIMIT).subscribe({
      next: (pins) => {
        this.pins.set(pins);
        this.loading.set(false);
        window.scrollTo({ top: 0 });
      },
      error: () => {
        this.loading.set(false);
        this.error.set(
          navigator.onLine
            ? 'No se pudo cargar la galería. Inténtalo de nuevo.'
            : 'Estás sin conexión y esta página aún no está guardada en caché.'
        );
      },
    });
  }
}
