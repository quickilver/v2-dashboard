import { OrdersProductsTabComponent } from '../../modules/orders/orders-products-tab/orders-products-tab';
import { ReceivesEditorComponent } from '../../modules/receives/receives-editor/receives-editor';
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
    const index = vi.fn();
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
        index.mockReset().mockResolvedValue(response);
        open.mockReset().mockResolvedValue([product]);
        TestBed.configureTestingModule({
            providers: [
                { provide: SettingService, useValue: { findByAlias: async () => null } },
                { provide: ReceiveService, useValue: {} },
                { provide: CategoriesService, useValue: { index: async () => ({ data: [] }) } },
                { provide: ProductService, useValue: { index } },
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
        index.mockReturnValueOnce(old);
        field.refine('м');
        await vi.advanceTimersByTimeAsync(300);
        expect(index).not.toHaveBeenCalled();
        field.refine('ма');
        await vi.advanceTimersByTimeAsync(300);
        field.refine('мас');
        field.refine('масло');
        await vi.advanceTimersByTimeAsync(299);
        expect(index).toHaveBeenCalledTimes(1);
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
        expect(index).toHaveBeenLastCalledWith({
            smart_search: 'масло Shell',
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
        expect(host.querySelector('.product')?.textContent).not.toContain('AB-12');
        expect(host.querySelector('.edit-product-button')).toBeNull();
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

    it('toggles multiple search results without replacing the query or existing quantities', async () => {
        const fixture = TestBed.createComponent(OrdersProductsTabComponent);
        const first = product;
        const second = { ...product, id: 2, title: 'Масло второе' };
        const third = { ...product, id: 3, title: 'Масло третье' };
        fixture.componentRef.setInput('products', [first]);
        fixture.componentRef.setInput('counts', { [first.id]: 4 });
        index.mockResolvedValueOnce({ ...response, data: [first, second, third] });
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        const input = host.querySelector<HTMLInputElement>('.search-input input')!;
        input.value = 'AB-12';
        input.dispatchEvent(new Event('input'));
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();

        const checkboxes = (): HTMLInputElement[] =>
            Array.from(host.querySelectorAll<HTMLInputElement>('.product-row > input:first-child'));
        expect(checkboxes().map(({ checked }) => checked)).toEqual([true, false, false]);
        checkboxes()[1].click();
        fixture.detectChanges();
        checkboxes()[2].click();
        fixture.detectChanges();
        expect(checkboxes().map(({ checked }) => checked)).toEqual([true, true, true]);
        expect(fixture.componentInstance.products()).toEqual([first, second, third]);
        expect(fixture.componentInstance.counts()[first.id]).toBe(4);

        checkboxes()[1].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.products()).toEqual([first, third]);
        expect(checkboxes().map(({ checked }) => checked)).toEqual([true, false, true]);
        expect(input.value).toBe('AB-12');
        expect(index).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ smart_search: 'AB-12' }));

        host.querySelectorAll<HTMLButtonElement>('.product-row .product')[1].click();
        fixture.detectChanges();
        expect(host.querySelector('.autocomplete-menu')).toBeNull();
        expect(fixture.componentInstance.products()).toEqual([first, third, second]);

        index.mockResolvedValueOnce({ ...response, data: [first, second, third] });
        input.value = 'AB-12';
        input.dispatchEvent(new Event('input'));
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        fixture.detectChanges();
        expect(host.querySelector('.autocomplete-menu')).toBeNull();
        expect(fixture.componentInstance.products()).toEqual([first, third, second]);
        expect(fixture.componentInstance.counts()[first.id]).toBe(4);
    });
    it('shows product photo, ID below the name, and the configured price without kopecks', async () => {
        const fixture = TestBed.createComponent(PopupProductFieldComponent);
        fixture.componentRef.setInput('smartSearch', 'масло');
        index.mockResolvedValueOnce({ ...response, data: [
            { ...product, picture: { preview_url: '/storage/preview.webp' }, order_price: { amount: 1250.75, currency: 'RUB' } },
            { ...product, id: 2, order_price: null },
        ] });
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        fixture.detectChanges();

        const host = fixture.nativeElement as HTMLElement;
        expect(index).toHaveBeenCalledWith(expect.objectContaining({ include_order_price: true }));
        expect(host.querySelector('th.col-photo')?.textContent?.trim()).toBe('Фото');
        expect(host.querySelector('th.col-price')?.textContent?.trim()).toBe('Цена');
        expect(host.querySelector('.product-photo')?.getAttribute('src')).toBe('/storage/preview.webp');
        expect(host.querySelector('.product-id')?.parentElement?.textContent).toContain('Масло Shell');
        expect(host.querySelector('.product-id')?.textContent).toContain('ID: 1');
        const prices = host.querySelectorAll('td.col-price');
        expect(prices[0].textContent?.replace(/\s/g, '')).toBe('1251₽');
        expect(prices[0].textContent).toContain('₽');
        expect(prices[1].textContent?.trim()).toBe('—');
    });

    it('opens the product editor from the last column without toggling selection', async () => {
        const fixture = TestBed.createComponent(PopupProductFieldComponent);
        const popup = fixture.componentInstance;
        fixture.componentRef.setInput('smartSearch', 'масло');
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        popup.toggleProduct(popup.products()[0]);
        fixture.detectChanges();

        const host = fixture.nativeElement as HTMLElement;
        expect(host.querySelector('tbody .product-title-button')).toBeNull();
        host.querySelector<HTMLButtonElement>('tbody td:last-child .edit-product-button')!.click();
        await vi.dynamicImportSettled();

        const { ProductsEditorComponent } = await import('../../modules/products/products-editor/products-editor');
        expect(open).toHaveBeenCalledExactlyOnceWith(
            'Редактирование товара', ProductsEditorComponent, { id: 1 }, 'with-tabs',
        );
        expect(popup.selectedIds()).toEqual([1]);
    });

    it('edits cash products from search and table without adding an item or showing its SKU', async () => {
        const fixture = TestBed.createComponent(OrdersProductsTabComponent);
        const row = { ...product, picture: { preview_url: '/storage/preview.webp' } };
        fixture.componentRef.setInput('products', [row]);
        fixture.componentRef.setInput('editableProducts', true);
        fixture.componentRef.setInput('showProductPicture', true);
        fixture.detectChanges();

        const host = fixture.nativeElement as HTMLElement;
        const field: AutocompleteSmartProductsFieldComponent = fixture.debugElement.query(
            By.directive(AutocompleteSmartProductsFieldComponent),
        ).componentInstance;
        field.refine('AB-12');
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();

        expect(index).toHaveBeenLastCalledWith(expect.objectContaining({ smart_search: 'AB-12' }));
        expect(host.querySelector('.autocomplete-menu')?.textContent).not.toContain('AB-12');
        expect(host.querySelector('.products-table')?.textContent).not.toContain('AB-12');
        const editButtons: NodeListOf<HTMLButtonElement> = host.querySelectorAll('.edit-product-button');
        expect(editButtons).toHaveLength(2);
        for (const button of editButtons) {
            button.click();
            await vi.dynamicImportSettled();
        }
        expect(fixture.componentInstance.products()).toEqual([row]);
        expect(field.value()).toBeNull();
        expect(field.search()).toBe('AB-12');

        host.querySelector<HTMLButtonElement>('.product-title-button')!.click();
        await vi.dynamicImportSettled();
        host.querySelector<HTMLButtonElement>('.product-picture-button')!.click();
        await vi.dynamicImportSettled();

        const { ProductsEditorComponent } = await import('../../modules/products/products-editor/products-editor');
        expect(open).toHaveBeenCalledTimes(4);
        for (const call of open.mock.calls) {
            expect(call).toEqual(['Редактирование товара', ProductsEditorComponent, { id: 1 }, 'with-tabs']);
        }
    });

    it('loads the catalog without a category and preserves multiple selections across pages', async () => {
        const fixture = TestBed.createComponent(PopupProductFieldComponent);
        fixture.componentRef.setInput('smartSearch', 'масло');
        index.mockResolvedValueOnce({ ...response, meta: { last_page: 2, total: 101 } });
        fixture.detectChanges();
        await vi.advanceTimersByTimeAsync(0);
        const popup = fixture.componentInstance;
        expect(index).toHaveBeenCalledWith(
            expect.objectContaining({ smart_search: 'масло', categories: undefined, page: 1 }),
        );
        popup.toggleProduct(popup.products()[0]);
        index.mockResolvedValueOnce({ ...response, data: [{ ...product, id: 2 }] });
        await popup.loadProducts(2);
        popup.toggleProduct(popup.products()[0]);
        expect(popup.selectedIds()).toEqual([1, 2]);
    });
});
