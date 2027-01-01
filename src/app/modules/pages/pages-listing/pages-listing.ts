import {
    Component,
    computed,
    signal,
    ChangeDetectionStrategy,
    OnInit,
    inject,
} from '@angular/core';
import { IconComponent } from '../../../components/icon/icon';
import { TagFiltersComponent } from '../../../components/tag-filters/tag-filters';
import { ListingComponent } from '../../../components/listing/listing';
import { ListingColumn } from '../../../models/listing.model';
import type { SortState } from '../../../models/listing/sort-state.model';
import { PageService } from '../../../services/page.service';
import { PageIndexParams } from '../../../models/params/page-index.params';
import { PageModel } from '../../../models/page.model';
import { PagesIndexResponse } from '../../../models/responses/pages/pages-index.response';
import { MetaModel } from '../../../models/meta.model';
import { ConfirmService } from '../../../services/confirm.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { PagesEditorComponent } from '../pages-editor/pages-editor';

@Component({
    selector: 'app-pages-listing',
    standalone: true,
    imports: [ListingComponent, IconComponent],
    templateUrl: './pages-listing.html',
    styleUrl: './pages-listing.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagesListingComponent implements OnInit {
    private readonly pageService = inject(PageService);
    private readonly confirmService = inject(ConfirmService);
    private readonly notificationService = inject(NotificationService);
    private readonly popupService = inject(PopupService);

    columns = signal<ListingColumn[]>([
        { key: 'id', title: 'ID', sortable: true, width: '100px', isDefault: true },
        { key: 'title', title: 'Название', sortable: true, isDefault: true },
        { key: 'alias', title: 'Алиас', sortable: true, isDefault: true },
        {
            key: 'position',
            title: 'Позиция',
            type: 'position',
            min: -2147483648,
            sortable: true,
            width: '120px',
            isDefault: true,
        },
        { key: 'display', title: 'Отображение', type: 'boolean', sortable: true, isDefault: true },
    ]);

    columnsStorageKey = 'pages';

    pages = signal<PageModel[]>([]);
    loading = signal<boolean>(false);
    meta = signal<MetaModel | null>(null);
    pageSize = signal<number>(50);
    page = signal<number>(1);

    private latestLoadId: number = 0;
    readonly selectedTags = signal<number[]>([]);
    protected readonly filtersOpen = signal(false);
    protected readonly filterCount = computed(() => this.selectedTags().length);

    private currentSearch: string = '';
    readonly defaultSort: SortState = { key: 'position', direction: 'desc' };
    private currentSort: SortState = this.defaultSort;

    ngOnInit(): void {
        this.loadPages();
    }

    async loadPages(): Promise<void> {
        const loadId: number = ++this.latestLoadId;
        this.loading.set(true);
        try {
            const params: PageIndexParams = {
                page: this.page(),
                per_page: this.pageSize(),
                query: this.currentSearch,
                tags: this.selectedTags(),
                sort: this.currentSort.key,
                direction: this.currentSort.direction,
            };

            const response: PagesIndexResponse = await this.pageService.index(params);
            if (loadId === this.latestLoadId) {
                this.pages.set(response.data);
                this.meta.set(response.meta);
            }
        } catch {
            if (loadId === this.latestLoadId) {
                this.notificationService.error('Ошибка при загрузке страниц');
            }
        } finally {
            if (loadId === this.latestLoadId) this.loading.set(false);
        }
    }

    readonly savePosition = (id: number, position: number): Promise<unknown> =>
        this.pageService.update(id, { position });

    async onCreate(duplicateFromId: number | null = null): Promise<void> {
        await this.popupService.open('Создание страницы', PagesEditorComponent, {
            duplicateFromId,
        });
        this.loadPages();
    }

    onRowClick(page: PageModel): void {
        this.onEdit(page);
    }

    async onEdit(page: PageModel): Promise<void> {
        await this.popupService.open('Редактирование страницы', PagesEditorComponent, {
            id: page.id,
        });
        this.loadPages();
    }

    async onDelete(page: PageModel): Promise<void> {
        const confirmed = await this.confirmService.confirm(
            'Удаление страницы',
            `Вы уверены, что хотите удалить страницу "${page.title}"?`,
            'Удалить',
            'Отмена',
        );

        if (confirmed) {
            try {
                await this.pageService.delete(page.id);
                this.notificationService.success('Страница успешно удалена');
                this.loadPages();
            } catch (error) {
                this.notificationService.error('Ошибка при удалении страницы');
            }
        }
    }

    protected async openFilters(): Promise<void> {
        if (this.filtersOpen()) return;
        this.filtersOpen.set(true);
        try {
            const tags = await this.popupService.open<number[]>(
                'Фильтры',
                TagFiltersComponent,
                { modelType: 'page', selectedTags: this.selectedTags() },
                'filters-dialog',
            );
            if (!tags) return;
            this.selectedTags.set(tags);
            this.page.set(1);
            void this.loadPages();
        } finally {
            this.filtersOpen.set(false);
        }
    }

    onSearch(query: string): void {
        this.currentSearch = query;
        this.page.set(1);
        this.loadPages();
    }

    onSort(sort: SortState): void {
        this.currentSort = sort;
        this.page.set(1);
        this.loadPages();
    }

    onPageChange(page: number): void {
        this.page.set(page);
        this.loadPages();
    }

    onPageSizeChange(pageSize: number): void {
        this.pageSize.set(pageSize);
        this.page.set(1);
        this.loadPages();
    }
}
