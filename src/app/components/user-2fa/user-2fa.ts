import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-user-2fa',
    templateUrl: './user-2fa.html',
    styleUrl: './user-2fa.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class User2faComponent {}
