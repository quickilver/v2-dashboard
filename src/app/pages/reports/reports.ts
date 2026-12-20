import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SectionPageComponent } from '../../components/section-page/section-page';

@Component({
    selector: 'app-reports-page',
    standalone: true,
    imports: [SectionPageComponent],
    templateUrl: './reports.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPageComponent {}
