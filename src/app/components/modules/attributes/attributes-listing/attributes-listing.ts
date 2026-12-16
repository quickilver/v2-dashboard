import {
    Component,
    signal,
    ChangeDetectionStrategy,
    OnInit,
    inject,
    DestroyRef,
    viewChild,
} from '@angular/core';
import { QuickAction } from '../../../../models/quick-action.model';
import { QuickActionsService } from '../../../../services/quick-actions.service';
import { IconComponent } from '../../../icon/icon';
import { ListingComponent } from '../../../listing/listing';
import { ListingColumn } from '../../../../models/listing.model';
import { AttributeService } from '../../../../services/attribute.service';
import { AttributeShortModel } from '../../../../models/attributes/attribute-short.model';
import { AttributesIndexResponse } from '../../../../models/responses/attributes/attributes-index.response';
import { MetaModel } from '../../../../models/meta.model';
import { ConfirmService } from '../../../../services/confirm.service';
import { PopupService } from '../../../../services/popup.service';
import { NotificationService } from '../../../../services/notification.service';
import { AttributesEditorComponent } from '../attributes-editor/attributes-editor';
import { AttributeIndexParams } from '../../../../models/params/attribute-index.params';

@Component({
    selector: 'app-attributes-listing',
    standalone: true,
    imports: [ListingComponent, IconComponent],
    templateUrl: './attributes-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttributesListingComponent implements OnInit {
    private readonly quickActions = inject(QuickActionsService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly listing = viewChild.required(ListingComponent);
    private readonly attributeService = inject(AttributeService);
    private readonly confirmService = inject(ConfirmService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);

    columns = signal<ListingColumn[]>([
        { key: 'id', title: 'ID', sortable: true, width: '96px', isDefault: true },
        { key: 'title', title: 'Название', sortable: true, isDefault: true },
        {
            key: 'is_display',
            title: 'Отображение',
            sortable: true,
            type: 'boolean',
            width: '160px',
            labels: { true: 'Да', false: 'Нет' },
            isDefault: true,
        },
        {
            key: 'is_filter',
            title: 'Фильтр',
            sortable: true,
            type: 'boolean',
            width: '160px',
            labels: { true: 'Да', false: 'Нет' },
            isDefault: true,
        },
        { key: 'guid', title: 'GUID', sortable: false },
    ]);

    columnsStorageKey = 'attributes';

    attributes = signal<AttributeShortModel[]>([]);
    loading = signal<boolean>(false);
    meta = signal<MetaModel | null>(null);
    pageSize = signal<number>(50);
    page = signal<number>(1);

    protected readonly filterOnly = signal<boolean>(false);

    private requestId: number = 0;
    private currentSearch: string = '';
    private currentSort: string = '';
    private currentDirection: 'asc' | 'desc' = 'asc';

    ngOnInit(): void {
        const actions: QuickAction[] = [
            {
                title: 'Создать новую характеристику',
                icon: 'add_circle',
                key: 'n',
                run: () => this.createClick(),
            },
            {
                title: 'Переключить «Фильтры»',
                icon: 'tune',
                key: 'f',
                run: () => this.toggleFilter(),
            },
            {
                title: 'Перейти к поиску по таблице',
                icon: 'search',
                key: '/',
                run: () => this.listing().focusSearch(),
            },
        ];
        this.quickActions.actions.set(actions);
        this.destroyRef.onDestroy(() => {
            if (this.quickActions.actions() === actions) this.quickActions.actions.set([]);
        });
        this.loadAttributes();
    }

    async loadAttributes(): Promise<void> {
        const requestId: number = ++this.requestId;
        this.loading.set(true);
        try {
            const params: AttributeIndexParams = {
                page: this.page(),
                per_page: this.pageSize(),
                query: this.currentSearch,
                sort: this.currentSort,
                direction: this.currentDirection,
                is_filter: this.filterOnly() ? 1 : undefined,
            };

            const response: AttributesIndexResponse = await this.attributeService.index(params);
            if (requestId !== this.requestId) return;
            this.attributes.set(response.data);
            this.meta.set(response.meta);
        } catch (error) {
            if (requestId === this.requestId) {
                this.notificationService.error('Ошибка при загрузке характеристик');
            }
        } finally {
            if (requestId === this.requestId) this.loading.set(false);
        }
    }

    onRowClick(attribute: AttributeShortModel): void {
        this.onEdit(attribute);
    }

    onEdit(attribute: AttributeShortModel): void {
        this.popupService
            .open(
                'Редактирование характеристики',
                AttributesEditorComponent,
                { id: attribute.id },
            )
            .then(() => {
                this.loadAttributes();
            });
    }

    async onDelete(attribute: AttributeShortModel): Promise<void> {
        const confirmed = await this.confirmService.confirm(
            'Удаление характеристики',
            `Вы уверены, что хотите удалить характеристику "${attribute.title}"?`,
            'Удалить',
            'Отмена',
        );

        if (confirmed) {
            try {
                await this.attributeService.delete(attribute.id);
                this.notificationService.success('Характеристика успешно удалена');
                this.loadAttributes();
            } catch (error) {
                this.notificationService.error('Ошибка при удалении характеристики');
            }
        }
    }

    createClick(duplicateFromId: number | null = null): void {
        this.popupService
            .open(
                duplicateFromId === null ? 'Новая характеристика' : 'Создание характеристики',
                AttributesEditorComponent,
                { duplicateFromId, compact: duplicateFromId === null },
                duplicateFromId === null ? 'attribute-create-dialog' : undefined,
            )
            .then(() => {
                this.loadAttributes();
            });
    }

    onSort(sort: { key: string; direction: 'asc' | 'desc' }): void {
        this.currentSort = sort.key;
        this.currentDirection = sort.direction;
        this.page.set(1);
        this.loadAttributes();
    }

    onSearch(query: string): void {
        this.currentSearch = query;
        this.page.set(1);
        this.loadAttributes();
    }

    protected toggleFilter(): void {
        this.filterOnly.update((value) => !value);
        this.page.set(1);
        this.loadAttributes();
    }

    onPageChange(page: number): void {
        this.page.set(page);
        this.loadAttributes();
    }

    onPageSizeChange(pageSize: number): void {
        this.pageSize.set(pageSize);
        this.page.set(1);
        this.loadAttributes();
    }
}
