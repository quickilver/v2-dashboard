import { IconComponent } from '../../icon/icon';
import {
    AutocompleteSmartProductsResultsComponent,
    SmartProductsResultsRefine,
} from '././autocomplete-smart-products-results/autocomplete-smart-products-results';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    Signal,
    computed,
    inject,
    input,
    model,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { AutocompleteBaseComponent } from '../autocomplete-field/autocomplete-field';
import { ProductService } from '../../../services/product.service';
import { AuthService } from '../../../services/auth.service';
import type { ProductIndex } from '../../../models/products/product-short.model';
import type { SearchSuggestions } from '../../../models/products/search-suggestions.model';
import type { SearchCategory } from '../../../models/products/search-category.model';
import type { CatalogSearch } from '../../../models/products/catalog-search.model';
import type { ProductsIndexResponse } from '../../../models/responses/products/products-index.response';

@Component({
    selector: 'app-autocomplete-smart-products-field',
    standalone: true,
    imports: [AutocompleteSmartProductsResultsComponent],
    templateUrl: './autocomplete-smart-products-field.html',
    styleUrl: './autocomplete-smart-products-field.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutocompleteSmartProductsFieldComponent extends AutocompleteBaseComponent<ProductIndex> {
    private readonly products = inject(ProductService);
    private readonly auth = inject(AuthService);
    private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
    private timer?: ReturnType<typeof setTimeout>;
    private revision: number = 0;
    protected override readonly debounceMs: number = 300;

    readonly value = model<ProductIndex | null>(null);
    readonly inStockOnly = input<boolean>(false);
    readonly showCategories = input<boolean>(false);
    readonly showQueries = input<boolean>(false);
    readonly catalog = output<CatalogSearch>();
    readonly category = signal<SearchCategory | null>(null);
    readonly suggestions = signal<SearchSuggestions | undefined>(undefined);
    readonly failed = signal<boolean>(false);
    readonly total = signal<number>(0);
    readonly history = signal<string[]>([]);
    readonly filteredItems: Signal<ProductIndex[]> = this.items.asReadonly();
    override readonly selectedLabel = computed<string>(() => this.value()?.title ?? '');
    readonly term = computed<string>(() => this.search().trim().replace(/\s+/g, ' '));
    readonly pattern = computed<RegExp>(() => {
        const words: string[] = this.term()
            .split(' ')
            .sort((a, b) => b.length - a.length)
            .map((word) =>
                word.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&').replace(/[ёе]/gi, '[ёе]'),
            );
        return new RegExp('(' + words.join('|') + ')', 'iu');
    });

    readonly selectedProducts = input<readonly number[] | undefined>();
    readonly deselectItem = output<ProductIndex>();
    readonly editableProducts = input<boolean>(false);
    readonly editItem = output<number>();

    override onInput(event: Event): void {
        this.update((event.target as HTMLInputElement).value);
    }

    focus(): void {
        if (!this.term()) this.readHistory();
        this.isOpen.set(true);
    }

    refine(text: string, category: SearchCategory | null = this.category()): void {
        this.category.set(category);
        this.update(text);
        this.field()?.nativeElement.focus();
    }

    private resetResults(): void {
        ++this.revision;
        clearTimeout(this.timer);
        this.activeIndex.set(-1);
        this.suggestions.set(undefined);
        this.items.set([]);
        this.total.set(0);
        this.failed.set(false);
        this.loading.set(false);
    }

    private update(text: string): void {
        this.resetResults();
        this.search.set(text);
        this.focus();
        const query: string = this.term();
        if (!query) this.category.set(null);
        if (query.length < 2) return;
        this.loading.set(true);
        const revision: number = this.revision;
        this.timer = setTimeout(async () => {
            try {
                const items: ProductIndex[] = await this.fetchItems(query);
                if (revision === this.revision) this.items.set(items);
            } catch {
                if (revision === this.revision) this.failed.set(true);
            } finally {
                if (revision === this.revision) this.loading.set(false);
            }
        }, this.debounceMs);
    }

    protected async fetchItems(query: string): Promise<ProductIndex[]> {
        const revision: number = this.revision;
        const category: SearchCategory | null = this.category();
        const response: ProductsIndexResponse = await this.products.index({
            smart_search: query,
            per_page: 5,
            in_stock_only: this.inStockOnly(),
            categories: category ? [category.id] : undefined,
        });
        if (revision === this.revision) {
            this.suggestions.set(response.suggestions);
            this.total.set(response.meta.total);
        }
        return response.data;
    }

    onRefine(event: SmartProductsResultsRefine): void {
        this.refine(event.query, event.category);
    }

    selectItem(product: ProductIndex, keepOpen: boolean = false): void {
        const alreadySelected: boolean = this.selectedProducts()?.includes(product.id) ?? false;
        if (!alreadySelected && this.inStockOnly() && (product.total_count ?? 0) <= 0) return;
        this.remember();
        if (!alreadySelected) this.value.set({ ...product });
        if (keepOpen) return;

        this.resetResults();
        this.category.set(null);
        super.clearSelection();
    }

    openCatalog(): void {
        this.remember();
        this.close();
        this.catalog.emit({ query: this.term(), categoryId: this.category()?.id ?? null });
    }

    override clearSelection(): void {
        this.value.set(null);
        this.resetResults();
        this.category.set(null);
        super.clearSelection();
    }

    override ngOnDestroy(): void {
        clearTimeout(this.timer);
        ++this.revision;
        super.ngOnDestroy();
    }

    override onKeydown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            this.close();
            return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return;
        event.preventDefault();
        if (!this.isOpen()) {
            this.focus();
            return;
        }
        const options: NodeListOf<HTMLButtonElement> =
            this.elementRef.nativeElement.querySelectorAll('button[data-option]');
        if (!options.length) return;
        if (event.key === 'Enter') {
            const selected: HTMLButtonElement | undefined =
                options[this.activeIndex()] ??
                (this.elementRef.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
                    '.product',
                ) ??
                options[0];
            selected?.click();
            return;
        }
        const index: number = this.activeIndex();
        const next: number =
            event.key === 'ArrowDown'
                ? (index + 1) % options.length
                : index <= 0
                  ? options.length - 1
                  : index - 1;
        options[index]?.classList.remove('active');
        this.activeIndex.set(next);
        options[next].classList.add('active');
        options[next].scrollIntoView?.({ block: 'nearest' });
    }

    override close(): void {
        this.elementRef.nativeElement.querySelector('.active')?.classList.remove('active');
        super.close();
    }

    private get historyKey(): string | null {
        const id: number | undefined = this.auth.user()?.id;
        return id ? 'smart-products:v1:' + id : null;
    }

    private readHistory(): void {
        try {
            const data: unknown = JSON.parse(
                (this.historyKey && localStorage.getItem(this.historyKey)) || '[]',
            );
            this.history.set(
                Array.isArray(data)
                    ? data.filter((item) => typeof item === 'string').slice(0, 10)
                    : [],
            );
        } catch {
            this.history.set([]);
        }
    }

    private remember(): void {
        this.readHistory();
        const term: string = this.term();
        this.saveHistory(
            [
                term,
                ...this.history().filter((item) => item.toLowerCase() !== term.toLowerCase()),
            ].slice(0, 10),
        );
    }

    saveHistory(items: string[]): void {
        this.history.set(items);
        this.activeIndex.set(-1);
        try {
            if (this.historyKey) localStorage.setItem(this.historyKey, JSON.stringify(items));
        } catch {
            // Storage can be disabled in private browsing.
        }
    }

    removeHistory(item: string): void {
        this.saveHistory(this.history().filter((entry) => entry !== item));
    }
}
