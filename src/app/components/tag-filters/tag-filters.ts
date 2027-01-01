import {
    ChangeDetectionStrategy,
    Component,
    inject,
    input,
    model,
    OnInit,
    signal,
} from '@angular/core';
import type { TagModel } from '../../models/tag.model';
import type { TagModelType } from '../../models/tag-model-type.model';
import { PopupService } from '../../services/popup.service';
import { TagService } from '../../services/tag.service';
import { FilterGroupComponent } from '../filter-group/filter-group';
import { IconComponent } from '../icon/icon';

@Component({
    selector: 'app-tag-filters',
    imports: [FilterGroupComponent, IconComponent],
    templateUrl: './tag-filters.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagFiltersComponent implements OnInit {
    private readonly popupService = inject(PopupService);
    private readonly tagService = inject(TagService);

    readonly modelType = input.required<TagModelType>();
    readonly selectedTags = model.required<number[]>();
    protected readonly tags = signal<TagModel[]>([]);
    protected readonly loadingTags = signal(true);
    protected readonly tagsLoadFailed = signal(false);

    ngOnInit(): void {
        void this.loadTags();
    }

    protected async loadTags(): Promise<void> {
        this.loadingTags.set(true);
        this.tagsLoadFailed.set(false);
        try {
            this.tags.set(await this.tagService.listAll(this.modelType()));
        } catch {
            this.tagsLoadFailed.set(true);
        } finally {
            this.loadingTags.set(false);
        }
    }

    protected toggleTag(id: number, checked: boolean): void {
        this.selectedTags.update((tags) =>
            checked ? [...tags, id] : tags.filter((tagId) => tagId !== id),
        );
    }

    protected reset(): void {
        this.selectedTags.set([]);
    }

    protected cancel(): void {
        this.popupService.resolve();
    }

    protected apply(): void {
        this.popupService.resolve(this.selectedTags());
    }
}
