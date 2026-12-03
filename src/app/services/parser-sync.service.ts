import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ParserSyncCategoriesResponse } from '../models/responses/parser-sync-categories-response.model';
import { ParserSynchronizeResponse } from '../models/responses/parser-synchronize-response.model';

@Injectable({ providedIn: 'root' })
export class ParserSyncService {
    private readonly http: HttpClient = inject(HttpClient);

    index(): Promise<ParserSyncCategoriesResponse> {
        return firstValueFrom(
            this.http.get<ParserSyncCategoriesResponse>(
                `${environment.apiUrl}/parser_sync/categories`,
            ),
        );
    }

    saveLink(id: number, categoryIds: number[], margin: number | null): Promise<void> {
        return firstValueFrom(
            this.http.put<void>(`${environment.apiUrl}/parser_sync/categories/${id}/link`, {
                category_ids: categoryIds,
                margin: margin,
            }),
        );
    }

    deleteLink(id: number): Promise<void> {
        return firstValueFrom(
            this.http.delete<void>(`${environment.apiUrl}/parser_sync/categories/${id}/link`),
        );
    }

    synchronize(): Promise<ParserSynchronizeResponse> {
        return firstValueFrom(
            this.http.post<ParserSynchronizeResponse>(
                `${environment.apiUrl}/parser_sync/synchronize`,
                {},
            ),
        );
    }
}
