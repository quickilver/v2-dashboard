import type { TagModel } from '../../../models/tag.model';
import { TagsFieldComponent } from '../../../components/fields/tags-field/tags-field';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { Slide } from '../../../models/slides/slide.model';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { SlideService } from '../../../services/slide.service';
import { CheckboxFieldComponent } from '../../../components/fields/checkbox-field/checkbox-field';
import { InputFieldComponent } from '../../../components/fields/input-field/input-field';
import { PictureFieldComponent } from '../../../components/fields/picture-field/picture-field';
import { TextareaFieldComponent } from '../../../components/fields/textarea-field/textarea-field';
import { SkeletonComponent } from '../../../components/skeleton/skeleton';

@Component({
    selector: 'app-slides-editor',
    standalone: true,
    imports: [
        InputFieldComponent,
        TextareaFieldComponent,
        CheckboxFieldComponent,
        PictureFieldComponent,
        SkeletonComponent,
        TagsFieldComponent,
    ],
    templateUrl: './slides-editor.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlidesEditorComponent implements OnInit {
    private readonly slideService = inject(SlideService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);

    readonly tags = signal<TagModel[]>([]);
    readonly savingTag = signal<boolean>(false);

    readonly id = input<number | null>(null);
    readonly loading = signal<boolean>(false);
    readonly failed = signal<boolean>(false);
    readonly saving = signal<boolean>(false);
    readonly tab = signal<'info' | 'tags'>('info');

    readonly title = signal<string>('');
    readonly description = signal<string>('');
    readonly alias = signal<string>('');
    readonly href = signal<string>('');
    readonly button = signal<string>('');
    readonly display = signal<boolean>(false);
    readonly picture = signal<string>('');
    readonly pictureFile = signal<File | null>(null);

    ngOnInit(): void {
        const id: number | null = this.id();
        if (id !== null) void this.loadSlide(id);
    }

    private async loadSlide(id: number): Promise<void> {
        this.loading.set(true);
        try {
            const slide: Slide = (await this.slideService.show(id)).data;
            this.title.set(slide.title);
            this.tags.set(slide.tags ?? []);
            this.description.set(slide.description ?? '');
            this.alias.set(slide.alias);
            this.href.set(slide.href ?? '');
            this.button.set(slide.button ?? '');
            this.display.set(slide.display);
            this.picture.set(slide.picture);
        } catch {
            this.failed.set(true);
            this.notificationService.error('Не удалось загрузить слайд');
        } finally {
            this.loading.set(false);
        }
    }

    async onSave(): Promise<void> {
        if (this.loading() || this.failed() || this.saving() || this.savingTag()) return;

        this.saving.set(true);
        try {
            const data: FormData = new FormData();
            data.set('title', this.title().trim());
            data.set('description', this.description().trim());
            data.set('alias', this.alias().trim());
            data.set('href', this.href().trim());
            data.set('button', this.button().trim());
            data.set('display', this.display() ? '1' : '0');
            data.set('tag_ids', JSON.stringify(this.tags().map((tag) => tag.id)));
            const file: File | null = this.pictureFile();
            if (file !== null) data.set('picture', file);

            const id: number | null = this.id();
            if (id === null) {
                await this.slideService.create(data);
            } else {
                await this.slideService.update(id, data);
            }

            this.notificationService.success('Слайд сохранён');
            this.popupService.resolve();
        } catch (error: unknown) {
            const message: unknown =
                error instanceof HttpErrorResponse ? error.error?.message : null;
            this.notificationService.error(
                typeof message === 'string' ? message : 'Не удалось сохранить слайд',
            );
        } finally {
            this.saving.set(false);
        }
    }

    onCancel(): void {
        this.popupService.resolve();
    }
}
