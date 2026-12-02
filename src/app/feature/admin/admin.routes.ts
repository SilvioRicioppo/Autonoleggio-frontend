import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout.component';

// L'accesso al ramo /admin è già protetto dall'authGuard con data: { role: 'ADMIN' } (vedi app.routes.ts)
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () => import('./dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'noleggi',
        title: 'Gestione noleggi',
        loadComponent: () => import('./rentals-admin.component').then((m) => m.RentalsAdminComponent),
      },
      {
        path: 'veicoli',
        title: 'Gestione flotta',
        loadComponent: () => import('./vehicles-admin.component').then((m) => m.VehiclesAdminComponent),
      },
      {
        path: 'filiali',
        title: 'Gestione filiali',
        loadComponent: () => import('./branches-admin.component').then((m) => m.BranchesAdminComponent),
      },
      {
        path: 'segmenti',
        title: 'Gestione categorie',
        loadComponent: () => import('./segments-admin.component').then((m) => m.SegmentsAdminComponent),
      },
      {
        path: 'utenti',
        title: 'Utenti',
        loadComponent: () => import('./users-admin.component').then((m) => m.UsersAdminComponent),
      },
    ],
  },
];
