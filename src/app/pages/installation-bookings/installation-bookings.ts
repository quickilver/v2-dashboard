import { DatePipe } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    OnInit,
    signal,
    WritableSignal,
} from '@angular/core';
import { ListingComponent } from '../../components/listing/listing';
import type { InstallationBooking } from '../../models/installation-bookings/installation-booking.model';
import type { InstallationBookingsIndexResponse } from '../../models/installation-bookings/installation-bookings-index.response';
import type { ListingColumn } from '../../models/listing.model';
import { NotificationService } from '../../services/notification.service';
import { InstallationBookingService } from '../../services/installation-booking.service';

@Component({
    imports: [DatePipe, ListingComponent],
    templateUrl: './installation-bookings.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallationBookingsPage implements OnInit {
    private readonly service: InstallationBookingService = inject(InstallationBookingService);
    private readonly notifications: NotificationService = inject(NotificationService);
    protected readonly processing = signal<ReadonlySet<number>>(new Set<number>());
    protected readonly result: WritableSignal<InstallationBookingsIndexResponse | null> =
        signal(null);
    protected readonly pageSize: WritableSignal<number> = signal(50);
    protected readonly loading: WritableSignal<boolean> = signal(false);
    protected readonly failed: WritableSignal<boolean> = signal(false);
    protected readonly columns: ListingColumn[] = [
        { key: 'id', title: '№', width: '60px' },
        { key: 'order_id', title: 'ID заказа', width: '90px' },
        { key: 'created_at', title: 'Дата заявки', width: '145px' },
        { key: 'full_name', title: 'ФИО' },
        { key: 'phone', title: 'Телефон' },
        { key: 'car_info', title: 'Автомобиль' },
        { key: 'processed', title: 'Обработано', width: '145px' },
    ];

    ngOnInit(): void {
        void this.load(1);
    }

    protected changePageSize(pageSize: number): void {
        if (this.loading() || this.processing().size) return;

        this.pageSize.set(pageSize);
        void this.load(1);
    }

    protected async load(page: number): Promise<void> {
        if (this.loading() || this.processing().size) return;

        this.loading.set(true);
        this.failed.set(false);
        try {
            this.result.set(await this.service.index(page, this.pageSize()));
        } catch {
            this.failed.set(true);
        } finally {
            this.loading.set(false);
        }
    }

    protected async markProcessed(booking: InstallationBooking): Promise<void> {
        if (booking.processed || this.loading() || this.processing().has(booking.id)) return;

        this.processing.update((items: ReadonlySet<number>) => new Set([...items, booking.id]));
        try {
            const { data } = await this.service.markProcessed(booking.id);
            this.result.update(
                (previous: InstallationBookingsIndexResponse | null) =>
                    previous && {
                        ...previous,
                        data: previous.data.map((item: InstallationBooking) =>
                            item.id === data.id ? data : item,
                        ),
                    },
            );
        } catch {
            this.notifications.error('Не удалось отметить заявку как обработанную');
        } finally {
            this.processing.update((items: ReadonlySet<number>) => {
                const remaining: Set<number> = new Set(items);
                remaining.delete(booking.id);
                return remaining;
            });
        }
    }
}
