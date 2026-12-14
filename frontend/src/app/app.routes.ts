import { Routes } from '@angular/router';
import { Accueil } from './pages/accueil/accueil';
import { MesReservations } from './pages/mes-reservations/mes-reservations';
import { connecteGuard } from './core/connecte.guard';
import { DevenirOrganisateur } from './pages/devenir-organisateur/devenir-organisateur';
import { MesEvenements } from './pages/mes-evenements/mes-evenements';

export const routes: Routes = [
    {path: '', component: Accueil},
    {path: 'mes-reservations', component: MesReservations, canActivate: [connecteGuard] },
    {path:'devenir-organisateur', component: DevenirOrganisateur, canActivate: [connecteGuard]},
    {path:'mes-evenements', component: MesEvenements, canActivate: [connecteGuard]},
    { path: '**', redirectTo: '' }
];
