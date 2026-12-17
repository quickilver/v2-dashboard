import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { ListingComponent } from '../../components/listing/listing';
import type { InstallationBookingsIndexResponse } from '../../models/installation-bookings/installation-bookings-index.response';
import type { ListingColumn } from '../../models/listing.model';
import { InstallationBookingService } from '../../services/installation-booking.service';

@Component({
    imports: [DatePipe, ListingComponent],
    templateUrl: './installation-bookings.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallationBookingsPage implements OnInit {
    private readonly service: InstallationBookingService = inject(InstallationBookingService);
    protected readonly result: WritableSignal<InstallationBookingsIndexResponse | null> = signal(null);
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
    ];

    ngOnInit(): void {
        void this.load(1);
    }

    protected changePageSize(pageSize: number): void {
        this.pageSize.set(pageSize);
        void this.load(1);
    }

    protected async load(page: number): Promise<void> {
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
}
