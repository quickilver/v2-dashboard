import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { QuickNavigationComponent } from '../quick-navigation/quick-navigation';

@Component({
    selector: 'app-section-page',
    standalone: true,
    imports: [QuickNavigationComponent],
    templateUrl: './section-page.html',
    styleUrl: './section-page.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionPageComponent {
    protected readonly route = inject(ActivatedRoute);
    readonly title = input<string>('');
    readonly sectionPath = input<string>('');
    readonly emptyText = input<string>(
        'Обратитесь к администратору, чтобы получить доступ к разделам.',
    );
}
