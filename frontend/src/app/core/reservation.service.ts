import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './auth.config';

export interface LigneDemande {
  typeBilletId: string;
  quantite: number; // l'API accepte de 1 à 10 par ligne
}

/** Champs utilisés de ReservationDto (l'API renvoie aussi le statut et les billets). */
export interface Reservation {
  id: string;
  montantTotal: number;
  dateExpiration: string; // ISO 8601
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);

  /** Bloque les places pour l'utilisateur connecté (POST /api/reservations). */
  creer(lignes: LigneDemande[]): Observable<Reservation> {
    return this.http.post<Reservation>(`${API_URL}/reservations`, { lignes });
  }

  /** Paiement de démonstration (POST /api/reservations/{id}/payer). */
  payer(id: string): Observable<Reservation> {
    return this.http.post<Reservation>(`${API_URL}/reservations/${id}/payer`, null);
  }
}
