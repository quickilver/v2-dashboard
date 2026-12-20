import {
    ChangeDetectionStrategy,
    Component,
    OnInit,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ModuleModel } from '../../models/module.model';
import { ModuleService } from '../../services/module.service';
import { IconComponent } from '../icon/icon';
import { SkeletonComponent } from '../skeleton/skeleton';

/**
 * Лендинг раздела админки: карточки-ссылки на подразделы,
 * доступные текущему пользователю.
 */
@Component({
    selector: 'app-quick-navigation',
    standalone: true,
    imports: [RouterLink, IconComponent, SkeletonComponent],
    templateUrl: './quick-navigation.html',
    styleUrl: './quick-navigation.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickNavigationComponent implements OnInit {
    protected readonly sectionIcons: Record<string, string> = {
        '/catalog': 'material/inventory_2',
        '/orders': 'material/shopping_basket',
        '/purchasing': 'material/shopping_cart',
        '/accounts': 'material/person_search',
        '/content': 'material/article',
        '/team': 'material/group',
        '/reports': 'material/pie_chart',
        '/settings': 'material/settings',
    };

    private readonly moduleService = inject(ModuleService);

    /** Путь модуля-контейнера, чьи дочерние модули нужно показать. */
    sectionPath = input<string>('');

    /** Текст пустого состояния. */
    emptyText = input<string>('Обратитесь к администратору, чтобы получить доступ к разделам.');

    readonly loading = signal<boolean>(true);
    readonly sections = signal<ModuleModel[]>([]);
    readonly failed = signal<boolean>(false);
    readonly modulesLoaded = output<ModuleModel[]>();

    ngOnInit(): void {
        this.loadSections();
    }

    private async loadSections(): Promise<void> {
        this.loading.set(true);
        this.failed.set(false);

        try {
            const response = await this.moduleService.available();
            this.sections.set(this.resolveSections(response.data));
            this.modulesLoaded.emit(response.data);
        } catch {
            this.sections.set([]);
            this.failed.set(true);
        } finally {
            this.loading.set(false);
        }
    }

    private resolveSections(modules: ModuleModel[]): ModuleModel[] {
        const normalize = (path: string): string => '/' + path.replace(/^\/+|\/+$/g, '');
        const sectionPath: string = this.sectionPath();
        const sections: ModuleModel[] = sectionPath
            ? (modules.find((module) => normalize(module.path) === normalize(sectionPath))
                  ?.children ?? [])
            : modules;
        return sections.map((section) => ({ ...section, path: normalize(section.path) }));
    }
}
