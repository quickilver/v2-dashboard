import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, tap } from 'rxjs';
import type { InstallationBookingShowResponse } from '../models/installation-bookings/installation-booking-show.response';
import { DashboardCountersService } from './dashboard-counters.service';
import { environment } from '../../environments/environment';
import type { InstallationBookingsIndexResponse } from '../models/installation-bookings/installation-bookings-index.response';

@Injectable({ providedIn: 'root' })
export class InstallationBookingService {
    private readonly http: HttpClient = inject(HttpClient);

    private readonly counters: DashboardCountersService = inject(DashboardCountersService);
    private readonly apiUrl: string = `${environment.apiUrl}/installation-bookings`;

    index(page: number, pageSize: number): Promise<InstallationBookingsIndexResponse> {
        return firstValueFrom(
            this.http.get<InstallationBookingsIndexResponse>(this.apiUrl, {
                params: { page, per_page: pageSize },
            }),
        );
    }

    markProcessed(id: number): Promise<InstallationBookingShowResponse> {
        return firstValueFrom(
            this.http
                .patch<InstallationBookingShowResponse>(this.apiUrl + '/' + id, {
                    processed: true,
                })
                .pipe(tap(() => this.counters.refresh())),
        );
    }
}
