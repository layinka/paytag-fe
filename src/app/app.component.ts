import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NgxSpinnerModule } from 'ngx-spinner';
import { NavbarComponent } from './shared/components/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NgxSpinnerModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <main>
      <router-outlet></router-outlet>
    </main>
    <ngx-spinner
      bdColor="rgba(0, 0, 0, 0.8)"
      size="medium"
      color="#fff"
      type="ball-scale-multiple"
      [fullScreen]="true"
    >
      <p style="color: white; margin-top: 10px;">Processing...</p>
    </ngx-spinner>
  `,
  styles: [`
    main {
      min-height: calc(100vh - 72px);
    }
  `]
})
export class AppComponent {
  title = 'PayTag';
}
