import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { InstallationBookingsIndexResponse } from '../models/installation-bookings/installation-bookings-index.response';

@Injectable({ providedIn: 'root' })
export class InstallationBookingService {
    private readonly http: HttpClient = inject(HttpClient);

    index(page: number, pageSize: number): Promise<InstallationBookingsIndexResponse> {
        return firstValueFrom(this.http.get<InstallationBookingsIndexResponse>(
            `${environment.apiUrl}/installation-bookings`, { params: { page, per_page: pageSize } },
        ));
    }
}
