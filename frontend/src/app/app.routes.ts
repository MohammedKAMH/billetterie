import { Routes } from '@angular/router';
import { Accueil } from './pages/accueil/accueil';
import { MesReservations } from './pages/mes-reservations/mes-reservations';
import { connecteGuard } from './core/connecte.guard';
import { Profil } from './pages/profil/profil';
import { DetailEvenement } from './pages/detail-evenement/detail-evenement';
import { MesEvenements } from './pages/mes-evenements/mes-evenements';
import { FormulaireEvenement } from './pages/formulaire-evenement/formulaire-evenement';
import { AdminDemandes } from './pages/admin-demandes/admin-demandes';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
    {path: '', component: Accueil},
    {path: 'mes-reservations', component: MesReservations, canActivate: [connecteGuard] },
    {path: 'evenements/:id', component: DetailEvenement},
    {path: 'profil', component: Profil, canActivate: [connecteGuard]},
    {path: 'devenir-organisateur', redirectTo: 'profil'},   // la demande se fait maintenant depuis le profil
    {path:'mes-evenements', component: MesEvenements, canActivate: [connecteGuard]},
    {path:'mes-evenements/nouveau', component: FormulaireEvenement, canActivate: [connecteGuard]},
    {path:'mes-evenements/:id/modifier', component: FormulaireEvenement, canActivate: [connecteGuard]},
    {path:'admin/demandes', component: AdminDemandes, canActivate: [adminGuard]},
    { path: '**', redirectTo: '' }
];
