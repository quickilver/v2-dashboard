import { ChangeDetectionStrategy, Component, inject, input, model, signal } from '@angular/core';
import { PopupService } from '../../../services/popup.service';
import { IconComponent } from '../../../components/icon/icon';
import { CalendarFieldComponent } from '../../../components/fields/calendar-field/calendar-field';
import { AutocompleteUsersFieldComponent } from '../../../components/fields/autocomplete-users-field/autocomplete-users-field';
import { AutocompleteAccountsFieldComponent } from '../../../components/fields/autocomplete-accounts-field/autocomplete-accounts-field';
import { AccountModel } from '../../../models/account.model';
import { UserShort } from '../../../models/users/user-short.model';
import { OrderReportFilters } from '../../../models/reports/order-report-filters.model';

@Component({
    selector: 'app-order-reports-filters',
    standalone: true,
    imports: [
        IconComponent,
        CalendarFieldComponent,
        AutocompleteUsersFieldComponent,
        AutocompleteAccountsFieldComponent,
    ],
    templateUrl: './order-reports-filters.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderReportsFiltersComponent {
    filters = model<OrderReportFilters>({
        date_from: '',
        date_to: '',
        manager_id: null,
        account_id: null,
    });

    readonly managerSearch = signal<string>('');
    readonly selectedManager = model<UserShort | null>(null);
    readonly accountSearch = signal<string>('');
    readonly selectedAccount = model<AccountModel | null>(null);

    private readonly popupService = inject(PopupService);
    readonly defaults = input.required<OrderReportFilters>();

    result() {
        return {
            filters: this.filters(),
            selection: {
                selectedManager: this.selectedManager(),
                selectedAccount: this.selectedAccount(),
            },
        };
    }

    protected apply(): void {
        this.popupService.resolve(this.result());
    }

    protected cancel(): void {
        this.popupService.resolve();
    }

    reset(filters: OrderReportFilters): void {
        this.filters.set(filters);
        this.selectedManager.set(null);
        this.selectedAccount.set(null);
        this.managerSearch.set('');
        this.accountSearch.set('');
    }

    onDateFromChange(value: string): void {
        this.filters.update((filters) => ({ ...filters, date_from: value }));
    }

    onDateToChange(value: string): void {
        this.filters.update((filters) => ({ ...filters, date_to: value }));
    }

    onManagerChange(user: UserShort | null): void {
        this.selectedManager.set(user);
        this.filters.update((filters) => ({ ...filters, manager_id: user?.id ?? null }));
    }

    onAccountChange(account: AccountModel | null): void {
        this.selectedAccount.set(account);
        this.filters.update((filters) => ({ ...filters, account_id: account?.id ?? null }));
    }
}
