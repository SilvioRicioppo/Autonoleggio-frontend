import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'veicoli' },

  // ---- Pubbliche: catalogo ----
  {
    path: 'veicoli',
    title: 'Veicoli',
    loadComponent: () => import('./feature/vehicles/catalog.component').then((m) => m.CatalogComponent),
  },
  {
    path: 'veicoli/:id',
    title: 'Dettaglio veicolo',
    loadComponent: () =>
      import('./feature/vehicles/vehicle-detail.component').then((m) => m.VehicleDetailComponent),
  },

  // ---- Richiedono login ----
  {
    path: 'profilo',
    title: 'Il mio profilo',
    canActivate: [authGuard],
    loadComponent: () => import('./feature/account/profile.component').then((m) => m.ProfileComponent),
  },
  {
    path: 'noleggi',
    title: 'I miei noleggi',
    canActivate: [authGuard],
    loadComponent: () => import('./feature/rentals/my-rental.component').then((m) => m.MyRentalsComponent),
  },
  {
    path: 'noleggi/:id',
    title: 'Dettaglio noleggio',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./feature/rentals/rental-detail.component').then((m) => m.RentalDetailComponent),
  },
  {
    path: 'fatture/:id',
    title: 'Fattura',
    canActivate: [authGuard],
    loadComponent: () => import('./feature/rentals/invoice.component').then((m) => m.InvoiceComponent),
  },

  // ---- Solo ADMIN ----
  {
    path: 'admin',
    canActivate: [authGuard],
    data: { role: 'ADMIN' },
    loadChildren: () => import('./feature/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  {
    path: 'forbidden',
    title: 'Accesso negato',
    loadComponent: () => import('./feature/misc/forbidden.component').then((m) => m.ForbiddenComponent),
  },
  {
    path: '**',
    title: 'Pagina non trovata',
    loadComponent: () => import('./feature/misc/not-found.component').then((m) => m.NotFoundComponent),
  },
];

