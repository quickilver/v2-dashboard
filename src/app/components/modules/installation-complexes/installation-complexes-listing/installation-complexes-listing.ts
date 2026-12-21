import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import type { ListingColumn } from '../../../../models/listing.model';
import type { SortState } from '../../../../models/listing/sort-state.model';
import type { MetaModel } from '../../../../models/meta.model';
import type { InstallationComplex } from '../../../../models/installation-complexes/installation-complex.model';
import type { InstallationComplexesIndexResponse } from '../../../../models/responses/installation-complexes/installation-complexes-index.response';
import { ConfirmService } from '../../../../services/confirm.service';
import { NotificationService } from '../../../../services/notification.service';
import { InstallationComplexService } from '../../../../services/installation-complex.service';
import { PopupService } from '../../../../services/popup.service';
import { ListingComponent } from '../../../listing/listing';
import { InstallationComplexesEditorComponent } from '../installation-complexes-editor/installation-complexes-editor';

@Component({
    selector: 'app-installation-complexes-listing',
    standalone: true,
    imports: [ListingComponent],
    templateUrl: './installation-complexes-listing.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallationComplexesListingComponent implements OnInit {
    private readonly installationComplexService: InstallationComplexService = inject(
        InstallationComplexService,
    );
    private readonly confirmService: ConfirmService = inject(ConfirmService);
    private readonly notificationService: NotificationService = inject(NotificationService);
    private readonly popupService: PopupService = inject(PopupService);

    readonly columns: ListingColumn[] = [
        { key: 'id', title: 'ID', sortable: true, width: '80px', isDefault: true },
        { key: 'position', title: 'Позиция', sortable: true, width: '100px', isDefault: true },
        { key: 'name', title: 'Название', sortable: true, isDefault: true },
    ];

    readonly complexes = signal<InstallationComplex[]>([]);
    readonly loading = signal<boolean>(false);
    readonly meta = signal<MetaModel | null>(null);
    readonly pageSize = signal<number>(20);
    readonly page = signal<number>(1);
    readonly defaultSort: SortState = { key: 'position', direction: 'desc' };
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
            const response: InstallationComplexesIndexResponse =
                await this.installationComplexService.index({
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

            this.complexes.set(response.data);
            this.meta.set(response.meta);
        } catch {
            if (sequence === this.loadSequence) {
                this.notificationService.error(
                    'Не удалось загрузить список установочных комплексов',
                );
            }
        } finally {
            if (sequence === this.loadSequence) this.loading.set(false);
        }
    }

    async openEditor(complex?: InstallationComplex): Promise<void> {
        await this.popupService.open(
            complex ? 'Редактирование установочного комплекса' : 'Создание установочного комплекса',
            InstallationComplexesEditorComponent,
            { id: complex?.id ?? null },
            'with-tabs',
        );
        await this.load();
    }

    async onDelete(complex: InstallationComplex): Promise<void> {
        const confirmed: boolean = await this.confirmService.confirm(
            'Удаление установочного комплекса',
            `Удалить комплекс «${complex.name}» и его цены?`,
            'Удалить',
        );
        if (!confirmed) return;

        try {
            await this.installationComplexService.delete(complex.id);
            this.notificationService.success('Установочный комплекс удалён');
            await this.load();
        } catch {
            this.notificationService.error('Не удалось удалить установочный комплекс');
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
}
