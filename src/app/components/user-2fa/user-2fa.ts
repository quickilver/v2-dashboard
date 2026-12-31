import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { PasskeyService } from '../../services/passkey.service';
import { NotificationService } from '../../services/notification.service';
import { PasskeyStatusResponse } from '../../models/responses/auth/passkey-status.response';

@Component({
    selector: 'app-user-2fa',
    imports: [FormsModule],
    templateUrl: './user-2fa.html',
    styleUrl: './user-2fa.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class User2faComponent implements OnInit {
    private readonly passkeys = inject(PasskeyService);
    private readonly notifications = inject(NotificationService);
    readonly status = signal<PasskeyStatusResponse | null>(null);
    readonly busy = signal<boolean>(false);
    readonly loadError = signal<boolean>(false);
    readonly password = signal<string>('');
    readonly recoveryCode = signal<string>('');
    readonly recoveryMode = signal<boolean>(false);
    readonly editing = signal<boolean>(false);
    readonly codes = signal<string[]>([]);

    ngOnInit(): void {
        if (typeof window !== 'undefined') void this.load();
    }

    supported(): boolean {
        return this.passkeys.supported();
    }

    async load(): Promise<void> {
        this.loadError.set(false);
        try {
            this.status.set(await this.passkeys.status());
        } catch {
            this.loadError.set(true);
        }
    }

    cancel(): void {
        this.editing.set(false);
        this.password.set('');
        this.recoveryCode.set('');
        this.recoveryMode.set(false);
    }

    async submit(): Promise<void> {
        if (this.busy() || !this.password()) return;
        if (this.recoveryMode() && !/^[a-f0-9]{32}$/i.test(this.recoveryCode().trim())) {
            this.notifications.error('Введите резервный код из 32 символов.');
            return;
        }
        this.busy.set(true);
        try {
            if (this.status()?.enabled) {
                await this.passkeys.disable(
                    this.password(),
                    this.recoveryMode() ? this.recoveryCode().trim() : undefined,
                );
                this.codes.set([]);
                this.notifications.success('Ключ доступа отключён.');
            } else {
                this.codes.set(await this.passkeys.register(this.password()));
                this.notifications.success('Ключ доступа подключён.');
            }
            this.cancel();
            await this.load();
        } catch (error: unknown) {
            const message: string =
                error instanceof HttpErrorResponse
                    ? (error.error?.errors?.passkey?.[0] ??
                      'Не удалось изменить настройку безопасности.')
                    : 'Действие отменено или ключ доступа недоступен.';
            this.notifications.error(message);
        } finally {
            this.password.set('');
            this.recoveryCode.set('');
            this.busy.set(false);
        }
    }

    async copyCodes(): Promise<void> {
        try {
            await navigator.clipboard.writeText(this.codes().join('\n'));
            this.notifications.success('Резервные коды скопированы.');
        } catch {
            this.notifications.error('Не удалось скопировать. Выделите коды вручную.');
        }
    }
}
