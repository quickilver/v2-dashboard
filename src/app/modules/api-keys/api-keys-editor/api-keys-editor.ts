import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    model,
    OnInit,
    signal,
} from '@angular/core';
import type { ApiKeyData } from '../../../models/api-keys/api-key-data.model';
import type { ApiKeyMethod } from '../../../models/api-keys/api-key-method.model';
import { ApiKeyService } from '../../../services/api-key.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { CalendarFieldComponent } from '../../../components/fields/calendar-field/calendar-field';
import { CheckboxFieldComponent } from '../../../components/fields/checkbox-field/checkbox-field';
import { InputFieldComponent } from '../../../components/fields/input-field/input-field';
import { FilterGroupComponent } from '../../../components/filter-group/filter-group';
import { SkeletonComponent } from '../../../components/skeleton/skeleton';
import type { ApiKeyMethodGroup } from './api-key-method-group.model';

@Component({
    selector: 'app-api-keys-editor',
    imports: [
        CalendarFieldComponent,
        CheckboxFieldComponent,
        FilterGroupComponent,
        InputFieldComponent,
        SkeletonComponent,
    ],
    templateUrl: './api-keys-editor.html',
    styleUrl: './api-keys-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiKeysEditorComponent implements OnInit {
    private readonly apiKeys = inject(ApiKeyService);
    private readonly notifications = inject(NotificationService);
    private readonly popup = inject(PopupService);

    readonly id = input<number | null>(null);
    protected readonly tab = signal<'info' | 'methods'>('info');
    protected readonly loading = signal<boolean>(true);
    protected readonly loadFailed = signal<boolean>(false);
    protected readonly saving = signal<boolean>(false);
    protected readonly title = model<string>('');
    protected readonly expiryDate = model<string>('');
    protected readonly fullAccess = model<boolean>(false);
    protected readonly withAuth = model<boolean>(false);
    private readonly methods = signal<ApiKeyMethod[]>([]);
    private readonly groupTitles: Readonly<Record<string, string>> = {
        accounts: 'Клиенты',
        'api-keys': 'API-ключи',
        attributes: 'Характеристики',
        backups: 'Резервные копии',
        categories: 'Категории',
        deliveries: 'Способы доставки',
        files: 'Файлы',
        logs: 'Журнал',
        modules: 'Модули',
        'open-router': 'OpenRouter',
        orders: 'Заказы',
        pages: 'Страницы',
        payments: 'Способы оплаты',
        prices: 'Типы цен',
        products: 'Товары',
        profile: 'Профиль',
        receives: 'Поступления',
        reports: 'Отчёты',
        settings: 'Настройки',
        slides: 'Слайды',
        statuses: 'Статусы',
        stores: 'Склады',
        suppliers: 'Контрагенты',
        tags: 'Теги',
        'task-groups': 'Группы задач',
        tasks: 'Задачи',
        templates: 'Шаблоны',
        users: 'Пользователи',
    };
    protected readonly methodGroups = computed<ApiKeyMethodGroup[]>(() => {
        const groups = new Map<string, ApiKeyMethodGroup>();

        for (const method of this.methods()) {
            const resource: string = method.uri.split('/')[2] ?? '';
            const key: string = ['login', 'logout', 'logout-all'].includes(resource)
                ? 'authentication'
                : resource || 'api';
            const group: ApiKeyMethodGroup = groups.get(key) ?? {
                key,
                title: key === 'authentication' ? 'Авторизация' : (this.groupTitles[key] ?? key),
                methods: [],
            };
            group.methods.push(method);
            groups.set(key, group);
        }

        return [...groups.values()].sort((first, second) =>
            first.title.localeCompare(second.title, 'ru'),
        );
    });
    protected readonly selected = signal<string[]>([]);
    protected readonly secret = signal<string | null>(null);

    ngOnInit(): void {
        void this.load();
    }

    private async load(): Promise<void> {
        try {
            const id: number | null = this.id();
            const [methods, apiKey] = await Promise.all([
                this.apiKeys.methods(),
                id === null ? null : this.apiKeys.show(id),
            ]);

            this.methods.set(methods);
            if (apiKey) {
                this.title.set(apiKey.title);
                this.selected.set(apiKey.methods ?? []);
                this.fullAccess.set(apiKey.full_access);
                this.withAuth.set(apiKey.with_auth);
                if (apiKey.expired_at) {
                    const date = new Date(apiKey.expired_at);
                    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
                    this.expiryDate.set(local.toISOString().slice(0, 10));
                }
            }
        } catch {
            this.loadFailed.set(true);
            this.notifications.error('Не удалось загрузить данные API-ключа');
        } finally {
            this.loading.set(false);
        }
    }

    protected selectedCount(group: ApiKeyMethodGroup): number {
        const selected: string[] = this.selected();
        return group.methods.filter((method) => selected.includes(method.id)).length;
    }

    protected selectMethod(methodId: string, checked: boolean): void {
        if (this.saving()) return;

        this.selected.update((selected) =>
            checked
                ? [...new Set([...selected, methodId])]
                : selected.filter((item) => item !== methodId),
        );
    }

    protected setExpiryPreset(amount: number, unit: 'days' | 'months'): void {
        const date: Date = new Date();

        if (unit === 'days') {
            date.setDate(date.getDate() + amount);
        } else {
            const originalDay: number = date.getDate();
            date.setDate(1);
            date.setMonth(date.getMonth() + amount);
            const lastDay: number = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
            date.setDate(Math.min(originalDay, lastDay));
        }

        const year: number = date.getFullYear();
        const month: string = String(date.getMonth() + 1).padStart(2, '0');
        const day: string = String(date.getDate()).padStart(2, '0');
        this.expiryDate.set(`${year}-${month}-${day}`);
    }

    protected async save(): Promise<void> {
        if (this.saving() || this.loadFailed() || this.secret()) return;

        const title: string = this.title().trim();
        if (!title) {
            this.tab.set('info');
            this.notifications.error('Введите название ключа');
            return;
        }

        const date: string = this.expiryDate();
        const expiry: Date | null = date ? new Date(`${date}T23:59:59`) : null;
        if (expiry && Number.isNaN(expiry.getTime())) {
            this.tab.set('info');
            this.notifications.error('Укажите корректные дату и время истечения');
            return;
        }

        const available: Set<string> = new Set(this.methods().map((method) => method.id));
        const data: ApiKeyData = {
            title,
            expired_at: expiry?.toISOString().replace(/\.\d{3}Z$/, '+00:00') ?? null,
            full_access: this.fullAccess(),
            with_auth: this.withAuth(),
            methods: this.selected().filter((route) => available.has(route)),
        };

        this.saving.set(true);

        try {
            const id: number | null = this.id();
            if (id === null) {
                const response = await this.apiKeys.create(data);
                this.secret.set(response.secret);
                this.notifications.success('API-ключ создан');
            } else {
                await this.apiKeys.update(id, data);
                this.notifications.success('API-ключ сохранён');
                this.popup.resolve();
            }
        } catch (error: unknown) {
            const message: unknown =
                error instanceof HttpErrorResponse ? error.error?.message : null;
            this.notifications.error(
                typeof message === 'string' ? message : 'Не удалось сохранить API-ключ',
            );
        } finally {
            this.saving.set(false);
        }
    }

    protected async copySecret(secret: string): Promise<void> {
        try {
            await navigator.clipboard.writeText(secret);
            this.notifications.success('API-ключ скопирован');
        } catch {
            this.notifications.error('Не удалось скопировать API-ключ');
        }
    }

    protected close(): void {
        this.popup.resolve();
    }
}
