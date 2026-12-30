import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import { AuthService } from '../../../../services/auth.service';
import { OrderService } from '../../../../services/order.service';
import { SettingService } from '../../../../services/setting.service';
import { StatusService } from '../../../../services/status.service';
import { OrdersEditorComponent } from './orders-editor';

it('shows the product thumbnail first and hides the SKU in an existing order', async () => {
    const preview: string = '/storage/order-product-preview.webp';
    const sku: string = 'HIDDEN-SKU';
    const show = vi.fn().mockResolvedValue({
        data: {
            id: 1,
            number: 'ORD-1',
            created_at: '2026-12-22T00:00:00Z',
            products: [
                {
                    product: {
                        id: 2,
                        title: 'Товар с фото',
                        sku,
                        picture: { preview_url: preview },
                    },
                    count: 2,
                    amount: 150,
                },
                { product: { id: 3, title: 'Товар без фото', sku }, count: 1, amount: 50 },
            ],
        },
    });
    TestBed.configureTestingModule({
        providers: [
            provideHttpClient(),
            { provide: AuthService, useValue: { user: () => ({ id: 42 }) } },
            {
                provide: OrderService,
                useValue: {
                    show,
                    supplierOptions: vi.fn().mockResolvedValue([]),
                    paymentOptions: vi.fn().mockResolvedValue({ data: [] }),
                    deliveryOptions: vi.fn().mockResolvedValue({ data: [] }),
                },
            },
            {
                provide: StatusService,
                useValue: { index: vi.fn().mockResolvedValue({ data: [] }) },
            },
            { provide: SettingService, useValue: { findByAlias: vi.fn().mockResolvedValue(null) } },
        ],
    });

    const fixture = TestBed.createComponent(OrdersEditorComponent);
    fixture.componentRef.setInput('id', 1);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll('.tabs > div')).toHaveLength(3);
    });
    const productsTab: HTMLElement = host.querySelectorAll<HTMLElement>('.tabs > div')[2];
    productsTab.click();
    fixture.detectChanges();

    expect(show).toHaveBeenCalledWith(1);
    expect(host.querySelector('thead th:first-child')?.textContent?.trim()).toBe('Фото');
    expect(host.querySelector('tbody tr:first-child td:first-child img')?.getAttribute('src')).toBe(
        preview,
    );
    expect(
        host.querySelector('tbody tr:last-child td:first-child .product-picture'),
    ).not.toBeNull();
    expect(host.querySelector('.products-table')?.textContent).not.toContain(sku);
    expect(host.querySelector('tfoot')?.textContent).toContain('350 ₽');
});
