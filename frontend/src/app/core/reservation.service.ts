import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './auth.config';

export interface LigneDemande {
  typeBilletId: string;
  quantite: number; // l'API accepte de 1 à 10 par ligne
}

/** Champs communs de ReservationDto. */
export interface Reservation {
  id: string;
  montantTotal: number;
  dateExpiration: string; // ISO 8601
}

/** Les énumérations de l'API sont sérialisées en nombres (ordre des enums C#). */
export const StatutPaiement = { EnAttente: 0, Paye: 1, Annule: 2, Expire: 3 } as const;
export const StatutBillet = { Valide: 0, Utilise: 1, Annule: 2 } as const;

export interface BilletReserve {
  id: string;
  nomTypeBillet: string;
  statut: number; // StatutBillet
  /** Renvoyé seulement une fois la réservation payée. */
  codeUnique: string | null;
}

/** Réservation complète, telle que la renvoie GET /api/reservations. */
export interface ReservationDetail extends Reservation {
  statutPaiement: number; // StatutPaiement
  billets: BilletReserve[];
  evenementId: string;
  titreEvenement: string;
  lieuEvenement: string;
  dateDebutEvenement: string | null;
  dateFinEvenement: string | null;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);

  /** Bloque les places pour l'utilisateur connecté (POST /api/reservations). */
  creer(lignes: LigneDemande[]): Observable<Reservation> {
    return this.http.post<Reservation>(`${API_URL}/reservations`, { lignes });
  }

  /** Réservations de l'utilisateur connecté, les plus récentes d'abord. */
  lister(): Observable<ReservationDetail[]> {
    return this.http.get<ReservationDetail[]>(`${API_URL}/reservations`);
  }

  /** Paiement de démonstration (POST /api/reservations/{id}/payer). */
  payer(id: string): Observable<Reservation> {
    return this.http.post<Reservation>(`${API_URL}/reservations/${id}/payer`, null);
  }

  /** Annule une réservation non payée et libère les places. */
  annuler(id: string): Observable<unknown> {
    return this.http.post(`${API_URL}/reservations/${id}/annuler`, null);
  }
}
