import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import type { OpenRouterInfo } from '../../../../models/open-router/open-router-info.model';
import { NotificationService } from '../../../../services/notification.service';
import { OpenRouterService } from '../../../../services/open-router.service';

@Component({
    selector: 'app-open-router-info',
    standalone: true,
    imports: [CurrencyPipe, DatePipe],
    templateUrl: './open-router-info.html',
    styleUrl: './open-router-info.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OpenRouterInfoComponent {
    private readonly openRouter = inject(OpenRouterService);
    private readonly notificationService = inject(NotificationService);

    readonly loading = signal<boolean>(false);
    readonly result = signal<OpenRouterInfo | null>(null);
    readonly resetLabels: Readonly<Partial<Record<string, string>>> = {
        daily: 'Ежедневно',
        weekly: 'Еженедельно',
        monthly: 'Ежемесячно',
    };

    async check(): Promise<void> {
        if (this.loading()) return;

        this.loading.set(true);
        this.result.set(null);

        try {
            this.result.set(await this.openRouter.info());
            this.notificationService.success('Ключ OpenRouter активен');
        } catch (error: unknown) {
            const message: unknown = error instanceof HttpErrorResponse ? error.error?.message : null;
            this.notificationService.error(
                typeof message === 'string' && message.trim()
                    ? message
                    : 'Не удалось проверить ключ OpenRouter.',
            );
        } finally {
            this.loading.set(false);
        }
    }
}
