import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { Evenement, EvenementService, TypeBillet } from '../../core/evenement.service';
import { dateLongue, horaire, prix, versDate } from '../../core/formats';
import { Reservation, ReservationService } from '../../core/reservation.service';

/** L'API refuse plus de 10 billets par type et par réservation. */
const MAX_PAR_TYPE = 10;
/** En dessous de ce nombre de places, on affiche « presque complet ». */
const SEUIL_PRESQUE_COMPLET = 10;

@Component({
  imports: [RouterLink],
  selector: 'app-detail-evenement',
  styleUrl: './detail-evenement.scss',
  templateUrl: './detail-evenement.html',
})
export class DetailEvenement {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly evenements = inject(EvenementService);
  private readonly reservations = inject(ReservationService);
  protected readonly auth = inject(AuthService);

  protected readonly etat = signal<'chargement' | 'introuvable' | 'erreur' | 'pret'>('chargement');
  protected readonly evenement = signal<Evenement | null>(null);
  private readonly types = signal<TypeBillet[]>([]);
  private readonly quantites = signal<Record<string, number>>({});

  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  /** Réservation créée : les places sont bloquées jusqu'à son expiration. */
  protected readonly reservation = signal<Reservation | null>(null);
  private readonly maintenant = signal(Date.now());
  private minuteur?: ReturnType<typeof setInterval>;

  /** Types de billet avec la quantité choisie et le maximum autorisé. */
  protected readonly lignes = computed(() =>
    this.types().map((t) => ({
      ...t,
      quantite: this.quantites()[t.id] ?? 0,
      max: Math.min(MAX_PAR_TYPE, t.quantiteDisponible),
    })),
  );
  protected readonly nbBillets = computed(() => this.lignes().reduce((n, l) => n + l.quantite, 0));
  protected readonly total = computed(() => this.lignes().reduce((s, l) => s + l.quantite * l.prix, 0));

  protected readonly commence = computed(() => {
    const e = this.evenement();
    return !!e && versDate(e.dateDebut).getTime() <= Date.now();
  });

