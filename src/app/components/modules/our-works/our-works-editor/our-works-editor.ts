import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    input,
    OnInit,
    signal,
} from '@angular/core';
import type { ProductPictureItem } from '../../../../models/products/product-picture-item.model';
import { InputFieldComponent } from '../../../fields/input-field/input-field';
import { SeoFieldsComponent } from '../../../fields/seo-fields/seo-fields';
import { TextareaFieldComponent } from '../../../fields/textarea-field/textarea-field';
import { ProductsEditorMediaComponent } from '../../products/products-editor-media/products-editor-media';
import type { OurWork } from '../../../../models/our-works/our-work.model';
import type { OurWorkPhoto } from '../../../../models/our-works/our-work-photo.model';
import type { OurWorkRequest } from '../../../../models/our-works/our-work-request.model';
import { NotificationService } from '../../../../services/notification.service';
import { OurWorkService } from '../../../../services/our-work.service';
import { PopupService } from '../../../../services/popup.service';

@Component({
    selector: 'app-our-works-editor',
    standalone: true,
    templateUrl: './our-works-editor.html',
    imports: [InputFieldComponent, SeoFieldsComponent, TextareaFieldComponent, ProductsEditorMediaComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OurWorksEditorComponent implements OnInit {
    private readonly service: OurWorkService = inject(OurWorkService);
    private readonly popup: PopupService = inject(PopupService);
    private readonly notifications: NotificationService = inject(NotificationService);
    private readonly destroyRef: DestroyRef = inject(DestroyRef);

    readonly id = input<number | null>(null);
    readonly recordId = signal<number | null>(null);
    readonly loading = signal<boolean>(false);
    readonly loadFailed = signal<boolean>(false);
    readonly saving = signal<boolean>(false);
    readonly name = signal<string>('');
    readonly car = signal<string>('');
    readonly description = signal<string>('');
    readonly seoTitle = signal<string>('');
    readonly seoDescription = signal<string>('');
    readonly seoKeywords = signal<string>('');
    readonly photos = signal<OurWorkPhoto[]>([]);
    readonly removedPhotoIds = signal<number[]>([]);
    readonly activeTab = signal<'info' | 'seo' | 'photos'>('info');
    private readonly pendingPictures = signal<ProductPictureItem[]>([]);
    readonly pendingFiles = computed<File[]>(() =>
        this.pendingPictures().flatMap((picture: ProductPictureItem) =>
            picture.file ? [picture.file] : [],
        ),
    );
    readonly gallery = computed<ProductPictureItem[]>(() => [
        ...this.photos()
            .filter((photo: OurWorkPhoto) => !this.removedPhotoIds().includes(photo.id))
            .map(
                (photo: OurWorkPhoto): ProductPictureItem => ({
                    id: photo.id,
                    file: null,
                    previewUrl: photo.preview || photo.url,
                    is_main: false,
                    position: photo.position,
                }),
            ),
        ...this.pendingPictures(),
    ]);
    readonly error = signal<string | null>(null);
    private savedFields: OurWorkRequest | null = null;

    constructor() {
        this.destroyRef.onDestroy(() => this.releasePendingPictures());
    }

    ngOnInit(): void {
        const id: number | null = this.id();
        this.recordId.set(id);
        if (id !== null) void this.load(id);
    }

    private async load(id: number): Promise<void> {
        this.loading.set(true);
        try {
            const work: OurWork = (await this.service.show(id)).data;
            this.name.set(work.name);
            this.car.set(work.car);
            this.description.set(work.description ?? '');
            this.seoTitle.set(work.seo_title ?? '');
            this.seoDescription.set(work.seo_description ?? '');
            this.seoKeywords.set(work.seo_keywords ?? '');
            this.photos.set(work.photos);
            this.savedFields = this.fields();
        } catch {
            this.loadFailed.set(true);
        } finally {
            this.loading.set(false);
        }
    }

    updateGallery(pictures: ProductPictureItem[]): void {
        const pending: ProductPictureItem[] = pictures.filter(
            (picture: ProductPictureItem) => picture.file !== null,
        );
        const invalidSize: boolean = pending.some(
            (picture: ProductPictureItem) => (picture.file?.size ?? 0) > 10 * 1024 * 1024,
        );
        if (invalidSize || pending.length > 20) {
            for (const picture of pending) {
                if (!this.pendingPictures().includes(picture))
                    URL.revokeObjectURL(picture.previewUrl);
            }
            this.error.set(
                invalidSize
                    ? 'Размер каждого файла не должен превышать 10 МБ.'
                    : 'За одно сохранение можно загрузить не более 20 фотографий.',
            );
            return;
        }

        const kept: Set<number | null> = new Set(
            pictures.map((picture: ProductPictureItem) => picture.id),
        );
        this.removedPhotoIds.set(
            this.photos()
                .filter((photo: OurWorkPhoto) => !kept.has(photo.id))
                .map((photo: OurWorkPhoto) => photo.id),
        );
        this.pendingPictures.set(pending);
        this.error.set(null);
    }

    private releasePendingPictures(): void {
        for (const picture of this.pendingPictures()) URL.revokeObjectURL(picture.previewUrl);
        this.pendingPictures.set([]);
    }

    async save(event: Event): Promise<void> {
        event.preventDefault();
        if (this.loading() || this.loadFailed() || this.saving()) return;

        const fields: OurWorkRequest = this.fields();
        if (!fields.name || !fields.car) {
            this.activeTab.set('info');
            this.error.set('Заполните название и авто.');
            return;
        }

        if (fields.name.length > 255 || fields.car.length > 255) {
            this.activeTab.set('info');
            this.error.set('Название и авто должны содержать не более 255 символов.');
            return;
        }

        this.saving.set(true);
        this.error.set(null);
        let stage: 'fields' | 'photos' = 'fields';
        try {
            let id: number | null = this.recordId();
            if (id === null) {
                const work: OurWork = (await this.service.create(fields)).data;
                id = work.id;
                this.recordId.set(id);
                this.photos.set(work.photos);
                this.savedFields = fields;
            } else if (this.haveFieldsChanged(fields)) {
                const work: OurWork = (await this.service.update(id, fields)).data;
                this.photos.set(work.photos);
                this.savedFields = fields;
            }

            stage = 'photos';
            const selectedFiles: File[] = this.pendingFiles();
            if (selectedFiles.length) {
                const work: OurWork = (await this.service.addPhotos(id, selectedFiles)).data;
                this.photos.set(work.photos);
                this.releasePendingPictures();
            }

            for (const photoId of this.removedPhotoIds()) {
                const work: OurWork = (await this.service.deletePhoto(id, photoId)).data;
                this.photos.set(work.photos);
                this.removedPhotoIds.update((ids: number[]): number[] =>
                    ids.filter((pendingId: number) => pendingId !== photoId),
                );
            }

            if (!this.destroyRef.destroyed) {
                this.notifications.success('Работа сохранена');
                this.popup.resolve();
            }
        } catch (error: unknown) {
            if (this.destroyRef.destroyed) return;
            this.activeTab.set(stage === 'photos' ? 'photos' : 'info');
            const detail: unknown =
                error instanceof HttpErrorResponse ? error.error?.message : null;
            const hint: string = typeof detail === 'string' ? ` ${detail}` : '';
            this.error.set(
                stage === 'photos'
                    ? `Поля работы сохранены, но не все изменения фотографий применены.${hint}`
                    : `Не удалось сохранить работу.${hint}`,
            );
        } finally {
            this.saving.set(false);
        }
    }

    cancel(): void {
        this.popup.resolve();
    }

    private fields(): OurWorkRequest {
        return {
            name: this.name().trim(),
            car: this.car().trim(),
            description: this.description().trim() || null,
            seo_title: this.seoTitle().trim() || null,
            seo_description: this.seoDescription().trim() || null,
            seo_keywords: this.seoKeywords().trim() || null,
        };
    }

    private haveFieldsChanged(fields: OurWorkRequest): boolean {
        return (
            this.savedFields?.name !== fields.name ||
            this.savedFields?.car !== fields.car ||
            this.savedFields?.description !== fields.description ||
            this.savedFields?.seo_title !== fields.seo_title ||
            this.savedFields?.seo_description !== fields.seo_description ||
            this.savedFields?.seo_keywords !== fields.seo_keywords
        );
    }
}
