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
import { SlideService } from '../../../services/slide.service';
import { SlideIndexParams } from '../../../models/params/slide-index.params';
import { Slide } from '../../../models/slides/slide.model';
import { SlidesIndexResponse } from '../../../models/responses/slides/slides-index.response';
import { MetaModel } from '../../../models/meta.model';
import { ConfirmService } from '../../../services/confirm.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { SlidesEditorComponent } from '../slides-editor/slides-editor';

@Component({
    selector: 'app-slides-listing',
    standalone: true,
    imports: [ListingComponent, IconComponent],
    templateUrl: './slides-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlidesListingComponent implements OnInit {
    private readonly slideService = inject(SlideService);
    private readonly confirmService = inject(ConfirmService);
    private readonly notificationService = inject(NotificationService);
    private readonly popupService = inject(PopupService);

    columns = signal<ListingColumn[]>([
        { key: 'id', title: 'ID', sortable: true, width: '100px', isDefault: true },
        { key: 'picture', title: 'Фото', type: 'image', width: '90px', isDefault: true },
        { key: 'title', title: 'Название', sortable: true, isDefault: true },
        { key: 'description', title: 'Описание', isDefault: false },
        { key: 'alias', title: 'Алиас', sortable: true, isDefault: true },
        { key: 'href', title: 'Ссылка', sortable: true, isDefault: false },
        { key: 'button', title: 'Текст кнопки', sortable: true, isDefault: false },
        {
            key: 'position',
            title: 'Позиция',
            type: 'position',
            sortable: true,
            width: '120px',
            isDefault: true,
        },
        { key: 'display', title: 'Отображение', type: 'boolean', sortable: true, isDefault: true },
    ]);

    columnsStorageKey = 'slides';

    slides = signal<Slide[]>([]);
    loading = signal<boolean>(false);
    meta = signal<MetaModel | null>(null);
    pageSize = signal<number>(50);
    page = signal<number>(1);

    readonly selectedTags = signal<number[]>([]);
    protected readonly filtersOpen = signal(false);
    protected readonly filterCount = computed(() => this.selectedTags().length);

    private currentSearch: string = '';
    readonly defaultSort: SortState = { key: 'position', direction: 'desc' };
    private currentSort: SortState = this.defaultSort;

    readonly savePosition = async (id: number, position: number): Promise<void> => {
        const { data } = await this.slideService.update(id, { position });
        if (data.position !== position) {
            throw new Error('API не сохранил позицию слайда');
        }
    };

    private latestLoadId: number = 0;

    ngOnInit(): void {
        this.loadSlides();
    }

    async loadSlides(): Promise<void> {
        const loadId: number = ++this.latestLoadId;
        this.loading.set(true);
        try {
            const params: SlideIndexParams = {
                page: this.page(),
                per_page: this.pageSize(),
                query: this.currentSearch,
                tags: this.selectedTags(),
                sort: this.currentSort.key,
                direction: this.currentSort.direction,
            };

            const response: SlidesIndexResponse = await this.slideService.index(params);
            if (loadId !== this.latestLoadId) return;
            this.slides.set(response.data);
            this.meta.set(response.meta);
        } catch {
            if (loadId !== this.latestLoadId) return;
            this.notificationService.error('Ошибка при загрузке слайдов');
        } finally {
            if (loadId === this.latestLoadId) this.loading.set(false);
        }
    }

    async onCreate(): Promise<void> {
        await this.popupService.open('Создание слайда', SlidesEditorComponent, {});
        this.loadSlides();
    }

    onRowClick(slide: Slide): void {
        this.onEdit(slide);
    }

    async onEdit(slide: Slide): Promise<void> {
        await this.popupService.open('Редактирование слайда', SlidesEditorComponent, {
            id: slide.id,
        });
        this.loadSlides();
    }

    async onDelete(slide: Slide): Promise<void> {
        const confirmed = await this.confirmService.confirm(
            'Удаление слайда',
            `Вы уверены, что хотите удалить слайд "${slide.title}"?`,
            'Удалить',
            'Отмена',
        );

        if (confirmed) {
            try {
                await this.slideService.delete(slide.id);
                this.notificationService.success('Слайд удалён');
                this.loadSlides();
            } catch {
                this.notificationService.error('Ошибка при удалении слайда');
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
                { modelType: 'slide', selectedTags: this.selectedTags() },
                'filters-dialog',
            );
            if (!tags) return;
            this.selectedTags.set(tags);
            this.page.set(1);
            void this.loadSlides();
        } finally {
            this.filtersOpen.set(false);
        }
    }

    onSearch(query: string): void {
        this.currentSearch = query;
        this.page.set(1);
        this.loadSlides();
    }

    onSort(sort: SortState): void {
        this.currentSort = sort;
        this.page.set(1);
        this.loadSlides();
    }

    onPageChange(page: number): void {
        this.page.set(page);
        this.loadSlides();
    }

    onPageSizeChange(pageSize: number): void {
        this.pageSize.set(pageSize);
        this.page.set(1);
        this.loadSlides();
    }
}
