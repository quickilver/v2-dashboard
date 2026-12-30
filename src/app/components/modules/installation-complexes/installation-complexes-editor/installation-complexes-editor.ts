import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    input,
    OnInit,
    SecurityContext,
    signal,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import type { InstallationComplexRequest } from '../../../../models/installation-complexes/installation-complex-request.model';
import type { InstallationServicePrice } from '../../../../models/installation-complexes/installation-service-price.model';
import type { InstallationComplexesShowResponse } from '../../../../models/responses/installation-complexes/installation-complexes-show.response';
import { InstallationComplexService } from '../../../../services/installation-complex.service';
import { NotificationService } from '../../../../services/notification.service';
import { PopupService } from '../../../../services/popup.service';
import { InputFieldComponent } from '../../../fields/input-field/input-field';
import { SeoFieldsComponent } from '../../../fields/seo-fields/seo-fields';
import { WyswigFieldComponent } from '../../../fields/wyswig-field/wyswig-field';

@Component({
    selector: 'app-installation-complexes-editor',
    standalone: true,
    imports: [InputFieldComponent, SeoFieldsComponent, WyswigFieldComponent],
    templateUrl: './installation-complexes-editor.html',
    styleUrl: './installation-complexes-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallationComplexesEditorComponent implements OnInit {
    private readonly service: InstallationComplexService = inject(InstallationComplexService);
    private readonly popup: PopupService = inject(PopupService);
    private readonly notifications: NotificationService = inject(NotificationService);

    private readonly sanitizer: DomSanitizer = inject(DomSanitizer);

    private originalDescription: string | null = null;
    private loadedEditorDescription: string = '';

    readonly id = input<number | null>(null);
    readonly activeTab = signal<'info' | 'seo' | 'prices'>('info');
    readonly name = signal<string>('');
    readonly position = signal<string | number>(0);
    readonly description = signal<string>('');
    readonly seoTitle = signal<string>('');
    readonly seoDescription = signal<string>('');
    readonly seoKeywords = signal<string>('');
    readonly prices = signal<InstallationServicePrice[]>([]);
    readonly loading = signal<boolean>(false);
    readonly loadFailed = signal<boolean>(false);
    readonly saving = signal<boolean>(false);
    readonly error = signal<string | null>(null);

    ngOnInit(): void {
        const id: number | null = this.id();
        if (id !== null) void this.load(id);
    }

    private async load(id: number): Promise<void> {
        this.loading.set(true);
        try {
            const response: InstallationComplexesShowResponse = await this.service.show(id);
            this.name.set(response.data.name);
            this.position.set(response.data.position);
            this.originalDescription = response.data.description;
            this.loadedEditorDescription =
                this.sanitizer.sanitize(SecurityContext.HTML, this.originalDescription) ?? '';
            this.description.set(this.loadedEditorDescription);
            this.seoTitle.set(response.data.seo_title ?? '');
            this.seoDescription.set(response.data.seo_description ?? '');
            this.seoKeywords.set(response.data.seo_keywords ?? '');
            this.prices.set(response.data.prices);
        } catch {
            this.loadFailed.set(true);
        } finally {
            this.loading.set(false);
        }
    }

    addPrice(): void {
        this.prices.update((prices: InstallationServicePrice[]) => [
            ...prices,
            { name: '', price: '' },
        ]);
    }

    updatePrice(index: number, field: keyof InstallationServicePrice, value: string): void {
        this.prices.update((prices: InstallationServicePrice[]) =>
            prices.map((row: InstallationServicePrice, rowIndex: number) =>
                rowIndex === index ? { ...row, [field]: value } : row,
            ),
        );
    }

    removePrice(index: number): void {
        this.prices.update((prices: InstallationServicePrice[]) =>
            prices.filter((_row: InstallationServicePrice, rowIndex: number) => rowIndex !== index),
        );
    }

    async save(event: Event): Promise<void> {
        event.preventDefault();
        if (this.loading() || this.loadFailed() || this.saving()) return;

        const position: number = Number(this.position());
        if (
            this.position() === '' ||
            !Number.isInteger(position) ||
            position < 0 ||
            position > 2147483647
        ) {
            this.activeTab.set('info');
            this.error.set('Позиция должна быть целым числом от 0 до 2 147 483 647.');
            return;
        }

        const description: string = this.description().trim();
        const payload: InstallationComplexRequest = {
            name: this.name().trim(),
            position,
            seo_title: this.seoTitle().trim() || null,
            seo_description: this.seoDescription().trim() || null,
            seo_keywords: this.seoKeywords().trim() || null,
            description:
                description === this.loadedEditorDescription.trim()
                    ? this.originalDescription
                    : description || null,
            prices: this.prices().map((row: InstallationServicePrice) => ({
                name: row.name.trim(),
                price: row.price.trim(),
            })),
        };

        if (!payload.name || payload.name.length > 255) {
            this.activeTab.set('info');
            this.error.set('Укажите название до 255 символов.');
            return;
        }

        if ((payload.description?.length ?? 0) > 4000000) {
            this.activeTab.set('info');
            this.error.set(
                'HTML описания превышает 4 000 000 символов. Сократите описание или вставьте изображения через файловый менеджер.',
            );
            return;
        }

        const invalidIndex: number = payload.prices.findIndex(
            (row: InstallationServicePrice) =>
                !row.name || row.name.length > 255 || !row.price || row.price.length > 255,
        );

        if (invalidIndex !== -1) {
            this.activeTab.set('prices');
            this.error.set(
                'Строка ' +
                    (invalidIndex + 1) +
                    '. Укажите название и цену услуги. Каждое поле может содержать до 255 символов.',
            );
            return;
        }

        this.error.set(null);
        this.saving.set(true);
        const id: number | null = this.id();
        try {
            if (id === null) {
                await this.service.create(payload);
            } else {
                await this.service.update(id, payload);
            }
            this.notifications.success('Установочный комплекс сохранён');
            this.popup.resolve();
        } catch (error: unknown) {
            const detail: unknown =
                error instanceof HttpErrorResponse ? error.error?.message : null;
            this.error.set(
                typeof detail === 'string' ? detail : 'Не удалось сохранить установочный комплекс.',
            );
        } finally {
            this.saving.set(false);
        }
    }

    cancel(): void {
        this.popup.resolve();
    }
}
