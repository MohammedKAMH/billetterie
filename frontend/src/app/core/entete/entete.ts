import { Component, inject } from '@angular/core';
import { AuthService } from '../auth.service';

@Component({
  imports: [],
  selector: 'app-entete',
  styleUrl: './entete.scss',
  templateUrl: './entete.html',
})
export class Entete {
  protected readonly auth = inject(AuthService);
}
