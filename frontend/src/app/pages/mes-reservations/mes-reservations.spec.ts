import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MesReservations } from './mes-reservations';

describe('MesReservations', () => {
  let fixture: ComponentFixture<MesReservations>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MesReservations],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MesReservations);
  });

  it('affiche le message d’absence de réservation', async () => {
    http.expectOne((r) => r.url.endsWith('/reservations')).flush([]);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('pas encore de réservation');
  });

  it('propose de réessayer quand le chargement échoue', async () => {
    http.expectOne((r) => r.url.endsWith('/reservations')).flush('x', { status: 500, statusText: 'Erreur' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger');
  });
});
