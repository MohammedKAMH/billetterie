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

@Injectable({ providedIn: 'root' })
export class EvenementService {
  private readonly http = inject(HttpClient);

  /** Événements publiés, y compris ceux déjà passés. */
  lister(): Observable<Evenement[]> {
    return this.http.get<Evenement[]>(`${API_URL}/evenements`);
  }
}
