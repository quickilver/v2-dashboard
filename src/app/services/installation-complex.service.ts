import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import type { InstallationComplexIndexParams } from '../models/params/installation-complex-index.params';
import type { InstallationComplexRequest } from '../models/installation-complexes/installation-complex-request.model';
import type { InstallationComplexesIndexResponse } from '../models/responses/installation-complexes/installation-complexes-index.response';
import type { InstallationComplexesShowResponse } from '../models/responses/installation-complexes/installation-complexes-show.response';

@Injectable({ providedIn: 'root' })
export class InstallationComplexService {
    private readonly http: HttpClient = inject(HttpClient);
    private readonly apiUrl: string = `${environment.apiUrl}/installation_complexes`;

    index(params: InstallationComplexIndexParams): Promise<InstallationComplexesIndexResponse> {
        return firstValueFrom(
            this.http.get<InstallationComplexesIndexResponse>(this.apiUrl, {
                params: new HttpParams({ fromObject: { ...params } }),
            }),
        );
    }

    show(id: number): Promise<InstallationComplexesShowResponse> {
        return firstValueFrom(
            this.http.get<InstallationComplexesShowResponse>(`${this.apiUrl}/${id}`),
        );
    }

    create(data: InstallationComplexRequest): Promise<InstallationComplexesShowResponse> {
        return firstValueFrom(this.http.post<InstallationComplexesShowResponse>(this.apiUrl, data));
    }

    update(
        id: number,
        data: InstallationComplexRequest,
    ): Promise<InstallationComplexesShowResponse> {
        return firstValueFrom(
            this.http.put<InstallationComplexesShowResponse>(`${this.apiUrl}/${id}`, data),
        );
    }

    delete(id: number): Promise<void> {
        return firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`));
    }
}
