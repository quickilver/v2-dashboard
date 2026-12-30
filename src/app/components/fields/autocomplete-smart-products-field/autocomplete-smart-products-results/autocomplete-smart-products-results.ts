import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../../../icon/icon';
import { AutocompleteSmartProductsListComponent } from '../autocomplete-smart-products-list/autocomplete-smart-products-list';
import type { ProductIndex } from '../../../../models/products/product-short.model';
import type { SearchSuggestions } from '../../../../models/products/search-suggestions.model';
import type { SearchCategory } from '../../../../models/products/search-category.model';

export interface SmartProductsResultsRefine {
    query: string;
    category?: SearchCategory | null;
}

@Component({
    selector: 'app-autocomplete-smart-products-results',
    standalone: true,
    imports: [IconComponent, AutocompleteSmartProductsListComponent],
    templateUrl: './autocomplete-smart-products-results.html',
    styleUrl: './autocomplete-smart-products-results.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutocompleteSmartProductsResultsComponent {
    readonly term = input.required<string>();
    readonly loading = input<boolean>(false);
    readonly failed = input<boolean>(false);
    readonly items = input.required<ProductIndex[]>();
    readonly total = input<number>(0);
    readonly suggestions = input<SearchSuggestions | undefined>(undefined);
    readonly category = input<SearchCategory | null>(null);
    readonly showCategories = input<boolean>(false);
    readonly showQueries = input<boolean>(false);
    readonly loadingText = input<string>('Загрузка...');
    readonly emptyText = input<string>('Ничего не найдено');
    readonly pattern = input.required<RegExp>();
    readonly inStockOnly = input<boolean>(false);
    readonly selectedProducts = input<readonly number[] | undefined>();
    readonly checkItem = output<ProductIndex>();
    readonly deselectItem = output<ProductIndex>();
    readonly editableProducts = input<boolean>(false);
    readonly editItem = output<number>();
    readonly history = input<string[]>([]);

    readonly refine = output<SmartProductsResultsRefine>();
    readonly selectItem = output<ProductIndex>();
    readonly openCatalog = output<void>();
    readonly saveHistory = output<string[]>();
    readonly removeHistory = output<string>();
    readonly close = output<void>();

    tapsLabel(count: number): string {
        const forms: string[] = ['фильтр', 'фильтра', 'фильтра', 'фильтра'];
        return forms[count - 1] ?? 'фильтров';
    }

    hasSidebar(hints: SearchSuggestions | undefined): boolean {
        if (!hints) return false;
        return (
            (this.showQueries() && hints.queries.length > 0) ||
            (this.showCategories() && !this.category() && hints.categories.length > 0)
        );
    }
}
