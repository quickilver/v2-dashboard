import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DashboardCountersService } from '../../services/dashboard-counters.service';
import { PopupService } from '../../services/popup.service';
import { CheckoutComponent } from '../checkout/checkout';

@Component({
    selector: 'app-creator',
    standalone: true,
    imports: [RouterLink],
    templateUrl: './creator.html',
    styleUrl: './creator.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreatorComponent {
    private readonly popupService: PopupService = inject(PopupService);
    private readonly counters: DashboardCountersService = inject(DashboardCountersService);
    private readonly destroyRef: DestroyRef = inject(DestroyRef);
    protected readonly orderCount = signal<number | null>(null);
    protected readonly bookingCount = signal<number | null>(null);

    constructor() {
        afterNextRender(() => {
            this.counters
                .watch()
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe(({ data }) => {
                    this.orderCount.set(data.orders_in_initial_status);
                    this.bookingCount.set(data.unprocessed_installation_bookings);
                });
        });
    }

    openCheckout(): void {
        void this.popupService.open('Оформление', CheckoutComponent);
    }
}
