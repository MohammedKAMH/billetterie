import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { dateLongue, horaire, prix, versDate } from '../../core/formats';
import {
  EvenementOrganisateur,
  EvenementOrganisateurService,
  StatutEvenement,
  messageErreurOrganisateur,
} from '../../core/evenement-organisateur.service';

type Etat = 'chargement' | 'pret' | 'erreur' | 'interdit';
type Style = 'plein' | 'neutre' | 'attente';

interface Ligne {
  e: EvenementOrganisateur;
  quand: string;
  libelle: string;
  style: Style;
  reserve: number;
  capacite: number;
  pourcentage: number;
  recettes: number;
  peutPublier: boolean;
  modifiable: boolean;
}

interface Groupe {
  cle: 'publies' | 'brouillons' | 'passes';
  titre: string;
  lignes: Ligne[];
}

@Component({
  selector: 'app-mes-evenements',
  imports: [RouterLink],
  styleUrl: './mes-evenements.scss',
  templateUrl: './mes-evenements.html',
})
export class MesEvenements {
  private readonly service = inject(EvenementOrganisateurService);

  /** Recettes : « 0 € » plutôt que « Gratuit » quand rien n'est encore vendu. */
  protected readonly recettes = (montant: number) => (montant === 0 ? '0\u00a0€' : prix(montant));
  protected readonly etat = signal<Etat>('chargement');
  protected readonly evenements = signal<EvenementOrganisateur[]>([]);
  protected readonly erreur = signal('');
  protected readonly occupe = signal<string | null>(null);
  protected readonly aConfirmer = signal<string | null>(null);

  protected readonly groupes = computed<Groupe[]>(() => {
    const maintenant = Date.now();
    const lignes = this.evenements().map((e) => this.versLigne(e, maintenant));
    const groupes: Groupe[] = [
      { cle: 'publies', titre: 'Publiés', lignes: lignes.filter((l) => l.e.statut === StatutEvenement.Publie && !this.estPasse(l.e, maintenant)) },
      { cle: 'brouillons', titre: 'Brouillons', lignes: lignes.filter((l) => l.e.statut === StatutEvenement.Brouillon) },
      { cle: 'passes', titre: 'Passés et annulés', lignes: lignes.filter((l) => l.e.statut === StatutEvenement.Annule || l.e.statut === StatutEvenement.Termine || (l.e.statut === StatutEvenement.Publie && this.estPasse(l.e, maintenant))) },
    ];
    return groupes.filter((g) => g.lignes.length > 0);
  });

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.service.lister().subscribe({
      next: (liste) => {
        this.evenements.set(liste);
        this.etat.set('pret');
      },
      error: (e: HttpErrorResponse) => this.etat.set(e.status === 403 ? 'interdit' : 'erreur'),
    });
  }

  protected publier(l: Ligne): void {
    this.agir(l.e.id, this.service.publier(l.e.id));
  }

  protected demanderAnnulation(l: Ligne): void {
    this.erreur.set('');
    this.aConfirmer.set(l.e.id);
  }

  protected annuler(l: Ligne): void {
    this.aConfirmer.set(null);
    this.agir(l.e.id, this.service.annuler(l.e.id));
  }

  private agir(id: string, requete: Observable<unknown>): void {
    this.occupe.set(id);
    this.erreur.set('');
    requete.subscribe({
      next: () => {
        this.occupe.set(null);
        this.service.lister().subscribe({
          next: (liste) => this.evenements.set(liste),
          error: () => this.erreur.set('Action effectuée, mais la liste n\u2019a pas pu être actualisée. Rechargez la page.'),
        });
      },
      error: (e: unknown) => {
        this.occupe.set(null);
        this.erreur.set(messageErreurOrganisateur(e));
      },
    });
  }

  private estPasse(e: EvenementOrganisateur, maintenant: number): boolean {
    const fin = versDate(e.dateFin).getTime();
    return !Number.isNaN(fin) && fin < maintenant;
  }

  private versLigne(e: EvenementOrganisateur, maintenant: number): Ligne {
    const debut = versDate(e.dateDebut);
    const fin = versDate(e.dateFin);
    const reserve = e.typesBillet.reduce((s, t) => s + t.quantiteVendue, 0);
    const capacite = e.typesBillet.reduce((s, t) => s + t.quantiteTotale, 0);
    const recettes = e.typesBillet.reduce((s, t) => s + t.quantiteVendue * t.prix, 0);
    const passe = this.estPasse(e, maintenant);

    let libelle = 'Publié';
    let style: Style = 'plein';
    if (e.statut === StatutEvenement.Brouillon) { libelle = 'Brouillon'; style = 'attente'; }
    else if (e.statut === StatutEvenement.Annule) { libelle = 'Annulé'; style = 'neutre'; }
    else if (e.statut === StatutEvenement.Termine || passe) { libelle = 'Terminé'; style = 'neutre'; }

    return {
      e,
      quand: Number.isNaN(debut.getTime()) ? '' : `${dateLongue(debut)} · ${horaire(debut, fin)}`,
      libelle,
      style,
      reserve,
      capacite,
      pourcentage: capacite > 0 ? Math.min(100, Math.round((reserve / capacite) * 100)) : 0,
      recettes,
      peutPublier: e.statut === StatutEvenement.Brouillon && e.typesBillet.length > 0,
      modifiable: e.statut === StatutEvenement.Brouillon || (e.statut === StatutEvenement.Publie && !passe),
    };
  }
}
