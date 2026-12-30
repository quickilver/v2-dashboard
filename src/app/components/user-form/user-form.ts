import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProfileUpdateModel } from '../../models/profile-update.model';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

@Component({
    selector: 'app-user-form',
    imports: [FormsModule],
    templateUrl: './user-form.html',
    styleUrl: './user-form.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormComponent {
    private readonly authService = inject(AuthService);
    private readonly notifications = inject(NotificationService);

    readonly changingPassword = input<boolean>(false);
    readonly passwordChanged = output<void>();

    protected readonly name = signal<string>(this.authService.user()?.name ?? '');
    protected readonly email = signal<string>(this.authService.user()?.email ?? '');
    protected readonly currentPassword = signal<string>('');
    protected readonly password = signal<string>('');
    protected readonly passwordConfirmation = signal<string>('');
    readonly saving = signal<boolean>(false);

    protected readonly emailChanged = computed<boolean>(
        () => this.email().trim() !== this.authService.user()?.email,
    );

    readonly hasChanges = computed<boolean>(
        () =>
            this.name().trim() !== this.authService.user()?.name ||
            this.emailChanged() ||
            this.changingPassword(),
    );

    constructor() {
        effect(() => {
            if (!this.changingPassword()) {
                this.password.set('');
                this.passwordConfirmation.set('');
                this.currentPassword.set('');
            }
        });
    }

    protected async save(): Promise<void> {
        if (this.saving() || !this.hasChanges()) return;

        const profile: ProfileUpdateModel = {
            name: this.name().trim(),
            email: this.email().trim(),
        };

        if (!profile.name || !profile.email) {
            this.notifications.error('Заполните имя и электронную почту');
            return;
        }

        if (this.changingPassword()) {
            if (this.password() !== this.passwordConfirmation()) {
                this.notifications.error('Подтверждение пароля не совпадает');
                return;
            }

            profile.password = this.password();
            profile.password_confirmation = this.passwordConfirmation();
        }

        if (this.emailChanged() || this.changingPassword()) {
            profile.current_password = this.currentPassword();
        }

        this.saving.set(true);

        try {
            const user = await this.authService.updateProfile(profile);
            this.name.set(user.name);
            this.email.set(user.email);
            this.currentPassword.set('');
            if (this.changingPassword()) this.passwordChanged.emit();
            this.notifications.success(profile.password ? 'Пароль изменён' : 'Профиль сохранён');
        } catch (error: unknown) {
            if (this.authService.isAuthenticated()) {
                const message: unknown =
                    error instanceof HttpErrorResponse ? error.error?.message : null;
                this.notifications.error(
                    typeof message === 'string' ? message : 'Не удалось сохранить профиль',
                );
            }
        } finally {
            this.saving.set(false);
        }
    }
}
