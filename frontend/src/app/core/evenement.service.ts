import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './auth.config';

/** Champs renvoyés par GET /api/evenements (EvenementDto). */
export interface Evenement {
  id: string;
  titre: string;
  description: string;
  lieu: string;
  dateDebut: string; // ISO 8601, en UTC
  dateFin: string;
  nomOrganisateur: string;
  // TODO API : prix minimum, URL d'affiche et ville ne sont pas encore renvoyés.
}

/** Champs renvoyés par GET /api/evenements/{id}/types-billet (TypeBilletDto). */
export interface TypeBillet {
  id: string;
  nom: string;
  prix: number;
  quantiteDisponible: number;
}

@Injectable({ providedIn: 'root' })
export class EvenementService {
  private readonly http = inject(HttpClient);

  /** Événements publiés, y compris ceux déjà passés. */
  lister(): Observable<Evenement[]> {
    return this.http.get<Evenement[]>(`${API_URL}/evenements`);
  }

  /** Un événement publié (404 s'il n'existe pas ou n'est pas publié). */
  detail(id: string): Observable<Evenement> {
    return this.http.get<Evenement>(`${API_URL}/evenements/${id}`);
  }

  /** Types de billet de l'événement, avec le nombre de places encore disponibles. */
  typesBillet(id: string): Observable<TypeBillet[]> {
    return this.http.get<TypeBillet[]>(`${API_URL}/evenements/${id}/types-billet`);
  }
}
