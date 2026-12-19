import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';

export const connecteGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.connecte()) return true;
  auth.login(state.url);
  return false;
};