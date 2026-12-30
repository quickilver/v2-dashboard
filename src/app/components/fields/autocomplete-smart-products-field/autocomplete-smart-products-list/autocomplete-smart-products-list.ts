import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../../../icon/icon';
import type { ProductIndex } from '../../../../models/products/product-short.model';

@Component({
    selector: 'app-autocomplete-smart-products-list',
    standalone: true,
    imports: [IconComponent],
    templateUrl: './autocomplete-smart-products-list.html',
    styleUrl: './autocomplete-smart-products-list.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutocompleteSmartProductsListComponent {
    readonly items = input.required<ProductIndex[]>();
    readonly total = input<number>(0);
    readonly pattern = input.required<RegExp>();
    readonly inStockOnly = input<boolean>(false);
    readonly selectedProducts = input<readonly number[] | undefined>();
    readonly checkItem = output<ProductIndex>();
    readonly deselectItem = output<ProductIndex>();
    readonly editableProducts = input<boolean>(false);
    readonly editItem = output<number>();

    readonly selectItem = output<ProductIndex>();
}
