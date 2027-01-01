import { ChangeDetectionStrategy, Component, computed, inject, model, OnInit, signal } from '@angular/core';
import { AutocompleteUsersFieldComponent } from '../../../components/fields/autocomplete-users-field/autocomplete-users-field';
import { SelectFieldComponent } from '../../../components/fields/select-field/select-field';
import { FilterGroupComponent } from '../../../components/filter-group/filter-group';
import { IconComponent } from '../../../components/icon/icon';
import type { SelectOption } from '../../../models/fields/select-option.model';
import { PopupService } from '../../../services/popup.service';
import type { LogFilters } from './log-filters.model';
import { LogService } from '../../../services/log.service';
import { NotificationService } from '../../../services/notification.service';
import type { LogApiKey } from '../../../models/log-api-key.model';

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
export class LogFiltersComponent implements OnInit {
    private readonly popupService = inject(PopupService);
    private readonly logService = inject(LogService);
    private readonly notifications = inject(NotificationService);
    protected readonly keyOptions = signal<SelectOption[]>([]);
    protected readonly keysLoading = signal<boolean>(true);

    readonly filters = model.required<LogFilters>();
    protected readonly activeCount = computed<number>(
        () => Number(!!this.filters().event) + Number(!!this.filters().user) + Number(!!this.filters().apiKeyId),
    );
    protected readonly eventOptions: SelectOption[] = [
        { label: 'Создание', value: 'created' },
        { label: 'Изменение', value: 'updated' },
        { label: 'Удаление', value: 'deleted' },
        { label: 'Восстановление', value: 'restored' },
    ];

    ngOnInit(): void {
        void this.loadKeys();
    }

    private async loadKeys(): Promise<void> {
        try {
            const keys: LogApiKey[] = await this.logService.apiKeys();
            this.keyOptions.set(keys.map((key) => ({
                label: key.title ? `${key.title} (#${key.id})` : `API-ключ #${key.id} (удалён)`,
                value: key.id,
            })));
        } catch {
            this.notifications.error('Не удалось загрузить список API-ключей журнала');
        } finally {
            this.keysLoading.set(false);
        }
    }

    protected setApiKey(value: string | number | null): void {
        this.filters.update((filters) => ({ ...filters, apiKeyId: value === null ? null : Number(value) }));
    }

    protected setEvent(value: string | number | null): void {
        const event = this.eventOptions.find((option) => option.value === value)
            ?.value as LogFilters['event'];
        this.filters.update((filters) => ({ ...filters, event: event ?? null }));
    }

    protected reset(): void {
        this.filters.set({ event: null, user: null, apiKeyId: null });
    }

    protected cancel(): void {
        this.popupService.resolve();
    }

    protected apply(): void {
        this.popupService.resolve(this.filters());
    }
}
