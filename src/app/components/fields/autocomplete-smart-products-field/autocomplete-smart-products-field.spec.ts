import { OrdersProductsTabComponent } from '../../../modules/orders/orders-products-tab/orders-products-tab';
import { ReceivesEditorComponent } from '../../../modules/receives/receives-editor/receives-editor';
import { SettingService } from '../../../services/setting.service';
import { ReceiveService } from '../../../services/receive.service';
import { CategoriesService } from '../../../services/categories.service';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AutocompleteSmartProductsFieldComponent } from './autocomplete-smart-products-field';
import { ProductService } from '../../../services/product.service';
import { AuthService } from '../../../services/auth.service';
import { IconService } from '../../../services/icon.service';
import { PopupService } from '../../../services/popup.service';
import { ProductsListFieldComponent } from '../products-list-field/products-list-field';
import { PopupProductFieldComponent } from '../popup-product-field/popup-product-field';
import { By } from '@angular/platform-browser';

describe('Smart product search', () => {
    const search = vi.fn();
    const open = vi.fn();
    const product = { id: 1, title: 'Масло Shell', sku: 'AB-12', total_count: 3 };
    const response = {
        data: [product],
        meta: { total: 9, last_page: 1 },
        suggestions: {
            taps: [{ title: 'Shell', query: 'масло Shell', count: 3 }],
            queries: ['масло моторное'],
            categories: [{ id: 7, title: 'Моторные', count: 4 }],
        },
    };
    beforeEach(() => {
        vi.useFakeTimers();
        const storage = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => storage.set(key, value),
        });
        search.mockReset().mockResolvedValue(response);
        open.mockReset().mockResolvedValue([product]);
        TestBed.configureTestingModule({
            providers: [
                { provide: SettingService, useValue: { findByAlias: async () => null } },
                { provide: ReceiveService, useValue: {} },
                { provide: CategoriesService, useValue: { index: async () => ({ data: [] }) } },
                { provide: ProductService, useValue: { search } },
                { provide: AuthService, useValue: { user: () => ({ id: 42 }) } },
                { provide: IconService, useValue: { getContent: async () => '' } },
                { provide: PopupService, useValue: { open } },
            ],
        });
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('debounces input, ignores late responses and clears results', async () => {
        const fixture = TestBed.createComponent(AutocompleteSmartProductsFieldComponent);
        fixture.detectChanges();
        const field = fixture.componentInstance;
        let resolveOld!: (result: typeof response) => void;
        const old = new Promise<typeof response>((resolve) => (resolveOld = resolve));
        search.mockReturnValueOnce(old);
        field.refine('м');
        await vi.advanceTimersByTimeAsync(300);
        expect(search).not.toHaveBeenCalled();
        field.refine('ма');
        await vi.advanceTimersByTimeAsync(300);
        field.refine('мас');
        field.refine('масло');
        await vi.advanceTimersByTimeAsync(299);
        expect(search).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);
        resolveOld({ ...response, meta: { total: 100, last_page: 2 } });
        await vi.advanceTimersByTimeAsync(0);
        expect(field.total()).toBe(9);
        field.clearSelection();
        expect(field.items()).toEqual([]);
        expect(field.suggestions()).toBeUndefined();
    });

    it('refines and forwards the query, stock and category to the catalog', async () => {
        const fixture = TestBed.createComponent(ProductsListFieldComponent);
        fixture.componentRef.setInput('inStockOnly', true);
        fixture.componentRef.setInput('showCategories', true);
        const selected = vi.fn();
        fixture.componentInstance.productSelected.subscribe(selected);
        fixture.detectChanges();
        const field: AutocompleteSmartProductsFieldComponent = fixture.debugElement.query(
            By.directive(AutocompleteSmartProductsFieldComponent),
        ).componentInstance;
        const refresh = async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(300);
            fixture.detectChanges();
        };
        field.refine('масло');
        await refresh();
        fixture.nativeElement.querySelector('.chip').click();
        await refresh();
        fixture.nativeElement.querySelector('aside .row').click();
        await refresh();
        expect(search).toHaveBeenLastCalledWith('масло Shell', {
            categories: [7],
            in_stock_only: true,
            per_page: 5,
        });
        fixture.nativeElement.querySelector('.all').click();
        await refresh();
        expect(open).toHaveBeenCalledWith(
            'Выбор товаров',
            PopupProductFieldComponent,
            {
                multiple: true,
                inStockOnly: true,
                smartSearch: 'масло Shell',
                categoryId: 7,
            },
            'product-picker-dialog',
        );
        expect(selected).toHaveBeenCalledWith(product);
    });

    it('hides category suggestions when showCategories is false', async () => {
        const fixture = TestBed.createComponent(AutocompleteSmartProductsFieldComponent);
        fixture.componentRef.setInput('showCategories', false);
        fixture.componentRef.setInput('showQueries', true);
        fixture.detectChanges();
        fixture.componentInstance.refine('масло');
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        expect(host.textContent).not.toContain('Найти в категории');
        expect(host.querySelector('aside')).not.toBeNull();
    });

    it('selects by keyboard, saves history and removes entries', async () => {
        const fixture = TestBed.createComponent(ProductsListFieldComponent);
        const selected = vi.fn();
        fixture.componentInstance.productSelected.subscribe(selected);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const input = host.querySelector('input')!;
        input.value = 'масло';
        input.dispatchEvent(new Event('input'));
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();
        expect(host.querySelector('mark')?.textContent).toBe('Масло');
        for (const key of ['ArrowDown', 'ArrowUp', 'Escape'])
            input.dispatchEvent(new KeyboardEvent('keydown', { key }));
        fixture.detectChanges();
        expect(host.querySelector('.autocomplete-menu')).toBeNull();
        input.click();
        fixture.detectChanges();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        fixture.detectChanges();
        expect(selected).toHaveBeenCalledExactlyOnceWith(product);
        input.click();
        fixture.detectChanges();
        expect(host.querySelector('[data-option]')?.textContent).toContain('масло');
        host.querySelector<HTMLButtonElement>('[aria-label="Удалить из истории"]')!.click();
        expect(localStorage.getItem('smart-products:v1:42')).toBe('[]');
    });

    it('adds a product to orders and receives through the shared field', async () => {
        const order = TestBed.createComponent(OrdersProductsTabComponent);
        order.componentRef.setInput('products', []);
        const receive = TestBed.createComponent(ReceivesEditorComponent);
        receive.componentInstance.tab.set('products');
        for (const fixture of [order, receive]) {
            fixture.detectChanges();
            const field: AutocompleteSmartProductsFieldComponent = fixture.debugElement.query(
                By.directive(AutocompleteSmartProductsFieldComponent),
            ).componentInstance;
            field.refine('масло', { id: 7, title: 'Моторные', count: 4 });
        field.onRefine({ query: 'масло Shell' });
        expect(field.category()?.id).toBe(7);
        field.refine('масло');
            await vi.advanceTimersByTimeAsync(300);
            fixture.detectChanges();
            fixture.nativeElement.querySelector('.product').click();
            expect(fixture.componentInstance.products()).toEqual([product]);
            expect(fixture.componentInstance.counts()[1]).toBe(1);
        }
    });

    it('uses the search endpoint for a category without search text and asks for prices', async () => {
        const fixture = TestBed.createComponent(PopupProductFieldComponent);
        fixture.componentInstance.categoryId.set(7);
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        expect(search).toHaveBeenCalledWith(
            '',
            expect.objectContaining({ categories: [7], include_default_price: true }),
        );
    });

    it('loads the catalog without a category and preserves multiple selections across pages', async () => {
        const fixture = TestBed.createComponent(PopupProductFieldComponent);
        fixture.componentRef.setInput('smartSearch', 'масло');
        search.mockResolvedValueOnce({ ...response, meta: { last_page: 2, total: 101 } });
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        const popup = fixture.componentInstance;
        expect(search).toHaveBeenCalledWith(
            'масло',
            expect.objectContaining({ categories: undefined, page: 1 }),
        );
        popup.toggleProduct(popup.products()[0]);
        search.mockResolvedValueOnce({ ...response, data: [{ ...product, id: 2 }] });
        await popup.loadProducts(2);
        popup.toggleProduct(popup.products()[0]);
        expect(popup.selectedIds()).toEqual([1, 2]);
    });
});
