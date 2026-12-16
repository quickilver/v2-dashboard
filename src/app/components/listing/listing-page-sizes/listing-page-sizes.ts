import {
    ChangeDetectionStrategy,
    Component,
    input,
    output,
} from '@angular/core';
import { IconComponent } from '../../icon/icon';

@Component({
    selector: 'app-listing-page-sizes',
    standalone: true,
    imports: [IconComponent],
    templateUrl: './listing-page-sizes.html',
    styleUrl: './listing-page-sizes.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListingPageSizesComponent {
    pageSize = input<number>(50);
    changed = output<number>();

    options: number[] = [20, 50, 100];

    select(event: Event): void {
        const value = Number((event.target as HTMLSelectElement).value);
        this.changed.emit(value);
    }
}
