import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { SortState } from '../models/listing/sort-state.model';
import type { TemplateModel } from '../models/templates/template.model';
import type { TemplatesIndexResponse } from '../models/templates/templates-index-response.model';

@Injectable({ providedIn: 'root' })
export class TemplateService {
    private readonly http = inject(HttpClient);
    private readonly url: string = `${environment.apiUrl}/templates`;

    index(
        page: number,
        pageSize: number,
        query: string,
        sort: SortState,
    ): Promise<TemplatesIndexResponse> {
        const params: HttpParams = new HttpParams({
            fromObject: {
                page,
                per_page: pageSize,
                query,
                sort: sort.key,
                direction: sort.direction,
            },
        });
        return firstValueFrom(this.http.get<TemplatesIndexResponse>(this.url, { params }));
    }

    async show(id: number): Promise<TemplateModel> {
        const response: { data: TemplateModel } = await firstValueFrom(
            this.http.get<{ data: TemplateModel }>(`${this.url}/${id}`),
        );
        return response.data;
    }

    create(data: Omit<TemplateModel, 'id'>): Promise<{ data: TemplateModel }> {
        return firstValueFrom(this.http.post<{ data: TemplateModel }>(this.url, data));
    }

    update(id: number, data: Omit<TemplateModel, 'id'>): Promise<{ data: TemplateModel }> {
        return firstValueFrom(this.http.put<{ data: TemplateModel }>(`${this.url}/${id}`, data));
    }

    delete(id: number): Promise<void> {
        return firstValueFrom(this.http.delete<void>(`${this.url}/${id}`));
    }
}
