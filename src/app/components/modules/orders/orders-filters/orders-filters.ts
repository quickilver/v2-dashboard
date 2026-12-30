import { ChangeDetectionStrategy, Component, OnInit, computed, inject, model, signal } from '@angular/core';
import { InputFieldComponent } from '../../../fields/input-field/input-field';
import { IconComponent } from '../../../icon/icon';
import { CalendarFieldComponent } from '../../../fields/calendar-field/calendar-field';
import { AutocompleteProductsFieldComponent } from '../../../fields/autocomplete-products-field/autocomplete-products-field';
import { AutocompleteAccountsFieldComponent } from '../../../fields/autocomplete-accounts-field/autocomplete-accounts-field';
import { OrderFilters } from '../../../../models/orders/order-filters.model';
import { ProductIndex } from '../../../../models/products/product-short.model';
import { AccountModel } from '../../../../models/account.model';
import { SelectFieldComponent } from '../../../fields/select-field/select-field';
import { CheckboxFieldComponent } from '../../../fields/checkbox-field/checkbox-field';
import { OrderService } from '../../../../services/order.service';
import { NotificationService } from '../../../../services/notification.service';
import type { SelectOption } from '../../../../models/fields/select-option.model';
import { CHECKOUT_STATUS_ID } from '../../../../models/orders/checkout-status';

@Component({
    selector: 'app-orders-filters',
    standalone: true,
    imports: [
        InputFieldComponent,
        IconComponent,
        CalendarFieldComponent,
        SelectFieldComponent,
        CheckboxFieldComponent,
        AutocompleteProductsFieldComponent,
        AutocompleteAccountsFieldComponent,
    ],
    templateUrl: './orders-filters.html',
    styleUrl: './orders-filters.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersFiltersComponent implements OnInit {
    private readonly orderService: OrderService = inject(OrderService);
    private readonly notificationService: NotificationService = inject(NotificationService);
    private readonly statusOptions = signal<SelectOption[]>([]);

    readonly visibleStatusOptions = computed<SelectOption[]>(() =>
        this.filters().hide_checkout_orders
            ? this.statusOptions().filter((option) => option.value !== CHECKOUT_STATUS_ID)
            : this.statusOptions(),
    );
    filters = model<OrderFilters>({
        query: '',
        status_id: null,
        hide_checkout_orders: true,
        account_id: null,
        product_id: null,
        date_from: '',
        date_to: '',
    });

    expandedGroups = signal<Record<string, boolean>>({
        status: true,
        account: false,
        product: false,
        date: false,
    });

    accountSearch = signal<string>('');
    selectedAccount = signal<AccountModel | null>(null);

    productSearch = signal<string>('');
    selectedProduct = signal<ProductIndex | null>(null);

    accountCount = computed<number>(() => (this.filters().account_id ? 1 : 0));
    productCount = computed<number>(() => (this.filters().product_id ? 1 : 0));
    dateCount = computed<number>(() => {
        const filters = this.filters();
        return (filters.date_from ? 1 : 0) + (filters.date_to ? 1 : 0);
    });

    async ngOnInit(): Promise<void> {
        try {
            const response = await this.orderService.statusOptions();
            this.statusOptions.set(
                response.data.map((status) => ({ label: status.title, value: status.id })),
            );
        } catch {
            this.notificationService.error('Не удалось загрузить статусы заказов');
        }
    }

    onStatusChange(value: string | number | null): void {
        this.filters.update((filters) => ({
            ...filters,
            status_id: typeof value === 'number' ? value : null,
        }));
    }

    onHideCheckoutChange(checked: boolean): void {
        this.filters.update((filters) => ({
            ...filters,
            hide_checkout_orders: checked,
            status_id: checked && filters.status_id === CHECKOUT_STATUS_ID ? null : filters.status_id,
        }));
    }

    isExpanded(group: string): boolean {
        return this.expandedGroups()[group] ?? false;
    }

    toggleGroup(group: string): void {
        this.expandedGroups.update((groups) => ({
            ...groups,
            [group]: !groups[group],
        }));
    }

    onQueryChange(value: string | number): void {
        this.filters.update((filters) => ({ ...filters, query: String(value) }));
    }

    onAccountChange(account: AccountModel | null): void {
        this.selectedAccount.set(account);
        this.filters.update((filters) => ({ ...filters, account_id: account?.id ?? null }));
    }

    onProductChange(product: ProductIndex | null): void {
        this.selectedProduct.set(product);
        this.filters.update((filters) => ({ ...filters, product_id: product?.id ?? null }));
    }

    onDateFromChange(value: string): void {
        this.filters.update((filters) => ({ ...filters, date_from: value }));
    }

    onDateToChange(value: string): void {
        this.filters.update((filters) => ({ ...filters, date_to: value }));
    }
}
