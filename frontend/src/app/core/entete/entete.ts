import { Component, inject } from '@angular/core';
import { AuthService } from '../auth.service';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-entete',
  styleUrl: './entete.scss',
  templateUrl: './entete.html',
})
export class Entete {
  protected readonly auth = inject(AuthService);
}
