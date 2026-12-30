import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NavigationItem } from '../../models/navigation-item.model';
import { QuickAction } from '../../models/quick-action.model';
import { OrderService } from '../../services/order.service';
import { QuickActionsService } from '../../services/quick-actions.service';
import { IconComponent } from '../icon/icon';

const QUICK_LINKS: readonly NavigationItem[] = [
    { route: '/catalog/products', title: 'Товары', icon: 'material/inventory_2' },
    { route: '/catalog/categories', title: 'Категории', icon: 'material/folder_open' },
    { route: '/catalog/attributes', title: 'Характеристики', icon: 'material/tune' },
    { route: '/orders', title: 'Заказы', icon: 'material/shopping_basket' },
    { route: '/reports/orders', title: 'Отчёт по продажам', icon: 'material/pie_chart' },
    { route: '/team/tasks', title: 'Задачи', icon: 'material/view_kanban' },
    { route: '/parser', title: 'Парсер', icon: 'material/hub' },
    { route: '/settings', title: 'Настройки', icon: 'material/settings' },
];

@Component({
    selector: 'app-quick-actions',
    standalone: true,
    imports: [RouterLink, IconComponent],
    templateUrl: './quick-actions.html',
    styleUrl: './quick-actions.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '(window:keydown)': 'onKeydown($event)',
        '(document:click)': 'onDocumentClick($event)',
    },
})
export class QuickActionsComponent {
    private readonly host = inject(ElementRef<HTMLElement>);
    private readonly router = inject(Router);
    private readonly orderService = inject(OrderService);
    private readonly toggleButton = viewChild<ElementRef<HTMLButtonElement>>('toggleButton');

    readonly items = input<NavigationItem[]>([]);
    readonly compact = input<boolean>(false);
    readonly expandSidebar = output<void>();

    protected readonly isOpen = signal<boolean>(false);
    protected readonly ordersCount = signal<number | null>(null);
    private readonly loadingCount = signal<boolean>(false);
    protected readonly pageActions = inject(QuickActionsService).actions.asReadonly();

    private readonly availableLinks = computed<NavigationItem[]>(() => {
        const availableRoutes = new Set(
            this.items().flatMap((item) => [
                item.route,
                ...(item.children ?? []).map((child) => child.route),
            ]),
        );
        return QUICK_LINKS.filter(
            (link) =>
                availableRoutes.has(link.route) &&
                this.router.config.some((route) => route.path === link.route.slice(1)),
        );
    });

    protected readonly links = computed<NavigationItem[]>(() =>
        this.availableLinks().filter((link) => link.route !== '/settings'),
    );

    protected readonly settingsLink = computed<NavigationItem | undefined>(() =>
        this.availableLinks().find((link) => link.route === '/settings'),
    );

    constructor() {
        effect(() => {
            if (this.compact() && this.isOpen()) {
                this.close();
            }
        });
    }

    protected toggle(): void {
        if (this.isOpen()) {
            this.close();
            return;
        }
        if (this.compact()) this.expandSidebar.emit();
        this.isOpen.set(true);
        if (this.links().some((link) => link.route === '/orders')) void this.loadOrdersCount();
    }

    protected close(restoreFocus: boolean = false): void {
        this.isOpen.set(false);
        if (restoreFocus) this.toggleButton()?.nativeElement.focus();
    }

    protected onDocumentClick(event: MouseEvent): void {
        const target = event.target as Node | null;
        if (this.isOpen() && target && !this.host.nativeElement.contains(target)) {
            this.close();
        }
    }

    protected onKeydown(event: KeyboardEvent): void {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
            if (event.repeat) return;
            event.preventDefault();
            this.toggle();
            this.toggleButton()?.nativeElement.focus();
            return;
        }
        if (!this.isOpen()) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            this.close(true);
            return;
        }
        if (
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            (event.target instanceof HTMLElement &&
                !!event.target.closest('input, textarea, select, [contenteditable="true"]'))
        )
            return;
        const action: QuickAction | undefined = this.pageActions().find(
            (item) => item.key === event.key.toLowerCase(),
        );
        if (action) {
            event.preventDefault();
            this.runAction(action);
        }
    }

    protected runAction(action: QuickAction): void {
        this.close();
        action.run();
    }

    private async loadOrdersCount(): Promise<void> {
        if (this.loadingCount()) return;
        this.loadingCount.set(true);
        try {
            const response = await this.orderService.index({ page: 1, per_page: 1 });
            const count: number = response.meta.total;
            this.ordersCount.set(Number.isFinite(count) ? count : null);
        } catch {
            this.ordersCount.set(null);
        } finally {
            this.loadingCount.set(false);
        }
    }
}
