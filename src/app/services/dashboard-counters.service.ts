import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, EMPTY, merge, Observable, shareReplay, Subject, switchMap, timer } from 'rxjs';
import { environment } from '../../environments/environment';
import type { DashboardCountersResponse } from '../models/responses/dashboard-counters.response';

@Injectable({ providedIn: 'root' })
export class DashboardCountersService {
    private readonly http: HttpClient = inject(HttpClient);
    private readonly refreshRequests: Subject<void> = new Subject<void>();

    private readonly updates: Observable<DashboardCountersResponse> = merge(
        timer(0, 30_000),
        this.refreshRequests,
    ).pipe(
        switchMap(() =>
            this.http
                .get<DashboardCountersResponse>(environment.apiUrl + '/dashboard/counters')
                .pipe(catchError(() => EMPTY)),
        ),
        shareReplay({ bufferSize: 1, refCount: true }),
    );

    watch(): Observable<DashboardCountersResponse> {
        return this.updates;
    }

    refresh(): void {
        this.refreshRequests.next();
    }
}
