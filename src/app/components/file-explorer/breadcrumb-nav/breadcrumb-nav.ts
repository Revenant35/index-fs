import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-breadcrumb-nav',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './breadcrumb-nav.html',
  styleUrl: './breadcrumb-nav.scss',
})
export class BreadcrumbNav {
  breadcrumbs = input.required<{ name: string; path: string }[]>();

  navigate = output<string>();
}
