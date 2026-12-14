import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DevenirOrganisateur } from './devenir-organisateur';

describe('DevenirOrganisateur', () => {
  let component: DevenirOrganisateur;
  let fixture: ComponentFixture<DevenirOrganisateur>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DevenirOrganisateur],
    }).compileComponents();

    fixture = TestBed.createComponent(DevenirOrganisateur);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
