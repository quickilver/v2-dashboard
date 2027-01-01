import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    model,
    OnInit,
    signal,
} from '@angular/core';
import { PopupService } from '../../../services/popup.service';
import { IconComponent } from '../../../components/icon/icon';
import { CalendarFieldComponent } from '../../../components/fields/calendar-field/calendar-field';
import { SelectFieldComponent } from '../../../components/fields/select-field/select-field';
import type { SelectOption } from '../../../models/fields/select-option.model';
import { AutocompleteUsersFieldComponent } from '../../../components/fields/autocomplete-users-field/autocomplete-users-field';
import { AutocompleteSuppliersFieldComponent } from '../../../components/fields/autocomplete-suppliers-field/autocomplete-suppliers-field';
import { StoreService } from '../../../services/store.service';
import { NotificationService } from '../../../services/notification.service';
import { StoreModel } from '../../../models/store.model';
import { SupplierModel } from '../../../models/supplier.model';
import { UserShort } from '../../../models/users/user-short.model';
import { ReceiveReportFilters } from '../../../models/reports/receive-report-filters.model';

@Component({
    selector: 'app-receive-reports-filters',
    standalone: true,
    imports: [
        IconComponent,
        CalendarFieldComponent,
        SelectFieldComponent,
        AutocompleteUsersFieldComponent,
        AutocompleteSuppliersFieldComponent,
    ],
    templateUrl: './receive-reports-filters.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceiveReportsFiltersComponent implements OnInit {
    private readonly storeService = inject(StoreService);
    private readonly notificationService = inject(NotificationService);

    filters = model<ReceiveReportFilters>({
        date_from: '',
        date_to: '',
        store_id: null,
        supplier_id: null,
        user_id: null,
    });

    readonly stores = signal<StoreModel[]>([]);
    readonly managerSearch = signal<string>('');
    readonly selectedManager = model<UserShort | null>(null);
    readonly selectedSupplier = model<SupplierModel | null>(null);

    readonly storeOptions = computed<SelectOption[]>(() =>
        this.stores().map((store) => ({ label: store.title, value: store.id })),
    );

    ngOnInit(): void {
        this.loadStores();
    }

    private readonly popupService = inject(PopupService);
    readonly defaults = input.required<ReceiveReportFilters>();

    result() {
        return {
            filters: this.filters(),
            selection: {
                selectedManager: this.selectedManager(),
                selectedSupplier: this.selectedSupplier(),
            },
        };
    }

    protected apply(): void {
        this.popupService.resolve(this.result());
    }

    protected cancel(): void {
        this.popupService.resolve();
    }

    reset(filters: ReceiveReportFilters): void {
        this.filters.set(filters);
        this.selectedManager.set(null);
        this.selectedSupplier.set(null);
        this.managerSearch.set('');
    }

    onDateFromChange(value: string): void {
        this.filters.update((filters) => ({ ...filters, date_from: value }));
    }

    onDateToChange(value: string): void {
        this.filters.update((filters) => ({ ...filters, date_to: value }));
    }

    onStoreChange(storeId: string | number | null): void {
        this.filters.update((filters) => ({
            ...filters,
            store_id: storeId === null ? null : Number(storeId),
        }));
    }

    onManagerChange(user: UserShort | null): void {
        this.selectedManager.set(user);
        this.filters.update((filters) => ({ ...filters, user_id: user?.id ?? null }));
    }

    onSupplierChange(supplier: SupplierModel | null): void {
        this.selectedSupplier.set(supplier);
        this.filters.update((filters) => ({ ...filters, supplier_id: supplier?.id ?? null }));
    }

    private async loadStores(): Promise<void> {
        try {
            const response = await this.storeService.index({ per_page: 100 });
            this.stores.set(response.data);
        } catch {
            this.notificationService.error('Не удалось загрузить склады');
        }
    }
}
