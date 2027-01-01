import {
    Component,
    signal,
    computed,
    ChangeDetectionStrategy,
    OnInit,
    inject,
} from '@angular/core';
import { LogFiltersComponent } from '../log-filters/log-filters';
import type { LogFilters } from '../log-filters/log-filters.model';
import { IconComponent } from '../../../components/icon/icon';
import { ListingComponent } from '../../../components/listing/listing';
import { ListingColumn } from '../../../models/listing.model';
import { LogService } from '../../../services/log.service';
import { LogModel } from '../../../models/log.model';
import { LogsIndexResponse } from '../../../models/responses/logs/logs-index.response';
import { MetaModel } from '../../../models/meta.model';
import { PopupService } from '../../../services/popup.service';
import { NotificationService } from '../../../services/notification.service';
import { LogDetailsComponent } from '../log-details/log-details';
import { UsersEditorComponent } from '../../users/users-editor/users-editor';
import { LogIndexParams } from '../../../models/params/log-index.params';
import { LogRow } from './log-row.model';

@Component({
    selector: 'app-log-listing',
    standalone: true,
    imports: [ListingComponent, IconComponent],
    templateUrl: './log-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogListingComponent implements OnInit {
    private readonly logService = inject(LogService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);

    columns = signal<ListingColumn[]>([
        { key: 'id', title: 'ID', sortable: true, width: '60px', isDefault: true },
        { key: 'event', title: 'Событие', sortable: true, isDefault: true },
        { key: 'model_type', title: 'Сущность', sortable: true, isDefault: true },
        { key: 'model_id', title: 'ID', sortable: true, width: '100px', isDefault: true },
        { key: 'user', title: 'Автор', type: 'link', isDefault: true },
        { key: 'api_key', title: 'Токен', isDefault: true },
        { key: 'created_at', title: 'Дата', sortable: true, isDefault: true },
    ]);

    columnsStorageKey = 'logs';

    logs = signal<LogModel[]>([]);
    loading = signal<boolean>(false);
    meta = signal<MetaModel | null>(null);
    pageSize = signal<number>(50);
    page = signal<number>(1);

    rows = computed<LogRow[]>(() => this.logs().map((log) => this.toRow(log)));

    private readonly filters = signal<LogFilters>({ event: null, user: null, apiKeyId: null });
    protected readonly filterCount = computed<number>(
        () => Number(!!this.filters().event) + Number(!!this.filters().user) + Number(!!this.filters().apiKeyId),
    );

    private search: string = '';
    private currentSort: string = '';
    private currentDirection: 'asc' | 'desc' = 'asc';

    ngOnInit(): void {
        this.loadLogs();
    }

    async loadLogs(): Promise<void> {
        this.loading.set(true);
        try {
            const params: LogIndexParams = {
                page: this.page(),
                per_page: this.pageSize(),
                query: this.search,
                event: this.filters().event ?? undefined,
                user_id: this.filters().user?.id,
                api_key_id: this.filters().apiKeyId ?? undefined,
                sort: this.currentSort,
                direction: this.currentDirection,
            };

            const response: LogsIndexResponse = await this.logService.index(params);
            this.logs.set(response.data);
            this.meta.set(response.meta);
        } catch (error) {
            this.notificationService.error('Ошибка при загрузке логов');
        } finally {
            this.loading.set(false);
        }
    }

    onRowClick(row: LogRow): void {
        const log = this.logs().find((item) => item.id === row.id);
        if (log) {
            this.onDetails(log);
        }
    }

    onCellClick(event: { row: LogRow; column: ListingColumn }): void {
        if (event.column.key === 'user' && event.row.user_id !== null) {
            void this.popupService.open('Редактирование пользователя', UsersEditorComponent, {
                id: event.row.user_id,
            });
        }
    }

    onDetails(log: LogModel): void {
        this.popupService.open('Просмотр лога', LogDetailsComponent, { id: log.id });
    }

    onSearch(query: string): void {
        this.search = query;
        this.page.set(1);
        this.loadLogs();
    }

    protected async openFilters(): Promise<void> {
        const result = await this.popupService.open<LogFilters>(
            'Фильтры журнала',
            LogFiltersComponent,
            { filters: this.filters() },
            'filters-dialog',
        );
        if (!result) return;

        this.filters.set(result);
        this.page.set(1);
        void this.loadLogs();
    }

    onSort(sort: { key: string; direction: 'asc' | 'desc' }): void {
        this.currentSort = sort.key;
        this.currentDirection = sort.direction;
        this.page.set(1);
        this.loadLogs();
    }

    onPageChange(page: number): void {
        this.page.set(page);
        this.loadLogs();
    }

    onPageSizeChange(pageSize: number): void {
        this.pageSize.set(pageSize);
        this.page.set(1);
        this.loadLogs();
    }

    private toRow(log: LogModel): LogRow {
        return {
            id: log.id,
            event: log.event,
            model_type: log.model_type,
            model_id: log.model_id,
            user_id: log.user_id,
            user: log.user?.name ?? (log.user_id !== null ? `ID: ${log.user_id}` : '—'),
            api_key: log.api_key?.title ?? (log.api_key_id != null ? `API-ключ #${log.api_key_id}` : '—'),
            created_at: new Date(log.created_at).toLocaleString('ru-RU'),
        };
    }
}
