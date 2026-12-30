import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NavigationItem } from '../../models/navigation-item.model';
import { ModuleModel } from '../../models/module.model';
import { DashboardCountersService } from '../../services/dashboard-counters.service';
import { ModuleService } from '../../services/module.service';
import { IconComponent } from '../icon/icon';

@Component({
    selector: 'app-navigation',
    standalone: true,
    imports: [RouterLink, IconComponent],
    templateUrl: './navigation.html',
    styleUrl: './navigation.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavigationComponent {
    readonly navigation = signal<NavigationItem[]>([]);
    readonly expandedItems = signal<Record<string, boolean>>({});

    protected readonly orderCount = signal<number | null>(null);
    private readonly modulesService = inject(ModuleService);
    private readonly counters: DashboardCountersService = inject(DashboardCountersService);
    private readonly destroyRef: DestroyRef = inject(DestroyRef);

    constructor() {
        this.loadNavigation();
        afterNextRender(() => {
            this.counters
                .watch()
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe(({ data }) => this.orderCount.set(data.orders_in_initial_status));
        });
    }

    isExpanded(route: string): boolean {
        return this.expandedItems()[route] ?? false;
    }

    toggleItem(route: string): void {
        this.expandedItems.update((items) => ({ ...items, [route]: !items[route] }));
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
        return {
            title: module.title,
            route: module.path,
            icon: module.icon,
            children: module.children?.length
                ? module.children.map((child) => this.mapModuleToNavigation(child))
                : undefined,
        };
    }
}
