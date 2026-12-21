import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { expect, it, vi } from 'vitest';
import type { DashboardCountersResponse } from '../../models/responses/dashboard-counters.response';
import { DashboardCountersService } from '../../services/dashboard-counters.service';
import { PopupService } from '../../services/popup.service';
import { CheckoutComponent } from '../checkout/checkout';
import { CreatorComponent } from './creator';

it('renders current counters, opens checkout and links to installation bookings when allowed', () => {
    const updates = new Subject<DashboardCountersResponse>();
    const open = vi.fn();
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: DashboardCountersService, useValue: { watch: () => updates } },
            { provide: PopupService, useValue: { open } },
        ],
    });
    const fixture = TestBed.createComponent(CreatorComponent);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    updates.next({ data: { orders_in_initial_status: 2, unprocessed_installation_bookings: 3 } });
    fixture.detectChanges();

    expect(host.querySelector('button .counter')?.textContent?.trim()).toBe('2');
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/installation-bookings');
    expect(host.querySelector('a .counter')?.textContent?.trim()).toBe('3');
    host.querySelector('button')?.click();
    expect(open).toHaveBeenCalledWith('Оформление', CheckoutComponent);

    updates.next({
        data: { orders_in_initial_status: 0, unprocessed_installation_bookings: null },
    });
    fixture.detectChanges();

    expect(host.querySelector('button .counter')?.textContent?.trim()).toBe('0');
    expect(host.querySelector('a')).toBeNull();
});
