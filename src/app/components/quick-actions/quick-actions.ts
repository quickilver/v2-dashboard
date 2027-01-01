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
import { PopupService } from '../../services/popup.service';
import { ProductsEditorComponent } from '../../modules/products/products-editor/products-editor';
import { AccountsEditorComponent } from '../../modules/accounts/accounts-editor/accounts-editor';
import { FileManagerInitComponent } from '../file-manager/file-manager-init/file-manager-init';
import { QuickActionsService } from '../../services/quick-actions.service';
import { IconComponent } from '../icon/icon';

const QUICK_LINKS: readonly NavigationItem[] = [
    { route: '/catalog/products', title: 'Создать товар', icon: 'material/inventory_2' },
    { route: '/orders', title: 'Создать заказ', icon: 'material/shopping_basket' },
    { route: '/accounts', title: 'Создать клиента', icon: 'material/person_search' },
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
    private readonly popupService = inject(PopupService);
    private readonly quickActions = inject(QuickActionsService);
    private readonly toggleButton = viewChild<ElementRef<HTMLButtonElement>>('toggleButton');

    readonly items = input<NavigationItem[]>([]);
    readonly compact = input<boolean>(false);
    readonly expandSidebar = output<void>();

    protected readonly isOpen = signal<boolean>(false);
    protected readonly pageActions = this.quickActions.actions.asReadonly();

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

    protected async openCreate(route: string): Promise<void> {
        if (!this.links().some((link) => link.route === route)) return;
        this.close();

        switch (route) {
            case '/catalog/products':
                await this.popupService.open('Создание товара', ProductsEditorComponent, {}, 'product-editor-dialog');
                break;
            case '/orders': {
                const { OrdersEditorComponent } = await import('../../modules/orders/orders-editor/orders-editor');
                await this.popupService.open('Создание заказа', OrdersEditorComponent, {}, 'order-editor-dialog');
                break;
            }
            case '/accounts':
                await this.popupService.open('Создание клиента', AccountsEditorComponent, {});
                break;
            default:
                return;
        }

        this.quickActions.creationClosed.next(route);
    }

    protected openFileManager(): void {
        this.close();
        void this.popupService.open('Файловый менеджер', FileManagerInitComponent, { selectable: false }, 'file-manager-dialog');
    }
}
