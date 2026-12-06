import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { ProductTag } from '../models/products/product-tag.model';

@Injectable({ providedIn: 'root' })
export class TagService {
    private readonly http = inject(HttpClient);
    private readonly url: string = `${environment.apiUrl}/tags`;

    async search(query: string): Promise<ProductTag[]> {
        const response: { data: ProductTag[] } = await firstValueFrom(
            this.http.get<{ data: ProductTag[] }>(this.url, { params: { query, per_page: 10 } }),
        );
        return response.data;
    }

    async listAll(): Promise<ProductTag[]> {
        const tags: Map<number, ProductTag> = new Map();
        let page: number = 1;
        let lastPage: number = 1;

        do {
            const response: { data: ProductTag[]; last_page: number } = await firstValueFrom(
                this.http.get<{ data: ProductTag[]; last_page: number }>(this.url, {
                    params: { page, per_page: 100 },
                }),
            );
            for (const tag of response.data) tags.set(tag.id, tag);
            lastPage = response.last_page;
            page++;
        } while (page <= lastPage);

        return [...tags.values()];
    }

    async create(title: string): Promise<ProductTag> {
        const response: { data: ProductTag } = await firstValueFrom(
            this.http.post<{ data: ProductTag }>(this.url, { title }),
        );
        return response.data;
    }
}
