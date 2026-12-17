import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import { OrderService } from '../../../../services/order.service';
import { OrdersListingComponent } from './orders-listing';

it('shows the creation date and loads newest orders first until the heading is clicked', async () => {
    const createdAt: string = '2026-12-17T10:30:00Z';
    const index = vi.fn().mockResolvedValue({
        data: [{ id: 2, number: 'ORD-2', created_at: createdAt, total_price: 0 }],
        meta: null,
    });

    TestBed.configureTestingModule({
        providers: [provideHttpClient(), { provide: OrderService, useValue: { index } }],
    });

    const fixture = TestBed.createComponent(OrdersListingComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const heading: HTMLElement | null = host.querySelector('th.active');
    const formattedDate: string = new Intl.DateTimeFormat('ru-RU', {
        dateStyle: 'short',
        timeStyle: 'short',
    }).format(new Date(createdAt));

    expect(index).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, sort: 'created_at', direction: 'desc' }),
    );
    expect(heading?.textContent?.trim()).toBe('Дата создания');
    expect(host.querySelector('tbody')?.textContent).toContain(formattedDate);

    heading!.click();
    await fixture.whenStable();

    expect(index).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, sort: 'created_at', direction: 'asc' }),
    );
});
