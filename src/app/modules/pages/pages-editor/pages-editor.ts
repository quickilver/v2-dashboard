import type { TagModel } from '../../../models/tag.model';
import { TagsFieldComponent } from '../../../components/fields/tags-field/tags-field';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    input,
    model,
    signal,
    OnInit,
} from '@angular/core';
import { InputFieldComponent } from '../../../components/fields/input-field/input-field';
import { CheckboxFieldComponent } from '../../../components/fields/checkbox-field/checkbox-field';
import { WyswigFieldComponent } from '../../../components/fields/wyswig-field/wyswig-field';
import { PageService } from '../../../services/page.service';
import { PopupService } from '../../../services/popup.service';
import { NotificationService } from '../../../services/notification.service';
import { PageModel } from '../../../models/page.model';
import { SkeletonComponent } from '../../../components/skeleton/skeleton';

@Component({
    selector: 'app-pages-editor',
    standalone: true,
    imports: [InputFieldComponent, CheckboxFieldComponent, WyswigFieldComponent, SkeletonComponent, TagsFieldComponent],
    templateUrl: './pages-editor.html',
    styleUrl: './pages-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PagesEditorComponent implements OnInit {
    private readonly pageService = inject(PageService);
    private readonly popupService = inject(PopupService);
    private readonly notificationService = inject(NotificationService);

    readonly tags = signal<TagModel[]>([]);
    readonly savingTag = signal<boolean>(false);

    id = input<number | null>(null);
    duplicateFromId = input<number | null>(null);

    isEditMode = signal<boolean>(false);
    loading = signal<boolean>(false);
    saving = signal<boolean>(false);
    tab = signal<string>('info');

    title = model<string>('');
    alias = model<string>('');
    h1 = model<string>('');
    position = model<number>(0);
    display = model<boolean>(false);

    seoTitle = model<string>('');
    seoDescription = model<string>('');
    seoKeywords = model<string>('');

    content = model<string>('');

    ngOnInit(): void {
        const pageId: number | null = this.id() ?? this.duplicateFromId();
        if (pageId !== null) {
            this.isEditMode.set(this.id() !== null);
            this.loadPage(pageId);
        }
    }

    private async loadPage(id: number): Promise<void> {
        this.loading.set(true);
        try {
            const response = await this.pageService.show(id);
            const page = response.data;
            this.title.set(page.title);
            this.tags.set(page.tags ?? []);
            this.alias.set(this.isEditMode() ? page.alias : '');
            this.h1.set(page.h1 ?? '');
            this.position.set(page.position ?? 0);
            this.display.set(page.display);
            this.seoTitle.set(page.seo_title ?? '');
            this.seoDescription.set(page.seo_description ?? '');
            this.seoKeywords.set(page.seo_keywords ?? '');
            this.content.set(page.content ?? '');
        } catch {
            this.notificationService.error('Не удалось загрузить данные страницы');
        } finally {
            this.loading.set(false);
        }
    }

    async onSave(): Promise<void> {
        if (this.saving() || this.savingTag()) return;

        this.saving.set(true);

        try {
            const data: Partial<PageModel> & { tag_ids: number[] } = {
                tag_ids: this.tags().map((tag) => tag.id),
                title: this.title().trim(),
                alias: this.alias().trim(),
                h1: this.h1().trim() || null,
                position: this.position(),
                display: this.display(),
                seo_title: this.seoTitle().trim() || null,
                seo_description: this.seoDescription().trim() || null,
                seo_keywords: this.seoKeywords().trim() || null,
                content: this.content() || null,
            };

            if (this.isEditMode()) {
                await this.pageService.update(this.id()!, data);
            } else {
                await this.pageService.create(data);
            }

            this.notificationService.success('Страница успешно сохранена');
            this.popupService.resolve();
        } catch (response: any) {
            this.notificationService.error(
                response.error?.message || 'Ошибка при сохранении страницы',
            );
        } finally {
            this.saving.set(false);
        }
    }

    onCancel(): void {
        this.popupService.resolve();
    }

    isActiveTab(tab: string): boolean {
        return this.tab() === tab;
    }

    changeTab(tab: string): void {
        this.tab.set(tab);
    }
}
