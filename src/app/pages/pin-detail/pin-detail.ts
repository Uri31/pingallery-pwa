import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { switchMap, tap } from 'rxjs';
import { Pin } from '../../models/pin';
import { FavoritesService } from '../../services/favorites.service';
import { PicsumService } from '../../services/picsum.service';

@Component({
  selector: 'app-pin-detail',
  imports: [RouterLink],
  template: `
    <a routerLink="/" class="back">← Volver</a>

    @if (loading()) {
      <p aria-busy="true">Cargando pin…</p>
    }
    @if (error()) {
      <div class="error" role="alert">{{ error() }}</div>
    }
    @if (pin(); as p) {
      <section class="detail">
        <img [src]="image(p)" [alt]="'Foto de ' + p.author" [width]="800" [height]="height(p)" />
        <div class="info">
          <h1>Pin #{{ p.id }}</h1>
          <p><strong>Autor:</strong> {{ p.author }}</p>
          <p><strong>Tamaño original:</strong> {{ p.width }} × {{ p.height }} px</p>
          <p><a [href]="p.url" target="_blank" rel="noopener">Ver en Unsplash ↗</a></p>
          <p><a [href]="p.download_url" target="_blank" rel="noopener">Descargar original ↗</a></p>
          <button class="btn primary" (click)="favs.toggle(p)">
            {{ favs.isFavorite(p.id) ? '❤️ Quitar de Mis pines' : '🤍 Guardar en Mis pines' }}
          </button>
        </div>
      </section>
    }
  `,
  styles: `
    .back { display: inline-block; margin-bottom: 16px; font-weight: 600; }
    .detail { display: grid; gap: 24px; grid-template-columns: 1fr; align-items: start; }
    @media (min-width: 800px) { .detail { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); } }
    img { width: 100%; height: auto; border-radius: 16px; background: #ddd; }
    h1 { margin-top: 0; }
    .info a { color: var(--red); font-weight: 600; }
    .error { background: #fdecea; color: #7a1b13; padding: 16px; border-radius: 12px; }
  `,
})
export class PinDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly picsum = inject(PicsumService);
  private readonly destroyRef = inject(DestroyRef);
  readonly favs = inject(FavoritesService);

  readonly pin = signal<Pin | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor() {
    this.route.paramMap
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set('');
          this.pin.set(null);
        }),
        switchMap((params) => this.picsum.info(params.get('id') ?? '')),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (pin) => {
          this.pin.set(pin);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.error.set('No se pudo cargar el detalle del pin (¿sin conexión o id inexistente?).');
        },
      });
  }

  height(p: Pin): number {
    return this.picsum.scaledHeight(p, 800);
  }

  image(p: Pin): string {
    return this.picsum.imageUrl(p.id, 800, this.height(p));
  }
}
