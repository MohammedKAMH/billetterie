import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { dateLongue, versDate } from '../../core/formats';
import {
  AdminOrganisateursService,
  DemandeAdmin,
  StatutDemandeAdmin,
} from '../../core/admin-organisateurs.service';

type Etat = 'chargement' | 'pret' | 'erreur';
type Filtre = 'attente' | 'validees' | 'refusees' | 'toutes';
type Action = 'valider' | 'refuser';

const FILTRES: { cle: Filtre; titre: string; statut: number | null }[] = [
  { cle: 'attente', titre: 'En attente', statut: StatutDemandeAdmin.EnAttente },
  { cle: 'validees', titre: 'Validées', statut: StatutDemandeAdmin.Valide },
  { cle: 'refusees', titre: 'Refusées', statut: StatutDemandeAdmin.Refuse },
  { cle: 'toutes', titre: 'Toutes', statut: null },
];

function message(e: unknown): string {
  if (!(e instanceof HttpErrorResponse)) return 'Une erreur est survenue. Réessayez dans un instant.';
  if (e.status === 401) return 'Votre session a expiré. Reconnectez-vous puis réessayez.';
  if (e.status === 403) return 'Vous ne pouvez pas traiter votre propre demande.';
  if (e.status === 404) return 'Cette demande n\u2019existe plus.';
  if (e.status === 0) return 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';
  if (typeof e.error === 'string' && e.error.trim()) return e.error; // ex. « Cette demande a déjà été traitée. »
  return 'Une erreur est survenue. Réessayez dans un instant.';
}

@Component({
  selector: 'app-admin-demandes',
  styleUrl: './admin-demandes.scss',
  templateUrl: './admin-demandes.html',
})
export class AdminDemandes {
  private readonly service = inject(AdminOrganisateursService);

  protected readonly filtres = FILTRES;
  protected readonly etat = signal<Etat>('chargement');
  protected readonly demandes = signal<DemandeAdmin[]>([]);
  protected readonly filtre = signal<Filtre>('attente');
  protected readonly erreur = signal('');
  protected readonly occupee = signal<string | null>(null);
  /** Demande pour laquelle on attend la confirmation d'un refus. */
  protected readonly aConfirmer = signal<string | null>(null);

  protected readonly compteurs = computed(() => {
    const liste = this.demandes();
    return {
      attente: liste.filter((d) => d.statutValidation === StatutDemandeAdmin.EnAttente).length,
      validees: liste.filter((d) => d.statutValidation === StatutDemandeAdmin.Valide).length,
      refusees: liste.filter((d) => d.statutValidation === StatutDemandeAdmin.Refuse).length,
      toutes: liste.length,
    } satisfies Record<Filtre, number>;
  });

  protected readonly affichees = computed(() => {
    const statut = FILTRES.find((f) => f.cle === this.filtre())?.statut ?? null;
    return this.demandes()
      .filter((d) => statut === null || d.statutValidation === statut)
      .sort((a, b) => a.statutValidation - b.statutValidation || a.nom.localeCompare(b.nom, 'fr'));
  });

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.service.lister().subscribe({
      next: (liste) => {
        this.demandes.set(liste);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  protected choisir(f: Filtre): void {
    this.filtre.set(f);
    this.aConfirmer.set(null);
  }

  protected valider(d: DemandeAdmin): void {
    this.agir(d, this.service.valider(d.id));
  }

  protected demanderRefus(d: DemandeAdmin): void {
    this.erreur.set('');
    this.aConfirmer.set(d.id);
  }

  protected refuser(d: DemandeAdmin): void {
    this.aConfirmer.set(null);
    this.agir(d, this.service.refuser(d.id));
  }

  protected nomComplet(d: DemandeAdmin): string {
    return `${d.prenom} ${d.nom}`.trim() || d.email;
  }

  protected traitee(d: DemandeAdmin): string {
    if (!d.dateValidation) return '';
    const date = versDate(d.dateValidation);
    return Number.isNaN(date.getTime()) ? '' : dateLongue(date);
  }

  private agir(d: DemandeAdmin, requete: Observable<unknown>): void {
    this.occupee.set(d.id);
    this.erreur.set('');
    requete.subscribe({
      next: () => { this.occupee.set(null); this.recharger(); },
      error: (e: unknown) => {
        this.occupee.set(null);
        this.erreur.set(message(e));
        this.recharger(); // la demande a peut-être été traitée entre-temps par un autre admin
      },
    });
  }

  private recharger(): void {
    this.service.lister().subscribe({ next: (liste) => this.demandes.set(liste) });
  }
}
