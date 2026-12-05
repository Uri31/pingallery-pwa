import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { SwPush } from '@angular/service-worker';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../config';

@Injectable({ providedIn: 'root' })
export class PushService {
  private readonly swPush = inject(SwPush);
  private readonly http = inject(HttpClient);

  readonly enabled = this.swPush.isEnabled;
  readonly subscribed = signal(false);
  readonly toast = signal('');
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    if (this.enabled) {
      this.swPush.subscription.subscribe((sub) => this.subscribed.set(!!sub));
    }
  }

  showToast(message: string): void {
    this.toast.set(message);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 4000);
  }

  /** Pide permiso, se suscribe con la clave pública VAPID del servidor y registra la suscripción. */
  async subscribe(): Promise<void> {
    if (!this.enabled) {
      this.showToast('Las notificaciones requieren la compilación de producción (ng build) sobre localhost o HTTPS.');
      return;
    }
    try {
      const { publicKey } = await firstValueFrom(
        this.http.get<{ publicKey: string }>(`${API_URL}/api/vapid-public-key`)
      );
      const sub = await this.swPush.requestSubscription({ serverPublicKey: publicKey });
      await firstValueFrom(this.http.post(`${API_URL}/api/subscribe`, sub.toJSON()));
      this.showToast('Notificaciones activadas ✅');
    } catch (e) {
      console.error(e);
      this.showToast('No se pudo activar. ¿Está encendido el servidor y diste permiso?');
    }
  }

  async unsubscribe(): Promise<void> {
    try {
      const sub = await firstValueFrom(this.swPush.subscription);
      if (sub) {
        await firstValueFrom(this.http.post(`${API_URL}/api/unsubscribe`, { endpoint: sub.endpoint }));
        await this.swPush.unsubscribe();
      }
      this.showToast('Notificaciones desactivadas');
    } catch (e) {
      console.error(e);
    }
  }

  /** Pide al servidor que envíe el "Pin del día" a todos los suscritos. */
  async sendPinOfTheDay(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.post<{ sent: number }>(`${API_URL}/api/pin-del-dia`, {})
      );
      this.showToast(`Pin del día enviado a ${res.sent} dispositivo(s)`);
    } catch (e) {
      console.error(e);
      this.showToast('No se pudo contactar al servidor de notificaciones.');
    }
  }

  /** Notificación local (confirmación al guardar un pin). Solo si el usuario dio permiso. */
  async notifyLocal(title: string, body: string, url: string): Promise<void> {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.showNotification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { onActionClick: { default: { operation: 'navigateLastFocusedOrOpen', url } } },
    });
  }
}
