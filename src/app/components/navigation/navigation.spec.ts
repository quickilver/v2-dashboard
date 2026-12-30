import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { DashboardCountersService } from '../../services/dashboard-counters.service';
import { ModuleService } from '../../services/module.service';
import { CreatorComponent } from '../creator/creator';
import { NavigationComponent } from './navigation';

it('shares the cash counter with the orders menu and keeps the submenu usable', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: ModuleService,
                    useValue: {
                        available: async () => ({
                            data: [
                                {
                                    title: 'Заказы',
                                    path: '/orders/',
                                    children: [{ title: 'Статусы', path: '/orders/statuses/' }],
                                },
                                { title: 'Клиенты', path: '/accounts/' },
                            ],
                        }),
                    },
                },
            ],
        });

        const creator = TestBed.createComponent(CreatorComponent);
        const navigation = TestBed.createComponent(NavigationComponent);
        creator.detectChanges();
        navigation.detectChanges();
        await Promise.resolve();
        navigation.detectChanges();

        const creatorHost: HTMLElement = creator.nativeElement;
        const navHost: HTMLElement = navigation.nativeElement;
        const http: HttpTestingController = TestBed.inject(HttpTestingController);
        const counters: DashboardCountersService = TestBed.inject(DashboardCountersService);
        const url: string = environment.apiUrl + '/dashboard/counters';

        expect(navHost.querySelector('.order-counter')).toBeNull();

        vi.advanceTimersByTime(0);
        http.expectOne(url).flush({
            data: { orders_in_initial_status: 4, unprocessed_installation_bookings: null },
        });
        creator.detectChanges();
        navigation.detectChanges();

        expect(creatorHost.querySelector('button .counter')?.textContent?.trim()).toBe('4');
        expect(navHost.querySelector('.order-counter')?.textContent?.trim()).toBe('4');
        expect(navHost.querySelectorAll('.order-counter')).toHaveLength(1);
        expect(navHost.querySelector('.order-counter')?.closest('a')?.getAttribute('href')).toBe('/orders');

        navHost.querySelector<HTMLButtonElement>('.nav-toggle')?.click();
        navigation.detectChanges();
        expect(navHost.querySelector('.sub-nav-link')?.textContent?.trim()).toBe('Статусы');

        counters.refresh();
        http.expectOne(url).flush({
            data: { orders_in_initial_status: 0, unprocessed_installation_bookings: null },
        });
        creator.detectChanges();
        navigation.detectChanges();
        expect(creatorHost.querySelector('button .counter')?.textContent?.trim()).toBe('0');
        expect(navHost.querySelector('.order-counter')?.textContent?.trim()).toBe('0');

        vi.advanceTimersByTime(30_000);
        http.expectOne(url).flush({
            data: { orders_in_initial_status: null, unprocessed_installation_bookings: null },
        });
        creator.detectChanges();
        navigation.detectChanges();
        expect(creatorHost.querySelector('button .counter')).toBeNull();
        expect(navHost.querySelector('.order-counter')).toBeNull();
        http.verify();

        creator.destroy();
        navigation.destroy();
    } finally {
        vi.useRealTimers();
    }
});
