import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    model,
    OnInit,
    signal,
} from '@angular/core';
import type { SelectOption } from '../../../models/fields/select-option.model';
import type { TagModel } from '../../../models/tag.model';
import { PopupService } from '../../../services/popup.service';
import { TagService } from '../../../services/tag.service';
import { SelectFieldComponent } from '../../../components/fields/select-field/select-field';
import { FilterGroupComponent } from '../../../components/filter-group/filter-group';
import { IconComponent } from '../../../components/icon/icon';
import type { AccountsFilters } from './accounts-filters.model';

@Component({
    selector: 'app-accounts-filters',
    imports: [SelectFieldComponent, FilterGroupComponent, IconComponent],
    templateUrl: './accounts-filters.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountsFiltersComponent implements OnInit {
    private readonly popupService = inject(PopupService);
    private readonly tagService = inject(TagService);

    readonly filters = model.required<AccountsFilters>();

    protected readonly tags = signal<TagModel[]>([]);
    protected readonly loadingTags = signal<boolean>(true);
    protected readonly tagsLoadFailed = signal<boolean>(false);
    protected readonly activeCount = computed<number>(
        () => Number(this.filters().blocked !== null) + this.filters().tags.length,
    );
    protected readonly blockedOptions: SelectOption[] = [
        { label: 'Активные', value: 0 },
        { label: 'Заблокированные', value: 1 },
    ];

    ngOnInit(): void {
        void this.loadTags();
    }

    protected async loadTags(): Promise<void> {
        this.loadingTags.set(true);
        this.tagsLoadFailed.set(false);

        try {
            this.tags.set(await this.tagService.listAll('account'));
        } catch {
            this.tagsLoadFailed.set(true);
        } finally {
            this.loadingTags.set(false);
        }
    }

    protected setBlocked(value: string | number | null): void {
        this.filters.update((filters) => ({
            ...filters,
            blocked: value === null ? null : Number(value) === 1,
        }));
    }

    protected toggleTag(id: number, checked: boolean): void {
        this.filters.update((filters) => ({
            ...filters,
            tags: checked ? [...filters.tags, id] : filters.tags.filter((tagId) => tagId !== id),
        }));
    }

    protected reset(): void {
        this.filters.set({ blocked: null, tags: [] });
    }

    protected cancel(): void {
        this.popupService.resolve();
    }

    protected apply(): void {
        this.popupService.resolve(this.filters());
    }
}
