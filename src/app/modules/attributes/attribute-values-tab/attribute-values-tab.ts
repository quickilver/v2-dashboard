import { ChangeDetectionStrategy, Component, computed, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttributeValuesStoreModel } from '../../../models/attributes/attribute-values-store.model';
import { IconComponent } from '../../../components/icon/icon';

@Component({
    selector: 'app-attribute-values-tab',
    standalone: true,
    imports: [FormsModule, IconComponent],
    templateUrl: './attribute-values-tab.html',
    styleUrl: './attribute-values-tab.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttributeValuesTabComponent {
    values = model.required<AttributeValuesStoreModel[]>();
    newValue = model<string>('');
    protected readonly query = signal<string>('');
    protected readonly visibleIndexes = computed<number[]>(() => {
        const query: string = this.query().trim().toLocaleLowerCase();
        return this.values().flatMap((value, index) =>
            value.value.toLocaleLowerCase().includes(query) ? [index] : [],
        );
    });

    addValue(): void {
        const value = this.newValue().trim();
        if (!value) return;

        this.values.update((vals) => [{ id: null, value }, ...vals]);
        this.newValue.set('');
        this.query.set('');
    }

    private updateValue(index: number, newVal: string): void {
        const trimmed: string = newVal.trim();
        if (!trimmed) return;

        this.values.update((vals) =>
            vals.map((value, i) => (i === index ? { ...value, value: trimmed } : value)),
        );
    }

    deleteValue(index: number): void {
        this.values.update((vals) => vals.filter((_, i) => i !== index));
    }

    onValueBlur(index: number, input: HTMLInputElement): void {
        const trimmed: string = input.value.trim();
        const current = this.values()[index];
        if (!current) return;
        input.value = trimmed || current.value;
        if (trimmed && trimmed !== current.value) this.updateValue(index, trimmed);
    }
}
