import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './auth.config';

/** Ordre de l'énumération EvenementStatut côté C# (sérialisée en nombre). */
export const StatutEvenement = { Brouillon: 0, Publie: 1, Annule: 2, Termine: 3 } as const;

export interface TypeBilletOrganisateur {
  id: string;
  nom: string;
  prix: number;
  quantiteTotale: number;
  quantiteVendue: number; // places réservées ou payées
}

/** Un événement vu par son organisateur (GET /api/evenements/mes-evenements). */
export interface EvenementOrganisateur {
  id: string;
  titre: string;
  description: string;
  lieu: string;
  dateDebut: string;
  dateFin: string;
  statut: number; // StatutEvenement
  typesBillet: TypeBilletOrganisateur[];
}

/** Corps de POST / PUT /api/evenements. */
export interface SaisieEvenement {
  titre: string;
  description: string;
  lieu: string;
  dateDebut: string; // ISO 8601
  dateFin: string;
}

/** Corps de POST / PUT …/types-billet. */
export interface SaisieTypeBillet {
  nom: string;
  prix: number;
  quantiteTotale: number;
}

/** Texte à montrer à l'organisateur quand l'API refuse une action. */
export function messageErreurOrganisateur(e: unknown): string {
  if (!(e instanceof HttpErrorResponse)) return 'Une erreur est survenue. Réessayez dans un instant.';
  if (e.status === 401) return 'Votre session a expiré. Reconnectez-vous puis réessayez.';
  if (e.status === 403) return 'Cette action est réservée à l\u2019organisateur de l\u2019événement, avec un compte validé.';
  if (e.status === 0) return 'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.';
  // L'API renvoie une phrase en clair pour les conflits (409) et une liste d'erreurs de validation (400).
  if (typeof e.error === 'string' && e.error.trim()) return e.error;
  if (e.status === 400) return 'Certains champs ne sont pas valides. Vérifiez le formulaire.';
  return 'Une erreur est survenue. Réessayez dans un instant.';
}

@Injectable({ providedIn: 'root' })
export class EvenementOrganisateurService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/evenements`;

  lister(): Observable<EvenementOrganisateur[]> {
    return this.http.get<EvenementOrganisateur[]>(`${this.base}/mes-evenements`);
  }

  creer(saisie: SaisieEvenement): Observable<{ id: string; titre: string }> {
    return this.http.post<{ id: string; titre: string }>(this.base, saisie);
  }

  modifier(id: string, saisie: SaisieEvenement): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, saisie);
  }

  publier(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/publier`, null);
  }

  /** « Annuler » : l'événement quitte le programme (DELETE côté API, sans suppression des données). */
  annuler(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  ajouterType(evenementId: string, saisie: SaisieTypeBillet): Observable<unknown> {
    return this.http.post(`${this.base}/${evenementId}/types-billet`, saisie);
  }

  modifierType(evenementId: string, id: string, saisie: SaisieTypeBillet): Observable<unknown> {
    return this.http.put(`${this.base}/${evenementId}/types-billet/${id}`, saisie);
  }

  supprimerType(evenementId: string, id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${evenementId}/types-billet/${id}`);
  }
}
