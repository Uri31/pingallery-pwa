import { Injectable, computed, inject, signal } from '@angular/core';
import { Pin } from '../models/pin';
import { PushService } from './push.service';

const KEY = 'pingallery.favorites';

/** Favoritos ("Mis pines") persistidos en localStorage. */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly push = inject(PushService);

  readonly items = signal<Pin[]>(this.read());
  readonly count = computed(() => this.items().length);

  isFavorite(id: string): boolean {
    return this.items().some((p) => p.id === id);
  }

  /** Devuelve true si el pin quedó guardado, false si se quitó. */
  toggle(pin: Pin): boolean {
    const exists = this.isFavorite(pin.id);
    const next = exists ? this.items().filter((p) => p.id !== pin.id) : [pin, ...this.items()];
    this.items.set(next);
    this.write(next);
    if (!exists) {
      void this.push.notifyLocal('Pin guardado 📌', `La foto de ${pin.author} se guardó en Mis pines`, `/pin/${pin.id}`);
    }
    return !exists;
  }

  private read(): Pin[] {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Pin[];
    } catch {
      return [];
    }
  }

  private write(pins: Pin[]): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(pins));
    } catch (e) {
      console.error('No se pudo guardar en localStorage', e);
    }
  }
}
