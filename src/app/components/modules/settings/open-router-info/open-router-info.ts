import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import type { OpenRouterInfo } from '../../../../models/open-router/open-router-info.model';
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

    readonly loading = signal<boolean>(false);
    readonly result = signal<OpenRouterInfo | null>(null);
    readonly error = signal<string | null>(null);
    readonly resetLabels: Readonly<Partial<Record<string, string>>> = {
        daily: 'Ежедневно',
        weekly: 'Еженедельно',
        monthly: 'Ежемесячно',
    };

    async check(): Promise<void> {
        if (this.loading()) return;

        this.loading.set(true);
        this.error.set(null);
        this.result.set(null);

        try {
            this.result.set(await this.openRouter.info());
        } catch (error: unknown) {
            const message: unknown = error instanceof HttpErrorResponse ? error.error?.message : null;
            this.error.set(typeof message === 'string' ? message : 'Не удалось проверить ключ OpenRouter.');
        } finally {
            this.loading.set(false);
        }
    }
}
