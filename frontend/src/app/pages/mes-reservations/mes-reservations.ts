import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { QrCode } from '../../core/qr-code/qr-code';
import { dateLongue, heureCourte, prix, versDate } from '../../core/formats';
import {
  ReservationDetail,
  ReservationService,
  StatutBillet,
  StatutPaiement,
} from '../../core/reservation.service';

type Groupe = 'aPayer' | 'billets' | 'historique';

/** Une réservation prête à être affichée. */
interface Ligne {
  r: ReservationDetail;
  groupe: Groupe;
  quand: string;
  libelle: string;
  etiquette: 'plein' | 'attente' | 'neutre';
  billets: { id: string; nom: string; code: string | null; libelle: string; valide: boolean }[];
}

const LIBELLES_BILLET: Record<number, string> = {
  [StatutBillet.Valide]: 'Valide',
  [StatutBillet.Utilise]: 'Utilisé',
  [StatutBillet.Annule]: 'Annulé',
};

@Component({
  imports: [QrCode, RouterLink],
  selector: 'app-mes-reservations',
  styleUrl: './mes-reservations.scss',
  templateUrl: './mes-reservations.html',
})
export class MesReservations {
  private readonly service = inject(ReservationService);

  protected readonly prix = prix;
  protected readonly etat = signal<'chargement' | 'erreur' | 'pret'>('chargement');
  private readonly reservations = signal<ReservationDetail[]>([]);
  /** Réservation en cours d'action (payer / annuler), pour bloquer ses boutons. */
  protected readonly occupee = signal<string | null>(null);
  /** Réservation dont on demande de confirmer l'annulation. */
  protected readonly aConfirmer = signal<string | null>(null);
  protected readonly erreur = signal('');

  /** Horloge à la seconde : sert au compte à rebours et au passage « expirée ». */
  private readonly maintenant = signal(Date.now());

  protected readonly groupes = computed(() => {
    const lignes = this.reservations().map((r) => this.versLigne(r, this.maintenant()));
    const titres: [Groupe, string][] = [
      ['aPayer', 'À payer'],
      ['billets', 'Mes billets'],
      ['historique', 'Historique'],
    ];
    return titres
      .map(([cle, titre]) => ({ cle, titre, lignes: lignes.filter((l) => l.groupe === cle) }))
      .filter((g) => g.lignes.length > 0);
  });

  constructor() {
    const horloge = setInterval(() => this.maintenant.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(horloge));
    this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.service.lister().subscribe({
      next: (liste) => {
        this.reservations.set(liste);
        this.etat.set('pret');
      },
      error: () => this.etat.set('erreur'),
    });
  }

  /** « 12:05 » : temps restant avant la libération des places. */
  protected compte(r: ReservationDetail): string {
    const reste = Math.max(0, versDate(r.dateExpiration).getTime() - this.maintenant());
    const minutes = Math.floor(reste / 60000);
    const secondes = Math.floor((reste % 60000) / 1000);
    return `${String(minutes).padStart(2, '0')}:${String(secondes).padStart(2, '0')}`;
  }

  protected payer(r: ReservationDetail): void {
    this.agir(r, this.service.payer(r.id));
  }

  protected demanderAnnulation(r: ReservationDetail): void {
    this.erreur.set('');
    this.aConfirmer.set(r.id);
  }

  protected annuler(r: ReservationDetail): void {
    this.aConfirmer.set(null);
    this.agir(r, this.service.annuler(r.id));
  }

  private agir(r: ReservationDetail, requete: Observable<unknown>): void {
    this.erreur.set('');
    this.occupee.set(r.id);
    requete.subscribe({
      next: () => {
        this.occupee.set(null);
        this.charger();
      },
      error: (e: HttpErrorResponse) => {
        this.occupee.set(null);
        this.erreur.set(this.messageErreur(e));
        this.charger(); // l'état a peut-être changé (réservation expirée, par exemple)
      },
    });
  }

  private messageErreur(e: HttpErrorResponse): string {
    if (e.status === 401) return 'Votre session a expiré. Reconnectez-vous puis réessayez.';
    return typeof e.error === 'string' && e.error
      ? e.error
      : 'Une erreur est survenue. Réessayez dans un instant.';
  }

  private versLigne(r: ReservationDetail, maintenant: number): Ligne {
    const debut = r.dateDebutEvenement ? versDate(r.dateDebutEvenement) : null;
    const fin = r.dateFinEvenement ? versDate(r.dateFinEvenement) : debut;
    const termine = fin !== null && fin.getTime() < maintenant;
    const expiree =
      r.statutPaiement === StatutPaiement.Expire ||
      (r.statutPaiement === StatutPaiement.EnAttente &&
        versDate(r.dateExpiration).getTime() <= maintenant);

    let groupe: Groupe = 'historique';
    let libelle = 'Terminée';
    let etiquette: Ligne['etiquette'] = 'neutre';
    if (r.statutPaiement === StatutPaiement.EnAttente && !expiree) {
      groupe = 'aPayer';
      libelle = 'En attente de paiement';
      etiquette = 'attente';
    } else if (r.statutPaiement === StatutPaiement.Paye) {
      etiquette = termine ? 'neutre' : 'plein';
      groupe = termine ? 'historique' : 'billets';
      libelle = termine ? 'Terminée' : 'Payée';
    } else if (r.statutPaiement === StatutPaiement.Annule) {
      libelle = 'Annulée';
    } else if (expiree) {
      libelle = 'Expirée';
    }

    return {
      r,
      groupe,
      libelle,
      etiquette,
      quand: debut ? `${dateLongue(debut)} · ${heureCourte(debut)}` : '',
      billets: r.billets.map((b) => ({
        id: b.id,
        nom: b.nomTypeBillet,
        code: b.codeUnique,
        libelle: LIBELLES_BILLET[b.statut] ?? '',
        valide: b.statut === StatutBillet.Valide,
      })),
    };
  }
}
