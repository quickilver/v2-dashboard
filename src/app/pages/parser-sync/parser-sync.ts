import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    PLATFORM_ID,
    Signal,
    signal,
    WritableSignal,
} from '@angular/core';
import { CategoriesTreeComponent } from '../../components/categories-tree/categories-tree';
import { InputFieldComponent } from '../../components/fields/input-field/input-field';
import { IconComponent } from '../../components/icon/icon';
import { AvtomasterCategory } from '../../models/parsers/avtomaster-category.model';
import { ParserSyncCategoriesResponse } from '../../models/responses/parser-sync-categories-response.model';
import { ParserSynchronizeResponse } from '../../models/responses/parser-synchronize-response.model';
import { ParserSyncService } from '../../services/parser-sync.service';
import { NotificationService } from '../../services/notification.service';
import { CategoriesService } from '../../services/categories.service';
import { CategoriesShowResponse } from '../../models/responses/categories/categories-show.response';

@Component({
    selector: 'app-parser-sync',
    standalone: true,
    imports: [CategoriesTreeComponent, IconComponent, InputFieldComponent, NgTemplateOutlet],
    templateUrl: './parser-sync.html',
    styleUrl: './parser-sync.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParserSyncPage {
    private readonly service: ParserSyncService = inject(ParserSyncService);
    private readonly notifications: NotificationService = inject(NotificationService);
    private readonly categoriesService: CategoriesService = inject(CategoriesService);
    private readonly categories: WritableSignal<AvtomasterCategory[]> = signal([]);

    protected readonly expanded: WritableSignal<ReadonlySet<number>> = signal(new Set<number>());
    protected readonly selectedCategory: WritableSignal<AvtomasterCategory | null> = signal(null);
    protected readonly catalogSelection: WritableSignal<number | number[] | null> = signal([]);
    protected readonly hasCatalogSelection: Signal<boolean> = computed(() => {
        const selection: number | number[] | null = this.catalogSelection();
        return Array.isArray(selection) && selection.length > 0;
    });
    protected readonly catalogSelectedPaths: WritableSignal<number[][]> = signal([]);
    protected readonly catalogRevealIds: WritableSignal<readonly number[]> = signal([]);
    protected readonly margin: WritableSignal<string | number> = signal('');
    protected readonly savingLink: WritableSignal<boolean> = signal(false);
    protected readonly synchronizing: WritableSignal<boolean> = signal(false);
    protected readonly loading: WritableSignal<boolean> = signal(true);
    protected readonly failed: WritableSignal<boolean> = signal(false);
    protected readonly children: Signal<Map<number | null, AvtomasterCategory[]>> = computed(() => {
        const byParent: Map<number | null, AvtomasterCategory[]> = new Map();
        for (const category of this.categories()) {
            const siblings: AvtomasterCategory[] = byParent.get(category.parent_id) ?? [];
            siblings.push(category);
            byParent.set(category.parent_id, siblings);
        }
        return byParent;
    });
    protected readonly branchIds: Signal<number[]> = computed(() =>
        [...this.children().keys()].filter((id): id is number => id !== null),
    );
    protected readonly allExpanded: Signal<boolean> = computed(() => {
        const expanded: ReadonlySet<number> = this.expanded();
        return this.branchIds().every((id) => expanded.has(id));
    });

    constructor() {
        if (isPlatformBrowser(inject(PLATFORM_ID))) {
            void this.load();
        }
    }

    protected toggle(id: number): void {
        const expanded: Set<number> = new Set(this.expanded());
        if (!expanded.delete(id)) {
            expanded.add(id);
        }
        this.expanded.set(expanded);
    }

    protected toggleAll(): void {
        this.expanded.set(new Set(this.allExpanded() ? [] : this.branchIds()));
    }

    protected async selectCategory(category: AvtomasterCategory): Promise<void> {
        if (this.selectedCategory()?.id === category.id) {
            return;
        }

        this.selectedCategory.set(category);
        const categoryIds: number[] = [...category.category_ids];
        this.catalogSelection.set(categoryIds);
        this.catalogSelectedPaths.set([]);
        this.catalogRevealIds.set([]);
        this.margin.set(category.margin ?? '');

        if (categoryIds.length === 0) {
            return;
        }

        const responses: PromiseSettledResult<CategoriesShowResponse>[] = await Promise.allSettled(
            categoryIds.map((id) => this.categoriesService.show(id)),
        );
        if (
            this.selectedCategory()?.id !== category.id ||
            this.catalogSelection() !== categoryIds
        ) {
            return;
        }

        const paths: number[][] = responses.flatMap((response) =>
            response.status === 'fulfilled'
                ? [
                      [
                          ...(response.value.data.ancestors ?? []).map((ancestor) => ancestor.id),
                          response.value.data.id,
                      ],
                  ]
                : [],
        );
        this.catalogSelectedPaths.set(paths);
        this.catalogRevealIds.set([...new Set(paths.flatMap((path) => path.slice(0, -1)))]);
        if (paths.length !== categoryIds.length) {
            this.notifications.error('Не удалось показать все связанные категории каталога');
        }
    }

    protected async changeLink(remove: boolean): Promise<void> {
        const category: AvtomasterCategory | null = this.selectedCategory();
        const selection: number | number[] | null = this.catalogSelection();
        const categoryIds: number[] = Array.isArray(selection) ? selection : [];
        if (
            !category ||
            this.savingLink() ||
            this.synchronizing() ||
            (!remove && categoryIds.length === 0)
        ) {
            return;
        }

        const rawMargin: string | number = this.margin();
        const margin: number | null = rawMargin === '' ? null : Number(rawMargin);
        this.savingLink.set(true);
        try {
            if (remove) {
                await this.service.deleteLink(category.id);
            } else {
                await this.service.saveLink(category.id, categoryIds, margin);
            }

            const updated: AvtomasterCategory = {
                ...category,
                category_ids: remove ? [] : categoryIds,
                margin: remove ? null : margin,
            };
            this.categories.update((items) =>
                items.map((item) => (item.id === updated.id ? updated : item)),
            );
            if (this.selectedCategory()?.id === updated.id) {
                this.selectedCategory.set(updated);
                if (remove) {
                    this.catalogSelection.set([]);
                    this.catalogSelectedPaths.set([]);
                    this.catalogRevealIds.set([]);
                    this.margin.set('');
                }
            }
            this.notifications.success(remove ? 'Связи удалены' : 'Связи сохранены');
        } catch {
            this.notifications.error(
                remove ? 'Не удалось удалить связь' : 'Не удалось сохранить связь',
            );
        } finally {
            this.savingLink.set(false);
        }
    }

    protected async synchronize(): Promise<void> {
        if (this.synchronizing() || this.savingLink()) {
            return;
        }

        this.synchronizing.set(true);
        try {
            const { processed }: ParserSynchronizeResponse = await this.service.synchronize();
            this.notifications.success(
                'Синхронизация завершена',
                `Обработано товаров: ${processed}`,
            );
        } catch (error) {
            const message: unknown =
                error instanceof HttpErrorResponse && error.status === 422
                    ? error.error?.message
                    : undefined;
            this.notifications.error(
                'Не удалось синхронизировать товары',
                typeof message === 'string' ? message : undefined,
            );
        } finally {
            this.synchronizing.set(false);
        }
    }

    protected async load(): Promise<void> {
        this.loading.set(true);
        this.failed.set(false);
        try {
            const response: ParserSyncCategoriesResponse = await this.service.index();
            this.categories.set(response.data);
        } catch {
            this.failed.set(true);
        } finally {
            this.loading.set(false);
        }
    }
}
