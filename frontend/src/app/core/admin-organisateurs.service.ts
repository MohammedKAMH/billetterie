import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './auth.config';

/** Ordre de l'énumération StatutValidation côté C# (sérialisée en nombre). */
export const StatutDemandeAdmin = { EnAttente: 0, Valide: 1, Refuse: 2 } as const;

/** Une demande d'organisateur vue par l'administrateur (DemandeAdminDto). */
export interface DemandeAdmin {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  statutValidation: number; // StatutDemandeAdmin
  dateValidation: string | null;
}

@Injectable({ providedIn: 'root' })
export class AdminOrganisateursService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/admin/organisateurs`;

  lister(): Observable<DemandeAdmin[]> {
    return this.http.get<DemandeAdmin[]>(this.base);
  }

  valider(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/valider`, null);
  }

  refuser(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/refuser`, null);
  }
}
