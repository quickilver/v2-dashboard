import { ChangeDetectionStrategy, Component, Signal, computed, inject, input, output } from '@angular/core';
import type { TagModelType } from '../../../models/tag-model-type.model';
import type { TagModel } from '../../../models/tag.model';
import { TagService } from '../../../services/tag.service';
import { AutocompleteBaseComponent } from '../autocomplete-field/autocomplete-field';

@Component({
    selector: 'app-autocomplete-tags-field',
    standalone: true,
    templateUrl: './autocomplete-tags-field.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutocompleteTagsFieldComponent extends AutocompleteBaseComponent<TagModel> {
    private readonly tagService = inject(TagService);
    readonly modelType = input.required<TagModelType>();
    readonly selectedTags = input<TagModel[]>([]);
    readonly disabled = input<boolean>(false);
    readonly selected = output<TagModel>();
    readonly submitted = output<string>();
    protected override readonly debounceMs: number = 250;

    readonly filteredItems: Signal<TagModel[]> = computed(() => {
        const query: string = this.search().trim().toLowerCase();
        const selectedIds: Set<number> = new Set(this.selectedTags().map((tag) => tag.id));
        return this.items().filter((tag) => query && tag.title.toLowerCase().includes(query) && !selectedIds.has(tag.id));
    });

    protected fetchItems(query: string): Promise<TagModel[]> {
        return this.tagService.search(query.trim(), this.modelType());
    }

    selectItem(tag: TagModel): void {
        if (this.disabled()) return;

        this.selected.emit(tag);
        this.clearSelection();
    }

    override onKeydown(event: KeyboardEvent): void {
        if (event.isComposing || this.disabled()) return;

        if (event.key === 'Enter') {
            event.preventDefault();
            const title: string = this.search().trim().replace(/\s+/g, ' ');
            const active: TagModel | undefined = this.isOpen() ? this.filteredItems()[this.activeIndex()] : undefined;
            if (active) {
                this.selectItem(active);
            } else if (title && !this.selectedTags().some((tag) => tag.title.toLowerCase() === title.toLowerCase())) {
                this.submitted.emit(title);
                this.clearSelection();
            }
            return;
        }

        super.onKeydown(event);
    }
}
