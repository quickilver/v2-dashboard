import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { ApiKeyCreateResponse } from '../models/api-keys/api-key-create-response.model';
import type { ApiKeyData } from '../models/api-keys/api-key-data.model';
import type { ApiKeyIndexResponse } from '../models/api-keys/api-key-index-response.model';
import type { ApiKeyMethod } from '../models/api-keys/api-key-method.model';
import type { ApiKeyModel } from '../models/api-keys/api-key.model';
import type { SortState } from '../models/listing/sort-state.model';

@Injectable({ providedIn: 'root' })
export class ApiKeyService {
    private readonly http = inject(HttpClient);
    private readonly url: string = `${environment.apiUrl}/api-keys`;

    index(
        page: number,
        pageSize: number,
        query: string,
        sort: SortState,
    ): Promise<ApiKeyIndexResponse> {
        const params: HttpParams = new HttpParams({
            fromObject: {
                page,
                per_page: pageSize,
                query,
                sort: sort.key,
                direction: sort.direction,
            },
        });
        return firstValueFrom(this.http.get<ApiKeyIndexResponse>(this.url, { params }));
    }

    async methods(): Promise<ApiKeyMethod[]> {
        const response = await firstValueFrom(
            this.http.get<{ data: ApiKeyMethod[] }>(`${this.url}/methods`),
        );
        return response.data;
    }

    async show(id: number): Promise<ApiKeyModel> {
        const response = await firstValueFrom(
            this.http.get<{ data: ApiKeyModel }>(`${this.url}/${id}`),
        );
        return response.data;
    }

    create(data: ApiKeyData): Promise<ApiKeyCreateResponse> {
        return firstValueFrom(this.http.post<ApiKeyCreateResponse>(this.url, data));
    }

    update(id: number, data: ApiKeyData): Promise<{ data: ApiKeyModel }> {
        return firstValueFrom(this.http.put<{ data: ApiKeyModel }>(`${this.url}/${id}`, data));
    }

    delete(id: number): Promise<void> {
        return firstValueFrom(this.http.delete<void>(`${this.url}/${id}`));
    }
}
