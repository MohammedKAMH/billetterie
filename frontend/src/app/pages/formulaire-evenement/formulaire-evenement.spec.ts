import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { FormulaireEvenement } from './formulaire-evenement';

function monter(id: string | null) {
  TestBed.configureTestingModule({
    imports: [FormulaireEvenement],
    providers: [
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map(id ? [['id', id]] : []) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(FormulaireEvenement);
  const el = fixture.nativeElement as HTMLElement;
  return { http, fixture, el };
}

const saisir = (el: HTMLElement, id: string, valeur: string) => {
  const champ = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
  champ.value = valeur;
  champ.dispatchEvent(new Event('input'));
};

describe('FormulaireEvenement', () => {
  it('refuse un formulaire incomplet puis crée le brouillon avec des dates en UTC', async () => {
    const { http, fixture, el } = monter(null);
    const router = TestBed.inject(Router);
    const nav = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    http.expectNone((r) => r.method === 'POST');
    expect(el.textContent).toContain('Donnez un titre');
    expect(el.textContent).toContain("Enregistrez d'abord l'événement");

    saisir(el, 'titre', 'Soirée jazz');
    saisir(el, 'lieu', 'Le Caveau, Lyon');
    saisir(el, 'debut', '2027-01-12T20:00');
    saisir(el, 'fin', '2027-01-12T23:00');
    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();

    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/evenements'));
    expect(req.request.body).toMatchObject({
      titre: 'Soirée jazz', lieu: 'Le Caveau, Lyon',
      dateDebut: '2027-01-12T19:00:00.000Z', dateFin: '2027-01-12T22:00:00.000Z',
    });
    req.flush({ id: 'nouveau', titre: 'Soirée jazz' });
    await fixture.whenStable();
    expect(nav).toHaveBeenCalledWith(['/mes-evenements', 'nouveau', 'modifier']);
  });

  it('signale une fin avant le début', () => {
    const { http, fixture, el } = monter(null);
    fixture.detectChanges();
    saisir(el, 'titre', 'X'); saisir(el, 'lieu', 'Y');
    saisir(el, 'debut', '2027-01-12T20:00');
    saisir(el, 'fin', '2027-01-12T19:00');
    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    http.expectNone((r) => r.method === 'POST');
    expect(el.textContent).toContain('La fin doit être après le début');
  });

  it('charge un brouillon, affiche ses billets et bloque la suppression d\u2019un type déjà réservé', async () => {
    const { http, fixture, el } = monter('e1');
    http.expectOne((r) => r.url.endsWith('/evenements/mes-evenements')).flush([{
      id: 'e1', titre: 'Concert', description: 'Desc', lieu: 'Paris',
      dateDebut: '2027-01-12T19:00:00Z', dateFin: '2027-01-12T22:00:00Z', statut: 0,
      typesBillet: [
        { id: 't1', nom: 'Plein tarif', prix: 20, quantiteTotale: 10, quantiteVendue: 3 },
        { id: 't2', nom: 'Réduit', prix: 10, quantiteTotale: 5, quantiteVendue: 0 },
      ],
    }]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect((el.querySelector('#titre') as HTMLInputElement).value).toBe('Concert');
    expect((el.querySelector('#debut') as HTMLInputElement).value).toBe('2027-01-12T20:00'); // Paris
    expect(el.textContent).toContain('Plein tarif');
    const supprimer = Array.from(el.querySelectorAll<HTMLButtonElement>('.type button')).filter((b) => b.textContent?.trim() === 'Supprimer');
    expect(supprimer.map((b) => b.disabled)).toEqual([true, false]);
    expect(el.textContent).toContain("Publier l'événement");
  });
});
