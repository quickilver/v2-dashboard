import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import type { ListingColumn } from '../../../../models/listing.model';
import type { SortState } from '../../../../models/listing/sort-state.model';
import type { MetaModel } from '../../../../models/meta.model';
import type { OurWork } from '../../../../models/our-works/our-work.model';
import type { OurWorksIndexResponse } from '../../../../models/responses/our-works/our-works-index.response';
import { ConfirmService } from '../../../../services/confirm.service';
import { NotificationService } from '../../../../services/notification.service';
import { OurWorkService } from '../../../../services/our-work.service';
import { PopupService } from '../../../../services/popup.service';
import { ListingComponent } from '../../../listing/listing';
import { OurWorksEditorComponent } from '../our-works-editor/our-works-editor';

@Component({
    selector: 'app-our-works-listing',
    standalone: true,
    imports: [ListingComponent],
    templateUrl: './our-works-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OurWorksListingComponent implements OnInit {
    private readonly ourWorkService: OurWorkService = inject(OurWorkService);
    private readonly confirmService: ConfirmService = inject(ConfirmService);
    private readonly notificationService: NotificationService = inject(NotificationService);
    private readonly popupService: PopupService = inject(PopupService);

    private readonly dateFormat: Intl.DateTimeFormat = new Intl.DateTimeFormat('ru-RU', {
        dateStyle: 'short',
        timeStyle: 'short',
    });

    readonly columns: ListingColumn[] = [
        { key: 'id', title: 'ID', sortable: true, width: '80px', isDefault: true },
        {
            key: 'photos',
            title: 'Фото',
            type: 'image',
            width: '90px',
            isDefault: true,
            imageUrl: (work: OurWork): string =>
                work.photos[0]?.preview || work.photos[0]?.url || '',
        },
        { key: 'name', title: 'Название', sortable: true, isDefault: true },
        { key: 'car', title: 'Авто', sortable: true, isDefault: true },
        { key: 'description', title: 'Описание', isDefault: false },
        {
            key: 'created_at',
            title: 'Создано',
            sortable: true,
            isDefault: true,
            formatter: (work: OurWork): string => this.formatDate(work.created_at),
        },
        {
            key: 'updated_at',
            title: 'Изменено',
            sortable: true,
            isDefault: true,
            formatter: (work: OurWork): string => this.formatDate(work.updated_at),
        },
    ];

    readonly works = signal<OurWork[]>([]);
    readonly loading = signal<boolean>(false);
    readonly meta = signal<MetaModel | null>(null);
    readonly pageSize = signal<number>(20);
    readonly page = signal<number>(1);
    readonly defaultSort: SortState = { key: 'id', direction: 'desc' };
    private currentSort: SortState = this.defaultSort;
    private currentSearch: string = '';
    private loadSequence: number = 0;

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const sequence: number = ++this.loadSequence;
        this.loading.set(true);
        try {
            const response: OurWorksIndexResponse = await this.ourWorkService.index({
                page: this.page(),
                per_page: this.pageSize(),
                query: this.currentSearch,
                sort: this.currentSort.key,
                direction: this.currentSort.direction,
            });
            if (sequence !== this.loadSequence) return;

            if (this.page() > response.meta.last_page) {
                this.page.set(response.meta.last_page);
                await this.load();
                return;
            }

            this.works.set(response.data);
            this.meta.set(response.meta);
        } catch {
            if (sequence === this.loadSequence) {
                this.notificationService.error('Не удалось загрузить список работ');
            }
        } finally {
            if (sequence === this.loadSequence) this.loading.set(false);
        }
    }

    async openEditor(work?: OurWork): Promise<void> {
        await this.popupService.open(
            work ? 'Редактирование работы' : 'Создание работы',
            OurWorksEditorComponent,
            { id: work?.id ?? null },
            'with-tabs',
        );
        await this.load();
    }

    async onDelete(work: OurWork): Promise<void> {
        const confirmed: boolean = await this.confirmService.confirm(
            'Удаление работы',
            `Удалить работу «${work.name}» и её фотографии?`,
            'Удалить',
        );
        if (!confirmed) return;

        try {
            await this.ourWorkService.delete(work.id);
            this.notificationService.success('Работа удалена');
            await this.load();
        } catch {
            this.notificationService.error('Не удалось удалить работу');
        }
    }

    onSearch(query: string): void {
        this.currentSearch = query;
        this.onPageChange(1);
    }

    onSort(sort: SortState): void {
        this.currentSort = sort;
        this.onPageChange(1);
    }

    onPageChange(page: number): void {
        this.page.set(page);
        void this.load();
    }

    onPageSizeChange(pageSize: number): void {
        this.pageSize.set(pageSize);
        this.onPageChange(1);
    }

    private formatDate(value: string): string {
        const date: Date = new Date(value);
        return Number.isNaN(date.getTime()) ? '—' : this.dateFormat.format(date);
    }
}
