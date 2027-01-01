import { PopupService } from '../../../services/popup.service';
import {
    ChangeDetectionStrategy,
    Component,
    OnInit,
    computed,
    inject,
    model,
    signal,
} from '@angular/core';
import { IconComponent } from '../../../components/icon/icon';
import { CalendarFieldComponent } from '../../../components/fields/calendar-field/calendar-field';
import { AutocompleteProductsFieldComponent } from '../../../components/fields/autocomplete-products-field/autocomplete-products-field';
import { AutocompleteAccountsFieldComponent } from '../../../components/fields/autocomplete-accounts-field/autocomplete-accounts-field';
import { OrderFilters } from '../../../models/orders/order-filters.model';
import { ProductIndex } from '../../../models/products/product-short.model';
import type { ProductFull } from '../../../models/products/product-full.model';
import { AccountModel } from '../../../models/account.model';
import { AccountService } from '../../../services/account.service';
import { ProductService } from '../../../services/product.service';

@Component({
    selector: 'app-orders-filters',
    standalone: true,
    imports: [
        IconComponent,
        CalendarFieldComponent,
        AutocompleteProductsFieldComponent,
        AutocompleteAccountsFieldComponent,
    ],
    templateUrl: './orders-filters.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersFiltersComponent implements OnInit {
    private readonly accountService = inject(AccountService);
    private readonly productService = inject(ProductService);
    private readonly popupService = inject(PopupService);

    cancel(): void {
        this.popupService.resolve();
    }

    filters = model<OrderFilters>({
        query: '',
        account_id: null,
        product_id: null,
        date_from: '',
        date_to: '',
    });

    expandedGroups = signal<Record<string, boolean>>({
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
    activeCount = computed<number>(
        () => this.accountCount() + this.productCount() + this.dateCount(),
    );

    ngOnInit(): void {
        void this.restoreSelection();
    }

    private async restoreSelection(): Promise<void> {
        const accountId: number | null = this.filters().account_id;
        const productId: number | null = this.filters().product_id;
        if (accountId) {
            try {
                const response = await this.accountService.show(accountId);
                if (this.filters().account_id === accountId)
                    this.selectedAccount.set(response.data);
            } catch {
                if (this.filters().account_id === accountId) this.selectedAccount.set(null);
            }
        }
        if (productId) {
            try {
                const response = await this.productService.show(productId);
                if (this.filters().product_id === productId) {
                    const product: ProductFull = response.data;
                    this.selectedProduct.set({
                        id: product.id,
                        title: product.title,
                        sku: product.sku,
                        description: product.description,
                        display: product.display,
                        picture: null,
                        created_at: product.created_at,
                        updated_at: product.updated_at,
                    });
                }
            } catch {
                if (this.filters().product_id === productId) this.selectedProduct.set(null);
            }
        }
    }

    apply(): void {
        this.popupService.resolve(this.filters());
    }

    reset(): void {
        this.selectedAccount.set(null);
        this.selectedProduct.set(null);
        this.accountSearch.set('');
        this.productSearch.set('');
        this.filters.update((filters) => ({
            ...filters,
            account_id: null,
            product_id: null,
            date_from: '',
            date_to: '',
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
