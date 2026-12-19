import { Routes } from '@angular/router';
import { Accueil } from './pages/accueil/accueil';
import { MesReservations } from './pages/mes-reservations/mes-reservations';
import { connecteGuard } from './core/connecte.guard';
import { Profil } from './pages/profil/profil';
import { MesEvenements } from './pages/mes-evenements/mes-evenements';

export const routes: Routes = [
    {path: '', component: Accueil},
    {path: 'mes-reservations', component: MesReservations, canActivate: [connecteGuard] },
    {path: 'profil', component: Profil, canActivate: [connecteGuard]},
    {path: 'devenir-organisateur', redirectTo: 'profil'},   // la demande se fait maintenant depuis le profil
    {path:'mes-evenements', component: MesEvenements, canActivate: [connecteGuard]},
    { path: '**', redirectTo: '' }
];
