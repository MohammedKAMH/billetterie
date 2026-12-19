/** Formats d'affichage communs (dates à l'heure de Paris, prix en euros). */

const fmt = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...options });

const DATE_LONGUE = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const HEURE = fmt({ hour: 'numeric', minute: '2-digit', hourCycle: 'h23' });

/** Date renvoyée par l'API : si le fuseau est absent, on la lit comme de l'UTC. */
export function versDate(iso: string): Date {
  return new Date(/([zZ]|[+-]\d\d:\d\d)$/.test(iso) ? iso : `${iso}Z`);
}

/** « samedi 14 mars 2027 ». */
export function dateLongue(date: Date): string {
  return DATE_LONGUE.format(date);
}

/** « 20 h » ou « 20 h 30 » : les minutes ne s'affichent que si elles ne sont pas nulles. */
export function heureCourte(date: Date): string {
  const parties = HEURE.formatToParts(date);
  const heures = String(Number(parties.find((p) => p.type === 'hour')?.value ?? '0'));
  const minutes = parties.find((p) => p.type === 'minute')?.value ?? '00';
  return minutes === '00' ? `${heures}\u00a0h` : `${heures}\u00a0h\u00a0${minutes}`;
}

/** « 20 h – 23 h » (ou seulement l'heure de début si la fin est invalide). */
export function horaire(debut: Date, fin: Date): string {
  return Number.isNaN(fin.getTime())
    ? heureCourte(debut)
    : `${heureCourte(debut)} – ${heureCourte(fin)}`;
}

/** « 22 € », « 17,50 € » ou « Gratuit ». */
export function prix(montant: number): string {
  if (montant === 0) return 'Gratuit';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(montant) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(montant);
}

// ---- Saisie des dates dans un formulaire (toujours à l'heure de Paris) ----

const PARIS_PARTIES = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

/** Valeurs (année…seconde) d'un instant, lues à l'heure de Paris. */
function partiesParis(instantMs: number): number[] {
  const p = PARIS_PARTIES.formatToParts(new Date(instantMs));
  const v = (type: string) => Number(p.find((x) => x.type === type)?.value ?? '0');
  return [v('year'), v('month'), v('day'), v('hour'), v('minute'), v('second')];
}

/** Décalage de Paris par rapport à l'UTC à cet instant, en millisecondes (3,6e6 l'hiver, 7,2e6 l'été). */
function decalageParis(instantMs: number): number {
  const [a, mo, j, h, mi, s] = partiesParis(instantMs);
  return Date.UTC(a, mo - 1, j, h, mi, s) - Math.floor(instantMs / 1000) * 1000;
}

/** « 2027-01-12T20:00 » (heure de Paris, champ datetime-local) → ISO UTC « 2027-01-12T19:00:00.000Z ». */
export function parisVersIso(local: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!m) return '';
  const naif = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let instant = naif - decalageParis(naif);
  instant = naif - decalageParis(instant); // 2e passe : autour du changement d'heure
  return new Date(instant).toISOString();
}

/** ISO renvoyé par l'API → « 2027-01-12T20:00 » à l'heure de Paris, pour un champ datetime-local. */
export function isoVersParis(iso: string): string {
  const d = versDate(iso);
  if (Number.isNaN(d.getTime())) return '';
  const [a, mo, j, h, mi] = partiesParis(d.getTime()).map((n) => String(n).padStart(2, '0'));
  return `${a}-${mo}-${j}T${h}:${mi}`;
}
