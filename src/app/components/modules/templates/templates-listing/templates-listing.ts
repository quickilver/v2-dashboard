import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import type { ListingColumn } from '../../../../models/listing.model';
import type { SortState } from '../../../../models/listing/sort-state.model';
import type { MetaModel } from '../../../../models/meta.model';
import type { TemplateModel } from '../../../../models/templates/template.model';
import type { TemplatesIndexResponse } from '../../../../models/templates/templates-index-response.model';
import { ConfirmService } from '../../../../services/confirm.service';
import { NotificationService } from '../../../../services/notification.service';
import { PopupService } from '../../../../services/popup.service';
import { TemplateService } from '../../../../services/template.service';
import { ListingComponent } from '../../../listing/listing';
import { TemplatesEditorComponent } from '../templates-editor/templates-editor';

@Component({
    selector: 'app-templates-listing',
    imports: [ListingComponent],
    templateUrl: './templates-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplatesListingComponent implements OnInit {
    private readonly templateService = inject(TemplateService);
    private readonly popup = inject(PopupService);
    private readonly confirm = inject(ConfirmService);
    private readonly notifications = inject(NotificationService);

    protected readonly columns: ListingColumn[] = [
        { key: 'id', title: 'ID', sortable: true, width: '100px', isDefault: true },
        { key: 'title', title: 'Название', sortable: true, isDefault: true },
        { key: 'key', title: 'Ключ', sortable: true, isDefault: true },
    ];

    protected readonly templates = signal<TemplateModel[]>([]);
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
            const response: TemplatesIndexResponse = await this.templateService.index(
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

            this.templates.set(response.data);
            this.meta.set(response.meta);
        } catch {
            if (requestId === this.requestId)
                this.notifications.error('Не удалось загрузить шаблоны');
        } finally {
            if (requestId === this.requestId) this.loading.set(false);
        }
    }

    protected async edit(id: number | null = null): Promise<void> {
        const saved: boolean | undefined = await this.popup.open<boolean>(
            id === null ? 'Создание шаблона' : 'Редактирование шаблона',
            TemplatesEditorComponent,
            { id },
        );
        if (saved) void this.load();
    }

    protected async delete(template: TemplateModel): Promise<void> {
        const approved: boolean = await this.confirm.confirm(
            'Удаление шаблона',
            `Удалить шаблон «${template.title}»?`,
            'Удалить',
            'Отмена',
        );
        if (!approved) return;

        try {
            await this.templateService.delete(template.id);
            this.notifications.success('Шаблон удалён');
            void this.load();
        } catch {
            this.notifications.error('Не удалось удалить шаблон');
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
