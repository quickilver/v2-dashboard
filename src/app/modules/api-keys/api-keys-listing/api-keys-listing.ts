import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import type { ListingColumn } from '../../../models/listing.model';
import type { SortState } from '../../../models/listing/sort-state.model';
import type { MetaModel } from '../../../models/meta.model';
import type { ApiKeyModel } from '../../../models/api-keys/api-key.model';
import type { ApiKeyIndexResponse } from '../../../models/api-keys/api-key-index-response.model';
import { ConfirmService } from '../../../services/confirm.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { ApiKeyService } from '../../../services/api-key.service';
import { ListingComponent } from '../../../components/listing/listing';
import { ApiKeysEditorComponent } from '../api-keys-editor/api-keys-editor';

@Component({
    selector: 'app-api-keys-listing',
    imports: [ListingComponent],
    templateUrl: './api-keys-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiKeysListingComponent implements OnInit {
    private readonly apiKeyService = inject(ApiKeyService);
    private readonly popup = inject(PopupService);
    private readonly confirm = inject(ConfirmService);
    private readonly notifications = inject(NotificationService);

    protected readonly columns: ListingColumn[] = [
        { key: 'id', title: 'ID', sortable: true, width: '100px', isDefault: true },
        { key: 'title', title: 'Название', sortable: true, isDefault: true },
        {
            key: 'expired_at',
            title: 'Истекает',
            sortable: true,
            isDefault: true,
            formatter: (row: ApiKeyModel) =>
                row.expired_at ? new Date(row.expired_at).toLocaleString('ru-RU') : 'Без срока',
        },
    ];

    protected readonly apiKeys = signal<ApiKeyModel[]>([]);
    protected readonly loading = signal<boolean>(false);
    protected readonly meta = signal<MetaModel | null>(null);
    protected readonly page = signal<number>(1);
    protected readonly pageSize = signal<number>(50);
    protected readonly initialSort: SortState = { key: 'id', direction: 'desc' };

    private query: string = '';
    private sort: SortState = this.initialSort;
    private requestId: number = 0;

    ngOnInit(): void {
        void this.load();
    }

    private async load(): Promise<void> {
        const requestId: number = ++this.requestId;
        this.loading.set(true);

        try {
            const response: ApiKeyIndexResponse = await this.apiKeyService.index(
                this.page(),
                this.pageSize(),
                this.query,
                this.sort,
            );
            if (requestId !== this.requestId) return;

            if (this.page() > response.meta.last_page) {
                this.page.set(response.meta.last_page);
                await this.load();
                return;
            }

            this.apiKeys.set(response.data);
            this.meta.set(response.meta);
        } catch {
            if (requestId === this.requestId)
                this.notifications.error('Не удалось загрузить API-ключи');
        } finally {
            if (requestId === this.requestId) this.loading.set(false);
        }
    }

    protected async edit(id: number | null = null): Promise<void> {
        await this.popup.open(
            id === null ? 'Создание API-ключа' : 'Редактирование API-ключа',
            ApiKeysEditorComponent,
            { id },
        );
        void this.load();
    }

    protected async delete(apiKey: ApiKeyModel): Promise<void> {
        const approved: boolean = await this.confirm.confirm(
            'Отзыв API-ключа',
            `Отозвать API-ключ «${apiKey.title}»?`,
            'Отозвать',
            'Отмена',
        );
        if (!approved) return;

        try {
            await this.apiKeyService.delete(apiKey.id);
            this.notifications.success('API-ключ отозван');
            void this.load();
        } catch {
            this.notifications.error('Не удалось отозвать API-ключ');
        }
    }

    protected onSearch(query: string): void {
        this.query = query;
        this.onPageChange(1);
    }

    protected onSort(sort: SortState): void {
        this.sort = sort;
        this.onPageChange(1);
    }

    protected onPageChange(page: number): void {
        this.page.set(page);
        void this.load();
    }

    protected onPageSizeChange(pageSize: number): void {
        this.pageSize.set(pageSize);
        this.onPageChange(1);
    }
}
