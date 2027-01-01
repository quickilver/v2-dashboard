import {
    Component,
    computed,
    signal,
    ChangeDetectionStrategy,
    OnInit,
    DestroyRef,
    inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { QuickActionsService } from '../../../services/quick-actions.service';
import { IconComponent } from '../../../components/icon/icon';
import { ListingComponent } from '../../../components/listing/listing';
import { ListingColumn } from '../../../models/listing.model';
import { ProductService } from '../../../services/product.service';
import type { ProductIndexParams } from '../../../models/params/product-index.params';
import { ProductIndex } from '../../../models/products/product-short.model';
import { ProductsIndexResponse } from '../../../models/responses/products/products-index.response';
import { MetaModel } from '../../../models/meta.model';
import { ConfirmService } from '../../../services/confirm.service';
import { PopupService } from '../../../services/popup.service';
import { NotificationService } from '../../../services/notification.service';
import { ProductsEditorComponent } from '../products-editor/products-editor';
import { ProductsFiltersComponent } from '../products-filters/products-filters';
import { ProductFilters } from '../../../models/products/product-filters.model';

@Component({
    selector: 'app-products-listing',
    standalone: true,
    imports: [ListingComponent, IconComponent],
    templateUrl: './products-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsListingComponent implements OnInit {
    private readonly quickActions = inject(QuickActionsService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly productService = inject(ProductService);
    private readonly confirmService = inject(ConfirmService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);

    columns = signal<ListingColumn[]>([
        {
            key: 'picture',
            title: 'Фото',
            sortable: false,
            type: 'image',
            width: '80px',
            isDefault: true,
            imageUrl: (row: ProductIndex) => row.picture?.preview_url ?? row.picture?.url ?? '',
        },
        { key: 'id', title: 'ID', sortable: true, width: '64px', isDefault: true },
        { key: 'title', title: 'Название', sortable: true, isDefault: true },
        { key: 'sku', title: 'Артикул', sortable: true, isDefault: true },
        {
            key: 'total_count',
            title: 'Кол-во',
            sortable: false,
            width: '80px',
            isDefault: true,
            formatter: (row: ProductIndex) => String(row.total_count ?? 0),
        },
    ]);

    columnsStorageKey = 'products';

    products = signal<ProductIndex[]>([]);
    loading = signal<boolean>(false);
    meta = signal<MetaModel | null>(null);
    pageSize = signal<number>(50);
    page = signal<number>(1);

    private requestId: number = 0;
    private currentSearch: string = '';
    private currentSort: string = '';
    private currentDirection: 'asc' | 'desc' = 'asc';

    filters = signal<ProductFilters>({
        categories: [],
        stores: [],
        tags: [],
        prices: [],
        attributes: [],
    });

    protected readonly filtersOpen = signal<boolean>(false);
    protected readonly filterCount = computed<number>(() => {
        const { categories, stores, tags, prices, attributes } = this.filters();
        return categories.length + stores.length + tags.length + prices.length + attributes.length;
    });

    ngOnInit(): void {
        this.quickActions.creationClosed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((route) => {
            if (route === '/catalog/products') void this.loadProducts();
        });
        this.loadProducts();
    }

    async loadProducts(): Promise<void> {
        const requestId: number = ++this.requestId;
        this.loading.set(true);
        try {
            const params: ProductIndexParams = {
                page: this.page(),
                per_page: this.pageSize(),
                query: this.currentSearch,
                sort: this.currentSort,
                direction: this.currentDirection,
                categories: this.filters().categories,
                stores: this.filters().stores,
                tags: this.filters().tags,
                prices: this.filters().prices,
                attributes: this.filters().attributes,
            };

            const response: ProductsIndexResponse = await this.productService.index(params);
            if (requestId !== this.requestId) return;
            this.products.set(response.data);
            this.meta.set(response.meta);
        } catch (error) {
            console.error('Failed to load products:', error);
        } finally {
            if (requestId === this.requestId) this.loading.set(false);
        }
    }

    onRowClick(product: ProductIndex): void {
        this.popupService
            .open(
                'Редактирование товара',
                ProductsEditorComponent,
                { id: product.id },
                'product-editor-dialog',
            )
            .then(() => {
                this.loadProducts();
            });
    }

    onEdit(product: ProductIndex): void {
        this.popupService
            .open(
                'Редактирование товара',
                ProductsEditorComponent,
                { id: product.id },
                'product-editor-dialog',
            )
            .then(() => {
                this.loadProducts();
            });
    }

    async onDelete(product: ProductIndex): Promise<void> {
        const confirmed = await this.confirmService.confirm(
            'Удаление товара',
            `Вы уверены, что хотите удалить товар "${product.title}"?`,
            'Удалить',
            'Отмена',
        );

        if (confirmed) {
            this.notificationService.info('Удаление товаров пока не реализовано');
        }
    }

    createClick(duplicateFromId: number | null = null): void {
        this.popupService
            .open(
                'Создание товара',
                ProductsEditorComponent,
                { duplicateFromId },
                'product-editor-dialog',
            )
            .then(() => {
                this.loadProducts();
            });
    }

    onSearch(query: string): void {
        this.currentSearch = query;
        this.page.set(1);
        this.loadProducts();
    }

    protected async openFilters(): Promise<void> {
        if (this.filtersOpen()) return;
        this.filtersOpen.set(true);
        try {
            const filters = await this.popupService.open<ProductFilters>(
                'Фильтры',
                ProductsFiltersComponent,
                { filters: this.filters() },
                'filters-dialog',
            );
            if (!filters) return;
            this.filters.set(filters);
            this.page.set(1);
            void this.loadProducts();
        } finally {
            this.filtersOpen.set(false);
        }
    }

    onSort(sort: { key: string; direction: 'asc' | 'desc' }): void {
        this.currentSort = sort.key;
        this.currentDirection = sort.direction;
        this.page.set(1);
        this.loadProducts();
    }

    onPageChange(page: number): void {
        this.page.set(page);
        this.loadProducts();
    }

    onPageSizeChange(pageSize: number): void {
        this.pageSize.set(pageSize);
        this.page.set(1);
        this.loadProducts();
    }
}
