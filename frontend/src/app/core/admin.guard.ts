import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Réservé au rôle Admin : un visiteur est envoyé se connecter, un autre compte revient à l'accueil. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (!auth.connecte()) {
    auth.login(state.url);
    return false;
  }
  return auth.aLeRole('Admin') ? true : inject(Router).createUrlTree(['/']);
};
