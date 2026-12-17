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
    readonly skuPattern = input.required<RegExp>();

    readonly selectItem = output<ProductIndex>();
}
