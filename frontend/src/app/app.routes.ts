import { Routes } from '@angular/router';
import { Accueil } from './pages/accueil/accueil';
import { MesReservations } from './pages/mes-reservations/mes-reservations';
import { connecteGuard } from './core/connecte.guard';

export const routes: Routes = [
    {path: '', component: Accueil},
    {path: 'mes-reservations', component: MesReservations, canActivate: [connecteGuard] },
    { path: '**', redirectTo: '' }
];
