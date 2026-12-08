import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    inject,
    input,
    model,
    signal,
} from '@angular/core';

@Component({
    selector: 'app-picture-field',
    standalone: true,
    templateUrl: './picture-field.html',
    styleUrl: './picture-field.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PictureFieldComponent {
    readonly label = input<string>('Фото');
    readonly picture = input<string>('');
    readonly disabled = input<boolean>(false);
    readonly value = model<File | null>(null);

    private readonly destroyRef = inject(DestroyRef);
    private readonly selectedPreview = signal<string>('');
    private readonly failedPreview = signal<string | null>(null);
    readonly preview = computed<string>(() =>
        this.value() === null ? this.picture() : this.selectedPreview(),
    );
    readonly previewError = computed<boolean>(() => this.failedPreview() === this.preview());

    constructor() {
        effect((onCleanup) => {
            const file: File | null = this.value();
            const url: string = file === null ? '' : URL.createObjectURL(file);
            this.failedPreview.set(null);
            this.selectedPreview.set(url);

            if (url) onCleanup(() => URL.revokeObjectURL(url));
        });
    }

    onPreviewError(url: string): void {
        if (url !== this.preview()) return;

        const file: File | null = this.value();
        if (file === null || !url.startsWith('blob:')) {
            this.failedPreview.set(url);
            return;
        }

        this.selectedPreview.set('');
        const reader: FileReader = new FileReader();
        reader.onloadend = () => {
            if (this.destroyRef.destroyed || this.value() !== file) return;

            if (typeof reader.result === 'string') {
                this.selectedPreview.set(reader.result);
            } else {
                this.failedPreview.set('');
            }
        };
        reader.readAsDataURL(file);
    }

    onDrop(event: DragEvent): void {
        event.preventDefault();

        if (this.disabled()) return;

        const file: File | undefined = Array.from(event.dataTransfer?.files ?? []).find((item) =>
            item.type.startsWith('image/'),
        );
        if (file) this.value.set(file);
    }

    onFileChange(fileInput: HTMLInputElement): void {
        const file: File | null = fileInput.files?.[0] ?? null;
        if (file !== null) this.value.set(file);
        fileInput.value = '';
    }
}
