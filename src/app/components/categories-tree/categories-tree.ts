import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    model,
    output,
    signal,
    OnChanges,
    SimpleChanges,
} from '@angular/core';
import { CategoriesService } from '../../services/categories.service';
import { IconComponent } from '../icon/icon';
import { CategoryTreeNodeModel } from '../../models/category-tree-node.model';
import { Category } from '../../models/category.model';
import { PopupService } from '../../services/popup.service';
import { DropdownFieldComponent } from '../fields/dropdown-field/dropdown-field';
import { DropdownOption } from '../../models/dropdown.model';
import { NotificationService } from '../../services/notification.service';
import { ConfirmService } from '../../services/confirm.service';

@Component({
    selector: 'app-categories-tree',
    standalone: true,
    imports: [IconComponent, DropdownFieldComponent],
    templateUrl: './categories-tree.html',
    styleUrl: './categories-tree.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesTreeComponent implements OnChanges {
    private readonly confirmService = inject(ConfirmService);
    private readonly notificationsService = inject(NotificationService);
    private readonly categoriesService = inject(CategoriesService);
    private readonly popupService = inject(PopupService);

    selectable = input<boolean>(false);
    editable = input<boolean>(false);
    multiple = input<boolean>(false);
    showDisplay = input<boolean>(false);
    parentId = input<number>(0);
    ancestors = input<number[]>([]);
    searchQuery = input<string>('');
    categories = input<Category[] | null>(null);
    value = model<number | number[] | null>(null);
    selectedPaths = model<number[][]>([]);
    categorySelected = output<Category>();
    reloadRequested = output<void>();

    nodes = signal<CategoryTreeNodeModel[]>([]);
    loading = signal(false);
    loaded = signal(false);
    loadError = signal(false);
    private loadRequestId = 0;
    protected readonly allCategories = signal<Category[]>([]);
    private readonly parentIds = computed<Set<number>>(
        () => new Set((this.categories() ?? this.allCategories()).flatMap((category) => category.parent_id === null ? [] : [category.parent_id])),
    );

    ngOnChanges(changes: SimpleChanges): void {
        if (this.categories() !== null) {
            this.renderNodes(this.categories()!);
        } else if (this.loaded() && changes['searchQuery']) {
            this.renderNodes(this.allCategories());
        } else if (!this.loaded()) {
            void this.load();
        }
    }

    async load(): Promise<void> {
        if (this.categories() !== null) {
            this.reloadRequested.emit();
            return;
        }
        const requestId = ++this.loadRequestId;
        this.loading.set(true);
        this.loadError.set(false);
        try {
            const categories: Category[] = [];
            let page = 1;
            let lastPage = 1;
            do {
                const response = await this.categoriesService.index({
                    page,
                    per_page: 100,
                    sort: 'position',
                    direction: 'desc',
                });
                if (requestId !== this.loadRequestId) return;
                categories.push(...response.data);
                lastPage = response.meta.last_page;
                page++;
            } while (page <= lastPage);
            this.allCategories.set(categories);
            this.renderNodes(categories);
            this.loaded.set(true);
        } catch {
            if (requestId === this.loadRequestId) this.loadError.set(true);
        } finally {
            if (requestId === this.loadRequestId) this.loading.set(false);
        }
    }

    private renderNodes(categories: Category[]): void {
        const query = this.searchQuery().trim().toLocaleLowerCase();
        this.nodes.set(
            categories
                .filter((category) =>
                    query
                        ? `${category.title} ${category.alias}`.toLocaleLowerCase().includes(query)
                        : (category.parent_id ?? 0) === this.parentId(),
                )
                .map((category) => ({
                    category,
                    expanded: false,
                    path: query
                        ? [...(category.ancestors ?? []).map((ancestor) => ancestor.id), category.id]
                        : [...this.ancestors(), category.id],
                })),
        );
        this.loaded.set(true);
    }

    toggleNode(node: CategoryTreeNodeModel): void {
        node.expanded = !node.expanded;
        this.nodes.set([...this.nodes()]);
    }

    hasChildren(categoryId: number): boolean {
        return this.parentIds().has(categoryId);
    }

    collapseAll(): void {
        this.nodes.update((nodes) => nodes.map((node) => ({ ...node, expanded: false })));
    }

    selectNode(category: Category): void {
        const path = this.getNodePath(category.id);

        if (this.multiple()) {
            const current = Array.isArray(this.value()) ? [...(this.value() as number[])] : [];
            const index = current.indexOf(category.id);
            if (index >= 0) {
                current.splice(index, 1);
                this.removePath(path);
            } else {
                current.push(category.id);
                this.addPath(path);
                this.categorySelected.emit(category);
            }
            this.value.set(current);
        } else {
            if (this.value() === category.id) {
                this.value.set(null);
                this.selectedPaths.set([]);
            } else {
                this.value.set(category.id);
                this.selectedPaths.set([path]);
            }
        }
    }

    isSelected(categoryId: number): boolean {
        if (this.multiple()) {
            return Array.isArray(this.value()) && (this.value() as number[]).includes(categoryId);
        }
        return this.value() === categoryId;
    }

    isAncestor(categoryId: number): boolean {
        if (this.ancestors().includes(categoryId)) {
            return true;
        }
        return this.selectedPaths().some((path) => {
            const index = path.indexOf(categoryId);
            return index >= 0 && index < path.length - 1;
        });
    }

    private getNodePath(categoryId: number): number[] {
        const node = this.nodes().find((item) => item.category.id === categoryId);
        return node?.path ?? [...this.ancestors(), categoryId];
    }

    private addPath(path: number[]): void {
        const exists = this.selectedPaths().some(
            (item) => item.length === path.length && item.every((id, index) => id === path[index]),
        );
        if (!exists) {
            this.selectedPaths.set([...this.selectedPaths(), path]);
        }
    }

    private removePath(path: number[]): void {
        this.selectedPaths.set(
            this.selectedPaths().filter(
                (item) =>
                    !(item.length === path.length && item.every((id, index) => id === path[index])),
            ),
        );
    }

    async onCreate(parentId: number): Promise<void> {
        const { CategoriesEditorComponent } =
            await import('../../modules/categories/categories-editor/categories-editor');
        this.popupService
            .open('Создание категории', CategoriesEditorComponent, { parentId })
            .then(() => {
                this.load();
            });
    }

    onChangePosition(category: Category, event: Event): void {
        const input = event.target as HTMLInputElement;

        category.position = Number(input.value);

        this.categoriesService
            .update(category.id, category)
            .then(() => {
                this.notificationsService.success('Позиция обновлена');
                this.load();
            })
            .catch((e) => {
                this.notificationsService.error(
                    e.error?.message || 'Ошибка при обновлении позиции',
                );
            });
    }

    async onClick(category: Category): Promise<void> {
        if (this.selectable()) {
            this.selectNode(category);
        }

        if (this.editable()) {
            const { CategoriesEditorComponent } =
                await import('../../modules/categories/categories-editor/categories-editor');
            this.popupService
                .open(
                    'Редактирование категории',
                    CategoriesEditorComponent,
                    { id: category.id },
                )
                .then(() => {
                    this.load();
                });
        }
    }

    onDeleteClick(category: Category): void {
        this.confirmService
            .confirm('Удаление категории', 'Удалить категорию ' + category.title + '?')
            .then(() => {
                this.categoriesService
                    .delete(category.id)
                    .then(() => {
                        this.notificationsService.success('Категория удалена');
                        this.load();
                    })
                    .catch((e) => {
                        this.notificationsService.error(
                            e?.error?.message ?? 'Ошибка при удалении категории',
                        );
                    });
            });
    }

    getRowActions(item: any): DropdownOption[] {
        return [
            {
                label: 'Редактировать',
                action: () => this.onClick(item),
            },
            {
                label: 'Удалить',
                action: () => this.onDeleteClick(item),
            },
        ];
    }
}
