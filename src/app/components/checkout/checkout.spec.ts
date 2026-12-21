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
    const showSuccess = vi.fn();
    const closePopup = vi.fn();

    beforeEach(() => {
        create.mockClear();
        showError.mockClear();
        showSuccess.mockClear();
        closePopup.mockClear();
        TestBed.configureTestingModule({
            providers: [
                { provide: AuthService, useValue: { user: () => null } },
                {
                    provide: NotificationService,
                    useValue: { success: showSuccess, error: showError },
                },
                { provide: PopupService, useValue: { resolve: closePopup } },
                {
                    provide: OrderService,
                    useValue: {
                        create,
                        paymentOptions: async () => ({
                            data: [
                                { id: 1, title: 'Наличными' },
                                { id: 2, title: 'Картой' },
                            ],
                        }),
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

        const host: HTMLElement = fixture.nativeElement;
        const upperActions = host.querySelector('.checkout-inline-actions');
        const footerActions = host.querySelector('.checkout-actions');
        expect(upperActions?.nextElementSibling?.tagName).toBe('APP-ORDER-REPORTS');
        expect(upperActions?.querySelectorAll('button')).toHaveLength(2);
        expect(footerActions?.querySelectorAll('button')).toHaveLength(2);
        const submit = upperActions!.querySelector<HTMLButtonElement>('button.primary')!;
        expect(submit.disabled).toBe(false);
        submit.click();

        expect(showError).toHaveBeenCalledExactlyOnceWith('Добавьте хотя бы один товар');
        expect(create).not.toHaveBeenCalled();
    });

    it.each([
        ['2', 2],
        ['3', 3],
        ['', null],
    ])('sends checkout status 5 and saves the supplier selection %s', async (value, supplierId) => {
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
            expect.objectContaining({ status_id: 5, supplier_id: supplierId, payment_id: 1 }),
        );
        expect(create.mock.calls[0][0]).not.toHaveProperty('account_id');
    });

    it('notifies, resets the form and accepts the next sale in the same popup', async () => {
        const fixture = TestBed.createComponent(CheckoutComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const checkout = fixture.componentInstance;
        const product = { id: 5, title: 'Товар', total_count: 2 } as ProductIndex;
        checkout.products.set([product]);
        checkout.counts.set({ 5: 2 });
        checkout.amounts.set({ 5: 100 });
        checkout.paymentId.set(2);
        checkout.setSupplierId(3);

        await checkout.submit();

        expect(showSuccess).toHaveBeenCalledExactlyOnceWith('Заказ №TEST оформлен');
        expect(closePopup).not.toHaveBeenCalled();
        expect(checkout.products()).toEqual([]);
        expect(checkout.counts()).toEqual({});
        expect(checkout.amounts()).toEqual({});
        expect(checkout.paymentId()).toBe(1);
        expect(checkout.supplierId()).toBe(2);

        checkout.products.set([product]);
        await checkout.submit();

        expect(create).toHaveBeenCalledTimes(2);
        expect(create).toHaveBeenLastCalledWith(
            expect.objectContaining({
                payment_id: 1,
                supplier_id: 2,
                products: [expect.objectContaining({ product_id: 5, count: 1, amount: 0 })],
            }),
        );
        expect(checkout.products()).toEqual([]);
    });

    it('keeps entered values if the order is not saved', async () => {
        const fixture = TestBed.createComponent(CheckoutComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const checkout = fixture.componentInstance;
        checkout.products.set([{ id: 5, title: 'Товар', total_count: 2 } as ProductIndex]);
        checkout.amounts.set({ 5: 100 });
        checkout.setSupplierId(3);
        create.mockRejectedValueOnce(new Error('Request failed'));

        await checkout.submit();

        expect(showError).toHaveBeenCalledExactlyOnceWith('Не удалось оформить заказ');
        expect(showSuccess).not.toHaveBeenCalled();
        expect(checkout.products()).toHaveLength(1);
        expect(checkout.amounts()).toEqual({ 5: 100 });
        expect(checkout.supplierId()).toBe(3);
    });
});
