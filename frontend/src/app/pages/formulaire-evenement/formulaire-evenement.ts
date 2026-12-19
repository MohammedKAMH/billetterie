import { Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { isoVersParis, parisVersIso, prix } from '../../core/formats';
import {
  EvenementOrganisateur,
  EvenementOrganisateurService,
  StatutEvenement,
  TypeBilletOrganisateur,
  messageErreurOrganisateur,
} from '../../core/evenement-organisateur.service';

type Etat = 'chargement' | 'pret' | 'introuvable' | 'erreur';

/** La fin doit suivre le début (les deux champs sont à l'heure de Paris, au format ISO local). */
function finApresDebut(g: AbstractControl): ValidationErrors | null {
  const debut = g.get('debut')?.value as string;
  const fin = g.get('fin')?.value as string;
  return debut && fin && fin <= debut ? { finAvantDebut: true } : null;
}

@Component({
  selector: 'app-formulaire-evenement',
  imports: [ReactiveFormsModule, RouterLink],
  styleUrl: './formulaire-evenement.scss',
  templateUrl: './formulaire-evenement.html',
})
export class FormulaireEvenement {
  private readonly service = inject(EvenementOrganisateurService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** Absent sur /mes-evenements/nouveau : on crée alors un brouillon. */
  protected readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  protected readonly prix = prix;

  protected readonly etat = signal<Etat>(this.id ? 'chargement' : 'pret');
  protected readonly evenement = signal<EvenementOrganisateur | null>(null);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');
  protected readonly info = signal('');
  protected readonly tentative = signal(false);

  protected readonly form = this.fb.group(
    {
      titre: ['', [Validators.required, Validators.maxLength(100)]],
      lieu: ['', [Validators.required, Validators.maxLength(100)]],
      description: ['', [Validators.maxLength(2000)]],
      debut: ['', Validators.required],
      fin: ['', Validators.required],
    },
    { validators: finApresDebut },
  );

  // ---- Types de billet ----
  protected readonly typeForm = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    prix: [0, [Validators.required, Validators.min(0), Validators.max(100000)]],
    quantite: [50, [Validators.required, Validators.min(1), Validators.max(100000)]],
  });
  /** Id du type en cours de modification ; null = on ajoute un nouveau type. */
  protected readonly typeEnEdition = signal<string | null>(null);
  protected readonly typeTentative = signal(false);
  protected readonly typeAConfirmer = signal<string | null>(null);
  protected readonly occupe = signal(false);

  protected readonly types = computed(() => this.evenement()?.typesBillet ?? []);
  protected readonly brouillon = computed(() => this.evenement()?.statut === StatutEvenement.Brouillon);
  protected readonly modifiable = computed(() => {
    const s = this.evenement()?.statut;
    return s === StatutEvenement.Brouillon || s === StatutEvenement.Publie;
  });

  constructor() {
    if (this.id) this.charger();
  }

  protected charger(): void {
    this.etat.set('chargement');
    this.service.lister().subscribe({
      next: (liste) => this.afficher(liste.find((e) => e.id === this.id) ?? null),
      error: () => this.etat.set('erreur'),
    });
  }

  private afficher(e: EvenementOrganisateur | null): void {
    if (!e) { this.etat.set('introuvable'); return; }
    this.evenement.set(e);
    this.form.reset({
      titre: e.titre,
      lieu: e.lieu,
      description: e.description,
      debut: isoVersParis(e.dateDebut),
      fin: isoVersParis(e.dateFin),
    });
    this.etat.set('pret');
  }

  /** Recharge la liste après une action sur les billets, sans toucher au formulaire en cours. */
  private rafraichirTypes(): void {
    this.service.lister().subscribe({
      next: (liste) => {
        const e = liste.find((x) => x.id === this.id);
        if (e) this.evenement.set(e);
      },
    });
  }

  // ---- Enregistrer l'événement ----
  protected enregistrer(): void {
    this.tentative.set(true);
    this.erreur.set('');
    this.info.set('');
    if (this.form.invalid) return;

    const v = this.form.getRawValue();
    const saisie = {
      titre: v.titre.trim(),
      lieu: v.lieu.trim(),
      description: v.description.trim(),
      dateDebut: parisVersIso(v.debut),
      dateFin: parisVersIso(v.fin),
    };

    this.envoi.set(true);
    if (this.id) {
      this.service.modifier(this.id, saisie).subscribe({
        next: () => {
          this.envoi.set(false);
          this.form.markAsPristine();
          this.info.set('Modifications enregistrées.');
          this.rafraichirTypes();
        },
        error: (e: unknown) => this.echec(e),
      });
    } else {
      this.service.creer(saisie).subscribe({
        next: (cree) => this.router.navigate(['/mes-evenements', cree.id, 'modifier']),
        error: (e: unknown) => this.echec(e),
      });
    }
  }

  protected publier(): void {
    if (!this.id) return;
    this.agir(this.service.publier(this.id), () => this.router.navigate(['/mes-evenements']));
  }

  // ---- Types de billet ----
  protected modifierType(t: TypeBilletOrganisateur): void {
    this.typeEnEdition.set(t.id);
    this.typeTentative.set(false);
    this.erreur.set('');
    this.typeForm.reset({ nom: t.nom, prix: t.prix, quantite: t.quantiteTotale });
  }

  protected annulerEdition(): void {
    this.typeEnEdition.set(null);
    this.typeTentative.set(false);
    this.typeForm.reset({ nom: '', prix: 0, quantite: 50 });
  }

  protected enregistrerType(): void {
    this.typeTentative.set(true);
    this.erreur.set('');
    if (!this.id || this.typeForm.invalid) return;
    const v = this.typeForm.getRawValue();
    const saisie = { nom: v.nom.trim(), prix: Number(v.prix), quantiteTotale: Number(v.quantite) };
    const enEdition = this.typeEnEdition();
    const requete = enEdition
      ? this.service.modifierType(this.id, enEdition, saisie)
      : this.service.ajouterType(this.id, saisie);
    this.agir(requete, () => {
      this.annulerEdition();
      this.rafraichirTypes();
    });
  }

  protected supprimerType(t: TypeBilletOrganisateur): void {
    if (!this.id) return;
    this.typeAConfirmer.set(null);
    this.agir(this.service.supprimerType(this.id, t.id), () => {
      if (this.typeEnEdition() === t.id) this.annulerEdition();
      this.rafraichirTypes();
    });
  }

  private agir(requete: Observable<unknown>, suite: () => void): void {
    this.occupe.set(true);
    this.erreur.set('');
    this.info.set('');
    requete.subscribe({
      next: () => { this.occupe.set(false); suite(); },
      error: (e: unknown) => { this.occupe.set(false); this.erreur.set(messageErreurOrganisateur(e)); },
    });
  }

  private echec(e: unknown): void {
    this.envoi.set(false);
    this.erreur.set(messageErreurOrganisateur(e));
  }

  /** Champ invalide à signaler : après une tentative d'envoi, ou quand l'utilisateur a quitté le champ. */
  protected invalide(nom: 'titre' | 'lieu' | 'description' | 'debut' | 'fin'): boolean {
    const c = this.form.controls[nom];
    return c.invalid && (c.touched || this.tentative());
  }

  protected typeInvalide(nom: 'nom' | 'prix' | 'quantite'): boolean {
    const c = this.typeForm.controls[nom];
    return c.invalid && (c.touched || this.typeTentative());
  }
}
