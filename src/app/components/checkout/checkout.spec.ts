import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductIndex } from '../../models/products/product-short.model';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { OrderService } from '../../services/order.service';
import { PopupService } from '../../services/popup.service';
import { OrdersProductsTabComponent } from '../modules/orders/orders-products-tab/orders-products-tab';
import { OrderReportsComponent } from '../modules/reports/order-reports/order-reports';
import { CheckoutComponent } from './checkout';

describe('Checkout', () => {
    const create = vi.fn().mockResolvedValue({ data: { number: 'TEST' } });

    const showError = vi.fn();

    beforeEach(() => {
        create.mockClear();
        showError.mockClear();
        TestBed.configureTestingModule({
            providers: [
                { provide: AuthService, useValue: { user: () => null } },
                { provide: NotificationService, useValue: { success: vi.fn(), error: showError } },
                { provide: PopupService, useValue: { resolve: vi.fn() } },
                {
                    provide: OrderService,
                    useValue: {
                        create,
                        paymentOptions: async () => ({ data: [{ id: 1, title: 'Наличными' }] }),
                        supplierOptions: async () => [
                            { id: 1, title: 'Возврат покупателя (Фрунзе 240)' },
                            { id: 2, title: 'Покупатель (фрунзе 240)' },
                            { id: 3, title: 'Другой контрагент' },
                        ],
                    },
                },
            ],
        }).overrideComponent(CheckoutComponent, {
            remove: { imports: [OrdersProductsTabComponent, OrderReportsComponent] },
            add: { schemas: [NO_ERRORS_SCHEMA] },
        });
    });

    it('notifies on clicking checkout without products and does not create an order', async () => {
        const fixture = TestBed.createComponent(CheckoutComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const submit: HTMLButtonElement =
            fixture.nativeElement.querySelector('.checkout-actions button.primary');
        expect(submit.disabled).toBe(false);
        submit.click();

        expect(showError).toHaveBeenCalledExactlyOnceWith('Добавьте хотя бы один товар');
        expect(create).not.toHaveBeenCalled();
    });

    it.each([['2', 2], ['3', 3], ['', null]])(
        'displays the default and saves the selection %s',
        async (value, supplierId) => {
            const fixture = TestBed.createComponent(CheckoutComponent);
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();
            const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
            expect(select.value).toBe('2');
            select.value = value;
            select.dispatchEvent(new Event('change'));
            fixture.componentInstance.products.set([
                { id: 5, title: 'Товар', total_count: 2 } as ProductIndex,
            ]);
            await fixture.componentInstance.submit();
            expect(create).toHaveBeenCalledWith(
                expect.objectContaining({ supplier_id: supplierId, payment_id: 1 }),
            );
            expect(create.mock.calls[0][0]).not.toHaveProperty('account_id');
        },
    );
});
