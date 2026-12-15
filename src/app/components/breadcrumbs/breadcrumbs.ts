import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { ModuleModel } from '../../models/module.model';
import { ModuleService } from '../../services/module.service';
import { IconComponent } from '../icon/icon';

interface BreadcrumbItem {
    title: string;
    route: string | null;
    current: boolean;
}

@Component({
    selector: 'app-breadcrumbs',
    standalone: true,
    imports: [RouterLink, IconComponent],
    templateUrl: './breadcrumbs.html',
    styleUrl: './breadcrumbs.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbsComponent {
    private readonly router = inject(Router);
    private readonly modulesService = inject(ModuleService);
    private readonly modules = signal<ModuleModel[]>([]);
    private readonly currentPath = signal(this.normalizePath(this.router.url));

    protected readonly items = computed<BreadcrumbItem[]>(() => {
        const trail = this.findTrail(this.modules(), this.currentPath());

        if (trail.length === 0) return [];

        return [
            { title: 'Главная', route: '/', current: false },
            ...trail.map((module, index) => ({
                title: module.title,
                route:
                    index < trail.length - 1 && this.hasRoute(module.path)
                        ? this.normalizePath(module.path)
                        : null,
                current: index === trail.length - 1,
            })),
        ];
    });

    constructor() {
        this.router.events
            .pipe(
                filter((event): event is NavigationEnd => event instanceof NavigationEnd),
                takeUntilDestroyed(),
            )
            .subscribe((event) => this.currentPath.set(this.normalizePath(event.urlAfterRedirects)));

        void this.loadModules();
    }

    private async loadModules(): Promise<void> {
        try {
            const response = await this.modulesService.available();
            this.modules.set(response.data);
        } catch {
            this.modules.set([]);
        }
    }

    private findTrail(modules: ModuleModel[], currentPath: string): ModuleModel[] {
        for (const module of modules) {
            if (this.normalizePath(module.path) === currentPath) return [module];

            const childTrail = this.findTrail(module.children ?? [], currentPath);
            if (childTrail.length > 0) return [module, ...childTrail];
        }

        return [];
    }

    private hasRoute(path: string): boolean {
        const route = this.normalizePath(path).replace(/^\//, '');
        return this.router.config.some((item) => item.path === route);
    }

    private normalizePath(path: string): string {
        const normalized = path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
        return normalized ? `/${normalized}` : '/';
    }
}
