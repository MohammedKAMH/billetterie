import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { OAuthService } from 'angular-oauth2-oidc';
import { firstValueFrom } from 'rxjs';
import { API_URL, authConfig } from './auth.config';

/** Identité lue dans le jeton Keycloak (lecture seule côté front). */
export interface ProfilUtilisateur { prenom: string; nom: string; email: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly oauth = inject(OAuthService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly connecte = signal(false);
  readonly nom = signal('');
  readonly roles = signal<string[]>([]);
  readonly profil = signal<ProfilUtilisateur>({ prenom: '', nom: '', email: '' });
  /** Page Keycloak où l'utilisateur modifie son nom, son e-mail et son mot de passe. */
  readonly urlCompte = `${authConfig.issuer}/account`;

  async init(): Promise<void> {
    this.oauth.configure(authConfig);
    await this.oauth.loadDiscoveryDocumentAndTryLogin();
    this.oauth.setupAutomaticSilentRefresh();
    this.majEtat();
    if (this.connecte()) this.reprendreLaPage(this.oauth.state);
    if (this.connecte()) {
      try {
        await firstValueFrom(this.http.post(`${API_URL}/utilisateurs/sync`, null));
      } catch {
        // l'API peut être éteinte : la connexion reste valable
      }
    }
  }

  /** Redirige vers Keycloak ; au retour, l'utilisateur retrouve la page d'où il est parti. */
  login(retour: string = this.router.url): void { this.oauth.initCodeFlow(this.retourSur(retour)); }
  logout(): void { this.oauth.logOut(); }
  aLeRole(role: string): boolean { return this.roles().includes(role); }
  inscription(): void { this.oauth.initCodeFlow(this.retourSur(this.router.url), { prompt: 'create' }); }

  /** N'accepte qu'un chemin interne (jamais d'adresse externe : pas de redirection ouverte). */
  private retourSur(url: string | undefined): string {
    return url && /^\/(?![/\\])/.test(url) ? url : '';
  }

  /**
   * Au retour de Keycloak, l'adresse de départ est dans le paramètre « state ».
   * On la remet dans la barre d'adresse avant la première navigation du routeur.
   */
  private reprendreLaPage(etat: string | undefined): void {
    const url = this.retourSur(etat);
    if (url && url !== '/') window.history.replaceState(window.history.state, '', url);
  }

  private majEtat(): void {
    const ok = this.oauth.hasValidAccessToken();
    this.connecte.set(ok);
    if (!ok) { this.nom.set(''); this.roles.set([]); this.profil.set({ prenom: '', nom: '', email: '' }); return; }
    const claims = this.oauth.getIdentityClaims() as Record<string, string> | null;
    this.nom.set(claims?.['given_name'] ?? claims?.['preferred_username'] ?? '');
    this.profil.set({
      prenom: claims?.['given_name'] ?? '',
      nom: claims?.['family_name'] ?? '',
      email: claims?.['email'] ?? '',
    });
    this.roles.set(this.lireRoles(this.oauth.getAccessToken()));
  }

  private lireRoles(token: string): string[] {
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload))?.realm_access?.roles ?? [];
    } catch {
      return [];
    }
  }
}