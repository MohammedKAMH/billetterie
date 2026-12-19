import { Location } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../auth.service';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-entete',
  styleUrl: './entete.scss',
  templateUrl: './entete.html',
})
export class Entete {
  protected readonly auth = inject(AuthService);

  private readonly url = toSignal(
    inject(Router).events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    // Adresse réelle avant la première navigation : évite un flash sombre sur les autres pages.
    { initialValue: inject(Location).path() || '/' },
  );

  /** En-tête sombre sur l'accueil, y compris avec une ancre (/#programme) ou des paramètres. */
  protected readonly sombre = computed(() => (this.url().split(/[?#]/)[0] || '/') === '/');
}
