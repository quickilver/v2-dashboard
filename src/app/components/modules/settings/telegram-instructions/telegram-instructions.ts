import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PopupService } from '../../../../services/popup.service';

@Component({
    selector: 'app-telegram-instructions',
    standalone: true,
    templateUrl: './telegram-instructions.html',
    styleUrl: './telegram-instructions.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TelegramInstructionsComponent {
    private readonly popupService = inject(PopupService);

    close(): void {
        this.popupService.resolve();
    }
}
