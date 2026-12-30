import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import type { OrderModel } from '../../../../models/order.model';
import { NotificationService } from '../../../../services/notification.service';
import { OrderService } from '../../../../services/order.service';
import { PopupService } from '../../../../services/popup.service';
import { ReportService } from '../../../../services/report.service';
import { OrderReportsComponent } from './order-reports';

describe('OrderReportsComponent', () => {
    it.each([true, false])('renders the appropriate column (todayOnly: %s)', async (todayOnly) => {
        const orders: OrderModel[] = [1, 2].map(
            (id) =>
                ({
                    id,
                    number: String(id),
                    created_at: new Date().toISOString(),
                    supplier: id === 1 ? { id, title: 'Контрагент заказа' } : null,
                    status: {
                        id: 5,
                        title: 'Оформлен через кассу',
                        position: 0,
                        created_at: '',
                        updated_at: '',
                    },
                    account: null,
                    contact_phone: null,
                    contact_email: null,
                    contact_first_name: null,
                    contact_last_name: null,
                    contact_middle_name: null,
                    comment: null,
                    products: [
                        {
                            id,
                            product: null,
                            title: 'Товар ' + id,
                            amount: 100,
                            count: 1,
                            total: 100,
                        },
                    ],
                    total_count: 1,
                    total_price: 100,
                    updated_at: '',
                }) satisfies OrderModel,
        );
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: OrderService,
                    useValue: {
                        index: vi.fn().mockResolvedValue({ data: orders, meta: { last_page: 1 } }),
                    },
                },
                { provide: ReportService, useValue: {} },
                { provide: PopupService, useValue: {} },
                { provide: NotificationService, useValue: {} },
            ],
        });
        const fixture = TestBed.createComponent(OrderReportsComponent);
        fixture.componentRef.setInput('todayOnly', todayOnly);
        fixture.detectChanges();
        await vi.waitFor(() => expect(fixture.componentInstance.loading()).toBe(false));
        await fixture.whenStable();
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;
        expect(element.querySelector('thead th:nth-child(5)')?.textContent?.trim()).toBe(
            todayOnly ? 'Контрагент' : 'Статус',
        );
        const values: string[] = Array.from(
            element.querySelectorAll('tbody tr td:nth-child(5)'),
            (cell) => cell.textContent?.trim() ?? '',
        );
        expect(values).toHaveLength(2);
        expect(values).toEqual(
            todayOnly
                ? expect.arrayContaining(['Контрагент заказа', '—'])
                : ['Оформлен через кассу', 'Оформлен через кассу'],
        );

        const checkbox = element.querySelector<HTMLInputElement>('.report-expand-all input');
        if (!todayOnly) {
            expect(checkbox).toBeNull();
            return;
        }

        expect(checkbox?.checked).toBe(false);
        element.querySelector<HTMLButtonElement>('.toggle-products')!.click();
        fixture.detectChanges();
        expect(checkbox?.indeterminate).toBe(true);
        expect(element.querySelectorAll('.report-product')).toHaveLength(1);

        checkbox!.click();
        fixture.detectChanges();
        expect(checkbox?.checked).toBe(true);
        expect(checkbox?.indeterminate).toBe(false);
        expect(element.querySelectorAll('.report-product')).toHaveLength(2);

        checkbox!.click();
        fixture.detectChanges();
        expect(element.querySelectorAll('.report-products-row')).toHaveLength(0);
    });
});
