import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { IconComponent } from '../../components/icon/icon';
import { FormsModule } from '@angular/forms';
import { NotificationService } from '../../services/notification.service';
import { PasskeyService } from '../../services/passkey.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [IconComponent, FormsModule],
    templateUrl: './login.html',
    styleUrl: './login.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
    private readonly authService = inject(AuthService);
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);
    private readonly passkeys = inject(PasskeyService);

    readonly email = signal('');
    readonly password = signal('');
    readonly loading = signal<boolean>(false);
    readonly showPassword = signal<boolean>(false);
    readonly remember = signal<boolean>(true);
    readonly showRecoveryHelp = signal<boolean>(false);
    readonly passkeyLoading = signal<boolean>(false);

    highlightRoads(event: PointerEvent): void {
        const map: HTMLElement = event.currentTarget as HTMLElement;
        const bounds: DOMRect = map.getBoundingClientRect();
        map.style.setProperty('--map-x', `${event.clientX - bounds.left}px`);
        map.style.setProperty('--map-y', `${event.clientY - bounds.top}px`);
    }

    private async finish(): Promise<void> {
        this.password.set('');
        await this.router.navigate(['/']);
        this.notificationService.success('Добро пожаловать ' + this.authService.user()?.name);
    }

    async loginWithPasskey(): Promise<void> {
        if (this.loading()) return;
        if (!this.passkeys.supported()) {
            this.notificationService.error('Ключи доступа недоступны в этом браузере.');
            return;
        }
        this.loading.set(true);
        this.passkeyLoading.set(true);
        try {
            const challenge = await this.authService.passkeyOptions();
            const credential: PublicKeyCredentialJSON = await this.passkeys.assert(
                challenge.options,
            );
            await this.authService.completePasskey(challenge.ticket, credential, this.remember());
            await this.finish();
        } catch {
            this.notificationService.error(
                'Не удалось войти с ключом доступа. Повторите попытку или войдите по паролю.',
            );
        } finally {
            this.passkeyLoading.set(false);
            this.loading.set(false);
        }
    }

    async onSubmit(): Promise<void> {
        if (this.loading()) return;
        if (!this.email().trim() || !this.password()) {
            this.notificationService.error('Заполните E-mail и пароль');

            return;
        }

        this.loading.set(true);

        try {
            await this.authService.login(this.email().trim(), this.password(), this.remember());
            await this.finish();
        } catch {
            this.notificationService.error('Неверный E-mail или пароль');
        } finally {
            this.loading.set(false);
        }
    }
}
