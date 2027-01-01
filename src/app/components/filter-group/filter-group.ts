import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { IconComponent } from '../icon/icon';

@Component({
    selector: 'app-filter-group',
    imports: [IconComponent],
    templateUrl: './filter-group.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterGroupComponent {
    readonly title = input.required<string>();
    readonly count = input<number>(0);
    readonly showZero = input<boolean>(false);

    protected readonly expanded = signal<boolean>(false);

    protected toggle(): void {
        this.expanded.update((expanded) => !expanded);
    }
}
