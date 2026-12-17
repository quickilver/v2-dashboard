import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    model,
    signal,
    OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputFieldComponent } from '../../../fields/input-field/input-field';
import { CheckboxFieldComponent } from '../../../fields/checkbox-field/checkbox-field';
import { AuthService } from '../../../../services/auth.service';
import { UserService } from '../../../../services/user.service';
import { ModuleService } from '../../../../services/module.service';
import { PopupService } from '../../../../services/popup.service';
import { NotificationService } from '../../../../services/notification.service';
import { UserModel } from '../../../../models/user.model';
import { ModuleModel } from '../../../../models/module.model';
import { SkeletonComponent } from '../../../skeleton/skeleton';

@Component({
    selector: 'app-users-editor',
    standalone: true,
    imports: [FormsModule, InputFieldComponent, CheckboxFieldComponent, SkeletonComponent],
    templateUrl: './users-editor.html',
    styleUrl: './users-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersEditorComponent implements OnInit {
    private readonly userService = inject(UserService);
    private readonly authService = inject(AuthService);
    private readonly moduleService = inject(ModuleService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);

    id = input<number | null>(null);
    duplicateFromId = input<number | null>(null);

    isEditMode = signal<boolean>(false);
    loading = signal<boolean>(false);
    saving = signal<boolean>(false);
    tab = signal<string>('info');

    name = model<string>('');
    email = model<string>('');
    password = model<string>('');
    fullAccess = model<boolean>(false);
    readonly canSetFullAccess = computed<boolean>(() => this.authService.user()?.full_access === true);

    modules = signal<ModuleModel[]>([]);
    permissions = signal<number[]>([]);

    permissionsCount = computed<number>(() => this.permissions().length);

    flatModules = computed(() => {
        const result: { module: ModuleModel; children: ModuleModel[] }[] = [];
        for (const parent of this.modules()) {
            result.push({
                module: parent,
                children: parent.children ?? [],
            });
        }
        return result;
    });

    ngOnInit(): void {
        this.loadModules();
        const userId: number | null = this.id() ?? this.duplicateFromId();
        if (userId !== null) {
            this.isEditMode.set(this.id() !== null);
            this.loadUser(userId);
        }
    }

    private async loadModules(): Promise<void> {
        try {
            const response = await this.moduleService.index();
            this.modules.set(response.data);
        } catch {
            this.notificationService.error('Не удалось загрузить модули');
        }
    }

    private async loadUser(id: number): Promise<void> {
        this.loading.set(true);
        try {
            const response = await this.userService.show(id);
            const user = response.data;
            this.name.set(user.name);
            this.email.set(this.isEditMode() ? user.email : '');
            this.fullAccess.set(user.full_access);
            this.permissions.set(this.normalizePermissions(user.permissions));
        } catch {
            this.notificationService.error('Не удалось загрузить данные пользователя');
        } finally {
            this.loading.set(false);
        }
    }

    private normalizePermissions(permissions?: number[] | { id: number }[]): number[] {
        if (!permissions) return [];
        return permissions.map((permission) =>
            typeof permission === 'number' ? permission : permission.id,
        );
    }

    async onSave(): Promise<void> {
        this.saving.set(true);

        try {
            const data: Partial<UserModel> & { permissions?: number[]; password?: string } = {
                name: this.name().trim(),
                email: this.email().trim(),
                permissions: this.permissions(),
            };

            if (this.canSetFullAccess()) {
                data.full_access = this.fullAccess();
            }

            const password = this.password().trim();
            if (password) {
                data.password = password;
            }

            if (this.isEditMode()) {
                await this.userService.update(this.id()!, data);
            } else {
                await this.userService.create(data);
            }

            this.notificationService.success('Пользователь успешно сохранён');
            this.popupService.resolve();
        } catch (response: any) {
            this.notificationService.error(response.error?.message || 'Ошибка сохранения');
        } finally {
            this.saving.set(false);
        }
    }

    onCancel(): void {
        this.popupService.resolve();
    }

    toggleModule(moduleId: number): void {
        this.permissions.update((list) => {
            if (list.includes(moduleId)) {
                return list.filter((id) => id !== moduleId);
            }
            return [...list, moduleId];
        });
    }

    isActiveTab(tab: string): boolean {
        return this.tab() === tab;
    }

    changeTab(tab: string): void {
        this.tab.set(tab);
    }
}
