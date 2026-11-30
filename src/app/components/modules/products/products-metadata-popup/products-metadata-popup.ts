import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { ProductMetadataJobError } from '../../../../models/products/product-metadata-job-error';
import type { GeneratedProductMetadata } from '../../../../models/products/generated-product-metadata.model';
import { OpenRouterService } from '../../../../services/open-router.service';
import { ProductService } from '../../../../services/product.service';
import { PopupService } from '../../../../services/popup.service';
import { SkeletonComponent } from '../../../skeleton/skeleton';

@Component({
    selector: 'app-products-metadata-popup',
    standalone: true,
    imports: [SkeletonComponent],
    templateUrl: './products-metadata-popup.html',
    styleUrl: './products-metadata-popup.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsMetadataPopupComponent implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly openRouter = inject(OpenRouterService);
    private readonly productService = inject(ProductService);
    private readonly popupService = inject(PopupService);

    readonly title = input.required<string>();
    readonly replaceDescription = input<boolean>(false);
    readonly yandex = input<boolean>(false);
    readonly sku = input<string>('');
    readonly media = input<boolean>(false);
    readonly tab = signal<'description' | 'attributes'>('description');
    readonly loading = signal<boolean>(false);
    readonly providerResponse = signal<string | null>(null);
    readonly errorMessage = signal<string | null>(null);
    readonly result = signal<GeneratedProductMetadata | null>(null);

    readonly canApply = computed<boolean>(() => {
        const metadata: GeneratedProductMetadata | null = this.result();
        return metadata !== null && (!this.media() || Boolean(metadata.image_urls?.length));
    });

    ngOnInit(): void {
        void this.loadMetadata();
    }

    apply(): void {
        const result: GeneratedProductMetadata | null = this.result();
        if (result && this.canApply()) this.popupService.resolve(result);
    }

    removeAttribute(title: string): void {
        this.result.update((result) => result && {
            ...result,
            attributes: result.attributes.filter((attribute) => attribute.title !== title),
        });
    }

    removePhoto(url: string): void {
        this.result.update((result) => result && {
            ...result,
            image_urls: result.image_urls?.filter((imageUrl) => imageUrl !== url),
        });
    }

    cancel(): void {
        this.popupService.resolve();
    }

    async loadMetadata(): Promise<void> {
        if (this.loading()) return;

        this.loading.set(true);
        this.errorMessage.set(null);
        this.providerResponse.set(null);
        this.result.set(null);

        try {
            if (this.yandex()) {
                const photos: string[] | null = await firstValueFrom(
                    this.productService.searchImages(this.title(), this.sku()).pipe(takeUntilDestroyed(this.destroyRef)),
                    { defaultValue: null },
                );
                if (photos !== null) this.result.set({ description: '', attributes: [], image_urls: photos });
            } else {
                this.result.set(await this.openRouter.productMetadata(this.title(), this.destroyRef, this.media()));
            }
        } catch (error: unknown) {
            if (error instanceof ProductMetadataJobError) {
                this.providerResponse.set(error.providerResponse ?? null);
            }
            const message: unknown = error instanceof HttpErrorResponse ? error.error?.message : error instanceof Error ? error.message : null;
            const fallback: string = error instanceof HttpErrorResponse && error.status === 504
                ? 'Поиск занял слишком много времени. Нажмите «Повторить».'
                : this.media() ? 'Не удалось найти фото товара.' : 'Не удалось заполнить описание товара.';
            this.errorMessage.set(typeof message === 'string' ? message : fallback);
        } finally {
            this.loading.set(false);
        }
    }
}
