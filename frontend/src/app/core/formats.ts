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
