import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { NavigationItem } from '../../models/navigation-item.model';
import { IconService } from '../../services/icon.service';
import { PopupService } from '../../services/popup.service';
import { ProductsEditorComponent } from '../../modules/products/products-editor/products-editor';
import { AccountsEditorComponent } from '../../modules/accounts/accounts-editor/accounts-editor';
import { FileManagerInitComponent } from '../file-manager/file-manager-init/file-manager-init';
import { QuickActionsService } from '../../services/quick-actions.service';
import { QuickActionsComponent } from './quick-actions';

@Component({ template: '' })
class EmptyPage {}

describe('QuickActionsComponent', () => {
    const open = vi.fn();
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
        { route: '/accounts', title: 'Клиенты' },
        { route: '/parser', title: 'Парсер' },
    ];

    beforeEach(() => {
        open.mockReset().mockResolvedValue(undefined);
        TestBed.configureTestingModule({
            providers: [
                provideRouter(
                    [
                        'catalog/products',
                        'catalog/categories',
                        'catalog/attributes',
                        'orders',
                        'accounts',
                        'settings',
                    ].map((path) => ({ path, component: EmptyPage })),
                ),
                { provide: IconService, useValue: { getContent: async () => '' } },
                { provide: PopupService, useValue: { open } },
            ],
        });
    });

    it('renders the requested actions in order, opens editors and file manager without navigation', async () => {
        const fixture = TestBed.createComponent(QuickActionsComponent);
        fixture.componentRef.setInput('items', available);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const service = TestBed.inject(QuickActionsService);
        const closed: string[] = [];
        const subscription = service.creationClosed.subscribe((route) => closed.push(route));
        const showMenu = () => {
            host.querySelector<HTMLButtonElement>('.quick-actions-toggle')!.click();
            fixture.detectChanges();
        };
        const items = () => [...host.querySelectorAll<HTMLElement>('.quick-action-link')];
        showMenu();
        expect(items().map((item) => item.textContent?.trim())).toEqual([
            'Создать товар', 'Создать заказ', 'Создать клиента', 'Файл-менеджер', 'Настройки',
        ]);
        expect(items()[4].getAttribute('href')).toBe('/settings');
        (items()[0] as HTMLButtonElement).click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(open).toHaveBeenLastCalledWith('Создание товара', ProductsEditorComponent, {}, 'product-editor-dialog');
        expect(closed).toEqual(['/catalog/products']);

        showMenu();
        await fixture.componentInstance['openCreate']('/orders');
        fixture.detectChanges();
        expect(open).toHaveBeenLastCalledWith('Создание заказа', expect.any(Function), {}, 'order-editor-dialog');
        expect(closed).toEqual(['/catalog/products', '/orders']);

        showMenu();
        (items()[2] as HTMLButtonElement).click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(open).toHaveBeenLastCalledWith('Создание клиента', AccountsEditorComponent, {});
        expect(closed).toEqual(['/catalog/products', '/orders', '/accounts']);

        showMenu();
        (items()[3] as HTMLButtonElement).click();
        fixture.detectChanges();
        expect(open).toHaveBeenLastCalledWith('Файловый менеджер', FileManagerInitComponent, { selectable: false }, 'file-manager-dialog');

        showMenu();
        document.body.click();
        fixture.detectChanges();
        expect(host.querySelector('.quick-actions-links')).toBeNull();
        subscription.unsubscribe();
    });

    it('keeps keyboard shortcuts and hides unauthorized actions', () => {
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
        expect([...host.querySelectorAll<HTMLElement>('.quick-action-link')].map((item) => item.textContent?.trim())).toEqual(['Файл-менеджер','Настройки']);
        expect(open).not.toHaveBeenCalled();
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
