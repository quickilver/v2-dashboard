import type { CatalogSearch } from '../../../models/products/catalog-search.model';
import { ChangeDetectionStrategy, Component, inject, input, output, viewChild } from '@angular/core';
import { AutocompleteSmartProductsFieldComponent } from '../autocomplete-smart-products-field/autocomplete-smart-products-field';
import { PopupProductFieldComponent } from '../popup-product-field/popup-product-field';
import { PopupService } from '../../../services/popup.service';
import { ProductIndex } from '../../../models/products/product-short.model';

@Component({
    selector: 'app-products-list-field',
    standalone: true,
    imports: [AutocompleteSmartProductsFieldComponent],
    templateUrl: './products-list-field.html',
    styleUrl: './products-list-field.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsListFieldComponent {
    private readonly popupService = inject(PopupService);

    private readonly searchField = viewChild(AutocompleteSmartProductsFieldComponent);

    placeholder = input<string>('Поиск по названию или артикулу');
    searchLabel = input<string>('Добавьте товар через поиск');
    catalogLabel = input<string>('или выберите товар из каталога');

    inStockOnly = input<boolean>(false);
    showCategories = input<boolean>(false);
    readonly editableProducts = input<boolean>(false);
    readonly editItem = output<number>();

    readonly selectedProducts = input<readonly number[] | undefined>();
    readonly productDeselected = output<ProductIndex>();

    productSelected = output<ProductIndex>();

    clearSearch(): void {
        this.searchField()?.clearSelection();
    }

    onValueChange(product: ProductIndex | null): void {
        if (product) {
            this.productSelected.emit(product);
        }
    }

    async openCatalog(search?: CatalogSearch): Promise<void> {
        const products = await this.popupService.open<ProductIndex[]>(
            'Выбор товаров',
            PopupProductFieldComponent,
            {
                multiple: true,
                inStockOnly: this.inStockOnly(),
                smartSearch: search?.query ?? '',
                categoryId: search?.categoryId ?? null,
            },
            'product-picker-dialog',
        );

        products?.forEach((product) => this.productSelected.emit(product));
    }
}
