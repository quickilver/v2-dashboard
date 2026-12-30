import type { StatusModel } from '../models/status.model';
import { PaymentModel } from '../models/payment.model';
import { DeliveryModel } from '../models/delivery.model';
import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom, tap } from 'rxjs';
import { DashboardCountersService } from './dashboard-counters.service';
import { environment } from '../../environments/environment';
import { OrdersIndexResponse } from '../models/responses/orders/orders-index.response';
import type { OrdersShowResponse } from '../models/responses/orders/orders-show.response';
import { OrderIndexParams } from '../models/params/order-index.params';
import { OrderCreateRequest } from '../models/orders/order-create-request.model';

import type { SupplierOption } from '../models/supplier-option.model';

@Injectable({
    providedIn: 'root',
})
export class OrderService {
    private readonly counters: DashboardCountersService = inject(DashboardCountersService);
    private readonly apiUrl: string = `${environment.apiUrl}/orders/`;

    constructor(private http: HttpClient) {}

    async index(params?: OrderIndexParams): Promise<OrdersIndexResponse> {
        let httpParams = new HttpParams();

        if (params) {
            if (params.page) httpParams = httpParams.set('page', params.page);
            if (params.per_page) httpParams = httpParams.set('per_page', params.per_page);
            if (params.query) httpParams = httpParams.set('query', params.query);
            if (params.status_id) httpParams = httpParams.set('status_id', params.status_id);
            if (params.exclude_status_id)
                httpParams = httpParams.set('exclude_status_id', params.exclude_status_id);
            if (params.sort) httpParams = httpParams.set('sort', params.sort);
            if (params.direction) httpParams = httpParams.set('direction', params.direction);
            if (params.account_id) httpParams = httpParams.set('account_id', params.account_id);
            if (params.product_id) httpParams = httpParams.set('product_id', params.product_id);
            if (params.date_from) httpParams = httpParams.set('date_from', params.date_from);
            if (params.date_to) httpParams = httpParams.set('date_to', params.date_to);
        }

        return firstValueFrom(
            this.http.get<OrdersIndexResponse>(this.apiUrl, { params: httpParams }),
        );
    }

    async statusOptions(): Promise<{ data: Pick<StatusModel, 'id' | 'title'>[] }> {
        return firstValueFrom(
            this.http.get<{ data: Pick<StatusModel, 'id' | 'title'>[] }>(
                `${this.apiUrl}status-options`,
            ),
        );
    }

    async paymentOptions(): Promise<{ data: Pick<PaymentModel, 'id' | 'title'>[] }> {
        return firstValueFrom(
            this.http.get<{ data: Pick<PaymentModel, 'id' | 'title'>[] }>(
                `${environment.apiUrl}/orders/payment-options`,
            ),
        );
    }

    async deliveryOptions(): Promise<{ data: Pick<DeliveryModel, 'id' | 'title'>[] }> {
        return firstValueFrom(
            this.http.get<{ data: Pick<DeliveryModel, 'id' | 'title'>[] }>(
                `${environment.apiUrl}/orders/delivery-options`,
            ),
        );
    }

    async supplierOptions(): Promise<SupplierOption[]> {
        const response = await firstValueFrom(
            this.http.get<{ data: SupplierOption[] }>(`${this.apiUrl}supplier-options`),
        );

        return response.data;
    }

    async show(id: number): Promise<OrdersShowResponse> {
        return firstValueFrom(this.http.get<OrdersShowResponse>(`${this.apiUrl}${id}`));
    }

    async create(data: OrderCreateRequest): Promise<OrdersShowResponse> {
        return firstValueFrom(
            this.http
                .post<OrdersShowResponse>(this.apiUrl, data)
                .pipe(tap(() => this.counters.refresh())),
        );
    }

    async update(id: number, data: OrderCreateRequest): Promise<OrdersShowResponse> {
        return firstValueFrom(
            this.http
                .put<OrdersShowResponse>(this.apiUrl + id, data)
                .pipe(tap(() => this.counters.refresh())),
        );
    }
}
