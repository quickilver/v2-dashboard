import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavigationComponent } from '../navigation/navigation';
import { BreadcrumbsComponent } from '../breadcrumbs/breadcrumbs';

@Component({
    selector: 'app-layout',
    standalone: true,
    imports: [RouterOutlet, NavigationComponent, BreadcrumbsComponent],
    templateUrl: './layout.html',
    styleUrl: './layout.scss',
})
export class LayoutComponent {}
