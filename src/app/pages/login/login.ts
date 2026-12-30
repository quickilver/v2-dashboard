import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { IconComponent } from '../../components/icon/icon';
import { FormsModule } from '@angular/forms';
import { NotificationService } from '../../services/notification.service';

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

    readonly email = signal('');
    readonly password = signal('');
    readonly loading = signal<boolean>(false);
    readonly showPassword = signal<boolean>(false);
    readonly remember = signal<boolean>(true);
    readonly showRecoveryHelp = signal<boolean>(false);

    highlightRoads(event: PointerEvent): void {
        const map: HTMLElement = event.currentTarget as HTMLElement;
        const bounds: DOMRect = map.getBoundingClientRect();
        map.style.setProperty('--map-x', `${event.clientX - bounds.left}px`);
        map.style.setProperty('--map-y', `${event.clientY - bounds.top}px`);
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
            await this.router.navigate(['/']);

            this.notificationService.success('Добро пожаловать ' + this.authService.user()?.name);
        } catch {
            this.notificationService.error('Неверный E-mail или пароль');
        } finally {
            this.loading.set(false);
        }
    }
}
