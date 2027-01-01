import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    model,
    OnInit,
    signal,
} from '@angular/core';
import { IconComponent } from '../../../components/icon/icon';
import { AttributeService } from '../../../services/attribute.service';
import { AttributeShortModel } from '../../../models/attributes/attribute-short.model';
import { AttributeValueModel } from '../../../models/attributes/attribute-value.model';
import type { ProductAttributeFilter } from '../../../models/products/product-attribute-filter.model';
import { AutocompleteAttributesFieldComponent } from '../../../components/fields/autocomplete-attributes-field/autocomplete-attributes-field';
import type { AttributeFilterView } from './attribute-filter-view.model';

@Component({
    selector: 'app-products-filters-attributes',
    standalone: true,
    imports: [IconComponent, AutocompleteAttributesFieldComponent],
    templateUrl: './products-filters-attributes.html',
    styleUrl: './products-filters-attributes.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsFiltersAttributesComponent implements OnInit {
    private readonly attributeService = inject(AttributeService);

    value = model<ProductAttributeFilter[]>([]);

    expanded = signal<boolean>(false);
    expandedGroups = signal<Record<number, boolean>>({});

    private titles = signal<Record<number, string>>({});
    private values = signal<Record<number, AttributeValueModel[]>>({});
    private loadingValues = signal<Record<number, boolean>>({});

    count = computed<number>(() => this.value().length);

    selectedIds = computed<number[]>(() => this.value().map((filter) => filter.id));

    filters = computed<AttributeFilterView[]>(() => {
        const titles = this.titles();
        const values = this.values();
        const loadingValues = this.loadingValues();

        return this.value().map((filter) => ({
            id: filter.id,
            title: titles[filter.id] ?? `#${filter.id}`,
            values: values[filter.id] ?? [],
            selectedValues: filter.values,
            loading: loadingValues[filter.id] ?? false,
        }));
    });

    ngOnInit(): void {
        for (const filter of this.value()) this.loadValues(filter.id);
    }

    toggle(): void {
        this.expanded.update((expanded) => !expanded);
    }

    isExpanded(attributeId: number): boolean {
        return this.expandedGroups()[attributeId] ?? true;
    }

    toggleGroup(attributeId: number): void {
        this.expandedGroups.update((groups) => ({
            ...groups,
            [attributeId]: !this.isExpanded(attributeId),
        }));
    }

    select(attribute: AttributeShortModel): void {
        this.titles.update((titles) => ({ ...titles, [attribute.id]: attribute.title }));

        if (!this.value().some((filter) => filter.id === attribute.id)) {
            this.value.set([...this.value(), { id: attribute.id, values: [] }]);
            this.loadValues(attribute.id);
        }
    }

    private async loadValues(attributeId: number): Promise<void> {
        this.loadingValues.update((state) => ({ ...state, [attributeId]: true }));

        try {
            const response = await this.attributeService.show(attributeId);
            this.titles.update((state) => ({ ...state, [attributeId]: response.data.title }));
            this.values.update((state) => ({ ...state, [attributeId]: response.data.values }));
        } catch {
            this.values.update((state) => ({ ...state, [attributeId]: [] }));
        } finally {
            this.loadingValues.update((state) => ({ ...state, [attributeId]: false }));
        }
    }

    isValueSelected(attributeId: number, valueId: number): boolean {
        const filter = this.value().find((item) => item.id === attributeId);
        return filter?.values.includes(valueId) ?? false;
    }

    onValueToggle(attributeId: number, valueId: number, event: Event): void {
        const checked = (event.target as HTMLInputElement).checked;

        this.value.set(
            this.value().map((filter) => {
                if (filter.id !== attributeId) return filter;

                const values = checked
                    ? [...filter.values, valueId]
                    : filter.values.filter((id) => id !== valueId);

                return { ...filter, values };
            }),
        );
    }

    remove(attributeId: number): void {
        this.value.set(this.value().filter((filter) => filter.id !== attributeId));
        this.expandedGroups.update((groups) => {
            const { [attributeId]: _removed, ...rest } = groups;
            return rest;
        });
    }
}