  /** Millisecondes restantes avant l'expiration de la réservation. */
  private readonly reste = computed(() => {
    const r = this.reservation();
    return r ? Math.max(0, versDate(r.dateExpiration).getTime() - this.maintenant()) : 0;
  });
  protected readonly expiree = computed(() => !!this.reservation() && this.reste() === 0);
  protected readonly compte = computed(() => {
    const secondes = Math.ceil(this.reste() / 1000);
    const mm = String(Math.floor(secondes / 60)).padStart(2, '0');
    const ss = String(secondes % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  });
  /** Les sélecteurs sont verrouillés pendant que des places sont bloquées. */
  protected readonly bloque = computed(() => !!this.reservation() || this.envoi());

  protected readonly libelleBouton = computed(() => {
    if (this.reservation() && !this.expiree()) return 'Payer';
    if (this.expiree()) return 'Recommencer';
    return this.auth.connecte() ? 'Réserver' : 'Se connecter pour réserver';
  });

  protected readonly versDate = versDate;
  protected readonly dateLongue = dateLongue;
  protected readonly horaire = (e: Evenement) => horaire(versDate(e.dateDebut), versDate(e.dateFin));
  protected readonly prix = prix;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.minuteur));

    this.route.paramMap
      .pipe(
        map((p) => p.get('id') ?? ''),
        tap(() => {
          this.etat.set('chargement');
          this.annulerReservationLocale();
        }),
        switchMap((id) =>
          forkJoin({ evenement: this.evenements.detail(id), types: this.evenements.typesBillet(id) }).pipe(
            map((r) => ({ ...r, erreur: null as HttpErrorResponse | null })),
            // 404 : inexistant ou brouillon. 400 : l'identifiant n'est pas un GUID.
            catchError((e: HttpErrorResponse) => of({ evenement: null, types: [], erreur: e })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((r) => {
        if (r.erreur) {
          this.etat.set(r.erreur.status === 404 || r.erreur.status === 400 ? 'introuvable' : 'erreur');
          return;
        }
        this.evenement.set(r.evenement);
        this.types.set(r.types);
        this.quantites.set({});
        this.etat.set('pret');
      });
  }

  protected recharger(): void {
    window.location.reload();
  }

  protected disponibilite(l: { quantiteDisponible: number }): string {
    const n = l.quantiteDisponible;
    if (n <= 0) return 'Épuisé';
    const places = `${n} place${n > 1 ? 's' : ''} restante${n > 1 ? 's' : ''}`;
    return n <= SEUIL_PRESQUE_COMPLET ? `${places} · presque complet` : places;
  }

  protected changer(l: { id: string; quantite: number; max: number }, delta: number): void {
    const q = Math.min(l.max, Math.max(0, l.quantite + delta));
    this.quantites.update((m) => ({ ...m, [l.id]: q }));
    this.erreur.set('');
  }

  /** Action du bouton principal : réserver, payer ou recommencer. */
  protected action(): void {
    if (this.expiree()) {
      this.annulerReservationLocale();
      this.rafraichirTypes();
      return;
    }
    if (this.reservation()) {
      this.payer();
      return;
    }
    if (!this.auth.connecte()) {
      this.auth.login();
      return;
    }
    this.reserver();
  }

  private reserver(): void {
    const lignes = this.lignes()
      .filter((l) => l.quantite > 0)
      .map((l) => ({ typeBilletId: l.id, quantite: l.quantite }));
    if (lignes.length === 0) return;

    this.envoi.set(true);
    this.erreur.set('');
    this.reservations.creer(lignes).subscribe({
      next: (r) => {
        this.reservation.set(r);
        this.envoi.set(false);
        this.demarrerCompteARebours();
      },
      error: (e: HttpErrorResponse) => {
        this.envoi.set(false);
        this.erreur.set(this.messageErreur(e));
        // Le stock a pu changer : on relit les places restantes.
        if (e.status === 409) this.rafraichirTypes();
      },
    });
  }

  private payer(): void {
    const r = this.reservation();
    if (!r) return;
    this.envoi.set(true);
    this.erreur.set('');
    this.reservations.payer(r.id).subscribe({
      next: () => this.router.navigate(['/mes-reservations']),
      error: (e: HttpErrorResponse) => {
        this.envoi.set(false);
        this.erreur.set(this.messageErreur(e));
      },
    });
  }

  private demarrerCompteARebours(): void {
    clearInterval(this.minuteur);
    this.maintenant.set(Date.now());
    this.minuteur = setInterval(() => {
      this.maintenant.set(Date.now());
      if (this.reste() === 0) clearInterval(this.minuteur);
    }, 1000);
  }

  private annulerReservationLocale(): void {
    clearInterval(this.minuteur);
    this.reservation.set(null);
    this.quantites.set({});
    this.erreur.set('');
    this.envoi.set(false);
  }

  private rafraichirTypes(): void {
    const id = this.evenement()?.id;
    if (!id) return;
    this.evenements.typesBillet(id).subscribe({
      next: (types) => {
        this.types.set(types);
        // On ramène les quantités choisies au stock restant.
        this.quantites.update((m) =>
          Object.fromEntries(
            types.map((t) => [t.id, Math.min(m[t.id] ?? 0, Math.min(MAX_PAR_TYPE, t.quantiteDisponible))]),
          ),
        );
      },
    });
  }

  /** L'API répond souvent par un texte simple (Conflict("Stock insuffisant.")). */
  private messageErreur(e: HttpErrorResponse): string {
    if (e.status === 401) return 'Votre session a expiré : reconnectez-vous.';
    if (typeof e.error === 'string' && e.error.trim()) return e.error;
    return 'La réservation a échoué. Réessayez dans un instant.';
  }
}
