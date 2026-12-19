import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { API_URL } from './auth.config';

export type StatutDemande = 'EnAttente' | 'Valide' | 'Refuse';

/** Réponse de GET /api/organisateurs/ma-demande (DemandeOrganisateurDto). */
export interface DemandeOrganisateur {
  statut: StatutDemande;
  dateValidation: string | null;
}

/** L'API envoie l'énumération StatutValidation sous forme de nombre (0, 1, 2). */
const STATUTS: StatutDemande[] = ['EnAttente', 'Valide', 'Refuse'];

interface DemandeBrute {
  statutValidation: number | StatutDemande;
  dateValidation: string | null;
}

function versDemande(brute: DemandeBrute): DemandeOrganisateur {
  const statut =
    typeof brute.statutValidation === 'number'
      ? STATUTS[brute.statutValidation]
      : brute.statutValidation;
  return { statut: statut ?? 'EnAttente', dateValidation: brute.dateValidation };
}

@Injectable({ providedIn: 'root' })
export class OrganisateurService {
  private readonly http = inject(HttpClient);

  /** Ma demande d'organisateur, ou null si je n'en ai pas fait (404). */
  maDemande(): Observable<DemandeOrganisateur | null> {
    return this.http.get<DemandeBrute>(`${API_URL}/organisateurs/ma-demande`).pipe(
      map(versDemande),
      catchError((e: HttpErrorResponse) => (e.status === 404 ? of(null) : throwError(() => e))),
    );
  }

  /** Envoie la demande (POST /api/organisateurs/demande, sans corps). */
  demander(): Observable<DemandeOrganisateur> {
    return this.http.post<DemandeBrute>(`${API_URL}/organisateurs/demande`, null).pipe(map(versDemande));
  }
}
