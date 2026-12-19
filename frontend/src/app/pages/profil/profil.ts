import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { DemandeOrganisateur, OrganisateurService } from '../../core/organisateur.service';

@Component({
  imports: [RouterLink],
  selector: 'app-profil',
  styleUrl: './profil.scss',
  templateUrl: './profil.html',
})
export class Profil {
  protected readonly auth = inject(AuthService);
  private readonly organisateur = inject(OrganisateurService);

  protected readonly chargement = signal<'chargement' | 'erreur' | 'pret'>('chargement');
  /** null : aucune demande envoyée pour l'instant. */
  protected readonly demande = signal<DemandeOrganisateur | null>(null);
  protected readonly envoi = signal(false);
  protected readonly erreurEnvoi = signal('');

  protected readonly nomComplet = computed(() => {
    const p = this.auth.profil();
    return `${p.prenom} ${p.nom}`.trim() || this.auth.nom();
  });

  protected readonly initiales = computed(() => {
    const p = this.auth.profil();
    const lettres = `${p.prenom.charAt(0)}${p.nom.charAt(0)}`;
    return (lettres || this.auth.nom().charAt(0)).toUpperCase();
  });

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.chargement.set('chargement');
    this.organisateur.maDemande().subscribe({
      next: (d) => {
        this.demande.set(d);
        this.chargement.set('pret');
      },
      error: () => this.chargement.set('erreur'),
    });
  }

  protected envoyer(): void {
    this.envoi.set(true);
    this.erreurEnvoi.set('');
    this.organisateur.demander().subscribe({
      next: (d) => {
        this.demande.set(d);
        this.envoi.set(false);
      },
      error: () => {
        this.erreurEnvoi.set("Votre demande n'a pas pu être envoyée. Réessayez dans un instant.");
        this.envoi.set(false);
      },
    });
  }
}
