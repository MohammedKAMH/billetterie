import { Component, effect, input, signal } from '@angular/core';
import { toDataURL } from 'qrcode';

/**
 * QR code généré dans le navigateur (aucun service externe : le contenu du QR
 * ne quitte pas la page). Encre foncée sur fond clair pour rester bien lisible.
 */
@Component({
  selector: 'app-qr-code',
  template: `
    @if (src(); as image) {
      <img [src]="image" [alt]="description()" [attr.width]="taille()" [attr.height]="taille()" />
    } @else {
      <span class="vide" [style.width.px]="taille()" [style.height.px]="taille()"></span>
    }
  `,
  styles: `
    :host { display: inline-block; line-height: 0; }
    img { display: block; border-radius: var(--rayon-etiquette); }
    .vide { display: block; background: var(--teinte); border-radius: var(--rayon-etiquette); }
  `,
})
export class QrCode {
  /** Texte encodé dans le QR code. */
  readonly valeur = input.required<string>();
  /** Côté de l'image, en pixels CSS. */
  readonly taille = input(160);
  /** Texte alternatif : ne jamais y mettre le contenu du QR. */
  readonly description = input('QR code');

  protected readonly src = signal<string | null>(null);

  constructor() {
    effect((surNettoyage) => {
      const valeur = this.valeur();
      const taille = this.taille();
      let actif = true;
      surNettoyage(() => (actif = false));
      toDataURL(valeur, {
        errorCorrectionLevel: 'M',
        margin: 1,
        width: taille * 2, // 2x pour rester net sur les écrans haute densité
        color: { dark: '#1E2318', light: '#F3F4E8' },
      })
        .then((url) => actif && this.src.set(url))
        .catch(() => actif && this.src.set(null));
    });
  }
}
