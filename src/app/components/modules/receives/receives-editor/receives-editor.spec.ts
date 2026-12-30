import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import type { ProductIndex } from '../../../../models/products/product-short.model';
import { AuthService } from '../../../../services/auth.service';
import { PriceService } from '../../../../services/price.service';
import { ReceiveService } from '../../../../services/receive.service';
import { StoreService } from '../../../../services/store.service';
import { ReceivesEditorComponent } from './receives-editor';

it.each([null, 1])(
    'shows photos first and hides SKUs in the receipt editor (ID %s)',
    async (receiveId: number | null) => {
        const preview: string = '/storage/receipt-thumb.webp';
        const sku: string = 'HIDDEN-SKU';
        const pictured: ProductIndex = {
            id: 2,
            title: 'Товар с фото',
            sku,
            description: '',
            display: true,
            picture: {
                id: 1,
                path: 'receipt.webp',
                preview: 'receipt-thumb.webp',
                url: '/storage/receipt.webp',
                preview_url: preview,
            },
            created_at: '',
            updated_at: '',
        };
        const withoutPicture: ProductIndex = {
            ...pictured,
            id: 3,
            title: 'Без фото',
            picture: null,
        };
        const show = vi.fn().mockResolvedValue({
            data: {
                store: null,
                supplier: null,
                payed: 0,
                products: [pictured, withoutPicture].map((product: ProductIndex) => ({
                    product,
                    count: 2,
                    purchase_price: 150,
                    new_value: null,
                })),
            },
        });
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                { provide: AuthService, useValue: { user: () => ({ id: 42 }) } },
                { provide: ReceiveService, useValue: { show } },
                {
                    provide: StoreService,
                    useValue: { index: vi.fn().mockResolvedValue({ data: [] }) },
                },
                {
                    provide: PriceService,
                    useValue: { index: vi.fn().mockResolvedValue({ data: [] }) },
                },
            ],
        });

        const fixture = TestBed.createComponent(ReceivesEditorComponent);
        fixture.componentRef.setInput('id', receiveId);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(host.querySelectorAll('.tabs > div')).toHaveLength(2);
        });
        const productsTab: HTMLElement = host.querySelectorAll<HTMLElement>('.tabs > div')[1];
        productsTab.click();
        if (receiveId === null) {
            fixture.componentInstance.onProductSelected(pictured);
            fixture.componentInstance.onProductSelected(withoutPicture);
            expect(show).not.toHaveBeenCalled();
        } else {
            expect(show).toHaveBeenCalledWith(receiveId);
        }
        fixture.detectChanges();

        expect(host.querySelector('thead th:first-child')?.textContent?.trim()).toBe('Фото');
        expect(
            host.querySelector('tbody tr:first-child td:first-child img')?.getAttribute('src'),
        ).toBe(preview);
        expect(
            host.querySelector('tbody tr:last-child td:first-child .product-picture'),
        ).not.toBeNull();
        expect(host.querySelector('tbody tr:last-child td:first-child img')).toBeNull();
        expect(host.querySelector('table')?.textContent).not.toContain(sku);

        host.querySelector<HTMLButtonElement>('tbody tr:first-child .remove-button')!.click();
        fixture.detectChanges();
        expect(host.querySelectorAll('tbody tr')).toHaveLength(1);
    },
);
