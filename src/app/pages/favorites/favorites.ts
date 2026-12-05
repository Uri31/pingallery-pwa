import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PinCard } from '../../components/pin-card';
import { FavoritesService } from '../../services/favorites.service';

@Component({
  selector: 'app-favorites',
  imports: [PinCard, RouterLink],
  template: `
    <h1>Mis pines</h1>
    @if (favs.items().length > 0) {
      <input
        class="search"
        type="search"
        placeholder="🔍 Buscar en mis pines por autor…"
        aria-label="Buscar en mis pines"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
      />
    }
    @if (favs.items().length === 0) {
      <p class="empty">
        Aún no guardas ningún pin. Ve a la <a routerLink="/">galería</a> y pulsa “Guardar”.
      </p>
    } @else {
      <div class="masonry">
        @for (pin of shown(); track pin.id) {
          <app-pin-card [pin]="pin" />
        }
      </div>
    }
  `,
  styles: `
    .masonry { column-gap: 16px; columns: 2; }
    @media (min-width: 700px) { .masonry { columns: 3; } }
    @media (min-width: 1000px) { .masonry { columns: 4; } }
    @media (min-width: 1300px) { .masonry { columns: 5; } }
    .search { width: 100%; max-width: 420px; margin-bottom: 16px; padding: 10px 14px; border: 1px solid #ccc; border-radius: 24px; font: inherit; }
    .empty { color: var(--muted); }
    .empty a { color: var(--red); font-weight: 600; }
  `,
})
export class FavoritesPage {
  readonly favs = inject(FavoritesService);
  readonly query = signal('');
  readonly shown = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.favs.items().filter((p) => !q || p.author.toLowerCase().includes(q) || p.id === q);
  });
}
