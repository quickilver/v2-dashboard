import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { NavigationItem } from '../../models/navigation-item.model';
import { IconService } from '../../services/icon.service';
import { OrderService } from '../../services/order.service';
import { QuickActionsService } from '../../services/quick-actions.service';
import { QuickActionsComponent } from './quick-actions';

@Component({ template: '' })
class EmptyPage {}

describe('QuickActionsComponent', () => {
    const index = vi.fn();
    const available: NavigationItem[] = [
        { route: '/settings', title: 'Настройки' },
        {
            route: '/catalog',
            title: 'Каталог',
            children: [
                { route: '/catalog/categories', title: 'Категории' },
                { route: '/catalog/products', title: 'Товары' },
            ],
        },
        { route: '/orders', title: 'Заказы' },
        { route: '/parser', title: 'Парсер' },
    ];

    beforeEach(() => {
        index.mockReset().mockResolvedValue({ meta: { total: 23 }, data: [] });
        TestBed.configureTestingModule({
            providers: [
                provideRouter(
                    [
                        'catalog/products',
                        'catalog/categories',
                        'catalog/attributes',
                        'orders',
                        'settings',
                    ].map((path) => ({ path, component: EmptyPage })),
                ),
                { provide: IconService, useValue: { getContent: async () => '' } },
                { provide: OrderService, useValue: { index } },
            ],
        });
    });

    it('renders only permitted, registered links in reference order, with actual order count and settings last', async () => {
        const fixture = TestBed.createComponent(QuickActionsComponent);
        fixture.componentRef.setInput('items', available);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        host.querySelector<HTMLButtonElement>('.quick-actions-toggle')!.click();
        await Promise.resolve();
        fixture.detectChanges();
        const links: HTMLElement[] = Array.from(host.querySelectorAll('a.quick-action-link'));
        expect(links.map((link) => link.getAttribute('href'))).toEqual([
            '/catalog/products',
            '/catalog/categories',
            '/orders',
            '/settings',
        ]);
        expect(host.querySelector('.quick-badge')?.textContent?.trim()).toBe('23');
        expect(index).toHaveBeenCalledWith({ page: 1, per_page: 1 });
        expect(host.querySelector('dialog')).toBeNull();

        document.body.click();
        fixture.detectChanges();
        expect(host.querySelector('.quick-actions-links')).toBeNull();
    });

    it('allows Ctrl+K, Escape and existing contextual action shortcuts without fetching unauthorized orders', () => {
        const fixture = TestBed.createComponent(QuickActionsComponent);
        fixture.componentRef.setInput('items', [{ route: '/settings', title: 'Настройки' }]);
        const run = vi.fn();
        TestBed.inject(QuickActionsService).actions.set([
            { title: 'Создать', icon: 'add', key: 'n', run },
        ]);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true }),
        );
        fixture.detectChanges();
        expect(host.querySelector('.quick-actions-links')).not.toBeNull();
        expect(index).not.toHaveBeenCalled();
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', cancelable: true }));
        fixture.detectChanges();
        expect(run).toHaveBeenCalledTimes(1);
        expect(host.querySelector('.quick-actions-links')).toBeNull();

        window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'k', metaKey: true, cancelable: true }),
        );
        fixture.detectChanges();
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
        fixture.detectChanges();
        expect(host.querySelector('.quick-actions-links')).toBeNull();
    });

    it('opens from the collapsed sidebar and closes on collapse', () => {
        const fixture = TestBed.createComponent(QuickActionsComponent);
        fixture.componentRef.setInput('items', available);
        fixture.componentRef.setInput('compact', true);
        fixture.componentInstance.expandSidebar.subscribe(() =>
            fixture.componentRef.setInput('compact', false),
        );
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        host.querySelector<HTMLButtonElement>('.quick-actions-toggle')!.click();
        fixture.detectChanges();
        expect(host.querySelector('.quick-actions-links')).not.toBeNull();
        fixture.componentRef.setInput('compact', true);
        fixture.detectChanges();
        expect(host.querySelector('.quick-actions-links')).toBeNull();
    });
});
