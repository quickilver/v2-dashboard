import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { OurWorkIndexParams } from '../models/params/our-work-index.params';
import type { OurWorkRequest } from '../models/our-works/our-work-request.model';
import type { OurWorksIndexResponse } from '../models/responses/our-works/our-works-index.response';
import type { OurWorksShowResponse } from '../models/responses/our-works/our-works-show.response';

@Injectable({ providedIn: 'root' })
export class OurWorkService {
    private readonly http: HttpClient = inject(HttpClient);
    private readonly apiUrl: string = `${environment.apiUrl}/our_works`;

    index(params: OurWorkIndexParams): Promise<OurWorksIndexResponse> {
        return firstValueFrom(
            this.http.get<OurWorksIndexResponse>(this.apiUrl, {
                params: new HttpParams({ fromObject: { ...params } }),
            }),
        );
    }

    show(id: number): Promise<OurWorksShowResponse> {
        return firstValueFrom(this.http.get<OurWorksShowResponse>(`${this.apiUrl}/${id}`));
    }

    create(data: OurWorkRequest): Promise<OurWorksShowResponse> {
        return firstValueFrom(this.http.post<OurWorksShowResponse>(this.apiUrl, data));
    }

    update(id: number, data: OurWorkRequest): Promise<OurWorksShowResponse> {
        return firstValueFrom(this.http.put<OurWorksShowResponse>(`${this.apiUrl}/${id}`, data));
    }

    delete(id: number): Promise<void> {
        return firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`));
    }

    addPhotos(id: number, files: readonly File[]): Promise<OurWorksShowResponse> {
        const data: FormData = new FormData();
        for (const file of files) data.append('photos[]', file, file.name);

        return firstValueFrom(
            this.http.post<OurWorksShowResponse>(`${this.apiUrl}/${id}/photos`, data),
        );
    }

    deletePhoto(id: number, photoId: number): Promise<OurWorksShowResponse> {
        return firstValueFrom(
            this.http.delete<OurWorksShowResponse>(`${this.apiUrl}/${id}/photos/${photoId}`),
        );
    }
}
