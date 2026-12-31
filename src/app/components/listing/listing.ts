import {
    Component,
    input,
    output,
    signal,
    computed,
    ChangeDetectionStrategy,
    effect,
    inject,
    linkedSignal,
    ElementRef,
    viewChild,
    TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { IconComponent } from '../icon/icon';
import { DropdownFieldComponent } from '../fields/dropdown-field/dropdown-field';
import { SkeletonComponent } from '../skeleton/skeleton';
import { DropdownOption } from '../../models/dropdown.model';
import { ListingColumn, ListingSize } from '../../models/listing.model';
import { MetaModel } from '../../models/meta.model';
import { ListingColumnsService } from '../../services/listing-columns.service';
import { ListingSizesService } from '../../services/listing-sizes.service';
import { ListingColumnsSettingsComponent } from './listing-columns-settings/listing-columns-settings';
import { ListingPageSizesComponent } from './listing-page-sizes/listing-page-sizes';
import { ListingSizesComponent } from './listing-sizes/listing-sizes';
import { PositionCellComponent } from './position-cell/position-cell';
import type { SortState } from '../../models/listing/sort-state.model';

@Component({
    selector: 'app-listing',
    standalone: true,
    imports: [
        NgTemplateOutlet,
        IconComponent,
        DropdownFieldComponent,
        SkeletonComponent,
        ListingColumnsSettingsComponent,
        ListingPageSizesComponent,
        ListingSizesComponent,
        PositionCellComponent,
    ],
    templateUrl: './listing.html',
    styleUrl: './listing.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'listing-wrapper',
    },
})
export class ListingComponent {
    private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('search');
    private readonly listingColumnsService = inject(ListingColumnsService);
    private readonly listingSizesService = inject(ListingSizesService);

    columns = input<ListingColumn[]>([]);
    availableColumns = input<ListingColumn[]>([]);
    columnsStorageKey = input<string>('');
    sizable = input<boolean>(false);
    pageSizable = input<boolean>(true);
    pageSizeLabel = input<string>('строк на странице');
    emptyText = input<string>('Нет данных');
    selectable = input<boolean>(false);
    showCheckboxes = input<boolean>();
    protected readonly hasCheckboxColumn = computed<boolean>(
        () => this.showCheckboxes() ?? this.selectable(),
    );
    data = input<any[]>([]);
    protected readonly selectedRows = linkedSignal({
        source: this.data,
        computation: (): Set<unknown> => new Set(),
    });
    loading = input<boolean>(false);
    meta = input<MetaModel | null>(null);
    pageSize = input<number>(20);
    page = input<number>(1);
    searchable = input<boolean>(true);
    searchPlaceholder = input<string>('Поиск');
    sortable = input<boolean>(true);
    initialSort = input<SortState | null>(null);
    title = input<string>('');
    actionsColumn = input<boolean>(false);
    duplicable = input<boolean>(false);
    cellTemplates = input<Partial<Record<string, TemplateRef<{ $implicit: unknown }>>>>({});
    positionSave = input<((id: number, position: number, title: string) => Promise<unknown>) | null>(null);
    rowActionsTemplate = input<TemplateRef<{ $implicit: unknown }> | null>(null);

    sortChange = output<SortState>();
    pageChange = output<number>();
    pageSizeChange = output<number>();
    searchChange = output<string | number>();
    rowClick = output<any>();
    cellClick = output<{ row: any; column: ListingColumn }>();
    editClick = output<any>();
    duplicateClick = output<{ id: number }>();
    deleteClick = output<any>();
    createClick = output();
    positionSaved = output<void>();

    searchQuery = signal<string | number>('');
    private readonly selectedSort = signal<SortState | null>(null);
    sortState = computed<SortState | null>(() => this.selectedSort() ?? this.initialSort());

    visibleColumnKeys = signal<string[]>([]);

    displayColumns = computed<ListingColumn[]>(() => {
        const available = this.availableColumns();
        const keys = this.visibleColumnKeys();

        if (available.length === 0 || keys.length === 0) {
            return this.columns();
        }

        const columnsByKey = new Map(available.map((column) => [column.key, column]));

        return keys
            .map((key) => columnsByKey.get(key))
            .filter((column): column is ListingColumn => !!column);
    });

    settingsColumns = computed<ListingColumn[]>(() => {
        const available = this.availableColumns();

        return available.length > 0 ? available : this.columns();
    });

    tableSize = signal<ListingSize>('normal');

