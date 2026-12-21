import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { InstallationBooking } from '../../models/installation-bookings/installation-booking.model';
import type { InstallationBookingsIndexResponse } from '../../models/installation-bookings/installation-bookings-index.response';
import { IconService } from '../../services/icon.service';
import { InstallationBookingService } from '../../services/installation-booking.service';
import { NotificationService } from '../../services/notification.service';
import { InstallationBookingsPage } from './installation-bookings';

it('allows retrying a failed update and marks the row only after a successful response', async () => {
    const booking: InstallationBooking = {
        id: 7,
        order_id: null,
        full_name: 'Тестовый клиент',
        phone: '+79991234567',
        car_info: 'Toyota',
        processed: false,
        created_at: '2026-12-21T00:00:00Z',
        updated_at: '2026-12-21T00:00:00Z',
    };

    const response: InstallationBookingsIndexResponse = {
        data: [booking],
        meta: { current_page: 1, from: 1, last_page: 1, per_page: 50, to: 1, total: 1, links: [] },
    };
    const markProcessed = vi
        .fn()
        .mockRejectedValueOnce(new Error('Request failed'))
        .mockResolvedValueOnce({ data: { ...booking, processed: true } });
    const error = vi.fn();

    TestBed.configureTestingModule({
        providers: [
            { provide: IconService, useValue: { getContent: async () => '' } },
            {
                provide: InstallationBookingService,
                useValue: { index: async () => response, markProcessed },
            },
            { provide: NotificationService, useValue: { error } },
        ],
    });

    const fixture = TestBed.createComponent(InstallationBookingsPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const button: HTMLButtonElement = host.querySelector('tbody button')!;
    button.click();
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(markProcessed).toHaveBeenCalledExactlyOnceWith(7);
    expect(error).toHaveBeenCalledOnce();
    expect(button.disabled).toBe(false);
    expect(host.querySelector('tbody')?.textContent).not.toContain('✓ Обработано');

    button.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(markProcessed).toHaveBeenCalledTimes(2);
    expect(host.querySelector('tbody button')).toBeNull();
    expect(host.querySelector('tbody')?.textContent).toContain('✓ Обработано');
});
