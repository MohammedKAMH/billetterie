import { isoVersParis, parisVersIso } from './formats';

describe('dates de formulaire (heure de Paris)', () => {
  it('convertit l\u2019heure d\u2019hiver (UTC+1)', () => {
    expect(parisVersIso('2027-01-12T20:00')).toBe('2027-01-12T19:00:00.000Z');
  });

  it('convertit l\u2019heure d\u2019été (UTC+2)', () => {
    expect(parisVersIso('2027-07-12T20:00')).toBe('2027-07-12T18:00:00.000Z');
  });

  it('reste cohérent autour du passage à l\u2019heure d\u2019été (28 mars 2027)', () => {
    expect(parisVersIso('2027-03-28T01:30')).toBe('2027-03-28T00:30:00.000Z'); // encore UTC+1
    expect(parisVersIso('2027-03-28T03:30')).toBe('2027-03-28T01:30:00.000Z'); // déjà UTC+2
  });

  it('fait l\u2019aller-retour sans dérive', () => {
    for (const local of ['2027-01-12T20:00', '2027-07-12T23:45', '2027-10-31T02:30', '2027-12-31T00:00']) {
      expect(isoVersParis(parisVersIso(local))).toBe(local);
    }
  });

  it('lit un ISO sans fuseau comme de l\u2019UTC', () => {
    expect(isoVersParis('2027-01-12T19:00:00')).toBe('2027-01-12T20:00');
  });

  it('refuse une saisie vide', () => {
    expect(parisVersIso('')).toBe('');
    expect(isoVersParis('n\u2019importe quoi')).toBe('');
  });
});
