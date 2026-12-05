import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PICSUM_URL } from '../config';
import { Pin } from '../models/pin';

@Injectable({ providedIn: 'root' })
export class PicsumService {
  private readonly http = inject(HttpClient);

  /** Listado paginado: https://picsum.photos/v2/list?page=1&limit=30 */
  list(page = 1, limit = 30): Observable<Pin[]> {
    return this.http.get<Pin[]>(`${PICSUM_URL}/v2/list`, { params: { page, limit } });
  }

  /** Detalle: https://picsum.photos/id/{id}/info */
  info(id: string): Observable<Pin> {
    return this.http.get<Pin>(`${PICSUM_URL}/id/${id}/info`);
  }

  /** Imagen por tamaño: https://picsum.photos/id/{id}/{ancho}/{alto} */
  imageUrl(id: string, width: number, height: number): string {
    return `${PICSUM_URL}/id/${id}/${width}/${height}`;
  }

  /** Alto proporcional para un ancho dado (mantiene la relación de aspecto). */
  scaledHeight(pin: Pin, width: number): number {
    return Math.round((width * pin.height) / pin.width);
  }
}
