import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { IsActiveMatchOptions, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { QuickAction } from '../../models/quick-action.model';
import { QuickActionsService } from '../../services/quick-actions.service';
import { NavigationItem } from '../../models/navigation-item.model';
import { ModuleModel } from '../../models/module.model';
import { ModuleService } from '../../services/module.service';
import { IconComponent } from '../icon/icon';
import { UserInfoComponent } from '../user-info/user-info';

const systemRoutes: Set<string> = new Set(['/logs', '/settings', '/backups']);
const menuIcons: Record<string, string> = {
    '/catalog': 'inventory_2',
    '/purchasing': 'shopping_cart',
    '/orders': 'shopping_basket',
    '/accounts': 'person_search',
    '/content': 'article',
    '/team': 'group',
    '/reports': 'pie_chart',
    '/logs': 'history',
    '/settings': 'settings',
    '/backups': 'backup',
};

@Component({
    selector: 'app-navigation',
    standalone: true,
    imports: [RouterLink, RouterLinkActive, IconComponent, UserInfoComponent],
    templateUrl: './navigation.html',
    styleUrl: './navigation.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavigationComponent {
    private readonly navigation = signal<NavigationItem[]>([]);
    private readonly expandedItems = signal<Record<string, boolean>>({});
    private readonly modulesService = inject(ModuleService);
    private readonly router = inject(Router);

    protected readonly activeMatch: IsActiveMatchOptions = {
        paths: 'exact',
        queryParams: 'ignored',
        fragment: 'ignored',
        matrixParams: 'ignored',
    };
    protected readonly collapsed = signal<boolean>(false);
    protected readonly query = signal<string>('');
    protected readonly primaryItems = computed(() =>
        this.navigation().filter((item) => !systemRoutes.has(item.route)),
    );
    protected readonly systemItems = computed(() =>
        this.navigation().filter((item) => systemRoutes.has(item.route)),
    );
    protected readonly pageActions = inject(QuickActionsService).actions.asReadonly();
    protected readonly visibleActions = computed(() => {
        const query: string = this.query().trim().toLocaleLowerCase('ru');
        return this.pageActions().filter((action) =>
            action.title.toLocaleLowerCase('ru').includes(query),
        );
    });
    protected readonly quickLinks = computed(() => {
        const query: string = this.query().trim().toLocaleLowerCase('ru');
        return this.navigation()
            .flatMap((item) => [...(this.hasRoute(item) ? [item] : []), ...(item.children ?? [])])
            .filter((item) => item.title.toLocaleLowerCase('ru').includes(query));
    });

    constructor() {
        this.loadNavigation();
    }

    protected hasRoute(item: NavigationItem): boolean {
        return (
            !item.children?.length ||
            this.router.config.some((route) => route.path === item.route.slice(1))
        );
    }

    protected isExpanded(item: NavigationItem): boolean {
        const activePath: string | undefined = this.router
            .lastSuccessfulNavigation()
            ?.finalUrl?.toString()
            .split(/[?#]/)[0];
        return (
            this.expandedItems()[item.route] ??
            (item.route === activePath ||
                !!item.children?.some((child) => child.route === activePath))
        );
    }

    protected toggleItem(item: NavigationItem): void {
        const expanded: boolean = this.isExpanded(item);
        this.expandedItems.update((items) => ({ ...items, [item.route]: !expanded }));
    }

    protected openQuickActions(dialog: HTMLDialogElement): void {
        if (dialog.open) return;
        this.query.set('');
        dialog.showModal();
    }

    protected onShortcut(event: KeyboardEvent, dialog: HTMLDialogElement): void {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            this.openQuickActions(dialog);
        }
    }

    protected onQuickKey(event: KeyboardEvent, dialog: HTMLDialogElement): void {
        if (
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            event.target instanceof HTMLInputElement
        )
            return;
        const action: QuickAction | undefined = this.visibleActions().find(
            (item) => item.key === event.key.toLowerCase(),
        );
        if (action) {
            event.preventDefault();
            this.runAction(action, dialog);
        }
    }

    protected runAction(action: QuickAction, dialog: HTMLDialogElement): void {
        dialog.close();
        action.run();
    }

    private async loadNavigation(): Promise<void> {
        try {
            const response = await this.modulesService.available();
            this.navigation.set(response.data.map((module) => this.mapModuleToNavigation(module)));
        } catch {
            this.navigation.set([]);
        }
    }

    private mapModuleToNavigation(module: ModuleModel): NavigationItem {
        const route: string = '/' + module.path.replace(/^\/+|\/+$/g, '');
        const icon: string | undefined = menuIcons[route];
        return {
            title: module.title,
            route,
            icon: icon ? `material/${icon}` : module.icon,
            children: module.children?.length
                ? module.children.map((child) => this.mapModuleToNavigation(child))
                : undefined,
        };
    }
}
