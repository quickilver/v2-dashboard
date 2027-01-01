import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { SlidesIndexResponse } from '../models/responses/slides/slides-index.response';
import { SlidesShowResponse } from '../models/responses/slides/slides-show.response';
import { SlideIndexParams } from '../models/params/slide-index.params';

@Injectable({
    providedIn: 'root',
})
export class SlideService {
    private readonly apiUrl: string = `${environment.apiUrl}/slides/`;

    constructor(private http: HttpClient) {}

    async index(params?: SlideIndexParams): Promise<SlidesIndexResponse> {
        let httpParams = new HttpParams();
        if (params) {
            if (params.page) httpParams = httpParams.set('page', params.page);
            if (params.per_page) httpParams = httpParams.set('per_page', params.per_page);
            if (params.tags?.length) httpParams = httpParams.set('tags', params.tags.join(','));
            if (params.query) httpParams = httpParams.set('query', params.query);
            if (params.sort) httpParams = httpParams.set('sort', params.sort);
            if (params.direction) httpParams = httpParams.set('direction', params.direction);
        }
        return firstValueFrom(
            this.http.get<SlidesIndexResponse>(this.apiUrl, { params: httpParams }),
        );
    }

    async show(id: number): Promise<SlidesShowResponse> {
        return firstValueFrom(this.http.get<SlidesShowResponse>(`${this.apiUrl}${id}`));
    }

    async create(data: FormData): Promise<SlidesShowResponse> {
        return firstValueFrom(this.http.post<SlidesShowResponse>(this.apiUrl, data));
    }

    async update(id: number, data: FormData | { position: number }): Promise<SlidesShowResponse> {
        if (!(data instanceof FormData)) {
            return firstValueFrom(this.http.put<SlidesShowResponse>(`${this.apiUrl}${id}`, data));
        }

        data.set('_method', 'PUT');
        return firstValueFrom(this.http.post<SlidesShowResponse>(`${this.apiUrl}${id}`, data));
    }

    async delete(id: number): Promise<void> {
        return firstValueFrom(this.http.delete<void>(`${this.apiUrl}${id}`));
    }
}
