import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { TagModelType } from '../models/tag-model-type.model';
import type { TagModel } from '../models/tag.model';

@Injectable({ providedIn: 'root' })
export class TagService {
    private readonly http = inject(HttpClient);
    private readonly url: string = `${environment.apiUrl}/tags`;

    async search(query: string, modelType: TagModelType): Promise<TagModel[]> {
        const response: { data: TagModel[] } = await firstValueFrom(
            this.http.get<{ data: TagModel[] }>(this.url, {
                params: { query, model_type: modelType, per_page: 10 },
            }),
        );
        return response.data;
    }

    async listAll(modelType: TagModelType = 'product'): Promise<TagModel[]> {
        const tags: Map<number, TagModel> = new Map();
        let page: number = 1;
        let lastPage: number = 1;

        do {
            const response: { data: TagModel[]; last_page: number } = await firstValueFrom(
                this.http.get<{ data: TagModel[]; last_page: number }>(this.url, {
                    params: { page, model_type: modelType, per_page: 100 },
                }),
            );
            for (const tag of response.data) tags.set(tag.id, tag);
            lastPage = response.last_page;
            page++;
        } while (page <= lastPage);

        return [...tags.values()];
    }

    async create(title: string, modelType: TagModelType): Promise<TagModel> {
        const response: { data: TagModel } = await firstValueFrom(
            this.http.post<{ data: TagModel }>(this.url, { title, model_type: modelType }),
        );
        return response.data;
    }
}
