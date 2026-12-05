import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pin } from '../models/pin';
import { FavoritesService } from '../services/favorites.service';
import { PicsumService } from '../services/picsum.service';

@Component({
  selector: 'app-pin-card',
  imports: [RouterLink],
  template: `
    <article class="card">
      <a [routerLink]="['/pin', pin().id]" [attr.aria-label]="'Ver pin de ' + pin().author">
        <img
          [src]="src()"
          [width]="400"
          [height]="height()"
          [alt]="'Foto de ' + pin().author"
          loading="lazy"
        />
      </a>
      <button
        class="save"
        [class.saved]="favs.isFavorite(pin().id)"
        (click)="favs.toggle(pin())"
        [attr.aria-label]="favs.isFavorite(pin().id) ? 'Quitar de Mis pines' : 'Guardar en Mis pines'"
      >
        {{ favs.isFavorite(pin().id) ? '❤️ Guardado' : '🤍 Guardar' }}
      </button>
      <footer>{{ pin().author }}</footer>
    </article>
  `,
  styles: `
    .card { position: relative; break-inside: avoid; margin: 0 0 16px; border-radius: 16px; overflow: hidden; background: var(--card); }
    img { display: block; width: 100%; height: auto; background: #ddd; }
    .save {
      position: absolute; top: 10px; right: 10px; border: 0; border-radius: 20px; padding: 8px 12px;
      font-weight: 600; background: var(--red); color: #fff; opacity: 0; transition: opacity .15s;
    }
    .save.saved { background: #fff; color: var(--text); opacity: 1; }
    .card:hover .save, .save:focus-visible { opacity: 1; }
    @media (hover: none) { .save { opacity: 1; } }
    footer { padding: 8px 12px; font-size: 13px; color: var(--muted); }
  `,
})
export class PinCard {
  readonly favs = inject(FavoritesService);
  private readonly picsum = inject(PicsumService);

  readonly pin = input.required<Pin>();
  readonly height = computed(() => this.picsum.scaledHeight(this.pin(), 400));
  readonly src = computed(() => this.picsum.imageUrl(this.pin().id, 400, this.height()));
}
