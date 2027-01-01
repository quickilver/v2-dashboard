import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { IsActiveMatchOptions, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NavigationItem } from '../../models/navigation-item.model';
import { ModuleModel } from '../../models/module.model';
import { ModuleService } from '../../services/module.service';
import { IconComponent } from '../icon/icon';
import { UserInfoComponent } from '../user-info/user-info';
import { QuickActionsComponent } from '../quick-actions/quick-actions';

const systemRoutes: Set<string> = new Set(['/logs', '/api-keys', '/settings', '/backups']);
const menuIcons: Record<string, string> = {
    '/catalog': 'inventory_2',
    '/purchasing': 'shopping_cart',
    '/orders': 'shopping_basket',
    '/accounts': 'person_search',
    '/content': 'article',
    '/team': 'group',
    '/reports': 'pie_chart',
    '/logs': 'history',
    '/api-keys': 'key',
    '/settings': 'settings',
    '/backups': 'backup',
};

@Component({
    selector: 'app-navigation',
    standalone: true,
    imports: [
        RouterLink,
        RouterLinkActive,
        IconComponent,
        UserInfoComponent,
        QuickActionsComponent,
    ],
    templateUrl: './navigation.html',
    styleUrl: './navigation.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavigationComponent {
    protected readonly navigation = signal<NavigationItem[]>([]);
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
    protected readonly primaryItems = computed(() =>
        this.navigation().filter((item) => !systemRoutes.has(item.route)),
    );
    protected readonly systemItems = computed(() =>
        [...systemRoutes].flatMap((route) => this.navigation().filter((item) => item.route === route)),
    );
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
