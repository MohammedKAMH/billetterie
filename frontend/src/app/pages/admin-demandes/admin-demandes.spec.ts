import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminDemandes } from './admin-demandes';

const demande = (id: string, nom: string, statutValidation: number, dateValidation: string | null = null) =>
  ({ id, email: `${nom.toLowerCase()}@exemple.test`, nom, prenom: 'Alex', statutValidation, dateValidation });

function monter() {
  TestBed.configureTestingModule({ imports: [AdminDemandes], providers: [provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(AdminDemandes);
  return { http, fixture, el: fixture.nativeElement as HTMLElement };
}

const LISTE = [
  demande('a', 'Durand', 0),
  demande('b', 'Bernard', 1, '2026-12-01T10:00:00Z'),
  demande('c', 'Martin', 2, '2026-12-02T10:00:00Z'),
  demande('d', 'Alvarez', 0),
];

describe('AdminDemandes', () => {
  it('montre d\u2019abord les demandes en attente, avec les compteurs de chaque filtre', async () => {
    const { http, fixture, el } = monter();
    http.expectOne((r) => r.url.endsWith('/admin/organisateurs')).flush(LISTE);
    await fixture.whenStable();
    fixture.detectChanges();

    const noms = Array.from(el.querySelectorAll('.demande h2')).map((h) => h.textContent?.trim());
    expect(noms).toEqual(['Alex Alvarez', 'Alex Durand']); // en attente, par ordre alphabétique
    const filtres = Array.from(el.querySelectorAll('.filtre')).map((b) => b.textContent?.replace(/\s+/g, ' ').trim());
    expect(filtres).toEqual(['En attente 2', 'Validées 1', 'Refusées 1', 'Toutes 4']);

    (el.querySelectorAll('.filtre')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.demande')?.textContent).toContain('Bernard');
    expect(el.querySelector('.demande button')).toBeNull(); // plus d'action une fois traitée
  });

  it('valide une demande puis recharge la liste', async () => {
    const { http, fixture, el } = monter();
    http.expectOne((r) => r.url.endsWith('/admin/organisateurs')).flush(LISTE);
    await fixture.whenStable();
    fixture.detectChanges();

    const valider = Array.from(el.querySelectorAll<HTMLButtonElement>('.demande button')).find((b) => b.textContent?.includes('Valider'))!;
    valider.click();
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/admin/organisateurs/d/valider')).flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne((r) => r.method === 'GET' && r.url.endsWith('/admin/organisateurs')).flush([demande('d', 'Alvarez', 1, '2026-12-19T10:00:00Z'), LISTE[0]]);
    fixture.detectChanges();

    expect(el.querySelectorAll('.demande').length).toBe(1);
    expect(el.querySelector('.filtre')?.textContent).toContain('1');
  });

  it('demande une confirmation avant de refuser et affiche le message de l\u2019API en cas de conflit', async () => {
    const { http, fixture, el } = monter();
    http.expectOne((r) => r.url.endsWith('/admin/organisateurs')).flush(LISTE);
    await fixture.whenStable();
    fixture.detectChanges();

    const bouton = (texte: string) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('.demande button')).find((b) => b.textContent?.includes(texte))!;
    bouton('Refuser').click();
    fixture.detectChanges();
    http.expectNone((r) => r.method === 'POST');
    expect(el.textContent).toContain('Refuser cette demande ?');

    bouton('Oui, refuser').click();
    http.expectOne((r) => r.url.endsWith('/refuser')).flush('Cette demande a déjà été traitée.', { status: 409, statusText: 'Conflict' });
    http.expectOne((r) => r.method === 'GET').flush(LISTE);
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('déjà été traitée');
  });
});
