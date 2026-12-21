import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, EMPTY, merge, Observable, Subject, switchMap, timer } from 'rxjs';
import { environment } from '../../environments/environment';
import type { DashboardCountersResponse } from '../models/responses/dashboard-counters.response';

@Injectable({ providedIn: 'root' })
export class DashboardCountersService {
    private readonly http: HttpClient = inject(HttpClient);
    private readonly refreshRequests: Subject<void> = new Subject<void>();

    watch(): Observable<DashboardCountersResponse> {
        return merge(timer(0, 30_000), this.refreshRequests).pipe(
            switchMap(() =>
                this.http
                    .get<DashboardCountersResponse>(environment.apiUrl + '/dashboard/counters')
                    .pipe(catchError(() => EMPTY)),
            ),
        );
    }

    refresh(): void {
        this.refreshRequests.next();
    }
}
