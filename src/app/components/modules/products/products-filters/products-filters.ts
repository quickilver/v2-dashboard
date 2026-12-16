import { PopupService } from '../../../../services/popup.service';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    model,
    ElementRef,
    viewChild,
    OnInit,
    signal,
} from '@angular/core';
import { CategoriesService } from '../../../../services/categories.service';
import type { Category } from '../../../../models/category.model';
import { CategoriesTreeComponent } from '../../../categories-tree/categories-tree';
import { IconComponent } from '../../../icon/icon';
import { StoreService } from '../../../../services/store.service';
import { TagService } from '../../../../services/tag.service';
import type { TagModel } from '../../../../models/tag.model';
import { PriceService } from '../../../../services/price.service';
import { NotificationService } from '../../../../services/notification.service';
import { StoreModel } from '../../../../models/store.model';
import { PriceModel } from '../../../../models/price.model';
import { ProductFilters } from '../../../../models/products/product-filters.model';
import type { ProductAttributeFilter } from '../../../../models/products/product-attribute-filter.model';
import type { ProductPriceFilter } from '../../../../models/products/product-price-filter.model';
import { ProductsFiltersAttributesComponent } from '../products-filters-attributes/products-filters-attributes';

@Component({
    selector: 'app-products-filters',
    standalone: true,
    imports: [CategoriesTreeComponent, IconComponent, ProductsFiltersAttributesComponent],
    templateUrl: './products-filters.html',
    styleUrl: './products-filters.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsFiltersComponent implements OnInit {
    private readonly categoriesService = inject(CategoriesService);
    private readonly storeService = inject(StoreService);
    private readonly tagService = inject(TagService);
    private readonly priceService = inject(PriceService);
    private readonly notificationService = inject(NotificationService);

    private readonly popupService = inject(PopupService);

    cancel(): void {
        this.popupService.resolve();
    }

    filters = model.required<ProductFilters>();

    private readonly categorySearchInput =
        viewChild<ElementRef<HTMLInputElement>>('categorySearch');
    protected readonly categoryQuery = signal<string>('');
    protected readonly categoryMatches = signal<Category[]>([]);
    protected readonly categoriesLoading = signal<boolean>(false);
    protected readonly categorySearchFailed = signal<boolean>(false);
    private categoryRequestId: number = 0;

    protected readonly activeCount = computed<number>(() => {
        const { categories, stores, tags, prices, attributes } = this.filters();
        return (
            categories.length +
            stores.length +
            tags.length +
            prices.length +
            attributes.filter((attribute) => attribute.values.length > 0).length
        );
    });

    tags = signal<TagModel[]>([]);
    stores = signal<StoreModel[]>([]);
    prices = signal<PriceModel[]>([]);

    categoriesCount = computed<number>(() => this.filters().categories.length);
    tagsCount = computed<number>(() => this.filters().tags.length);
    storesCount = computed<number>(() => this.filters().stores.length);
    pricesCount = computed<number>(() => this.filters().prices.length);

    expandedGroups = signal<Record<string, boolean>>({
        categories: true,
        stores: false,
        tags: false,
        prices: false,
    });

    isExpanded(group: string): boolean {
        return this.expandedGroups()[group] ?? false;
    }

    toggleGroup(group: string): void {
        this.expandedGroups.update((groups) => ({
            ...groups,
            [group]: !groups[group],
        }));
    }

    ngOnInit(): void {
        this.loadStores();
        this.loadPrices();
        this.loadTags();
    }

    private async loadStores(): Promise<void> {
        try {
            const response = await this.storeService.index({ per_page: 100 });
            this.stores.set(response.data);
        } catch {
            this.notificationService.error('Не удалось загрузить склады');
        }
    }

    private async loadTags(): Promise<void> {
        try {
            this.tags.set(await this.tagService.listAll());
        } catch {
            this.notificationService.error('Не удалось загрузить теги');
        }
    }

    private async loadPrices(): Promise<void> {
        try {
            const response = await this.priceService.index({ per_page: 100 });
            this.prices.set(response.data);
        } catch {
            this.notificationService.error('Не удалось загрузить типы цен');
        }
    }

    protected async searchCategories(value: string): Promise<void> {
        const query: string = value.trim();
        const requestId: number = ++this.categoryRequestId;
        this.categoryQuery.set(query);
        this.categoryMatches.set([]);
        this.categoriesLoading.set(Boolean(query));
        this.categorySearchFailed.set(false);
        if (!query) return;

        try {
            const response = await this.categoriesService.index({ query, per_page: 100 });
            if (requestId === this.categoryRequestId) this.categoryMatches.set(response.data);
        } catch {
            if (requestId === this.categoryRequestId) this.categorySearchFailed.set(true);
        } finally {
            if (requestId === this.categoryRequestId) this.categoriesLoading.set(false);
        }
    }

    protected toggleCategory(id: number, event: Event): void {
        const checked: boolean = (event.target as HTMLInputElement).checked;
        const selected: number[] = this.filters().categories;
        this.update({
            categories: checked ? [...selected, id] : selected.filter((item) => item !== id),
        });
    }

    protected apply(): void {
        const filters: ProductFilters = this.filters();
        this.popupService.resolve({
            ...filters,
            attributes: filters.attributes.filter((attribute) => attribute.values.length > 0),
        });
    }

    onCategoriesChange(value: number | number[] | null): void {
        this.update({ categories: this.toIds(value) });
    }

    onTagToggle(tagId: number, event: Event): void {
        const checked: boolean = (event.target as HTMLInputElement).checked;
        const selected: number[] = this.filters().tags;
        this.update({
            tags: checked ? [...selected, tagId] : selected.filter((id) => id !== tagId),
        });
    }

    onStoreToggle(storeId: number, event: Event): void {
        const checked = (event.target as HTMLInputElement).checked;
        const current = this.filters().stores;
        const stores = checked ? [...current, storeId] : current.filter((id) => id !== storeId);
        this.update({ stores });
    }

    onPriceRangeChange(priceId: number, field: 'min' | 'max', event: Event): void {
        const input = event.target as HTMLInputElement;
        const raw = input.value.trim();
        const parsed = raw === '' ? null : Number(raw);
        const value = parsed !== null && Number.isFinite(parsed) ? parsed : null;

        const current = this.filters().prices;
        const existing = current.find((item) => item.id === priceId);
        const updated: ProductPriceFilter = existing
            ? { ...existing, [field]: value }
            : { id: priceId, min: null, max: null, [field]: value };

        const prices = existing
            ? current.map((item) => (item.id === priceId ? updated : item))
            : [...current, updated];

        this.update({ prices: this.cleanPrices(prices) });
    }

    getPriceFilter(priceId: number): ProductPriceFilter | undefined {
        return this.filters().prices.find((item) => item.id === priceId);
    }

    private cleanPrices(prices: ProductPriceFilter[]): ProductPriceFilter[] {
        return prices.filter((item) => item.min !== null || item.max !== null);
    }

    isStoreSelected(storeId: number): boolean {
        return this.filters().stores.includes(storeId);
    }

    onAttributesChange(attributes: ProductAttributeFilter[]): void {
        this.update({ attributes });
    }

    reset(): void {
        const input: HTMLInputElement | undefined = this.categorySearchInput()?.nativeElement;
        if (input) input.value = '';
        this.searchCategories('');
        this.update({ categories: [], stores: [], tags: [], prices: [], attributes: [] });
    }

    private update(partial: Partial<ProductFilters>): void {
        this.filters.set({ ...this.filters(), ...partial });
    }

    private toIds(value: number | number[] | null): number[] {
        if (value === null || value === undefined) return [];
        return Array.isArray(value) ? value : [value];
    }
}
