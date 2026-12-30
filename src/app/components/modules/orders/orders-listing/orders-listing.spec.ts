import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OrderService } from '../../../../services/order.service';
import { OrdersListingComponent } from './orders-listing';

beforeEach(() => {
    const values: Map<string, string> = new Map<string, string>();
    vi.stubGlobal('localStorage', {
        getItem: (key: string): string | null => values.get(key) ?? null,
        setItem: (key: string, value: string): void => { values.set(key, value); },
        removeItem: (key: string): void => { values.delete(key); },
    });
});

afterEach(() => vi.unstubAllGlobals());


it('shows the creation date and loads newest orders first until the heading is clicked', async () => {
    const createdAt: string = '2026-12-17T10:30:00Z';
    const index = vi.fn().mockResolvedValue({
        data: [{ id: 2, number: 'ORD-2', created_at: createdAt, total_price: 0 }],
        meta: null,
    });

    TestBed.configureTestingModule({
        providers: [provideHttpClient(), { provide: OrderService, useValue: { index, statusOptions: vi.fn().mockResolvedValue({ data: [] }) } }],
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

it('hides checkout orders on entry and combines status and checkout filters', async () => {
    const index = vi.fn().mockResolvedValue({ data: [], meta: null });
    const statusOptions = vi.fn().mockResolvedValue({
        data: [
            { id: 2, title: 'Ожидает подтверждения' },
            { id: 8, title: 'Оформлен через кассу' },
        ],
    });
    TestBed.configureTestingModule({
        providers: [provideHttpClient(), { provide: OrderService, useValue: { index, statusOptions } }],
    });

    const fixture = TestBed.createComponent(OrdersListingComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const checkbox: HTMLInputElement = host.querySelector('app-orders-filters input[type=checkbox]')!;
    const select: HTMLSelectElement = host.querySelector('app-orders-filters select')!;
    expect(checkbox.checked).toBe(true);
    expect(index).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, exclude_status_id: 8 }));
    expect(select.querySelector('option[value="8"]')).toBeNull();

    await fixture.componentInstance.onPageChange(3);
    select.value = '2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(index).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, status_id: 2, exclude_status_id: 8 }),
    );

    checkbox.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(index).toHaveBeenLastCalledWith(
        expect.objectContaining({ status_id: 2, exclude_status_id: undefined }),
    );
    select.value = '8';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(index).toHaveBeenLastCalledWith(expect.objectContaining({ status_id: 8 }));

    checkbox.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(index).toHaveBeenLastCalledWith(
        expect.objectContaining({ status_id: null, exclude_status_id: 8 }),
    );
});

it('shows the first order position by ID and the remaining number of positions', async () => {
    const storageKey: string = 'listing_columns:orders';
    const migrationKey: string = storageKey + ':added:products';
    localStorage.setItem(storageKey, JSON.stringify(['number', 'total_price']));
    localStorage.removeItem(migrationKey);
    const index = vi.fn().mockResolvedValue({
        data: [
            { id: 1, number: 'MULTI', total_price: 0, products: [
                { id: 8, title: 'Вторая позиция', count: 10 },
                { id: 5, title: 'Первая позиция', count: 3 },
                { id: 9, title: 'Третья позиция', count: 2 },
            ] },
            { id: 2, number: 'SINGLE', total_price: 0, products: [
                { id: 12, title: 'Один товар', count: 7 },
            ] },
            { id: 3, number: 'EMPTY', total_price: 0, products: [] },
        ],
        meta: null,
    });

    try {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), { provide: OrderService, useValue: { index, statusOptions: vi.fn().mockResolvedValue({ data: [] }) } }],
        });
        const fixture = TestBed.createComponent(OrdersListingComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        const headings: string[] = Array.from(host.querySelectorAll('th'), (cell) => cell.textContent!.trim());
        const productsIndex: number = headings.indexOf('Товары');
        expect(productsIndex).toBeGreaterThanOrEqual(0);
        const cells: string[] = Array.from(host.querySelectorAll('tbody tr'), (row) =>
            row.querySelectorAll('td')[productsIndex]?.textContent?.trim() ?? '',
        );
        expect(cells[0].replace(/\s+/g, ' ')).toContain('Первая позиция');
        expect(cells[1]).toBe('Один товар');
        expect(cells[2]).toBe('—');
        expect(Array.from(host.querySelectorAll('.order-product-title'), (span) => span.textContent?.trim()))
            .toEqual(['Первая позиция', 'Один товар', '—']);
        const badges: HTMLElement[] = Array.from(host.querySelectorAll('.order-products-more'));
        expect(badges.map((badge) => badge.textContent?.trim())).toEqual(['+ ещё 2']);
        const openOrder = vi.spyOn(fixture.componentInstance, 'onRowClick').mockImplementation(() => {});
        badges[0].click();
        expect(openOrder).toHaveBeenCalledTimes(1);
        expect(openOrder).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
        expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual(['number', 'total_price', 'products']);
    } finally {
        localStorage.removeItem(storageKey);
        localStorage.removeItem(migrationKey);
    }
});
