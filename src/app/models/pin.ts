/** Respuesta de https://picsum.photos/v2/list y https://picsum.photos/id/{id}/info */
export interface Pin {
  id: string;
  author: string;
  width: number;
  height: number;
  url: string;
  download_url: string;
}
