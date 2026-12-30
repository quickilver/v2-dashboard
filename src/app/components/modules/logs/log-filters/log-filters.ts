import { ChangeDetectionStrategy, Component, computed, inject, model } from '@angular/core';
import { AutocompleteUsersFieldComponent } from '../../../fields/autocomplete-users-field/autocomplete-users-field';
import { SelectFieldComponent } from '../../../fields/select-field/select-field';
import { FilterGroupComponent } from '../../../filter-group/filter-group';
import { IconComponent } from '../../../icon/icon';
import type { SelectOption } from '../../../../models/fields/select-option.model';
import { PopupService } from '../../../../services/popup.service';
import type { LogFilters } from './log-filters.model';

@Component({
    selector: 'app-log-filters',
    imports: [
        AutocompleteUsersFieldComponent,
        SelectFieldComponent,
        IconComponent,
        FilterGroupComponent,
    ],
    templateUrl: './log-filters.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogFiltersComponent {
    private readonly popupService = inject(PopupService);

    readonly filters = model.required<LogFilters>();
    protected readonly activeCount = computed<number>(
        () => Number(!!this.filters().event) + Number(!!this.filters().user),
    );
    protected readonly eventOptions: SelectOption[] = [
        { label: 'Создание', value: 'created' },
        { label: 'Изменение', value: 'updated' },
        { label: 'Удаление', value: 'deleted' },
        { label: 'Восстановление', value: 'restored' },
    ];

    protected setEvent(value: string | number | null): void {
        const event = this.eventOptions.find((option) => option.value === value)
            ?.value as LogFilters['event'];
        this.filters.update((filters) => ({ ...filters, event: event ?? null }));
    }

    protected reset(): void {
        this.filters.set({ event: null, user: null });
    }

    protected cancel(): void {
        this.popupService.resolve();
    }

    protected apply(): void {
        this.popupService.resolve(this.filters());
    }
}
