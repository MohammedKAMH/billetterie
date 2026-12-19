import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MesEvenements } from './mes-evenements';

const dans = (jours: number) => new Date(Date.now() + jours * 86_400_000).toISOString();

function evenement(extra: object) {
  return {
    id: 'e1', titre: 'Concert', description: '', lieu: 'Paris',
    dateDebut: dans(10), dateFin: dans(10), statut: 1, typesBillet: [], ...extra,
  };
}

describe('MesEvenements', () => {
  function monter() {
    TestBed.configureTestingModule({
      imports: [MesEvenements],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MesEvenements);
    return { http, fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('affiche les groupes, les chiffres et le bouton Publier selon le statut', async () => {
    const { http, fixture, el } = monter();
    http.expectOne((r) => r.url.endsWith('/evenements/mes-evenements')).flush([
      evenement({ id: 'a', titre: 'Publié A', typesBillet: [{ id: 't', nom: 'Std', prix: 20, quantiteTotale: 10, quantiteVendue: 4 }] }),
      evenement({ id: 'b', titre: 'Brouillon B', statut: 0, typesBillet: [{ id: 't2', nom: 'Std', prix: 10, quantiteTotale: 5, quantiteVendue: 0 }] }),
      evenement({ id: 'c', titre: 'Brouillon C', statut: 0 }),
      evenement({ id: 'd', titre: 'Annulé D', statut: 2 }),
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const titres = Array.from(el.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(titres).toEqual(['Publiés', 'Brouillons', 'Passés et annulés']);
    const texte = (el.textContent ?? '').replace(/\u00a0/g, ' ');
    expect(texte).toContain('4 / 10');
    expect(texte).toContain('80 €'); // 4 billets × 20 €
    expect(texte).toContain('0 €'); // brouillon B : rien de vendu

    const publier = (titre: string) =>
      Array.from(el.querySelectorAll('article'))
        .find((a) => a.textContent?.includes(titre))
        ?.querySelector<HTMLButtonElement>('button.bouton:not(.bouton--secondaire)');
    expect(publier('Brouillon B')?.disabled).toBe(false);
    expect(publier('Brouillon C')?.disabled).toBe(true); // aucun type de billet
    expect(el.textContent).toContain('Aucun type de billet');
  });

  it('explique que l\u2019espace est réservé quand l\u2019API répond 403', async () => {
    const { http, fixture, el } = monter();
    http.expectOne((r) => r.url.endsWith('/evenements/mes-evenements'))
      .flush(null, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('réservé aux organisateurs validés');
  });
});
