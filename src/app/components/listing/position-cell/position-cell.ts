import {
    ChangeDetectionStrategy,
    Component,
    OnChanges,
    SimpleChanges,
    computed,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { NotificationService } from '../../../services/notification.service';

@Component({
    selector: 'app-position-cell',
    standalone: true,
    templateUrl: './position-cell.html',
    styleUrl: './position-cell.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PositionCellComponent implements OnChanges {
    private readonly notificationService = inject(NotificationService);

    id = input.required<number>();
    value = input.required<number>();
    title = input.required<string>();
    min = input<number>(0);
    save = input.required<(id: number, position: number, title: string) => Promise<unknown>>();
    saved = output<void>();

    saving = signal(false);
    private readonly savedValue = signal<number | null>(null);
    displayValue = computed<number>(() => this.savedValue() ?? this.value());

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['value']) this.savedValue.set(null);
    }

    async onChange(input: HTMLInputElement): Promise<void> {
        const position: number = input.valueAsNumber;
        const previous: number = this.displayValue();
        if (this.saving() || !Number.isInteger(position) || !input.validity.valid) {
            input.value = String(previous);
            return;
        }
        if (position === previous) return;

        this.saving.set(true);
        try {
            await this.save()(this.id(), position, this.title());
            this.savedValue.set(position);
            this.saved.emit();
        } catch {
            input.value = String(previous);
            this.notificationService.error('Не удалось сохранить позицию');
        } finally {
            this.saving.set(false);
        }
    }
}
