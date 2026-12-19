import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Evenement, EvenementService } from '../../core/evenement.service';

type Chargement = { etat: 'chargement' | 'erreur' | 'pret'; evenements: Evenement[] };

/** Formateur de date français, toujours à l'heure de Paris. */
const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...options });

const JOUR = format({ day: 'numeric' });
const JOUR_SEMAINE = format({ weekday: 'long' });
const JOUR_SEMAINE_COURT = format({ weekday: 'short' });
const MOIS_COURT = format({ month: 'short' });
const MOIS_LONG = format({ month: 'long' });
const MOIS_NUMERO = format({ month: '2-digit' });
const ANNEE = format({ year: 'numeric' });
const HEURE = format({ hour: 'numeric', minute: '2-digit', hourCycle: 'h23' });

/** « 20 h » ou « 20 h 30 » : les minutes ne s'affichent que si elles ne sont pas nulles. */
function heureCourte(date: Date): string {
  const parties = HEURE.formatToParts(date);
  const heures = String(Number(parties.find((p) => p.type === 'hour')?.value ?? '0'));
  const minutes = parties.find((p) => p.type === 'minute')?.value ?? '00';
  return minutes === '00' ? `${heures}\u00a0h` : `${heures}\u00a0h\u00a0${minutes}`;
}

/** Minuscules sans accents, pour comparer les textes. */
const normaliser = (texte: string) =>
  texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

/** Prépare un événement pour l'affichage. */
function versLigne(e: Evenement) {
  const date = new Date(e.dateDebut);
  const annee = ANNEE.format(date);
  return {
    id: e.id,
    titre: e.titre,
    lieu: e.lieu,
    dateDebut: e.dateDebut,
    jour: JOUR.format(date).replace(/\D/g, ''),
    jourSemaine: JOUR_SEMAINE.format(date),
    jourSemaineCourt: JOUR_SEMAINE_COURT.format(date),
    moisCourt: MOIS_COURT.format(date),
    mois: MOIS_LONG.format(date),
    annee,
    heure: heureCourte(date),
    /** « 20 h – 23 h » (ou seulement l'heure de début si la fin est absente). */
    horaire: Number.isNaN(Date.parse(e.dateFin))
      ? heureCourte(date)
      : `${heureCourte(date)} – ${heureCourte(new Date(e.dateFin))}`,
    cleMois: `${annee}-${MOIS_NUMERO.format(date)}`,
    texteRecherche: normaliser(`${e.titre} ${e.lieu}`),
  };
}

@Component({
  imports: [RouterLink],
  selector: 'app-accueil',
  styleUrl: './accueil.scss',
  templateUrl: './accueil.html',
})
export class Accueil {
  private readonly chargement = toSignal(
    inject(EvenementService)
      .lister()
      .pipe(
        map((evenements): Chargement => ({ etat: 'pret', evenements })),
        catchError(() => of<Chargement>({ etat: 'erreur', evenements: [] })),
      ),
    { initialValue: { etat: 'chargement', evenements: [] } as Chargement },
  );

  protected readonly etat = computed(() => this.chargement().etat);
  protected readonly recherche = signal('');
  /** Mois filtré (« 2027-03 »), ou null pour tous. */
  protected readonly moisChoisi = signal<string | null>(null);

  /** Événements à venir, par date croissante (l'API renvoie aussi les passés). */
  protected readonly aVenir = computed(() => {
    const maintenant = Date.now();
    return this.chargement()
      .evenements.filter((e) => Date.parse(e.dateDebut) > maintenant)
      .sort((a, b) => Date.parse(a.dateDebut) - Date.parse(b.dateDebut))
      .map(versLigne);
  });

  protected readonly prochain = computed(() => this.aVenir().at(0));

  /** Un filtre par mois présent dans les données, avec son compteur. */
  protected readonly filtres = computed(() => {
    const parMois = new Map<string, { cle: string; mois: string; annee: string; total: number }>();
    for (const { cleMois, mois, annee } of this.aVenir()) {
      const filtre = parMois.get(cleMois) ?? { cle: cleMois, mois, annee, total: 0 };
      filtre.total++;
      parMois.set(cleMois, filtre);
    }
    const liste = [...parMois.values()];
    return liste.map(({ cle, mois, annee, total }) => {
      const nom = mois.charAt(0).toUpperCase() + mois.slice(1);
      // L'année n'est utile que si le même mois existe sur deux années.
      const ambigu = liste.some((autre) => autre.mois === mois && autre.cle !== cle);
      return { cle, total, libelle: ambigu ? `${nom} ${annee}` : nom };
    });
  });

  protected readonly resultats = computed(() => {
    const mois = this.moisChoisi();
    const texte = normaliser(this.recherche());
    return this.aVenir().filter(
      (e) => (mois === null || e.cleMois === mois) && e.texteRecherche.includes(texte),
    );
  });
}
