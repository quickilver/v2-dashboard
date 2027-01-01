import { HttpErrorResponse } from '@angular/common/http';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    input,
    model,
    OnInit,
    signal,
} from '@angular/core';
import type { TemplateEntry } from '../../../models/templates/template-entry.model';
import type { TemplateModel } from '../../../models/templates/template.model';
import { ConfirmService } from '../../../services/confirm.service';
import { NotificationService } from '../../../services/notification.service';
import { PopupService } from '../../../services/popup.service';
import { TemplateService } from '../../../services/template.service';
import { InputFieldComponent } from '../../../components/fields/input-field/input-field';
import { TextareaFieldComponent } from '../../../components/fields/textarea-field/textarea-field';
import { IconComponent } from '../../../components/icon/icon';
import { SkeletonComponent } from '../../../components/skeleton/skeleton';

@Component({
    selector: 'app-templates-editor',
    imports: [InputFieldComponent, TextareaFieldComponent, IconComponent, SkeletonComponent],
    templateUrl: './templates-editor.html',
    styleUrl: './templates-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplatesEditorComponent implements OnInit {
    private readonly templates = inject(TemplateService);
    private readonly notifications = inject(NotificationService);
    private readonly popup = inject(PopupService);
    private readonly confirm = inject(ConfirmService);

    readonly id = input<number | null>(null);
    protected readonly tab = signal<'info' | 'content'>('info');
    protected readonly loading = signal<boolean>(false);
    protected readonly loadFailed = signal<boolean>(false);
    protected readonly saving = signal<boolean>(false);
    protected readonly confirmingRemoval = signal<boolean>(false);
    protected readonly title = model<string>('');
    protected readonly key = model<string>('');
    protected readonly content = signal<TemplateEntry[]>([]);

    ngOnInit(): void {
        const id: number | null = this.id();
        if (id !== null) void this.load(id);
    }

    private async load(id: number): Promise<void> {
        this.loading.set(true);

        try {
            const template: TemplateModel = await this.templates.show(id);
            this.title.set(template.title);
            this.key.set(template.key);
            this.content.set(template.content);
        } catch {
            this.loadFailed.set(true);
            this.notifications.error('Не удалось загрузить шаблон');
        } finally {
            this.loading.set(false);
        }
    }

    protected addEntry(): void {
        this.content.update((entries) => [...entries, { key: '', value: '' }]);
    }

    protected updateEntry(index: number, field: keyof TemplateEntry, value: string | number): void {
        this.content.update((entries) =>
            entries.map((entry, entryIndex) =>
                entryIndex === index ? { ...entry, [field]: String(value) } : entry,
            ),
        );
    }

    protected async removeEntry(index: number): Promise<void> {
        const entry: TemplateEntry | undefined = this.content()[index];
        if (!entry || this.confirmingRemoval() || this.saving()) return;

        if (entry.key || entry.value) {
            this.confirmingRemoval.set(true);
            try {
                const approved: boolean = await this.confirm.confirm(
                    'Удаление элемента контента',
                    'Удалить заполненный элемент из шаблона?',
                    'Удалить',
                    'Отмена',
                );
                if (!approved) return;
            } finally {
                this.confirmingRemoval.set(false);
            }
        }

        this.content.update((entries) => entries.filter((_, entryIndex) => entryIndex !== index));
    }

    protected async save(): Promise<void> {
        if (this.loading() || this.loadFailed() || this.saving() || this.confirmingRemoval())
            return;

        const data: Omit<TemplateModel, 'id'> = {
            title: this.title().trim(),
            key: this.key().trim(),
            content: this.content(),
        };

        if (!data.title || !data.key) {
            this.tab.set('info');
            this.notifications.error('Заполните название и ключ шаблона');
            return;
        }

        const id: number | null = this.id();
        this.saving.set(true);

        try {
            if (id === null) {
                await this.templates.create(data);
            } else {
                await this.templates.update(id, data);
            }

            this.notifications.success('Шаблон сохранён');
            this.popup.resolve(true);
        } catch (error: unknown) {
            const message: unknown =
                error instanceof HttpErrorResponse ? error.error?.message : null;
            this.notifications.error(
                typeof message === 'string' ? message : 'Не удалось сохранить шаблон',
            );
        } finally {
            this.saving.set(false);
        }
    }

    protected cancel(): void {
        this.popup.resolve();
    }
}
