import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    model,
    signal,
    untracked,
} from '@angular/core';
import type { TagModelType } from '../../../models/tag-model-type.model';
import type { TagModel } from '../../../models/tag.model';
import { NotificationService } from '../../../services/notification.service';
import { TagService } from '../../../services/tag.service';
import { AutocompleteTagsFieldComponent } from '../autocomplete-tags-field/autocomplete-tags-field';

@Component({
    selector: 'app-tags-field',
    standalone: true,
    imports: [AutocompleteTagsFieldComponent],
    templateUrl: './tags-field.html',
    styleUrl: './tags-field.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagsFieldComponent {
    private readonly notificationService = inject(NotificationService);
    readonly modelType = input.required<TagModelType>();
    readonly active = input<boolean>(true);
    readonly disabled = input<boolean>(false);
    private readonly tagService = inject(TagService);
    readonly tags = model<TagModel[]>([]);
    private readonly catalogTags = signal<TagModel[]>([]);
    private readonly tagListLoaded = signal<boolean>(false);
    readonly loadingTags = signal<boolean>(false);
    readonly tagListError = signal<boolean>(false);
    readonly selectedTagIds = computed<Set<number>>(
        () => new Set(this.tags().map((tag) => tag.id)),
    );
    readonly availableTags = computed<TagModel[]>(() => {
        const tags: Map<number, TagModel> = new Map(
            [...this.catalogTags(), ...this.tags()].map((tag) => [tag.id, tag]),
        );
        return [...tags.values()].sort((first, second) =>
            first.title.localeCompare(second.title, 'ru'),
        );
    });
    readonly savingTag = model<boolean>(false);

    constructor() {
        effect(() => {
            if (this.active()) untracked(() => void this.loadTags());
        });
    }

    async loadTags(): Promise<void> {
        if (this.loadingTags() || this.tagListLoaded()) return;

        this.loadingTags.set(true);
        this.tagListError.set(false);
        try {
            const tags: TagModel[] = await this.tagService.listAll(this.modelType());
            this.catalogTags.update((current) => [...tags, ...current]);
            this.tagListLoaded.set(true);
        } catch {
            this.tagListError.set(true);
        } finally {
            this.loadingTags.set(false);
        }
    }

    toggleTag(tag: TagModel): void {
        if (this.selectedTagIds().has(tag.id)) {
            this.removeTag(tag.id);
        } else {
            this.addTag(tag);
        }
    }

    addTag(tag: TagModel): void {
        this.tags.update((tags) =>
            tags.some((item) => item.id === tag.id) ? tags : [...tags, tag],
        );
    }

    removeTag(id: number): void {
        this.tags.update((tags) => tags.filter((tag) => tag.id !== id));
    }

    async createTag(title: string): Promise<void> {
        if (this.savingTag() || this.disabled()) return;

        this.savingTag.set(true);
        try {
            const tag: TagModel = await this.tagService.create(title, this.modelType());
            this.catalogTags.update((tags) => [...tags.filter((item) => item.id !== tag.id), tag]);
            this.addTag(tag);
        } catch {
            this.notificationService.error('Не удалось добавить тег');
        } finally {
            this.savingTag.set(false);
        }
    }
}
