import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/gallery/gallery').then((m) => m.GalleryPage),
    title: 'Galería',
  },
  {
    path: 'pin/:id',
    loadComponent: () => import('./pages/pin-detail/pin-detail').then((m) => m.PinDetailPage),
    title: 'Detalle del pin',
  },
  {
    path: 'mis-pines',
    loadComponent: () => import('./pages/favorites/favorites').then((m) => m.FavoritesPage),
    title: 'Mis pines',
  },
  { path: '**', redirectTo: '' },
];
