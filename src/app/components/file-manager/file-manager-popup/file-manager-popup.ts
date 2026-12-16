import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FileManagerInitComponent } from '../file-manager-init/file-manager-init';
import { FileManagerFileEntry } from '../../../models/responses/file-manager/file-manager-file-entry.model';
import { IconComponent } from '../../icon/icon';
import { PopupService } from '../../../services/popup.service';

@Component({
    selector: 'app-file-manager-popup',
    standalone: true,
    imports: [FileManagerInitComponent, IconComponent],
    template: `
        <app-file-manager-init
            #manager
            [path]="path()"
            [selectable]="true"
            (directoryChanged)="selectedFile.set(null)"
            (fileSelected)="selectedFile.set($event)"
        />
        <footer class="file-manager-footer">
            <span>
                @if (selectedFile(); as file) {
                    Выбрано: <strong>{{ file.name }}</strong> ({{ manager.fileSize(file.size) }})
                } @else {
                    Файл не выбран
                }
            </span>
            <div class="footer-actions">
                <button type="button" (click)="cancel()">Отмена</button>
                <button
                    type="button"
                    class="primary"
                    [disabled]="!selectedFile()"
                    (click)="confirm()"
                >
                    <app-icon name="material/check" [size]="16" aria-hidden="true" />
                    Выбрать файл
                </button>
            </div>
        </footer>
    `,
    styleUrl: './file-manager-popup.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileManagerPopupComponent {
    protected readonly selectedFile = signal<FileManagerFileEntry | null>(null);
    readonly path = input<string>('');

    private readonly popupService = inject(PopupService);

    protected cancel(): void {
        this.popupService.resolve();
    }

    protected confirm(): void {
        const file: FileManagerFileEntry | null = this.selectedFile();
        if (file) this.popupService.resolve(file);
    }
}
