import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FavoritesService } from './services/favorites.service';
import { PushService } from './services/push.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="top">
      <a routerLink="/" class="logo">📌 PinGallery</a>
      <nav>
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Galería</a>
        <a routerLink="/mis-pines" routerLinkActive="active">Mis pines ({{ favs.count() }})</a>
      </nav>
      <div class="actions">
        @if (push.subscribed()) {
          <button class="btn" (click)="push.unsubscribe()">🔕 Desactivar avisos</button>
          <button class="btn primary" (click)="push.sendPinOfTheDay()">📅 Probar "Pin del día"</button>
        } @else {
          <button class="btn primary" (click)="push.subscribe()">🔔 Activar notificaciones</button>
        }
      </div>
    </header>

    @if (!online()) {
      <div class="offline" role="status">📴 Sin conexión: mostrando contenido guardado en caché.</div>
    }

    <main><router-outlet /></main>

    @if (push.toast()) {
      <div class="toast" role="status">{{ push.toast() }}</div>
    }
  `,
  styles: `
    .top {
      position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
      padding: 10px 20px; background: #fff; border-bottom: 1px solid #eee;
    }
    .logo { font-weight: 800; font-size: 20px; color: var(--red); }
    nav { display: flex; gap: 6px; flex: 1; }
    nav a { padding: 8px 14px; border-radius: 20px; font-weight: 600; }
    nav a.active { background: var(--text); color: #fff; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .offline { background: #fff3cd; color: #664d03; text-align: center; padding: 8px; font-size: 14px; }
    main { padding: 20px; max-width: 1400px; margin: 0 auto; }
    .toast {
      position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 20;
      background: #111; color: #fff; padding: 12px 20px; border-radius: 24px; max-width: 90vw; text-align: center;
    }
  `,
})
export class App {
  readonly favs = inject(FavoritesService);
  readonly push = inject(PushService);
  readonly online = signal(navigator.onLine);

  constructor() {
    window.addEventListener('online', () => this.online.set(true));
    window.addEventListener('offline', () => this.online.set(false));
  }
}