    constructor() {
        effect(() => {
            const available = this.settingsColumns();
            const storageKey = this.columnsStorageKey();

            if (available.length === 0) {
                return;
            }

            const resolved = this.listingColumnsService.getColumns(storageKey, available);
            this.visibleColumnKeys.set(resolved.map((column) => column.key));
        });

        effect(() => {
            if (!this.sizable()) {
                this.tableSize.set('normal');
                return;
            }

            this.tableSize.set(this.listingSizesService.getSize(this.columnsStorageKey()));
        });
    }

    onColumnsChanged(keys: string[]): void {
        this.visibleColumnKeys.set(keys);
        this.listingColumnsService.saveColumns(this.columnsStorageKey(), keys);
    }

    onSizeChanged(size: ListingSize): void {
        this.tableSize.set(size);
        this.listingSizesService.saveSize(this.columnsStorageKey(), size);
    }

    protected readonly hasRecords = computed<boolean>(
        () => (this.meta()?.total ?? this.data().length) > 0,
    );

    totalPages = computed(() => {
        return this.meta()?.last_page ?? 1;
    });

    pages = computed(() => {
        const meta = this.meta();
        if (!meta) return [];

        const current = meta.current_page;
        const total = meta.last_page;
        const pages: number[] = [];
        const start = Math.max(1, current - 2);
        const end = Math.min(total, current + 2);

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        return pages;
    });

    focusSearch(): void {
        const input: HTMLInputElement | undefined = this.searchInput()?.nativeElement;
        input?.focus();
    }

    onSearch(value: string | number): void {
        this.searchQuery.set(value);
        this.searchChange.emit(value);
    }

    onCreateClick(): void {
        this.createClick.emit();
    }

    onSort(column: ListingColumn): void {
        if (!this.sortable() || !column.sortable) return;

        const current = this.sortState();
        let newDirection: 'asc' | 'desc' = 'asc';

        if (current?.key === column.key) {
            newDirection = current.direction === 'asc' ? 'desc' : 'asc';
        }

        const newState: SortState = { key: column.key, direction: newDirection };
        this.selectedSort.set(newState);
        this.sortChange.emit(newState);
    }

    getSortIcon(key: string): string {
        const state = this.sortState();
        if (!state || state.key !== key) return 'material/unfold_more';

        return state.direction === 'asc' ? 'chevron-up' : 'chevron-down';
    }

    protected toggleAllRows(): void {
        this.selectedRows.set(
            this.selectedRows().size === this.data().length ? new Set() : new Set(this.data()),
        );
    }

    protected toggleRow(row: unknown): void {
        const selected: Set<unknown> = new Set(this.selectedRows());
        if (!selected.delete(row)) selected.add(row);
        this.selectedRows.set(selected);
    }

    onPageChange(page: number): void {
        if (page < 1 || page > this.totalPages()) return;
        this.pageChange.emit(page);
    }

    onPageSizeChange(pageSize: number): void {
        if (pageSize === this.pageSize()) return;
        this.pageSizeChange.emit(pageSize);
    }

    onRowClick(item: any): void {
        this.rowClick.emit(item);
    }

    onCellClick(item: any, column: ListingColumn): void {
        this.cellClick.emit({ row: item, column });
    }

    onEditClick(item: any): void {
        this.editClick.emit(item);
    }

    onDeleteClick(item: any): void {
        this.deleteClick.emit(item);
    }

    getCellValue(row: any, column: ListingColumn): string {
        if (column.formatter) {
            return column.formatter(row);
        }

        const value = row[column.key];
        return value === null || value === undefined ? '' : String(value);
    }

    getImageUrl(row: any, column: ListingColumn): string {
        if (column.imageUrl) {
            return column.imageUrl(row);
        }

        const value = row[column.key];

        return typeof value === 'string' ? value : '';
    }

    getRowActions(item: { id?: number }): DropdownOption[] {
        const actions: DropdownOption[] = [
            {
                label: 'Редактировать',
                action: () => this.onEditClick(item),
            },
        ];

        const id: number | undefined = item?.id;
        if (this.duplicable() && typeof id === 'number') {
            actions.push({
                label: 'Дублировать',
                action: () => this.duplicateClick.emit({ id }),
            });
        }

        actions.push({
            label: 'Удалить',
            action: () => this.onDeleteClick(item),
        });

        return actions;
    }

    trackByFn(index: number, item: any): any {
        return item?.id ?? index;
    }

    trackByColumn(index: number, column: ListingColumn): string {
        return column.key;
    }
}
