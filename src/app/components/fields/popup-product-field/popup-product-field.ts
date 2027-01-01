import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    model,
    signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { CategoriesTreeComponent } from '../../categories-tree/categories-tree';
import { SkeletonComponent } from '../../skeleton/skeleton';
import { ProductService } from '../../../services/product.service';
import { PopupService } from '../../../services/popup.service';
import { NotificationService } from '../../../services/notification.service';
import { ProductIndex } from '../../../models/products/product-short.model';
import type { ProductIndexParams } from '../../../models/params/product-index.params';

@Component({
    selector: 'app-popup-product-field',
    standalone: true,
    imports: [CategoriesTreeComponent, SkeletonComponent, DecimalPipe],
    templateUrl: './popup-product-field.html',
    styleUrl: './popup-product-field.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopupProductFieldComponent {
    private readonly productService = inject(ProductService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);

    smartSearch = input<string>('');
    page = signal<number>(1);
    lastPage = signal<number>(1);
    private requestId: number = 0;

    ngOnInit(): void {
        if (this.smartSearch() || this.categoryId()) void this.loadProducts();
    }

    multiple = input<boolean>(true);
    inStockOnly = input<boolean>(false);

    categoryId = model<number | number[] | null>(null);
    selectedProducts = signal<ProductIndex[]>([]);

    products = signal<ProductIndex[]>([]);
    readonly defaultPriceCurrency = signal<string | null>(null);
    loading = signal<boolean>(false);
    showSelected = signal<boolean>(false);

    selectedIds = computed<number[]>(() => this.selectedProducts().map((product) => product.id));

    onCategoryChange(categoryId: number | number[] | null): void {
        this.showSelected.set(false);
        this.categoryId.set(categoryId);
        this.loadProducts();
    }

    showSelectedProducts(): void {
        this.requestId++;
        this.loading.set(false);
        this.categoryId.set(null);
        this.showSelected.set(true);
        this.products.set(this.selectedProducts());
    }

    async loadProducts(page: number = 1): Promise<void> {
        const requestId: number = ++this.requestId;
        this.loading.set(false);
        const categoryId: number | null = Array.isArray(this.categoryId())
            ? ((this.categoryId() as number[])[0] ?? null)
            : (this.categoryId() as number | null);

        if (!categoryId && !this.smartSearch()) {
            this.products.set([]);
            return;
        }

        this.loading.set(true);
        try {
            const params: ProductIndexParams = {
                categories: categoryId ? [categoryId] : undefined,
                in_stock_only: this.inStockOnly(),
                include_default_price: true,
                page,
                per_page: 100,
            };
            const response = await this.productService.search(this.smartSearch(), params);
            if (requestId !== this.requestId) return;
            this.page.set(page);
            this.lastPage.set(response.meta.last_page);
            this.defaultPriceCurrency.set(response.default_price_currency ?? null);
            this.products.set(response.data);
        } catch {
            if (requestId !== this.requestId) return;
            this.products.set([]);
            this.notificationService.error('Не удалось загрузить товары категории');
        } finally {
            if (requestId === this.requestId) this.loading.set(false);
        }
    }

    isSelected(productId: number): boolean {
        return this.selectedIds().includes(productId);
    }

    canSelect(product: ProductIndex): boolean {
        return !this.inStockOnly() || (product.total_count ?? 0) > 0;
    }

    toggleProduct(product: ProductIndex): void {
        if (!this.canSelect(product)) return;


        if (!this.multiple()) {
            this.selectedProducts.set([product]);
            return;
        }

        const isRemoving: boolean = this.isSelected(product.id);

        this.selectedProducts.update((products) =>
            isRemoving ? products.filter((item) => item.id !== product.id) : [...products, product],
        );

        if (isRemoving && this.showSelected()) {
            this.products.update((products) => products.filter((item) => item.id !== product.id));
        }
    }

    async openProductEditor(productId: number, event: MouseEvent): Promise<void> {
        event.stopPropagation();

        const { ProductsEditorComponent } = await import(
            '../../../modules/products/products-editor/products-editor'
        );
        await this.popupService.open(
            'Редактирование товара',
            ProductsEditorComponent,
            { id: productId },
            'product-editor-dialog',
        );
    }

    onCancel(): void {
        this.popupService.resolve();
    }

    onConfirm(): void {
        this.popupService.resolve(this.selectedProducts());
    }
}
